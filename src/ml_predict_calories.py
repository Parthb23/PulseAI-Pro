import joblib
import numpy as np
import os

BASE_DIR   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "models", "calorie_model.pkl")

_model = None

ACTIVITY_MAP = {"Walking": 0, "Running": 1, "Cycling": 2}

def _load_model():
    global _model
    if _model is None and os.path.exists(MODEL_PATH):
        _model = joblib.load(MODEL_PATH)
    return _model


def predict_calories(weight, activity, duration):
    model = _load_model()
    if model is None:
        raise FileNotFoundError("calorie_model.pkl not found")
    activity_num = ACTIVITY_MAP.get(activity, 1)
    X = np.array([[weight, activity_num, duration]])
    return round(float(model.predict(X)[0]), 2)
