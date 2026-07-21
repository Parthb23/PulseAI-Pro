/**
 * hooks/useMetrics.js
 * Shared React context + hook for currentMetrics state.
 * Any page that calls `useMetrics()` reads/writes the same object,
 * so Metrics page calculations propagate to Coach page automatically.
 */
import { createContext, useContext, useState } from 'react';

const MetricsContext = createContext(null);

export function MetricsProvider({ children }) {
  const [currentMetrics, setCurrentMetrics] = useState({
    // Sensible defaults so pages aren't empty before first calculation
    age: 28, gender: 'male', height: 175, weight: 72,
    neck: 37, waist: 82, hips: 95,
    activity: 'moderate', goal: 'maintain', experience: 'intermediate',
    bmi: 23.5, bmi_cat: 'Normal',
    body_fat: 18.2, bf_cat: 'Fitness',
    bmr: 1740, tdee: 2697, cal_target: 2197,
    lean_mass: 58.9, fat_mass: 13.1,
    protein_g: 165, carbs_g: 246, fat_g: 73,
    fitness_level: 'Intermediate',
  });

  return (
    <MetricsContext.Provider value={{ currentMetrics, setCurrentMetrics }}>
      {children}
    </MetricsContext.Provider>
  );
}

export function useMetrics() {
  const ctx = useContext(MetricsContext);
  if (!ctx) throw new Error('useMetrics must be used inside MetricsProvider');
  return ctx;
}
