import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
import joblib
import os

BASE_DIR   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
data_path  = os.path.join(BASE_DIR, "data", "calorie_data.csv")
model_path = os.path.join(BASE_DIR, "models", "calorie_model.pkl")

data = pd.read_csv(data_path)
activity_map = {"walking": 0, "running": 1, "cycling": 2}
data["activity"] = data["activity"].map(activity_map)

X = data[["weight", "activity", "duration"]]
y = data["calories"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

model = LinearRegression()
model.fit(X_train, y_train)

os.makedirs(os.path.dirname(model_path), exist_ok=True)
joblib.dump(model, model_path)
print("[OK] Calorie burn model trained and saved.")
