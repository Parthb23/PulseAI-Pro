/**
 * MetricsPage.jsx
 * Body metrics form + results cards + AI fitness level + weekly streak.
 * Maps to lines 541–686 of the original index.html.
 */
import { useState, useEffect } from 'react';
import { calculateMetrics, loadStreak } from '../api/client';
import { useMetrics } from '../hooks/useMetrics';

// ── Activity label map (select value → API string) ──────────────────────────
const ACTIVITY_LABEL = {
  '1.2': 'sedentary', '1.375': 'light',
  '1.55': 'moderate', '1.725': 'active', '1.9': 'very active',
};

// ── Fitness level definitions ─────────────────────────────────────────────────
const FITNESS_LEVELS = {
  'Beginner':     { desc: 'Just starting out — focus on building consistency',        num: 1 },
  'Developing':   { desc: 'Building habits and improving cardiovascular endurance',   num: 2 },
  'Intermediate': { desc: 'Good base fitness — ready for progressive overload',       num: 3 },
  'Advanced':     { desc: 'Strong fitness foundation — now optimizing performance',   num: 4 },
  'Elite':        { desc: 'Peak performance level — competing or training intensely', num: 5 },
};

export default function MetricsPage() {
  const { currentMetrics, setCurrentMetrics } = useMetrics();

  // ── Form state ──────────────────────────────────────────────────────────────
  const [form, setForm] = useState({
    age: 28, gender: 'male', height: 175, weight: 72,
    neck: 37, waist: 82, hips: 95,
    activity: '1.55', goal: 'maintain', experience: 'intermediate',
  });

  // ── Display state ───────────────────────────────────────────────────────────
  const [metrics, setMetrics] = useState({
    bmi: 23.5, bmi_cat: 'Normal',
    body_fat: 18.2, bf_cat: 'Fitness',
    bmr: 1740, tdee: 2697,
    lean_mass: 58.9, fat_mass: 13.1,
    fitness_level: 'Intermediate',
    cal_target: 2197, protein_g: 165, carbs_g: 246, fat_g: 73,
  });

  const [streakDates, setStreakDates] = useState([]);
  const [loading, setLoading] = useState(false);

  // ── Load streak on mount ────────────────────────────────────────────────────
  useEffect(() => {
    loadStreak()
      .then(data => setStreakDates(data.dates || []))
      .catch(() => setStreakDates([]));
  }, []);

  // ── Calculate all metrics via API ───────────────────────────────────────────
  async function handleCalculate() {
    setLoading(true);
    try {
      const payload = {
        ...form,
        age:      Number(form.age),
        height:   Number(form.height),
        weight:   Number(form.weight),
        neck:     Number(form.neck),
        waist:    Number(form.waist),
        hips:     Number(form.hips),
        activity: ACTIVITY_LABEL[form.activity] ?? 'moderate',
      };
      const data = await calculateMetrics(payload);
      setMetrics(data);
      // Share with other pages via context
      setCurrentMetrics({ ...payload, ...data });
    } catch (err) {
      console.error('calculateMetrics error:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    const { id, value } = e.target;
    setForm(prev => ({ ...prev, [id]: value }));
  }

  // ── Streak rendering ────────────────────────────────────────────────────────
  const DAYS_LETTERS = ['M','T','W','T','F','S','S'];
  const todayIdx = (new Date().getDay() + 6) % 7;
  const now = new Date();
  const weekDates = DAYS_LETTERS.map((_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - todayIdx + i);
    return d.toISOString().split('T')[0];
  });
  const loggedSet = new Set(streakDates);
  let streakCount = 0;
  for (let i = todayIdx; i >= 0; i--) {
    if (loggedSet.has(weekDates[i])) streakCount++; else break;
  }

  // ── Fitness level bar ───────────────────────────────────────────────────────
  const lv = FITNESS_LEVELS[metrics.fitness_level] ?? FITNESS_LEVELS['Intermediate'];

  return (
    <>
      <div className="page-title">Body Metrics</div>
      <div className="page-sub">Enter your measurements to get personalized insights powered by AI</div>

      <div className="two-col" style={{ marginBottom: '1rem' }}>

        {/* ── Input Form ── */}
        <div className="card">
          <div className="card-title">Personal Information</div>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="age">Age</label>
              <input id="age" type="number" value={form.age} min="15" max="90"
                onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="gender">Gender</label>
              <select id="gender" value={form.gender} onChange={handleChange}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="height">Height (cm)</label>
              <input id="height" type="number" value={form.height} min="130" max="220"
                onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="weight">Weight (kg)</label>
              <input id="weight" type="number" value={form.weight} min="35" max="250"
                onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="neck">Neck circumference (cm)</label>
              <input id="neck" type="number" value={form.neck} min="25" max="60"
                onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="waist">Waist circumference (cm)</label>
              <input id="waist" type="number" value={form.waist} min="50" max="160"
                onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="hips">Hips (cm) <span style={{ color: 'var(--text3)' }}>optional</span></label>
              <input id="hips" type="number" value={form.hips} min="60" max="180"
                onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="activity">Activity Level</label>
              <select id="activity" value={form.activity} onChange={handleChange}>
                <option value="1.2">Sedentary (desk job)</option>
                <option value="1.375">Light (1–3x/week)</option>
                <option value="1.55">Moderate (3–5x/week)</option>
                <option value="1.725">Active (6–7x/week)</option>
                <option value="1.9">Very Active (athlete)</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="goal">Fitness Goal</label>
              <select id="goal" value={form.goal} onChange={handleChange}>
                <option value="cut">Lose Fat</option>
                <option value="maintain">Maintain</option>
                <option value="bulk">Gain Muscle</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="experience">Experience Level</label>
              <select id="experience" value={form.experience} onChange={handleChange}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>
          <div style={{ marginTop: '1.25rem' }}>
            <button className="btn btn-primary" onClick={handleCalculate} disabled={loading}>
              {loading ? <><span className="spinner" /> Calculating…</> : '⚡ Calculate All Metrics'}
            </button>
          </div>
        </div>

        {/* ── Results ── */}
        <div>
          {/* Metric Cards */}
          <div className="metrics-grid">
            <div className="metric-card green">
              <div className="metric-label">BMI</div>
              <div className="metric-value">{metrics.bmi}</div>
              <div className="metric-unit">{metrics.bmi_cat}</div>
            </div>
            <div className="metric-card blue">
              <div className="metric-label">Body Fat</div>
              <div className="metric-value">{metrics.body_fat}<span style={{ fontSize: '.85rem' }}>%</span></div>
              <div className="metric-unit">{metrics.bf_cat}</div>
            </div>
            <div className="metric-card orange">
              <div className="metric-label">BMR</div>
              <div className="metric-value">{metrics.bmr}</div>
              <div className="metric-unit">kcal / day</div>
            </div>
            <div className="metric-card purple">
              <div className="metric-label">TDEE</div>
              <div className="metric-value">{metrics.tdee}</div>
              <div className="metric-unit">kcal / day</div>
            </div>
            <div className="metric-card green">
              <div className="metric-label">Lean Mass</div>
              <div className="metric-value">{metrics.lean_mass}</div>
              <div className="metric-unit">kg</div>
            </div>
            <div className="metric-card blue">
              <div className="metric-label">Fat Mass</div>
              <div className="metric-value">{metrics.fat_mass}</div>
              <div className="metric-unit">kg</div>
            </div>
          </div>

          {/* AI Fitness Level Prediction */}
          <div className="card" style={{ marginBottom: '0.75rem' }}>
            <div className="card-title">AI Fitness Level Prediction</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <div>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: '1.2rem' }}>
                  {metrics.fitness_level}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text2)' }}>{lv.desc}</div>
              </div>
              <span className="badge badge-blue">Level {lv.num}/5</span>
            </div>
            <div className="level-bar">
              {[0,1,2,3,4].map(i => (
                <div
                  key={i}
                  className="level-seg"
                  style={{ background: i < lv.num ? 'var(--green)' : 'var(--bg4)' }}
                />
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: 'var(--text3)' }}>
              <span>Beginner</span><span>Intermediate</span><span>Elite</span>
            </div>
          </div>

          {/* Weekly Streak */}
          <div className="card">
            <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Weekly Streak</span>
              <span className="badge badge-green">🔥 {streakCount} day{streakCount !== 1 ? 's' : ''}</span>
            </div>
            <div className="streak-dots">
              {DAYS_LETTERS.map((letter, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                  <div className={`s-dot${loggedSet.has(weekDates[i]) ? ' done' : ''}${i === todayIdx ? ' today' : ''}`} />
                  <span style={{ fontSize: '0.6rem', color: 'var(--text3)' }}>{letter}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
