"""
CivicMind AI Microservice
FastAPI app exposing two endpoints:
  POST /analyze         — YOLOv8 + NLP + XGBoost pipeline
  POST /duplicate-check — geo-radius + sentence-embedding similarity
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import logging

from vision.yolov8_detector import YOLOv8Detector
from nlp.text_classifier import TextClassifier
from priority.xgboost_ranker import XGBoostRanker
from duplicate.similarity import DuplicateChecker

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("civicmind-ai")

app = FastAPI(
    title="CivicMind AI Service",
    description="YOLOv8 + NLP + XGBoost civic issue analysis pipeline",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production: restrict to Next.js server IP
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)

# ── Load models once at startup ───────────────────────────────────────────────
detector  = YOLOv8Detector()
classifier = TextClassifier()
ranker    = XGBoostRanker()
checker   = DuplicateChecker()

# ── Request/response schemas ──────────────────────────────────────────────────

class AnalyzeRequest(BaseModel):
    image_url:   Optional[str] = None
    description: str = ""
    category:    Optional[str] = None   # user-selected category hint

class AnalyzeResponse(BaseModel):
    category:          str
    priority:          str
    confidence:        float
    summary:           str
    suggestedAction:   str
    yolo_detections:   list
    nlp_category:      str
    nlp_confidence:    float
    xgb_priority_score: float
    severity_score:    float

class DuplicateRequest(BaseModel):
    report_id:   str
    lat:         float
    lng:         float
    category:    str
    description: str = ""
    nearby_ids:  list[str] = []

class DuplicateResponse(BaseModel):
    isDuplicate: bool
    duplicateOf: Optional[str] = None
    similarity:  Optional[float] = None

# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "models": {
        "yolo":  detector.loaded,
        "nlp":   classifier.loaded,
        "xgb":   ranker.loaded,
    }}

@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(req: AnalyzeRequest):
    logger.info(f"Analyzing report — image={'yes' if req.image_url else 'no'}, desc_len={len(req.description)}")

    # 1. YOLOv8 — detect objects in image
    yolo_detections = []
    yolo_top_label  = None
    yolo_confidence = 0.0
    if req.image_url:
        try:
            yolo_detections = await detector.detect(req.image_url)
            if yolo_detections:
                best = max(yolo_detections, key=lambda d: d["confidence"])
                yolo_top_label  = best["label"]
                yolo_confidence = best["confidence"]
        except Exception as e:
            logger.warning(f"YOLO detection failed: {e}")

    # 2. NLP — classify text description
    nlp_result = classifier.classify(req.description or "")
    nlp_category   = nlp_result["category"]
    nlp_confidence = nlp_result["confidence"]
    nlp_urgency    = nlp_result["urgency_score"]

    # 3. Category fusion — YOLO takes priority if detected, else use user category (unless it is "other"), else NLP
    is_placeholder = not req.description or req.description.strip() in [
        "Pending AI Analysis", "New Report", "Civic Issue"
    ]

    if yolo_top_label and yolo_confidence > 0.05:
        final_category = _yolo_label_to_category(yolo_top_label)
    elif req.category and req.category != "other":
        final_category = req.category
    else:
        final_category = "other" if is_placeholder else nlp_category

    # 4. XGBoost — predict priority score
    xgb_score = ranker.predict({
        "yolo_confidence":   yolo_confidence,
        "yolo_class_id":     _category_to_id(yolo_top_label),
        "nlp_urgency_score": nlp_urgency,
        "nlp_category_id":   _category_to_id(nlp_category),
        "category_id":       _category_to_id(final_category),
    })

    # 5. Map score → label
    priority      = _score_to_priority(xgb_score)
    severity_score = min(1.0, (yolo_confidence * 0.5) + (nlp_urgency * 0.3) + (xgb_score * 0.2))

    # 6. Generate human-readable summary
    summary, action = _generate_summary(final_category, yolo_detections, priority, req.description)

    return AnalyzeResponse(
        category           = final_category,
        priority           = priority,
        confidence         = round(max(yolo_confidence, nlp_confidence), 3),
        summary            = summary,
        suggestedAction    = action,
        yolo_detections    = yolo_detections,
        nlp_category       = nlp_category,
        nlp_confidence     = round(nlp_confidence, 3),
        xgb_priority_score = round(xgb_score, 4),
        severity_score     = round(severity_score, 4),
    )

@app.post("/duplicate-check", response_model=DuplicateResponse)
async def duplicate_check(req: DuplicateRequest):
    if not req.nearby_ids:
        return DuplicateResponse(isDuplicate=False)

    result = await checker.check(
        description = req.description,
        category    = req.category,
        nearby_ids  = req.nearby_ids,
    )

    return DuplicateResponse(
        isDuplicate = result["is_duplicate"],
        duplicateOf = result.get("duplicate_of"),
        similarity  = result.get("similarity"),
    )

# ── Helpers ───────────────────────────────────────────────────────────────────

YOLO_TO_CATEGORY = {
    "pothole":           "pothole",
    "garbage_pile":      "garbage",
    "garbage":           "garbage",
    "broken_streetlight":"streetlight",
    "waterlogging":      "flooding",
    "damaged_road":      "pothole",
    "open_drain":        "flooding",
    "fallen_tree":       "other",
    
    # Custom classification categories
    "vandalism":         "vandalism",
    "concrete_damage":   "concrete_damage",
    "illegal_parking":   "illegal_parking",
    "damaged_sign":      "damaged_sign",
}

CATEGORY_IDS = {c: i for i, c in enumerate(
    ["pothole","garbage","streetlight","flooding","vandalism","other"]
)}

def _yolo_label_to_category(label: str) -> str:
    return YOLO_TO_CATEGORY.get(label, "other")

def _category_to_id(cat: str | None) -> int:
    return CATEGORY_IDS.get(cat or "other", 5)

def _score_to_priority(score: float) -> str:
    if score >= 0.80: return "critical"
    if score >= 0.60: return "high"
    if score >= 0.35: return "medium"
    return "low"

def _generate_summary(category: str, detections: list, priority: str, description: str) -> tuple[str, str]:
    det_labels = [d["label"] for d in detections[:3]] if detections else []
    det_str    = ", ".join(det_labels) if det_labels else "civic issue"

    SUMMARIES = {
        "pothole":      (f"Road damage detected ({det_str}). {priority.capitalize()} priority road infrastructure issue.",
                         "Dispatch PWD team for road repair and traffic management."),
        "garbage":      (f"Waste management issue detected ({det_str}). Requires immediate attention.",
                         "Deploy waste collection team and inspect nearby bins."),
        "streetlight":  (f"Street lighting failure detected. Area safety compromised.",
                         "Dispatch electrical department for inspection and repair."),
        "flooding":     (f"Waterlogging / flooding detected ({det_str}). {priority.capitalize()} severity.",
                         "Deploy drainage clearance team urgently. Alert nearby residents."),
        "vandalism":    ("Property damage / vandalism detected. Requires documentation and repair.",
                         "Register FIR, dispatch municipal repair crew."),
        "other":        (f"Civic issue reported: {description[:120] or det_str}.",
                         "Review and route to appropriate department."),
    }
    return SUMMARIES.get(category, SUMMARIES["other"])
