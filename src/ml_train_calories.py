import os
import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, PolynomialFeatures, StandardScaler

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
data_path = os.path.join(BASE_DIR, "data", "calorie_data.csv")
model_path = os.path.join(BASE_DIR, "models", "calorie_model.pkl")


def train_calorie_model():
    data = pd.read_csv(data_path)
    X = data[["weight", "activity", "duration"]]
    y = data["calories"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("activity", OneHotEncoder(handle_unknown="ignore", sparse_output=False), ["activity"]),
        ],
        remainder="passthrough",
    )

    model = Pipeline([
        ("preprocessor", preprocessor),
        ("poly", PolynomialFeatures(degree=3, include_bias=False)),
        ("scaler", StandardScaler()),
        ("regressor", Ridge(alpha=1.0)),
    ])

    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    r2 = r2_score(y_test, y_pred)
    mae = mean_absolute_error(y_test, y_pred)

    os.makedirs(os.path.dirname(model_path), exist_ok=True)
    joblib.dump(model, model_path)
    print(f"[OK] Calorie burn model trained and saved (R2={r2:.4f}, MAE={mae:.2f}).")


if __name__ == "__main__":
    train_calorie_model()
