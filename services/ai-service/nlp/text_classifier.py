"""
NLP Text Classifier
TF-IDF + Logistic Regression classifier for civic complaint categorization.
Also computes an urgency score from a weighted keyword dictionary.
"""
import logging
import pickle
from pathlib import Path

import numpy as np

logger = logging.getLogger("civicmind.nlp")

MODELS_DIR  = Path(__file__).parent.parent / "models"
MODEL_PATH  = MODELS_DIR / "nlp_classifier.pkl"   # sklearn Pipeline (TF-IDF + LogReg)

CATEGORIES = ["pothole", "garbage", "streetlight", "flooding", "vandalism", "other"]

# Urgency keywords with weights (tuned empirically)
URGENCY_KEYWORDS = {
    "flooding":   1.0,  "collapsed":  1.0,  "sparking":   0.9,
    "fire":       0.9,  "emergency":  0.9,  "urgent":     0.8,
    "electrocute":0.8,  "no water":   0.75, "overflow":   0.7,
    "sinkhole":   0.85, "accident":   0.8,  "injur":      0.75,
    "danger":     0.7,  "hazard":     0.7,  "unsafe":     0.65,
    "burst":      0.7,  "sewage":     0.65, "waste":      0.4,
    "smell":      0.35, "broken":     0.3,  "damaged":    0.3,
    "pothole":    0.35, "garbage":    0.25, "streetlight":0.2,
}

# Simple keyword-based fallback rules
KEYWORD_RULES = {
    "pothole":      ["pothole", "crater", "road damage", "broken road", "road hole"],
    "garbage":      ["garbage", "trash", "waste", "litter", "rubbish", "dump"],
    "streetlight":  ["streetlight", "street light", "lamp post", "light not working", "dark road"],
    "flooding":     ["flood", "waterlog", "waterlogging", "drain", "sewage overflow", "inundated"],
    "vandalism":    ["vandalism", "graffiti", "broken glass", "damaged property", "theft"],
}


class TextClassifier:
    def __init__(self):
        self.model = None
        self.loaded = False
        self._load_model()

    def _load_model(self):
        if MODEL_PATH.exists():
            try:
                with open(MODEL_PATH, "rb") as f:
                    self.model = pickle.load(f)
                self.loaded = True
                logger.info(f"Loaded NLP classifier from {MODEL_PATH}")
            except Exception as e:
                logger.error(f"Failed to load NLP model: {e}")
        else:
            logger.warning(f"NLP model not found at {MODEL_PATH}. Using keyword fallback.")

    def classify(self, text: str) -> dict:
        """
        Returns:
          { category: str, confidence: float, urgency_score: float }
        """
        text_lower = text.lower()

        # Compute urgency score
        urgency = self._urgency_score(text_lower)

        # Try trained model first
        if self.model is not None:
            try:
                proba = self.model.predict_proba([text])[0]
                idx   = int(np.argmax(proba))
                return {
                    "category":      CATEGORIES[idx] if idx < len(CATEGORIES) else "other",
                    "confidence":    float(proba[idx]),
                    "urgency_score": urgency,
                }
            except Exception as e:
                logger.warning(f"NLP model inference failed: {e}. Falling back to keywords.")

        # Keyword fallback
        return {**self._keyword_classify(text_lower), "urgency_score": urgency}

    def _urgency_score(self, text: str) -> float:
        score = 0.0
        for kw, weight in URGENCY_KEYWORDS.items():
            if kw in text:
                score = max(score, weight)
        return round(min(score, 1.0), 4)

    def _keyword_classify(self, text: str) -> dict:
        best_cat   = "other"
        best_score = 0
        for cat, keywords in KEYWORD_RULES.items():
            hits = sum(1 for kw in keywords if kw in text)
            if hits > best_score:
                best_score = hits
                best_cat   = cat
        confidence = min(0.5 + best_score * 0.1, 0.85) if best_score else 0.2
        return {"category": best_cat, "confidence": confidence}
