import os
import joblib

BASE_DIR   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
model_path = os.path.join(BASE_DIR, "models", "diet_model.pkl")

# Safely load the model
try:
    diet_model = joblib.load(model_path)
except Exception:
    diet_model = None

def generate_recommendations(nutrition_data):
    """
    Generate diet improvement recommendations using a hybrid rule-based and ML approach.
    Expects `nutrition_data` to be a dict combining meal breakdown and total macros.
    """
    recommendations = []
    
    total = nutrition_data.get('total', {})
    total_cals  = total.get('calories', 0)
    total_prot  = total.get('protein', 0)
    total_carbs = total.get('carbs', 0)
    total_fats  = total.get('fats', 0)

    if total_cals == 0:
        return ["No food data provided to analyze."]

    meals = nutrition_data.get('meals', {})

    # 1. Rule-Based Recommendations (Meal Specific)
    # Check breakfast protein
    breakfast = meals.get('breakfast', {})
    if breakfast and breakfast.get('protein', 0) < 15:
        recommendations.append("Increase protein intake in breakfast to support morning energy.")
        
    # Check dinner carbs
    dinner = meals.get('dinner', {})
    if dinner and dinner.get('carbs', 0) > 60:
        recommendations.append("Reduce carbohydrate intake in dinner for better sleep and fat burning.")
        
    # Check post-workout
    post_workout = meals.get('post_workout', {})
    if post_workout and post_workout.get('protein', 0) < 20:
        recommendations.append("Add a protein-rich post-workout source to support muscle recovery.")

    # Check overall hydration / veggies (generic rule fallback)
    if total_cals > 2500 and total_fats > 100:
        recommendations.append("High fat content detected. Consider replacing saturated fats with healthy fats (avocados, nuts).")

    # 2. ML-Based Classification Recommendation (Total Macro Balance)
    if diet_model:
        try:
            # Our ML model features: [calories, protein, carbs, fats]
            features = [[total_cals, total_prot, total_carbs, total_fats]]
            prediction = diet_model.predict(features)[0]
            
            # Map classes from the Random Forest
            class_map = {
                0: None, # Balanced, no generic warning needed
                1: "Overall diet is low in protein. Aim for at least 1.6g per kg of body weight.",
                2: "Overall carbohydrate proportion is high. Try substituting some carbs with lean proteins.",
                3: "Overall fat intake is exceptionally low. Healthy fats are essential for hormone balance."
            }
            
            ml_rec = class_map.get(prediction)
            if ml_rec:
                # Add to recommendations if not a duplicate context
                recommendations.append(ml_rec)
                
        except Exception as e:
            print(f"ML Recommendation Error: {e}")
            pass
    
    # Ensure we return at least one generic positive tip if it's perfectly balanced
    if not recommendations:
        recommendations.append("Your macros are well-distributed! Keep up the great consistency.")

    return recommendations
