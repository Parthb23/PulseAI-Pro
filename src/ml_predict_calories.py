import os
import joblib
import pandas as pd

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "models", "calorie_model.pkl")

_model = None

VALID_ACTIVITIES = {
    "walking": "Walking",
    "running": "Running",
    "cycling": "Cycling",
    "swimming": "Swimming",
    "hiit": "HIIT",
    "yoga": "Yoga",
    "weight training": "Weight Training",
    "weights": "Weight Training",
    "strength": "Weight Training",
    "dancing": "Dancing",
    "hiking": "Hiking",
    "jump rope": "Jump Rope",
    "jumprope": "Jump Rope",
}


def _load_model():
    global _model
    if _model is None and os.path.exists(MODEL_PATH):
        _model = joblib.load(MODEL_PATH)
    return _model


def _normalize_activity(activity):
    if isinstance(activity, (int, float)):
        legacy_map = {0: "Walking", 1: "Running", 2: "Cycling"}
        return legacy_map.get(int(activity), "Running")
    key = str(activity or "Running").strip().lower().replace("_", " ")
    return VALID_ACTIVITIES.get(key, str(activity).strip() or "Running")


def predict_calories(weight, activity, duration):
    model = _load_model()
    if model is None:
        raise FileNotFoundError("calorie_model.pkl not found")
    duration_val = float(duration)
    if duration_val <= 0:
        return 0.0
    X = pd.DataFrame([{
        "weight": float(weight),
        "activity": _normalize_activity(activity),
        "duration": duration_val,
    }])
    prediction = float(model.predict(X)[0])
    return round(max(0.0, prediction), 2)
