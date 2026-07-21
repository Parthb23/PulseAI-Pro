import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
import joblib
import os

BASE_DIR   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
model_path = os.path.join(BASE_DIR, "models", "diet_model.pkl")

def generate_mock_data(n_samples=1000):
    """
    Synthesize mock diet data to train our hybrid recommendation ML model.
    Features: [Total Calories, Protein (g), Carbs (g), Fats (g)]
    Labels:
      0: Balanced
      1: Increase Protein
      2: Reduce Carbohydrates
      3: Increase Fats
    """
    np.random.seed(42)
    data = []
    
    for _ in range(n_samples):
        cals = np.random.randint(1200, 3500)
        
        # Random macros allocation
        p_pct = np.random.uniform(0.05, 0.40)
        c_pct = np.random.uniform(0.20, 0.65)
        f_pct = 1.0 - (p_pct + c_pct)
        
        # Fallback if percentages don't add up correctly due to bounds
        if f_pct < 0:
            c_pct = 0.50
            f_pct = 1.0 - (p_pct + c_pct)
            
        prot  = (cals * p_pct) / 4
        carbs = (cals * c_pct) / 4
        fats  = (cals * f_pct) / 9
        
        # Determine label using heuristic logic for training data
        if p_pct < 0.15:
            label = 1 # Need more protein
        elif c_pct > 0.55:
            label = 2 # Need less carbs
        elif f_pct < 0.15:
            label = 3 # Need more fat
        else:
            label = 0 # Balanced
            
        data.append([cals, prot, carbs, fats, label])
        
    return pd.DataFrame(data, columns=['calories', 'protein', 'carbs', 'fats', 'target'])

def train_model():
    print("[*] Generating synthetic diet dataset...")
    df = generate_mock_data(2000)
    
    X = df[['calories', 'protein', 'carbs', 'fats']]
    y = df['target']
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    print("[*] Training RandomForestClassifier...")
    model = RandomForestClassifier(n_estimators=50, max_depth=5, random_state=42)
    model.fit(X_train, y_train)
    
    score = model.score(X_test, y_test)
    print(f"[*] Model Accuracy: {score:.2f}")
    
    os.makedirs(os.path.dirname(model_path), exist_ok=True)
    joblib.dump(model, model_path)
    print(f"[OK] Diet ML model trained and saved to {model_path}")

if __name__ == "__main__":
    train_model()
