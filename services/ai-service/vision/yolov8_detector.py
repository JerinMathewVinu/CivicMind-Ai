"""
YOLOv8 Civic Issue Detector
Loads a YOLOv8 model (fine-tuned on civic-issue dataset) and returns
detected objects with bounding boxes and confidence scores.
"""
import asyncio
import logging
from pathlib import Path
from typing import Optional

import httpx
import numpy as np
from PIL import Image
import io

logger = logging.getLogger("civicmind.yolo")

MODELS_DIR = Path(__file__).parent.parent / "models"
MODEL_PATH = MODELS_DIR / "yolov8_civic.pt"

# Fallback to pretrained YOLOv8n if civic model not yet trained
FALLBACK_MODEL = "yolov8n.pt"

# Civic issue classes — must match the training dataset labels
CIVIC_CLASSES = [
    "pothole",
    "garbage_pile",
    "broken_streetlight",
    "waterlogging",
    "damaged_road",
    "open_drain",
    "fallen_tree",
]

class YOLOv8Detector:
    def __init__(self):
        self.model = None
        self.loaded = False
        self._load_model()

    def _load_model(self):
        try:
            from ultralytics import YOLO

            if MODEL_PATH.exists():
                self.model = YOLO(str(MODEL_PATH))
                logger.info(f"Loaded civic YOLOv8 model from {MODEL_PATH}")
            else:
                # Use pretrained YOLOv8n as placeholder until training is done
                logger.warning(
                    f"Civic model not found at {MODEL_PATH}. "
                    f"Using pretrained {FALLBACK_MODEL} as placeholder."
                )
                self.model = YOLO(FALLBACK_MODEL)

            self.loaded = True
        except Exception as e:
            logger.error(f"Failed to load YOLO model: {e}")
            self.loaded = False

    async def detect(self, image_url: str, conf_threshold: float = 0.05) -> list[dict]:
        """
        Download image from URL, run YOLOv8 inference, return detections.
        Returns: [{ label, confidence, bbox: [x1,y1,x2,y2] }, ...]
        """
        if not self.loaded or self.model is None:
            logger.warning("YOLO model not loaded — skipping detection")
            return []

        try:
            # Download image
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(image_url)
                resp.raise_for_status()
                image = Image.open(io.BytesIO(resp.content)).convert("RGB")

            # Run inference in executor (YOLO is sync)
            loop = asyncio.get_event_loop()
            results = await loop.run_in_executor(
                None, lambda: self.model.predict(np.array(image), conf=conf_threshold, verbose=False)
            )

            detections = []
            for result in results:
                # 1. Object detection parsing
                if hasattr(result, "boxes") and result.boxes is not None and len(result.boxes) > 0:
                    for box in result.boxes:
                        cls_id     = int(box.cls[0])
                        confidence = float(box.conf[0])
                        xyxy       = box.xyxy[0].tolist()

                        # Map class name
                        if hasattr(result, "names") and cls_id in result.names:
                            raw_label = result.names[cls_id]
                        else:
                            raw_label = f"class_{cls_id}"

                        # Map to civic label if using pretrained model
                        label = _map_to_civic_label(raw_label)

                        detections.append({
                            "label":      label,
                            "confidence": round(confidence, 4),
                            "bbox":       [round(v, 1) for v in xyxy],
                        })
                # 2. Image classification parsing
                elif hasattr(result, "probs") and result.probs is not None:
                    probs = result.probs
                    top_idx = int(probs.top1)
                    confidence = float(probs.top1conf)
                    
                    if hasattr(result, "names") and top_idx in result.names:
                        raw_label = result.names[top_idx]
                    else:
                        raw_label = f"class_{top_idx}"
                        
                    label = _map_to_civic_label(raw_label)
                    detections.append({
                        "label":      label,
                        "confidence": round(confidence, 4),
                        "bbox":       [0.0, 0.0, 0.0, 0.0],
                    })

            # Sort by confidence descending
            detections.sort(key=lambda d: d["confidence"], reverse=True)
            logger.info(f"YOLO detected {len(detections)} objects")
            return detections

        except httpx.HTTPError as e:
            logger.error(f"Failed to download image: {e}")
            return []
        except Exception as e:
            logger.error(f"YOLO inference error: {e}")
            return []


def _map_to_civic_label(yolo_label: str) -> str:
    """
    Maps COCO / pretrained class names to civic-issue labels for fallback mode.
    Once the civic model is trained, this mapping isn't needed.
    """
    MAPPING = {
        "car":        "damaged_road",  # cars on broken roads
        "truck":      "damaged_road",
        "person":     "other",
        "bicycle":    "other",
        "traffic light": "broken_streetlight",
        "stop sign":  "vandalism",
        "bottle":     "garbage_pile",
        "cup":        "garbage_pile",
        "chair":      "other",
        "bench":      "other",
        "backpack":   "other",
        "umbrella":   "other",
        
        # Classification model mappings
        "Domestic_trash": "garbage",
        "Road_Issues_Pothole": "pothole",
        "Vandalism_Graffiti": "vandalism",
        "Infrastructure_Damage_Concrete": "concrete_damage",
        "Parking_Issues_Illegal_Parking": "illegal_parking",
        "Road_Issues_Damaged_Sign": "damaged_sign",
    }
    # Return as-is if already a civic label
    if yolo_label in CIVIC_CLASSES:
        return yolo_label
    return MAPPING.get(yolo_label, MAPPING.get(yolo_label.lower(), "other"))
