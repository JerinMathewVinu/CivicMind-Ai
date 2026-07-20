"""
XGBoost Priority Ranker
Predicts a priority score (0-1) from tabular features derived from
YOLO detections, NLP output, and report context.
"""
import logging
import json
from pathlib import Path

import numpy as np

logger = logging.getLogger("civicmind.xgb")

MODELS_DIR = Path(__file__).parent.parent / "models"
MODEL_PATH = MODELS_DIR / "xgboost_priority.json"


class XGBoostRanker:
    def __init__(self):
        self.model = None
        self.loaded = False
        self._load_model()

    def _load_model(self):
        if MODEL_PATH.exists():
            try:
                import xgboost as xgb
                self.model = xgb.Booster()
                self.model.load_model(str(MODEL_PATH))
                self.loaded = True
                logger.info(f"Loaded XGBoost model from {MODEL_PATH}")
            except Exception as e:
                logger.error(f"Failed to load XGBoost model: {e}")
        else:
            logger.warning(f"XGBoost model not found at {MODEL_PATH}. Using heuristic fallback.")

    def predict(self, features: dict) -> float:
        """
        features keys (all optional — defaults to 0):
          yolo_confidence:   float 0-1
          yolo_class_id:     int (0-6)
          nlp_urgency_score: float 0-1
          nlp_category_id:   int (0-5)
          category_id:       int (0-5)
        Returns:
          priority_score: float 0-1
        """
        f = features

        if self.model is not None:
            try:
                import xgboost as xgb
                feat_vec = np.array([[
                    f.get("yolo_confidence",   0.0),
                    f.get("yolo_class_id",     0),
                    f.get("nlp_urgency_score", 0.0),
                    f.get("nlp_category_id",   0),
                    f.get("category_id",       0),
                ]], dtype=np.float32)

                dmatrix = xgb.DMatrix(feat_vec, feature_names=[
                    "yolo_confidence",
                    "yolo_class_id",
                    "nlp_urgency_score",
                    "nlp_category_id",
                    "category_id"
                ])
                score   = float(self.model.predict(dmatrix)[0])
                return round(np.clip(score, 0.0, 1.0), 4)
            except Exception as e:
                logger.warning(f"XGBoost inference error: {e}. Using heuristic.")

        # Heuristic fallback (used before model is trained)
        return self._heuristic(f)

    def _heuristic(self, f: dict) -> float:
        """
        Simple weighted heuristic that approximates trained model behavior.
        Kept as a deterministic, transparent fallback for demo/viva purposes.
        """
        yolo_conf  = f.get("yolo_confidence",   0.0)
        urgency    = f.get("nlp_urgency_score",  0.0)
        cat_id     = f.get("category_id",        5)  # 5 = other (lowest urgency)

        # Category base priority weights (tuned from domain knowledge)
        CAT_WEIGHTS = [0.7, 0.45, 0.35, 0.85, 0.5, 0.2]  # matches CATEGORIES order
        cat_weight  = CAT_WEIGHTS[cat_id] if cat_id < len(CAT_WEIGHTS) else 0.2

        score = (yolo_conf * 0.35) + (urgency * 0.40) + (cat_weight * 0.25)
        return round(float(np.clip(score, 0.0, 1.0)), 4)
