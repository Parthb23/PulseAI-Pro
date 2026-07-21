/**
 * api/client.js
 * Centralized API helpers for all Flask backend calls.
 * During dev: Vite proxies /api/* → http://127.0.0.1:5000
 * During prod: same origin (Flask serves built frontend)
 */

const BASE = '/api';

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error ${res.status} on POST ${path}`);
  return res.json();
}

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status} on GET ${path}`);
  return res.json();
}

// ── Body Metrics ──────────────────────────────────────────────────────────────
export const calculateMetrics = (payload) => post('/calculate', payload);

// ── Workout Plan ──────────────────────────────────────────────────────────────
export const generateWorkoutPlan = (payload) => post('/workout', payload);

// ── Calorie Burn (ML) ─────────────────────────────────────────────────────────
export const predictCalorieBurn = (payload) => post('/calorie-burn', payload);

// ── AI Chat ───────────────────────────────────────────────────────────────────
export const sendChatMessage = (message, metrics) =>
  post('/chat', { message, metrics });

// ── AI Meal Suggestions ───────────────────────────────────────────────────────
export const getMealSuggestions = (calTarget, protein, goal) =>
  post('/meal-suggestions', { cal_target: calTarget, protein, goal });

// ── Nutrition Analyzer ────────────────────────────────────────────────────────
export const analyzeNutrition = (meals) => post('/analyze-nutrition', meals);

// ── Progress ──────────────────────────────────────────────────────────────────
export const saveProgress = (weight, bmi, calories) =>
  post('/save-progress', { weight, bmi, calories });

export const loadProgress = () => get('/progress');

// ── Workout Sessions ──────────────────────────────────────────────────────────
export const logExerciseEntry = (payload) => post('/log-exercise', payload);

export const saveWorkoutSession = (payload) =>
  post('/save-workout-session', payload);

export const loadWorkoutSessions = () => get('/workout-sessions');

// ── Streak ────────────────────────────────────────────────────────────────────
export const loadStreak = () => get('/streak');

// ── Progressive Overload ──────────────────────────────────────────────────────
export const loadExerciseProgress = (muscleGroup) =>
  get(`/exercise-progress?muscle_group=${muscleGroup}`);
