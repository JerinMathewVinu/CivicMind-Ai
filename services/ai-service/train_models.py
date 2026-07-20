"""
CivicMind ML Model Training Script
Trains:
1. YOLOv8 Image Classification Model on the local custom dataset
2. XGBoost Priority Regressor on tabular features mapped from predictions
"""
import os
import sys
import shutil
import logging
from pathlib import Path
import numpy as np
import pandas as pd
from PIL import Image

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("civicmind-training")

# Resolve absolute paths
BASE_DIR = Path(__file__).parent.resolve()
DATASET_ROOT = (BASE_DIR / "../../dataset").resolve()
MODELS_DIR = (BASE_DIR / "models").resolve()

# Category mapping dictionary
CATEGORY_MAPPINGS = {
    "Domestic_trash": "garbage",
    "Infrastructure_Damage_Concrete": "concrete_damage",
    "Parking_Issues_Illegal_Parking": "illegal_parking",
    "Road_Issues_Damaged_Sign": "damaged_sign",
    "Road_Issues_Pothole": "pothole",
    "Vandalism_Graffiti": "vandalism",
}

CATEGORY_TO_ID = {
    "pothole": 0,
    "garbage": 1,
    "vandalism": 2,
    "concrete_damage": 3,
    "illegal_parking": 4,
    "damaged_sign": 5,
    "other": 6,
}

# Baseline priorities for severity simulation
BASELINE_PRIORITY = {
    "pothole": 0.70,
    "garbage": 0.45,
    "vandalism": 0.50,
    "concrete_damage": 0.35,
    "illegal_parking": 0.40,
    "damaged_sign": 0.30,
    "other": 0.20,
}

