/**
 * WorkoutPage.jsx
 * Injury filters + AI workout plan generation + calorie burn tracker.
 * Maps to lines 688–780 of the original index.html.
 */
import { useState, useEffect } from 'react';
import {
  generateWorkoutPlan,
  logExerciseEntry,
  saveWorkoutSession,
  loadWorkoutSessions,
  loadStreak,
} from '../api/client';
import { useMetrics } from '../hooks/useMetrics';

const INJURY_OPTIONS = [
  { value: 'lower_back', label: 'Lower Back' },
  { value: 'knee',       label: 'Knees'      },
  { value: 'shoulder',   label: 'Shoulders'  },
  { value: 'neck',       label: 'Neck'       },
  { value: 'wrist',      label: 'Wrists'     },
  { value: 'ankle',      label: 'Ankles'     },
  { value: 'elbow',      label: 'Elbows'     },
  { value: 'hip',        label: 'Hips'       },
];

export default function WorkoutPage() {
  const { currentMetrics } = useMetrics();

  const [injuries, setInjuries]             = useState([]);
  const [plan, setPlan]                     = useState(null);
  const [generating, setGenerating]         = useState(false);
  const [injuryAlert, setInjuryAlert]       = useState('');
  const [burnToday, setBurnToday]           = useState(0);
  const [burnWeek, setBurnWeek]             = useState(0);
  const [burnTodayActual, setBurnTodayActual] = useState(0);
  const [burnWeekActual, setBurnWeekActual] = useState(0);
  const [activeMins, setActiveMins]         = useState(0);
  const [sessionsDone, setSessionsDone]     = useState(0);
  // checkedExercises[dayIdx][exerciseName] = bool
  const [checkedExercises, setCheckedExercises] = useState({});
  // weightInputs[dayIdx][exerciseName] = number
  const [weightInputs, setWeightInputs]     = useState({});
  // actualCals per day [dayIdx] = number
  const [actualCals, setActualCals]         = useState({});
  const [openDays, setOpenDays]             = useState({});
  const [loggedDays, setLoggedDays]         = useState({});

  // ── Load weekly stats on mount ──────────────────────────────────────────────
  useEffect(() => {
    loadWeeklyStats();
  }, []);

  async function loadWeeklyStats() {
    try {
      const sessions = await loadWorkoutSessions();
      const now = new Date();
      const diff = (now.getDay() + 6) % 7;
      const wStart = new Date(now); wStart.setDate(now.getDate() - diff);
      const wEnd   = new Date(wStart); wEnd.setDate(wStart.getDate() + 6);
      const wS = wStart.toISOString().split('T')[0];
      const wE = wEnd.toISOString().split('T')[0];
      let weekActual = 0, sessCount = 0;
      sessions.forEach(s => {
        if (s.date >= wS && s.date <= wE) {
          weekActual += s.actual_calories || 0;
          sessCount++;
        }
      });
      setBurnWeekActual(Math.round(weekActual));
      setSessionsDone(sessCount);
    } catch (e) {
      console.error('loadWeeklyStats:', e);
    }
  }

  // ── Toggle injury selection ─────────────────────────────────────────────────
  function toggleInjury(value) {
    setInjuries(prev =>
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
    );
  }

  // ── Generate workout plan ───────────────────────────────────────────────────
  async function handleGenerateWorkout() {
    setGenerating(true);
    setCheckedExercises({});
    setWeightInputs({});
    setActualCals({});
    setLoggedDays({});
    try {
      const data = await generateWorkoutPlan({
        goal:       currentMetrics.goal ?? 'maintain',
        experience: currentMetrics.experience ?? 'intermediate',
        injuries,
        weight:     currentMetrics.weight ?? 72,
      });
      setPlan(data);

      // Mark today's day open by default
      const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
      const initialOpen = {};
      data.days.forEach((d, i) => {
        if (d.day === todayName) initialOpen[i] = true;
      });
      setOpenDays(initialOpen);

      // Set scheduled burns
      let scheduledToday = 0;
      const todayDay = data.days.find(d => d.day === todayName);
      if (todayDay && todayDay.type !== 'rest') scheduledToday = todayDay.cal;
      setBurnToday(scheduledToday);
      setBurnWeek(data.total_cal ?? 0);
      setActiveMins(data.active_mins ?? 0);

      if (injuries.length > 0) {
        setInjuryAlert(`Plan adapted — ${injuries.length} injury filter(s): ${injuries.map(i => i.replace('_', ' ')).join(', ')}`);
      } else {
        setInjuryAlert('');
      }
    } catch (err) {
      console.error('generateWorkout error:', err);
    } finally {
      setGenerating(false);
    }
  }

  // ── Exercise checkbox toggle ────────────────────────────────────────────────
  function handleExerciseCheck(dayIdx, exercise, checked) {
    setCheckedExercises(prev => {
      const updated = { ...prev, [dayIdx]: { ...(prev[dayIdx] || {}), [exercise.n]: checked } };
      // Recalculate actual calories for this day
      const dayExercises = plan.days[dayIdx].exercises || [];
      let total = 0;
      dayExercises.forEach(ex => {
        if (updated[dayIdx]?.[ex.n]) total += ex.cal;
      });
      setActualCals(a => ({ ...a, [dayIdx]: total }));
      // Update today actual
      updateTodayActual(updated);
      return updated;
    });
  }

  function updateTodayActual(checked) {
    if (!plan) return;
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    plan.days.forEach((d, i) => {
      if (d.day === todayName && d.type !== 'rest') {
        let total = 0;
        (d.exercises || []).forEach(ex => {
          if (checked[i]?.[ex.n]) total += ex.cal;
        });
        setBurnTodayActual(total);
      }
    });
  }

  // ── Weight input change ─────────────────────────────────────────────────────
  function handleWeightInput(dayIdx, exerciseName, value) {
    setWeightInputs(prev => ({
      ...prev,
      [dayIdx]: { ...(prev[dayIdx] || {}), [exerciseName]: value },
    }));
  }

  // ── Log a day's session ─────────────────────────────────────────────────────
  async function handleLogDay(dayIdx, dayName, scheduledCal) {
    if (!plan) return;
    const day = plan.days[dayIdx];
    const today = new Date().toISOString().split('T')[0];
    const completed = [], skipped = [];
    let totalActual = 0;

    (day.exercises || []).forEach(ex => {
      const isChecked = checkedExercises[dayIdx]?.[ex.n] ?? false;
      const wKg = parseFloat(weightInputs[dayIdx]?.[ex.n] || 0);
      if (isChecked) { completed.push({ name: ex.n, group: ex.g || 'general', cal: ex.cal, weight_kg: wKg }); totalActual += ex.cal; }
      else           { skipped.push({ name: ex.n, group: ex.g || 'general' }); }
    });

    try {
      await Promise.all(completed.map(ex =>
        logExerciseEntry({
          date: today, name: ex.name, muscle_group: ex.group,
          weight_kg: ex.weight_kg, sets_done: 3, reps_done: 10, cal_burned: ex.cal,
        })
      ));
      await saveWorkoutSession({
        date: today,
        scheduled_calories: scheduledCal,
        actual_calories: totalActual,
        completed: completed.map(e => e.name),
        skipped:   skipped.map(e => e.name),
      });
      setLoggedDays(prev => ({ ...prev, [dayIdx]: true }));
      await loadWeeklyStats();
    } catch (err) {
      console.error('logDaySession:', err);
    }
  }

  // ── Render plan days ────────────────────────────────────────────────────────
  function renderPlan() {
    if (!plan) {
      return (
        <div style={{ color: 'var(--text3)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem' }}>
          Click "Generate Plan" to create your personalized workout schedule
        </div>
      );
    }
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    return plan.days.map((d, i) => {
      const isToday     = d.day === todayName;
      const isStrength  = d.type === 'strength';
      const isOpen      = openDays[i] ?? false;

      if (d.type === 'rest') {
        return (
          <div key={i} className="workout-day">
            <div className="workout-day-header">
              <span className="day-label">
                {d.day}
                {isToday && <span style={{ color: 'var(--accent)', fontSize: '0.62rem' }}> ● TODAY</span>}
              </span>
              <span className="day-type rest">Rest &amp; Recovery</span>
            </div>
          </div>
        );
      }

      return (
        <div key={i} className="workout-day">
          <div className="workout-day-header" onClick={() => setOpenDays(p => ({ ...p, [i]: !p[i] }))}>
            <span className="day-label">
              {d.day}
              {isToday && <span style={{ color: 'var(--accent)', fontSize: '0.62rem' }}> ● TODAY</span>}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text2)' }}>~{d.cal} kcal · {d.mins} min</span>
              <span className={`day-type ${d.type}`}>{d.label}</span>
              <span style={{ color: 'var(--text3)', fontSize: '0.8rem' }}>▼</span>
            </div>
          </div>

          <div className={`workout-exercises${isOpen ? ' open' : ''}`}>
            {(d.exercises || []).map((ex, j) => {
              const isChecked = checkedExercises[i]?.[ex.n] ?? false;
              return (
                <div className="exercise-row" key={j}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flex: 1, minWidth: 0 }}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={e => handleExerciseCheck(i, ex, e.target.checked)}
                      style={{ width: '15px', height: '15px', accentColor: 'var(--accent)', flexShrink: 0, cursor: 'pointer' }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div className="exercise-name">{ex.n}</div>
                      <div className="exercise-sets" style={{ marginTop: '1px' }}>{ex.s}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexShrink: 0 }}>
                    {isStrength && (
                      <input
                        type="number"
                        placeholder="kg"
                        min="0"
                        step="2.5"
                        title="Weight used — tracked for progressive overload"
                        value={weightInputs[i]?.[ex.n] ?? ''}
                        onChange={e => handleWeightInput(i, ex.n, e.target.value)}
                        style={{
                          width: '52px', background: 'var(--bg)', border: '1px solid var(--border2)',
                          borderRadius: '6px', padding: '0.28rem 0.4rem', color: 'var(--text)',
                          fontSize: '0.76rem', textAlign: 'center', outline: 'none',
                        }}
                        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                        onBlur={e  => e.target.style.borderColor = 'var(--border2)'}
                      />
                    )}
                    <span className="exercise-cal">~{ex.cal}</span>
                  </div>
                </div>
              );
            })}

            {/* Day footer */}
            <div style={{
              marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem',
            }}>
              <div style={{ fontSize: '0.77rem', color: 'var(--text2)' }}>
                Scheduled: <strong style={{ color: 'var(--text)' }}>{d.cal}</strong> kcal
                &nbsp;·&nbsp;
                Actual: <strong style={{ color: 'var(--green)' }}>{actualCals[i] ?? 0}</strong> kcal
              </div>
              <button
                className="btn btn-primary btn-sm"
                style={{ fontSize: '0.72rem', padding: '0.33rem 0.8rem' }}
                onClick={() => handleLogDay(i, d.day, d.cal)}
                disabled={loggedDays[i]}
              >
                {loggedDays[i] ? `✅ ${d.day} Logged!` : `✓ Log ${d.day}`}
              </button>
            </div>
          </div>
        </div>
      );
    });
  }

  return (
    <>
      <div className="page-title">Workout Planner</div>
      <div className="page-sub">AI-generated personalized workout plan with smart injury filters</div>

      <div className="two-col" style={{ marginBottom: '1rem' }}>

        {/* ── Injury Filters ── */}
        <div className="card">
          <div className="card-title">Injury &amp; Limitation Filters</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text2)', marginBottom: '0.85rem' }}>
            Select body areas to avoid — exercises will be auto-filtered
          </div>
          <div className="injury-grid">
            {INJURY_OPTIONS.map(({ value, label }) => (
              <label
                key={value}
                className={`injury-item${injuries.includes(value) ? ' selected' : ''}`}
              >
                <input
                  type="checkbox"
                  value={value}
                  checked={injuries.includes(value)}
                  onChange={() => toggleInjury(value)}
                />
                {label}
              </label>
            ))}
          </div>
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-sm" onClick={handleGenerateWorkout} disabled={generating}>
              {generating
                ? <><span className="spinner" /> Generating…</>
                : '🏋️ Generate Plan'}
            </button>
          </div>
          {injuryAlert && <div className="alert alert-info" style={{ marginTop: '0.75rem' }}>{injuryAlert}</div>}
        </div>

        {/* ── Calorie Burn Tracker ── */}
        <div className="card">
          <div className="card-title">Calorie Burn Tracker</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '0.65rem' }}>
            <div className="metric-card orange" style={{ padding: '0.85rem' }}>
              <div className="metric-label">Today</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '0.3rem' }}>
                <div>
                  <div style={{ fontSize: '0.58rem', color: 'var(--text3)', letterSpacing: '.06em', marginBottom: '2px' }}>SCHEDULED</div>
                  <div className="metric-value">{burnToday}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.58rem', color: 'var(--green)', letterSpacing: '.06em', marginBottom: '2px' }}>ACTUAL</div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: '1.25rem', color: 'var(--green)' }}>{burnTodayActual}</div>
                </div>
              </div>
              <div className="metric-unit">kcal burned</div>
            </div>
            <div className="metric-card blue" style={{ padding: '0.85rem' }}>
              <div className="metric-label">This Week</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '0.3rem' }}>
                <div>
                  <div style={{ fontSize: '0.58rem', color: 'var(--text3)', letterSpacing: '.06em', marginBottom: '2px' }}>SCHEDULED</div>
                  <div className="metric-value">{burnWeek}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.58rem', color: 'var(--green)', letterSpacing: '.06em', marginBottom: '2px' }}>ACTUAL</div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: '1.25rem', color: 'var(--green)' }}>{burnWeekActual}</div>
                </div>
              </div>
              <div className="metric-unit">kcal burned</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
            <div className="metric-card purple" style={{ padding: '0.85rem' }}>
              <div className="metric-label">Active Mins</div>
              <div className="metric-value">{activeMins}</div>
              <div className="metric-unit">avg / session</div>
            </div>
            <div className="metric-card green" style={{ padding: '0.85rem' }}>
              <div className="metric-label">Sessions</div>
              <div className="metric-value">{sessionsDone}</div>
              <div className="metric-unit">this week</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 7-Day Plan ── */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div className="card-title" style={{ margin: 0 }}>📅 Your 7-Day Plan</div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text2)' }}>
            {plan?.meta ?? `${currentMetrics.experience ?? 'Intermediate'} · ${currentMetrics.goal ?? 'Maintain'}`}
          </span>
        </div>
        <div className="workout-grid">{renderPlan()}</div>
      </div>
    </>
  );
}
