/**
 * ProgressPage.jsx
 * Progress charts (weight/bf/calories/workouts/overload) + log entry + progress summary.
 * Maps to lines 972–1079 of the original index.html.
 * Uses Chart.js via CDN loaded once in index.html, accessed via window.Chart.
 */
import { useState, useEffect, useRef } from 'react';
import { saveProgress, loadExerciseProgress } from '../api/client';
import { useMetrics } from '../hooks/useMetrics';

// ── Chart.js script loader ────────────────────────────────────────────────────
function useChartJs(callback) {
  useEffect(() => {
    if (window.Chart) { callback(); return; }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js';
    script.onload = callback;
    document.head.appendChild(script);
  }, []);
}

// ── Chart datasets ────────────────────────────────────────────────────────────
const CHART_DATASETS = {
  weight: {
    labels: ['Jan 1','Jan 8','Jan 15','Jan 22','Jan 29','Feb 5','Feb 12','Feb 19','Feb 26','Mar 5','Mar 12','Mar 16'],
    data:   [74.5, 74.1, 73.8, 73.4, 73.0, 72.8, 72.5, 72.3, 72.1, 71.9, 72.0, 72.0],
    color: '#00E87A', label: 'Weight (kg)',
    min: '71.9 kg', avg: '72.8 kg', max: '74.5 kg',
  },
  bf: {
    labels: ['Jan 1','Jan 8','Jan 15','Jan 22','Jan 29','Feb 5','Feb 12','Feb 19','Feb 26','Mar 5','Mar 12','Mar 16'],
    data:   [21.2, 20.9, 20.7, 20.4, 20.1, 19.8, 19.5, 19.1, 18.8, 18.5, 18.3, 18.2],
    color: '#00C4FF', label: 'Body Fat (%)',
    min: '18.2%', avg: '19.7%', max: '21.2%',
  },
  calories: {
    labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
    data:   [2150, 1980, 2240, 2090, 2300, 2450, 1950],
    color: '#FF6B35', label: 'Calories (kcal)',
    min: '1950 kcal', avg: '2166 kcal', max: '2450 kcal',
  },
  workouts: {
    labels: ['Week 1','Week 2','Week 3','Week 4','Week 5','Week 6','Week 7','Week 8'],
    data:   [3, 4, 3, 5, 4, 4, 5, 5],
    color: '#9B7FFF', label: 'Workouts / Week',
    min: '3', avg: '4.1', max: '5',
  },
};

const MG_PALETTE = ['#00E87A','#00C4FF','#FF6B35','#9B7FFF','#FF4757','#F7C59F'];