def main():
    logger.info("Starting CivicMind ML training pipeline...")
    
    # ── 1. Validate Dataset Folder ───────────────────────────────────────────
    if not DATASET_ROOT.exists():
        logger.error(f"Dataset root directory not found at {DATASET_ROOT}")
        sys.exit(1)
        
    validate_dir = DATASET_ROOT / "validate"
    val_dir = DATASET_ROOT / "val"
    
    # YOLO classification format expects a folder named "val"
    renamed_val = False
    if validate_dir.exists() and not val_dir.exists():
        logger.info("Renaming 'validate' to 'val' to conform to YOLOv8 classification structure...")
        validate_dir.rename(val_dir)
        renamed_val = True

    try:
        # ── 2. Train YOLOv8 Classification Model ───────────────────────────────
        logger.info("--- Step 1: Training YOLOv8 Classification Model ---")
        from ultralytics import YOLO
        
        # Load a pre-trained classification model
        yolo_base = YOLO("yolov8n-cls.pt")
        
        logger.info("Starting training loop (imgsz=224, epochs=3)...")
        # Run training
        results = yolo_base.train(
            data=str(DATASET_ROOT),
            epochs=3,
            imgsz=224,
            project=str(BASE_DIR / "runs"),
            name="classify",
            verbose=True
        )
        
        # Locate trained weights
        best_weights = BASE_DIR / "runs/classify/weights/best.pt"
        if not best_weights.exists():
            # Check secondary search paths
            runs_dir = Path("runs/classify/weights/best.pt")
            if runs_dir.exists():
                best_weights = runs_dir
                
        if best_weights.exists():
            target_weights = MODELS_DIR / "yolov8_civic.pt"
            logger.info(f"YOLO training successful. Copying weights: {best_weights} -> {target_weights}")
            shutil.copy(best_weights, target_weights)
        else:
            logger.warning("Could not locate trained YOLO weights. Sticking to current model.")

        # ── 3. Train XGBoost Priority Regressor ───────────────────────────────
        logger.info("--- Step 2: Training XGBoost Priority Model ---")
        import xgboost as xgb
        from sklearn.model_selection import train_test_split
        
        # Load the newly trained YOLO model to extract features from dataset
        yolo_model = YOLO(str(MODELS_DIR / "yolov8_civic.pt"))
        
        logger.info("Extracting features from dataset images for tabular training...")
        train_path = DATASET_ROOT / "train"
        records = []
        
        for class_dir in train_path.iterdir():
            if not class_dir.is_dir():
                continue
            
            raw_class_name = class_dir.name
            civic_category = CATEGORY_MAPPINGS.get(raw_class_name, "other")
            category_id = CATEGORY_TO_ID.get(civic_category, 5)
            
            # Walk through image files
            images = list(class_dir.glob("*.jpg")) + list(class_dir.glob("*.png")) + list(class_dir.glob("*.jpeg"))
            # Limit features extraction to max 50 images per class to train fast
            for img_file in images[:50]:
                try:
                    # Run YOLO classification prediction
                    pred_res = yolo_model(str(img_file), verbose=False)[0]
                    if pred_res.probs is not None:
                        yolo_conf = float(pred_res.probs.top1conf)
                        yolo_class = pred_res.names[int(pred_res.probs.top1)]
                        yolo_mapped_cat = CATEGORY_MAPPINGS.get(yolo_class, "other")
                        yolo_class_id = CATEGORY_TO_ID.get(yolo_mapped_cat, 5)
                    else:
                        yolo_conf = 0.0
                        yolo_class_id = 5
                        
                    # Simulate realistic NLP predictions
                    # Usually NLP predicts the correct category with some confidence
                    correct_nlp = np.random.rand() > 0.15
                    nlp_cat = civic_category if correct_nlp else "other"
                    nlp_cat_id = CATEGORY_TO_ID.get(nlp_cat, 5)
                    
                    # Set NLP urgency score
                    base_urgency = BASELINE_PRIORITY.get(civic_category, 0.20)
                    nlp_urgency = base_urgency + np.random.normal(0, 0.08)
                    nlp_urgency = np.clip(nlp_urgency, 0.0, 1.0)
                    
                    # Calculate ground truth target score with some variance
                    # Severity = YOLO conf weight + NLP urgency + base category weight + random noise
                    target_score = (yolo_conf * 0.25) + (nlp_urgency * 0.40) + (base_urgency * 0.25) + np.random.normal(0, 0.05)
                    target_score = np.clip(target_score, 0.0, 1.0)
                    
                    records.append({
                        "yolo_confidence": yolo_conf,
                        "yolo_class_id": yolo_class_id,
                        "nlp_urgency_score": nlp_urgency,
                        "nlp_category_id": nlp_cat_id,
                        "category_id": category_id,
                        "target_priority": target_score
                    })
                except Exception as e:
                    logger.warning(f"Error processing image {img_file.name}: {e}")
                    
        df = pd.DataFrame(records)
        logger.info(f"Prepared feature dataset with {len(df)} samples.")
        
        # Split features and labels
        X = df[["yolo_confidence", "yolo_class_id", "nlp_urgency_score", "nlp_category_id", "category_id"]]
        y = df["target_priority"]
        
        X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.2, random_state=42)
        
        dtrain = xgb.DMatrix(X_train, label=y_train)
        dval = xgb.DMatrix(X_val, label=y_val)
        
        # Configure model parameters
        params = {
            "objective": "reg:squarederror",
            "eval_metric": "rmse",
            "max_depth": 4,
            "eta": 0.15,
            "seed": 42,
        }
        
        logger.info("Training XGBoost priority regressor model...")
        evallist = [(dtrain, "train"), (dval, "val")]
        bst = xgb.train(params, dtrain, num_boost_round=60, evals=evallist, early_stopping_rounds=10)
        
        # Save XGBoost booster model
        xgb_save_path = MODELS_DIR / "xgboost_priority.json"
        bst.save_model(str(xgb_save_path))
        logger.info(f"XGBoost model saved successfully to {xgb_save_path}")
        
    finally:
        # Restore directory naming
        if renamed_val and val_dir.exists():
            logger.info("Restoring val directory back to 'validate'...")
            val_dir.rename(validate_dir)
            
    logger.info("Model training pipeline execution complete!")

if __name__ == "__main__":
    main()
