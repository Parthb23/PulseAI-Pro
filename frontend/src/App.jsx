import { useState } from 'react';
import { MetricsProvider } from './hooks/useMetrics';
import MetricsPage   from './pages/MetricsPage';
import WorkoutPage   from './pages/WorkoutPage';
import NutritionPage from './pages/NutritionPage';
import ProgressPage  from './pages/ProgressPage';
import CoachPage     from './pages/CoachPage';

const NAV_ITEMS = [
  { id: 'metrics',   label: '📊 Metrics'   },
  { id: 'workout',   label: '🏋️ Workout'   },
  { id: 'nutrition', label: '🥗 Nutrition'  },
  { id: 'progress',  label: '📈 Progress'   },
  { id: 'coach',     label: '🤖 AI Coach'   },
];

function App() {
  const [activePage, setActivePage] = useState('metrics');

  function renderPage() {
    switch (activePage) {
      case 'metrics':   return <MetricsPage />;
      case 'workout':   return <WorkoutPage />;
      case 'nutrition': return <NutritionPage />;
      case 'progress':  return <ProgressPage />;
      case 'coach':     return <CoachPage />;
      default:          return <MetricsPage />;
    }
  }

  return (
    <MetricsProvider>
      <div className="app">
        {/* ── Header ── */}
        <header className="header">
          <div className="logo">PULSE<span>AI</span></div>
          <nav className="nav">
            {NAV_ITEMS.map(({ id, label }) => (
              <button
                key={id}
                className={`nav-btn${activePage === id ? ' active' : ''}`}
                onClick={() => setActivePage(id)}
              >
                {label}
              </button>
            ))}
          </nav>
        </header>

        {/* ── Active Page ── */}
        {/* key prop forces remount+animation on page change */}
        <main key={activePage} className="page">
          {renderPage()}
        </main>
      </div>
    </MetricsProvider>
  );
}

export default App;
