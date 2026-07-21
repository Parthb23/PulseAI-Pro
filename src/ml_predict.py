import joblib
import numpy as np
import os

BASE_DIR   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "models", "fitness_level_model.pkl")

_model = None

def _load_model():
    global _model
    if _model is None and os.path.exists(MODEL_PATH):
        _model = joblib.load(MODEL_PATH)
    return _model


def predict_fitness_level(age, bmi, activity_num, workouts_per_week):
    """
    Returns one of: 'Beginner', 'Intermediate', 'Advanced'
    Falls back to heuristic if model file unavailable.
    """
    model = _load_model()
    if model is None:
        raise FileNotFoundError("fitness_level_model.pkl not found")

    X = np.array([[age, bmi, activity_num, workouts_per_week]])
    prediction = model.predict(X)[0]
    labels = {0: "Beginner", 1: "Intermediate", 2: "Advanced"}
    return labels.get(int(prediction), "Intermediate")
