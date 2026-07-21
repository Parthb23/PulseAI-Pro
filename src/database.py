import sqlite3
import json
import os
from datetime import datetime

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH  = os.path.join(BASE_DIR, "data", "users.db")


def _connect():
    return sqlite3.connect(DB_PATH)


def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = _connect()
    c = conn.cursor()

    c.execute("""
        CREATE TABLE IF NOT EXISTS progress (
            id       INTEGER PRIMARY KEY AUTOINCREMENT,
            weight   REAL,
            bmi      REAL,
            calories REAL,
            date     TEXT
        )
    """)

    # Per-exercise log: tracks weight lifted → powers progressive overload charts
    c.execute("""
        CREATE TABLE IF NOT EXISTS exercise_logs (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            date          TEXT,
            exercise_name TEXT,
            muscle_group  TEXT,
            weight_kg     REAL,
            sets_done     INTEGER,
            reps_done     INTEGER,
            cal_burned    REAL
        )
    """)

    # Daily workout session: scheduled vs actual calories burned
    c.execute("""
        CREATE TABLE IF NOT EXISTS workout_sessions (
            id                  INTEGER PRIMARY KEY AUTOINCREMENT,
            date                TEXT UNIQUE,
            scheduled_calories  REAL,
            actual_calories     REAL,
            completed_exercises TEXT,
            skipped_exercises   TEXT
        )
    """)

    conn.commit()
    conn.close()


# ─── Progress ────────────────────────────────────────────────────────────────

def save_progress(weight, bmi, calories):
    conn = _connect()
    c = conn.cursor()
    c.execute(
        "INSERT INTO progress (weight, bmi, calories, date) VALUES (?, ?, ?, ?)",
        (weight, bmi, calories, datetime.now().strftime("%Y-%m-%d")),
    )
    conn.commit()
    conn.close()


def load_progress():
    conn = _connect()
    c = conn.cursor()
    c.execute("SELECT weight, bmi, calories, date FROM progress ORDER BY date ASC")
    data = c.fetchall()
    conn.close()
    return data


# ─── Exercise Logs (Progressive Overload) ────────────────────────────────────

def log_exercise_entry(date, name, muscle_group, weight_kg,
                       sets_done, reps_done, cal_burned):
    conn = _connect()
    c = conn.cursor()
    c.execute(
        """INSERT INTO exercise_logs
           (date, exercise_name, muscle_group, weight_kg, sets_done, reps_done, cal_burned)
           VALUES (?,?,?,?,?,?,?)""",
        (date, name, muscle_group,
         weight_kg or 0, sets_done or 0, reps_done or 0, cal_burned or 0),
    )
    conn.commit()
    conn.close()


def get_exercise_progress(muscle_group=None):
    """
    Returns {exercise_name: [{date, weight}, ...]} — max weight per date.
    Used for progressive overload charts.
    """
    conn = _connect()
    c = conn.cursor()
    if muscle_group and muscle_group != "all":
        c.execute(
            """SELECT date, exercise_name, MAX(weight_kg)
               FROM exercise_logs WHERE muscle_group = ?
               GROUP BY date, exercise_name ORDER BY date ASC""",
            (muscle_group,),
        )
    else:
        c.execute(
            """SELECT date, exercise_name, MAX(weight_kg)
               FROM exercise_logs
               GROUP BY date, exercise_name ORDER BY date ASC"""
        )
    rows = c.fetchall()
    conn.close()

    result = {}
    for date, name, weight in rows:
        result.setdefault(name, []).append({"date": date, "weight": float(weight or 0)})
    return result


# ─── Workout Sessions (Scheduled vs Actual) ───────────────────────────────────

def save_workout_session(date, scheduled_cal, actual_cal, completed, skipped):
    conn = _connect()
    c = conn.cursor()
    c.execute(
        """INSERT OR REPLACE INTO workout_sessions
           (date, scheduled_calories, actual_calories,
            completed_exercises, skipped_exercises)
           VALUES (?,?,?,?,?)""",
        (date, scheduled_cal, actual_cal,
         json.dumps(completed), json.dumps(skipped)),
    )
    conn.commit()
    conn.close()


def load_workout_sessions(limit=30):
    conn = _connect()
    c = conn.cursor()
    c.execute(
        """SELECT date, scheduled_calories, actual_calories,
                  completed_exercises, skipped_exercises
           FROM workout_sessions ORDER BY date DESC LIMIT ?""",
        (limit,),
    )
    rows = c.fetchall()
    conn.close()
    return [
        {
            "date":               r[0],
            "scheduled_calories": r[1] or 0,
            "actual_calories":    r[2] or 0,
            "completed":          json.loads(r[3] or "[]"),
            "skipped":            json.loads(r[4] or "[]"),
        }
        for r in rows
    ]


def get_streak_dates():
    """Return list of dates (most recent first) that have a workout session."""
    conn = _connect()
    c = conn.cursor()
    c.execute("SELECT date FROM workout_sessions ORDER BY date DESC LIMIT 14")
    rows = c.fetchall()
    conn.close()
    return [r[0] for r in rows]
