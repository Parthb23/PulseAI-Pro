"""
Workout recommendation engine for PulseAI-Pro.
Generates a structured 7-day plan matching the PulseAI frontend format.
"""


# ─── Exercise library ────────────────────────────────────────────────────────
EXERCISE_LIB = {
    "strength": {
        "chest":     [
            {"n": "Bench Press",            "s": "4×8",  "cal": 120},
            {"n": "Incline Dumbbell Press", "s": "3×10", "cal": 100},
            {"n": "Cable Flyes",            "s": "3×12", "cal":  70},
        ],
        "back":      [
            {"n": "Pull-Ups",       "s": "4×8",  "cal":  90},
            {"n": "Barbell Rows",   "s": "4×8",  "cal": 110},
            {"n": "Lat Pulldown",   "s": "3×12", "cal":  85},
        ],
        "legs":      [
            {"n": "Squats",             "s": "4×8",  "cal": 150},
            {"n": "Leg Press",          "s": "3×12", "cal": 130},
            {"n": "Romanian Deadlift",  "s": "3×10", "cal": 140},
            {"n": "Leg Curl",           "s": "3×12", "cal":  80},
        ],
        "shoulders": [
            {"n": "Overhead Press", "s": "4×8",  "cal": 100},
            {"n": "Lateral Raises", "s": "3×15", "cal":  60},
            {"n": "Face Pulls",     "s": "3×15", "cal":  50},
        ],
        "arms":      [
            {"n": "Bicep Curls",      "s": "3×12", "cal": 50},
            {"n": "Tricep Pushdown",  "s": "3×12", "cal": 55},
            {"n": "Hammer Curls",     "s": "3×12", "cal": 50},
        ],
        "core":      [
            {"n": "Plank",               "s": "3×60s", "cal": 40},
            {"n": "Russian Twists",      "s": "3×20",  "cal": 45},
            {"n": "Hanging Leg Raises",  "s": "3×12",  "cal": 50},
        ],
    },
    "cardio": [
        {"n": "Treadmill Run (moderate)", "s": "30 min", "cal": 280},
        {"n": "Cycling",                  "s": "35 min", "cal": 260},
        {"n": "Jump Rope",                "s": "20 min", "cal": 240},
        {"n": "Rowing Machine",           "s": "25 min", "cal": 250},
    ],
    "hiit": [
        {"n": "Burpees",          "s": "4×10",  "cal":  90},
        {"n": "Box Jumps",        "s": "4×10",  "cal":  80},
        {"n": "Mountain Climbers","s": "3×30s", "cal":  60},
        {"n": "Sprint Intervals", "s": "8×30s", "cal": 150},
        {"n": "Jump Squats",      "s": "4×12",  "cal":  85},
    ],
}

INJURY_BANNED = {
    "lower_back": ["Squats", "Romanian Deadlift", "Barbell Rows"],
    "knee":       ["Squats", "Leg Press", "Box Jumps", "Jump Squats", "Jump Rope"],
    "shoulder":   ["Overhead Press", "Bench Press", "Lateral Raises",
                   "Incline Dumbbell Press", "Cable Flyes"],
    "neck":       ["Squats", "Overhead Press", "Face Pulls"],
    "wrist":      ["Bench Press", "Bicep Curls", "Plank"],
    "ankle":      ["Sprint Intervals", "Box Jumps", "Jump Rope", "Jump Squats"],
    "elbow":      ["Tricep Pushdown", "Hammer Curls", "Bicep Curls"],
    "hip":        ["Squats", "Romanian Deadlift", "Hanging Leg Raises"],
}

