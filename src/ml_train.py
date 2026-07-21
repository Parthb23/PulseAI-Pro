import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
import joblib
import os

BASE_DIR   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
data_path  = os.path.join(BASE_DIR, "data", "fitness_data.csv")
model_path = os.path.join(BASE_DIR, "models", "fitness_level_model.pkl")

data = pd.read_csv(data_path)
X = data.drop("fitness_level", axis=1)
y = data["fitness_level"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

model = DecisionTreeClassifier(max_depth=3)
model.fit(X_train, y_train)

os.makedirs(os.path.dirname(model_path), exist_ok=True)
joblib.dump(model, model_path)
print("[OK] Fitness level model trained and saved.")
