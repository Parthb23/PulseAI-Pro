import os
import joblib
import pandas as pd

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "models", "fitness_level_model.pkl")

_model = None

VALID_ACTIVITIES = {
    "walking": "Walking",
    "running": "Running",
    "weight training": "Weight Training",
    "weights": "Weight Training",
    "strength": "Weight Training",
    "cycling": "Cycling",
    "yoga": "Yoga",
    "hiit": "HIIT",
    "swimming": "Swimming",
    "dancing": "Dancing",
    "hiking": "Hiking",
}

ACTIVITY_LEVEL_DEFAULTS = {
    "sedentary": ("Walking", 0),
    "light": ("Walking", 2),
    "moderate": ("Cycling", 4),
    "active": ("Running", 6),
    "very active": ("HIIT", 7),
}

LEGACY_NUM_DEFAULTS = {
    0: ("Walking", 0),
    1: ("Walking", 2),
    2: ("Cycling", 4),
    3: ("Running", 6),
}


def _load_model():
    global _model
    if _model is None and os.path.exists(MODEL_PATH):
        _model = joblib.load(MODEL_PATH)
    return _model


def _resolve_activity_and_workouts(activity, workouts_per_week):
    if isinstance(activity, (int, float)):
        default_act, default_wpw = LEGACY_NUM_DEFAULTS.get(int(activity), ("Cycling", 4))
        return default_act, default_wpw if workouts_per_week is None else int(workouts_per_week)

    key = str(activity or "moderate").strip().lower().replace("_", " ")
    if key in ACTIVITY_LEVEL_DEFAULTS:
        default_act, default_wpw = ACTIVITY_LEVEL_DEFAULTS[key]
        return default_act, default_wpw if workouts_per_week is None else int(workouts_per_week)

    resolved_act = VALID_ACTIVITIES.get(key, str(activity).strip() or "Cycling")
    resolved_wpw = 3 if workouts_per_week is None else int(workouts_per_week)
    return resolved_act, resolved_wpw


def predict_fitness_level(age, bmi, activity, workouts_per_week=None):
    """
    Returns one of: 'Beginner', 'Intermediate', 'Advanced'
    Supports both dataset activity names (e.g. 'Running') and activity levels (e.g. 'moderate').
    """
    model = _load_model()
    if model is None:
        raise FileNotFoundError("fitness_level_model.pkl not found")

    resolved_activity, resolved_workouts = _resolve_activity_and_workouts(activity, workouts_per_week)
    X = pd.DataFrame([{
        "age": int(round(float(age))),
        "bmi": float(bmi),
        "activity": resolved_activity,
        "workouts_per_week": resolved_workouts,
    }])
    prediction = model.predict(X)[0]
    if isinstance(prediction, str):
        return prediction
    labels = {0: "Beginner", 1: "Intermediate", 2: "Advanced"}
    return labels.get(int(prediction), "Intermediate")