export default function ProgressPage() {
  const { currentMetrics } = useMetrics();

  const [activeTab, setActiveTab]     = useState('weight');
  const [chartStats, setChartStats]   = useState(CHART_DATASETS.weight);
  const [logWeight, setLogWeight]     = useState('72.0');
  const [logBf, setLogBf]             = useState('18.2');
  const [logCal, setLogCal]           = useState('2100');
  const [logWater, setLogWater]       = useState('2.5');
  const [saveMsg, setSaveMsg]         = useState(false);

  // Overload
  const [activeMg, setActiveMg]       = useState('chest');
  const [overloadEmpty, setOverloadEmpty] = useState(false);

  const progressChartRef = useRef(null);
  const progressChartInst = useRef(null);
  const overloadChartRef  = useRef(null);
  const overloadChartInst = useRef(null);

  // ── Load Chart.js + init progress chart ────────────────────────────────────
  useChartJs(() => {
    if (progressChartRef.current && !progressChartInst.current) {
      initProgressChart();
    }
  });

  function initProgressChart() {
    const ctx = progressChartRef.current?.getContext('2d');
    if (!ctx || !window.Chart) return;
    const d = CHART_DATASETS.weight;
    progressChartInst.current = new window.Chart(ctx, buildLineConfig(d));
  }

  function buildLineConfig(d, isMulti = false, datasets = null) {
    return {
      type: 'line',
      data: {
        labels: d.labels,
        datasets: datasets ?? [{
          label: d.label, data: d.data,
          borderColor: d.color, backgroundColor: d.color + '22',
          borderWidth: 2, pointBackgroundColor: d.color, pointRadius: 4,
          fill: true, tension: 0.4,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: isMulti, labels: { color: '#8B93AB', font: { size: 11 }, boxWidth: 12 } },
          tooltip: {
            backgroundColor: '#1F2535', titleColor: '#F0F4FF',
            bodyColor: '#8B93AB', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1,
          },
        },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#545C72', font: { size: 11 } } },
          y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#545C72', font: { size: 11 } } },
        },
      },
    };
  }

  // ── Switch chart tabs ───────────────────────────────────────────────────────
  function handleTabSwitch(type) {
    setActiveTab(type);
    if (type === 'overload') {
      loadOverload('chest');
      return;
    }
    const d = CHART_DATASETS[type];
    if (!d || !progressChartInst.current) return;
    const chart = progressChartInst.current;
    chart.data.labels = d.labels;
    chart.data.datasets[0].data               = d.data;
    chart.data.datasets[0].borderColor        = d.color;
    chart.data.datasets[0].backgroundColor    = d.color + '22';
    chart.data.datasets[0].pointBackgroundColor = d.color;
    chart.data.datasets[0].label              = d.label;
    chart.update();
    setChartStats(d);
  }

  // ── Load progressive overload chart ────────────────────────────────────────
  async function loadOverload(muscleGroup) {
    setActiveMg(muscleGroup);
    try {
      const data  = await loadExerciseProgress(muscleGroup);
      const names = Object.keys(data);
      if (names.length === 0) { setOverloadEmpty(true); return; }
      setOverloadEmpty(false);

      const allDates = [...new Set(names.flatMap(n => data[n].map(e => e.date)))].sort();
      const datasets = names.map((name, i) => ({
        label: name,
        data: allDates.map(date => {
          const ent = data[name].find(e => e.date === date);
          return ent ? ent.weight : null;
        }),
        borderColor: MG_PALETTE[i % MG_PALETTE.length],
        backgroundColor: MG_PALETTE[i % MG_PALETTE.length] + '22',
        pointBackgroundColor: MG_PALETTE[i % MG_PALETTE.length],
        borderWidth: 2.5, pointRadius: 5, fill: false, tension: 0.35, spanGaps: true,
      }));

      const ctx = overloadChartRef.current?.getContext('2d');
      if (!ctx || !window.Chart) return;
      if (overloadChartInst.current) overloadChartInst.current.destroy();
      overloadChartInst.current = new window.Chart(ctx, {
        type: 'line',
        data: { labels: allDates, datasets },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { display: true, labels: { color: '#8B93AB', font: { size: 11 }, boxWidth: 12 } },
            tooltip: {
              backgroundColor: '#1F2535', titleColor: '#F0F4FF',
              bodyColor: '#8B93AB', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1,
              callbacks: { label: c => c.dataset.label + ': ' + (c.parsed.y ?? '-') + ' kg' },
            },
          },
          scales: {
            x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#545C72', font: { size: 10 } } },
            y: {
              grid: { color: 'rgba(255,255,255,0.04)' },
              ticks: { color: '#545C72', font: { size: 11 }, callback: v => v + ' kg' },
              title: { display: true, text: 'Weight (kg)', color: '#8B93AB', font: { size: 11 } },
            },
          },
        },
      });
    } catch (err) {
      console.error('loadOverload:', err);
    }
  }

  // ── Save progress entry ─────────────────────────────────────────────────────
  async function handleSaveProgress() {
    try {
      await saveProgress(logWeight, currentMetrics.bmi ?? 0, logCal);
      setSaveMsg(true);
      setTimeout(() => setSaveMsg(false), 3000);
    } catch (e) {
      console.error('saveProgress:', e);
    }
  }

  const MG_TABS = ['chest','back','legs','shoulders','arms','core'];

  return (
    <>
      <div className="page-title">Progress Tracker</div>
      <div className="page-sub">Your fitness journey visualized with historical data</div>

      {/* ── Tab Bar ── */}
      <div className="tabs">
        {[
          { id: 'weight',   label: '⚖️ Weight'   },
          { id: 'bf',       label: '💧 Body Fat'  },
          { id: 'calories', label: '🔥 Calories'  },
          { id: 'workouts', label: '🏋️ Workouts'  },
          { id: 'overload', label: '💪 Overload'  },
        ].map(({ id, label }) => (
          <button
            key={id}
            className={`tab${activeTab === id ? ' active' : ''}`}
            onClick={() => handleTabSwitch(id)}
          >{label}</button>
        ))}
      </div>

      {/* ── Main Progress Chart (hidden on overload tab) ── */}
      {activeTab !== 'overload' && (
        <div className="card" style={{ marginBottom: '0.85rem' }}>
          <div className="card-title">{chartStats.label}</div>
          <div className="chart-area">
            <canvas ref={progressChartRef} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text2)', marginTop: '0.6rem' }}>
            <span>Min: {chartStats.min}</span>
            <span>Avg: {chartStats.avg}</span>
            <span>Max: {chartStats.max}</span>
          </div>
        </div>
      )}

      {/* ── Overload Section ── */}
      {activeTab === 'overload' && (
        <div className="card" style={{ marginBottom: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div className="card-title" style={{ margin: 0 }}>💪 Progressive Overload Tracker</div>
            <span style={{ fontSize: '0.72rem', color: 'var(--text2)' }}>Max weight lifted per exercise</span>
          </div>
          <div className="tabs" style={{ marginBottom: '0.85rem', flexWrap: 'wrap' }}>
            {MG_TABS.map(mg => (
              <button
                key={mg}
                className={`tab${activeMg === mg ? ' active' : ''}`}
                onClick={() => loadOverload(mg)}
                style={{ textTransform: 'capitalize' }}
              >{mg}</button>
            ))}
          </div>
          <div style={{ position: 'relative', height: '256px' }}>
            {overloadEmpty ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text3)', fontSize: '0.85rem' }}>
                No overload data yet for this muscle group.<br />
                Go to <strong style={{ color: 'var(--text2)' }}>Workout</strong>, tick exercises and enter the weight used,
                then click <strong style={{ color: 'var(--accent)' }}>Log Day</strong> to start tracking!
              </div>
            ) : (
              <canvas ref={overloadChartRef} />
            )}
          </div>
        </div>
      )}

      {/* ── Summary + Log Entry (hidden on overload tab) ── */}
      {activeTab !== 'overload' && (
        <div className="two-col">
          {/* Progress Summary */}
          <div className="card">
            <div className="card-title">Progress Summary</div>
            {[
              { label: 'Starting Weight', val: '74.5 kg',   style: {} },
              { label: 'Current Weight',  val: '72.0 kg',   style: { color: 'var(--accent)' } },
              { label: 'Total Lost',      val: '▼ 2.5 kg',  style: { color: 'var(--green)'  } },
              { label: 'Starting Body Fat', val: '21.2%',   style: {} },
              { label: 'Workouts Logged', val: '23 sessions', style: {} },
            ].map(({ label, val, style }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.55rem 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--text2)' }}>{label}</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 500, ...style }}>{val}</span>
              </div>
            ))}
          </div>

          {/* Log Entry */}
          <div className="card">
            <div className="card-title">Log Today's Measurements</div>
            <div className="form-grid">
              <div className="form-group">
                <label>Weight (kg)</label>
                <input type="number" value={logWeight} step="0.1"
                  onChange={e => setLogWeight(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Body Fat %</label>
                <input type="number" value={logBf} step="0.1"
                  onChange={e => setLogBf(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Calories eaten</label>
                <input type="number" value={logCal}
                  onChange={e => setLogCal(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Water (litres)</label>
                <input type="number" value={logWater} step="0.1"
                  onChange={e => setLogWater(e.target.value)} />
              </div>
            </div>
            <div style={{ marginTop: '0.85rem' }}>
              <button className="btn btn-primary btn-sm" onClick={handleSaveProgress}>💾 Save Entry</button>
            </div>
            {saveMsg && (
              <div className="alert alert-success" style={{ marginTop: '0.6rem' }}>✓ Entry saved successfully!</div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