PLAN_TEMPLATES = {
    "cut": [
        {"day": "Monday",    "type": "hiit",     "groups": [],                          "label": "HIIT"},
        {"day": "Tuesday",   "type": "strength", "groups": ["chest", "core"],           "label": "Strength"},
        {"day": "Wednesday", "type": "cardio",   "groups": [],                          "label": "Cardio"},
        {"day": "Thursday",  "type": "strength", "groups": ["back", "arms"],            "label": "Strength"},
        {"day": "Friday",    "type": "hiit",     "groups": [],                          "label": "HIIT"},
        {"day": "Saturday",  "type": "cardio",   "groups": [],                          "label": "Cardio"},
        {"day": "Sunday",    "type": "rest",     "groups": [],                          "label": "Rest"},
    ],
    "maintain": [
        {"day": "Monday",    "type": "strength", "groups": ["chest", "shoulders", "arms"], "label": "Push Day"},
        {"day": "Tuesday",   "type": "cardio",   "groups": [],                             "label": "Cardio"},
        {"day": "Wednesday", "type": "strength", "groups": ["back", "core"],               "label": "Pull Day"},
        {"day": "Thursday",  "type": "rest",     "groups": [],                             "label": "Rest"},
        {"day": "Friday",    "type": "strength", "groups": ["legs", "core"],               "label": "Leg Day"},
        {"day": "Saturday",  "type": "cardio",   "groups": [],                             "label": "Cardio"},
        {"day": "Sunday",    "type": "rest",     "groups": [],                             "label": "Rest"},
    ],
    "bulk": [
        {"day": "Monday",    "type": "strength", "groups": ["chest", "arms", "core"],  "label": "Push Day"},
        {"day": "Tuesday",   "type": "strength", "groups": ["back", "arms"],           "label": "Pull Day"},
        {"day": "Wednesday", "type": "rest",     "groups": [],                         "label": "Rest"},
        {"day": "Thursday",  "type": "strength", "groups": ["legs", "core"],           "label": "Leg Day"},
        {"day": "Friday",    "type": "strength", "groups": ["shoulders", "arms"],      "label": "Shoulders"},
        {"day": "Saturday",  "type": "cardio",   "groups": [],                         "label": "Cardio"},
        {"day": "Sunday",    "type": "rest",     "groups": [],                         "label": "Rest"},
    ],
    # Aliases from AI_Fitness_App
    "fat loss":     "cut",
    "muscle gain":  "bulk",
    "endurance":    "maintain",
}


def _filter(exercises, injuries):
    banned = set()
    for inj in injuries:
        banned.update(INJURY_BANNED.get(inj, []))
    return [e for e in exercises if e["n"] not in banned]


def generate_weekly_plan(goal, experience, injuries, weight=72):
    """
    Returns a JSON-serialisable dict:
    {
        "days": [ { "day", "type", "label", "exercises": [...], "cal", "mins" } ],
        "total_cal": int,
        "avg_burn_today": int,
        "avg_burn_week": int,
        "active_mins": int,
        "meta": str
    }
    """
    goal_key = goal.lower()
    # Resolve alias
    if goal_key in PLAN_TEMPLATES and isinstance(PLAN_TEMPLATES[goal_key], str):
        goal_key = PLAN_TEMPLATES[goal_key]
    template = PLAN_TEMPLATES.get(goal_key, PLAN_TEMPLATES["maintain"])

    total_cal  = 0
    total_mins = 0
    days_out   = []

    for d in template:
        if d["type"] == "rest":
            days_out.append({"day": d["day"], "type": "rest", "label": d["label"],
                              "exercises": [], "cal": 0, "mins": 0})
            continue

        exercises = []
        if d["type"] == "hiit":
            exercises = [dict(e, g="hiit")    for e in _filter(EXERCISE_LIB["hiit"], injuries)]
        elif d["type"] == "cardio":
            exercises = [dict(e, g="cardio") for e in _filter(EXERCISE_LIB["cardio"][:2], injuries)]
        else:
            for group in d["groups"]:
                lib = EXERCISE_LIB["strength"].get(group, [])
                exercises.extend([dict(e, g=group) for e in _filter(lib[:2], injuries)])

        day_cal  = sum(e["cal"] for e in exercises)
        day_mins = len(exercises) * 8 + 10
        total_cal  += day_cal
        total_mins += day_mins

        days_out.append({
            "day":       d["day"],
            "type":      d["type"],
            "label":     d["label"],
            "exercises": exercises,
            "cal":       day_cal,
            "mins":      day_mins,
        })

    avg_burn_today = round((total_cal / max(5, 1)) * (weight / 70))
    return {
        "days":            days_out,
        "total_cal":       total_cal,
        "avg_burn_today":  avg_burn_today,
        "avg_burn_week":   avg_burn_today * 5,
        "active_mins":     round(total_mins / 7),
        "meta":            f"{experience.capitalize()} · {goal.capitalize()}",
    }
