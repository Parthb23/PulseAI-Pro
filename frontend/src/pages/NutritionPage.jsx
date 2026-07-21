/**
 * NutritionPage.jsx
 * Calorie ring + macro targets + AI meal suggestions + nutrition analyzer.
 * Maps to lines 782–970 of the original index.html.
 */
import { useState } from 'react';
import { getMealSuggestions, analyzeNutrition } from '../api/client';
import { useMetrics } from '../hooks/useMetrics';

const MEAL_LABELS = {
  breakfast:    '🍓 Breakfast',
  lunch:        '☀️ Lunch',
  dinner:       '🌙 Dinner',
  pre_workout:  '⚡ Pre-Workout',
  post_workout: '💪 Post-Workout',
};

export default function NutritionPage() {
  const { currentMetrics } = useMetrics();

  const calTarget = Math.round(currentMetrics.cal_target ?? 2197);
  const protein   = currentMetrics.protein_g ?? 165;
  const carbs     = currentMetrics.carbs_g   ?? 246;
  const fat       = currentMetrics.fat_g     ?? 73;
  const goal      = currentMetrics.goal      ?? 'maintain';

  // ── Calorie ring SVG values ─────────────────────────────────────────────────
  const consumed = 1100; // placeholder — static like original
  const pct    = Math.min(100, (consumed / calTarget) * 100);
  const offset = 226 - (226 * pct / 100);

  const calAdvice = goal === 'cut'  ? 'Calorie deficit of 500 kcal to support fat loss'
                  : goal === 'bulk' ? 'Calorie surplus of 300 kcal to support muscle gain'
                  : 'Maintenance calories to sustain current weight';

  // ── Meal suggestions ────────────────────────────────────────────────────────
  const [meals, setMeals]             = useState(DEFAULT_MEALS);
  const [loadingMeals, setLoadingMeals] = useState(false);

  async function handleGetMeals() {
    setLoadingMeals(true);
    try {
      const parsed = await getMealSuggestions(calTarget, Math.round(currentMetrics.weight ?? 72) * 2, goal);
      if (parsed.meals?.length > 0) setMeals(parsed.meals);
    } catch (e) {
      console.error('getMealSuggestions:', e);
    } finally {
      setLoadingMeals(false);
    }
  }

  // ── Nutrition analyzer ──────────────────────────────────────────────────────
  const [nixInputs, setNixInputs] = useState({
    breakfast: '', lunch: '', dinner: '', pre_workout: '', post_workout: '',
  });
  const [nixResults, setNixResults]   = useState(null);
  const [nixError, setNixError]       = useState('');
  const [analyzing, setAnalyzing]     = useState(false);

  function handleNixChange(key, value) {
    setNixInputs(prev => ({ ...prev, [key]: value }));
  }

  async function handleAnalyze() {
    const anyFilled = Object.values(nixInputs).some(v => v.trim().length > 0);
    if (!anyFilled) { setNixError('Please enter at least one meal before analyzing.'); return; }
    setNixError('');
    setAnalyzing(true);
    try {
      const data = await analyzeNutrition(nixInputs);
      setNixResults(data);
    } catch (e) {
      setNixError('Analysis failed: ' + e.message);
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <>
      <div className="page-title">Nutrition</div>
      <div className="page-sub">Daily calorie &amp; macro targets based on your body metrics</div>

      <div className="two-col" style={{ marginBottom: '1rem' }}>

        {/* ── Calorie Target ── */}
        <div className="card">
          <div className="card-title">Daily Calorie Target</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1rem' }}>
            <svg className="cal-ring" viewBox="0 0 88 88" xmlns="http://www.w3.org/2000/svg">
              <circle cx="44" cy="44" r="36" fill="none" stroke="var(--bg4)" strokeWidth="8"/>
              <circle cx="44" cy="44" r="36" fill="none" stroke="var(--accent)" strokeWidth="8"
                strokeDasharray="226" strokeDashoffset={offset.toFixed(1)} strokeLinecap="round"
                transform="rotate(-90 44 44)" />
              <text x="44" y="41" textAnchor="middle" fill="#F0F4FF" fontSize="14"
                fontWeight="700" fontFamily="Syne,sans-serif">{calTarget}</text>
              <text x="44" y="54" textAnchor="middle" fill="#8B93AB" fontSize="9">kcal/day</text>
            </svg>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text2)', marginBottom: '0.6rem' }}>Macro Split</div>
              {[
                { color: 'var(--blue)',   label: 'Protein', val: protein + 'g' },
                { color: 'var(--orange)', label: 'Carbs',   val: carbs   + 'g' },
                { color: 'var(--purple)', label: 'Fats',    val: fat     + 'g' },
              ].map(m => (
                <div key={m.label} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0.3rem 0' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: m.color }} />
                  <span style={{ fontSize: '0.85rem' }}>{m.label}: <strong>{m.val}</strong></span>
                </div>
              ))}
            </div>
          </div>
          <div className="alert alert-info">{calAdvice}</div>
        </div>

        {/* ── Today's Intake (static placeholder like original) ── */}
        <div className="card">
          <div className="card-title">Today's Calorie Intake</div>
          {[
            { icon: '🌅', label: 'Breakfast', kcal: 480, pct: 35, color: 'var(--orange)', cls: 'badge-orange' },
            { icon: '☀️', label: 'Lunch',     kcal: 620, pct: 45, color: 'var(--blue)',   cls: 'badge-blue'   },
            { icon: '🌙', label: 'Dinner',    kcal: 0,   pct: 0,  color: 'var(--purple)', cls: 'badge-purple' },
          ].map(m => (
            <div key={m.label} style={{ marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
                <span>{m.icon} {m.label}</span>
                <span className={`badge ${m.cls}`}>{m.kcal} kcal</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${m.pct}%`, background: m.color }} />
              </div>
            </div>
          ))}
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
              <span style={{ color: 'var(--text2)' }}>Total consumed</span>
              <span style={{ fontWeight: 600, color: 'var(--accent)' }}>
                {consumed} / {calTarget} kcal
              </span>
            </div>
            <div className="progress-bar" style={{ height: '8px' }}>
              <div className="progress-fill" style={{ width: `${pct.toFixed(0)}%`, background: 'linear-gradient(90deg,var(--accent),var(--blue))' }} />
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text2)', textAlign: 'right', marginTop: '0.3rem' }}>
              {calTarget - consumed} kcal remaining today
            </div>
          </div>
        </div>
      </div>

      {/* ── AI Meal Suggestions ── */}
      <div className="card" style={{ marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
          <div className="card-title" style={{ margin: 0 }}>🤖 AI Meal Suggestions</div>
          <button className="btn btn-primary btn-sm" onClick={handleGetMeals} disabled={loadingMeals}>
            {loadingMeals ? <><span className="spinner" /> Loading…</> : '✨ Get Suggestions'}
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: '0.65rem' }}>
          {meals.map((meal, i) => (
            <div key={i} style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: '10px', padding: '0.9rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.3rem' }}>{meal.name}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text2)', marginBottom: '0.5rem', lineHeight: 1.4 }}>{meal.desc}</div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <span className="badge badge-orange" style={{ fontSize: '0.65rem' }}>{meal.kcal} kcal</span>
                <span className="badge badge-blue"   style={{ fontSize: '0.65rem' }}>{meal.protein}g protein</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Nutrition Analyzer ── */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
          <div>
            <div className="card-title" style={{ margin: 0 }}>📊 Analyze Today's Meals</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text2)', marginTop: '2px' }}>
              Type what you ate in natural language — powered by Nutritionix + AI
            </div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={handleAnalyze} disabled={analyzing}>
            {analyzing ? <><span className="spinner" /> Analyzing…</> : '⚡ Analyze'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '0.85rem' }}>
          {Object.entries(nixInputs).map(([key, val]) => (
            <div className="form-group" key={key} style={{ margin: 0, gridColumn: key === 'post_workout' ? '1/-1' : undefined }}>
              <label style={{ fontSize: '0.72rem', color: 'var(--text2)', letterSpacing: '.04em' }}>
                {MEAL_LABELS[key]}
              </label>
              <input
                type="text"
                value={val}
                onChange={e => handleNixChange(key, e.target.value)}
                placeholder={NIX_PLACEHOLDERS[key]}
                style={{ width: '100%', marginTop: '0.35rem' }}
              />
            </div>
          ))}
        </div>

        {nixError && <div className="alert alert-warning">{nixError}</div>}

        {nixResults && (
          <NixResults nutrition={nixResults.nutrition} recommendations={nixResults.recommendations} />
        )}
      </div>
    </>
  );
}

// ── Nutrition results sub-section ─────────────────────────────────────────────
function NixResults({ nutrition, recommendations }) {
  const { meals, total } = nutrition;
  const mealEntries = Object.entries(meals).filter(([, m]) => m && m.calories > 0);

  return (
    <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.85rem', marginTop: '0.2rem' }}>
      <div className="card-title" style={{ marginBottom: '0.6rem', fontSize: '0.8rem' }}>Macro Breakdown per Meal</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
          <thead>
            <tr style={{ color: 'var(--text3)', textTransform: 'uppercase', fontSize: '0.65rem', letterSpacing: '.06em' }}>
              {['Meal','Calories','Protein','Carbs','Fats'].map(h => (
                <th key={h} style={{ textAlign: h === 'Meal' ? 'left' : 'right', padding: '0.4rem 0.6rem', borderBottom: '1px solid var(--border)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {mealEntries.map(([key, m]) => (
              <tr key={key} style={{ fontSize: '0.78rem' }}>
                <td style={{ padding: '0.45rem 0.6rem', borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text2)' }}>{MEAL_LABELS[key] ?? key}</td>
                <td style={{ padding: '0.45rem 0.6rem', borderBottom: '1px solid var(--border)', textAlign: 'right', color: 'var(--orange)' }}>{m.calories} kcal</td>
                <td style={{ padding: '0.45rem 0.6rem', borderBottom: '1px solid var(--border)', textAlign: 'right', color: 'var(--blue)'   }}>{m.protein}g</td>
                <td style={{ padding: '0.45rem 0.6rem', borderBottom: '1px solid var(--border)', textAlign: 'right', color: 'var(--purple)' }}>{m.carbs}g</td>
                <td style={{ padding: '0.45rem 0.6rem', borderBottom: '1px solid var(--border)', textAlign: 'right', color: 'var(--green)'  }}>{m.fats}g</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ fontWeight: 700, fontSize: '0.8rem' }}>
              <td style={{ padding: '0.5rem 0.6rem', color: 'var(--text)' }}>Total</td>
              <td style={{ padding: '0.5rem 0.6rem', textAlign: 'right', color: 'var(--orange)' }}>{total.calories} kcal</td>
              <td style={{ padding: '0.5rem 0.6rem', textAlign: 'right', color: 'var(--blue)'   }}>{total.protein}g</td>
              <td style={{ padding: '0.5rem 0.6rem', textAlign: 'right', color: 'var(--purple)' }}>{total.carbs}g</td>
              <td style={{ padding: '0.5rem 0.6rem', textAlign: 'right', color: 'var(--green)'  }}>{total.fats}g</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Totals pills */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '0.5rem', marginTop: '0.85rem' }}>
        {[
          { label: 'Calories', val: `${total.calories} kcal`, color: 'var(--orange)' },
          { label: 'Protein',  val: `${total.protein}g`,      color: 'var(--blue)'   },
          { label: 'Carbs',    val: `${total.carbs}g`,        color: 'var(--purple)' },
          { label: 'Fats',     val: `${total.fats}g`,         color: 'var(--green)'  },
        ].map(p => (
          <div key={p.label} style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: '10px', padding: '0.7rem 0.85rem', textAlign: 'center' }}>
            <div style={{ fontSize: '0.62rem', color: 'var(--text3)', letterSpacing: '.06em', textTransform: 'uppercase', marginBottom: '4px' }}>{p.label}</div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: '1.15rem', color: p.color }}>{p.val}</div>
          </div>
        ))}
      </div>

      {/* AI Recommendations */}
      {recommendations?.length > 0 && (
        <div style={{ marginTop: '0.85rem' }}>
          <div className="card-title" style={{ fontSize: '0.8rem', marginBottom: '0.5rem' }}>🧠 AI Diet Recommendations</div>
          {recommendations.map((r, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--accent)', flexShrink: 0, fontSize: '0.9rem' }}>●</span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text2)', lineHeight: 1.5 }}>{r}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Defaults ──────────────────────────────────────────────────────────────────
const DEFAULT_MEALS = [
  { name: 'Greek Chicken Bowl', desc: 'Grilled chicken, quinoa, roasted veggies, tzatziki', kcal: 520, protein: 45 },
  { name: 'Salmon & Sweet Potato', desc: 'Baked salmon fillet, steamed broccoli, sweet potato', kcal: 580, protein: 42 },
  { name: 'High-Protein Overnight Oats', desc: 'Oats, whey protein, almond milk, mixed berries', kcal: 420, protein: 35 },
];

const NIX_PLACEHOLDERS = {
  breakfast:    'e.g. 2 eggs, 1 banana, 1 cup milk',
  lunch:        'e.g. grilled chicken, brown rice, salad',
  dinner:       'e.g. salmon, sweet potato, broccoli',
  pre_workout:  'e.g. oats, peanut butter, black coffee',
  post_workout: 'e.g. whey protein shake, banana',
};
