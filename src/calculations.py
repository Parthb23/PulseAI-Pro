import math


def calculate_bmi(weight_kg, height_cm):
    height_m = height_cm / 100
    return round(weight_kg / (height_m ** 2), 2)


def calculate_bmr(weight_kg, height_cm, age, gender):
    """Mifflin-St Jeor equation."""
    if gender.lower() == "male":
        return round(10 * weight_kg + 6.25 * height_cm - 5 * age + 5, 2)
    else:
        return round(10 * weight_kg + 6.25 * height_cm - 5 * age - 161, 2)


def calculate_tdee(bmr, activity_level):
    activity_multiplier = {
        "sedentary":   1.2,
        "light":       1.375,
        "moderate":    1.55,
        "active":      1.725,
        "very active": 1.9,
    }
    multiplier = activity_multiplier.get(activity_level.lower(), 1.55)
    return round(bmr * multiplier, 2)


def calculate_body_fat_navy(gender, neck_cm, waist_cm, hips_cm, height_cm):
    """
    US Navy body-fat formula — same method used in the PulseAI frontend.
    Returns (body_fat_percent, category_string).
    """
    try:
        if gender.lower() == "male":
            bf = (
                495 / (
                    1.0324
                    - 0.19077 * math.log10(waist_cm - neck_cm)
                    + 0.15456 * math.log10(height_cm)
                )
                - 450
            )
        else:
            bf = (
                495 / (
                    1.29579
                    - 0.35004 * math.log10(waist_cm + hips_cm - neck_cm)
                    + 0.22100 * math.log10(height_cm)
                )
                - 450
            )
        bf = max(3.0, min(55.0, bf))
    except (ValueError, ZeroDivisionError):
        bf = 20.0

    if gender.lower() == "male":
        cat = (
            "Essential" if bf < 6 else
            "Athlete"   if bf < 14 else
            "Fitness"   if bf < 18 else
            "Average"   if bf < 25 else "Obese"
        )
    else:
        cat = (
            "Essential" if bf < 14 else
            "Athlete"   if bf < 21 else
            "Fitness"   if bf < 25 else
            "Average"   if bf < 32 else "Obese"
        )

    return round(bf, 1), cat


def calorie_intake_recommendation(tdee, goal):
    """
    goal: 'cut' | 'bulk' | 'maintain'   (matches PulseAI select values)
           or 'Fat Loss' | 'Muscle Gain' | 'Endurance' (AI_Fitness_App values)
    """
    goal_lower = goal.lower()
    if goal_lower in ("cut", "fat loss"):
        return int(tdee - 500)
    if goal_lower in ("bulk", "muscle gain"):
        return int(tdee + 300)
    return int(tdee)
