import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Activity, ClipboardCheck, LayoutDashboard, Moon, Pill, Sun, TrendingUp, Layers } from 'lucide-react';
import SignalDrawer from './components/SignalDrawer';
import { Loading } from './components/ui';
import { fetchHealth } from './api/client';
import { POLICIES } from './lib';

const PAGES = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, view: lazy(() => import('./pages/Overview')) },
  { id: 'signals', label: 'Signals', icon: Activity, view: lazy(() => import('./pages/SignalExplorer')) },
  { id: 'drugs', label: 'Drugs', icon: Pill, view: lazy(() => import('./pages/DrugExplorer')) },
  { id: 'trends', label: 'Trends', icon: TrendingUp, view: lazy(() => import('./pages/TemporalAnalytics')) },
  { id: 'combinations', label: 'Combinations', icon: Layers, view: lazy(() => import('./pages/DrugCombinations')) },
  { id: 'quality', label: 'Data quality', icon: ClipboardCheck, view: lazy(() => import('./pages/DataQuality')) },
];

// "#/drugs/ATORVASTATIN" -> page and drug, so views can be bookmarked and the Back button works
function readHash() {
  const [id, ...rest] = window.location.hash.replace(/^#\/?/, '').split('/');
  let param = null;
  try { param = rest.length ? decodeURIComponent(rest.join('/')) : null; } catch { /* malformed link: ignore the drug */ }
  return { page: PAGES.some((p) => p.id === id) ? id : 'overview', param };
}

function initialTheme() {
  try {
    const saved = localStorage.getItem('pharmasafe-theme');
    if (saved) return saved === 'dark';
  } catch { /* storage unavailable: follow the system */ }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export default function App() {
  const [route, setRoute] = useState(readHash);
  const [rolePolicy, setRolePolicy] = useState('primary');
  const [darkMode, setDarkMode] = useState(initialTheme);
  const [online, setOnline] = useState(null);
  const [pair, setPair] = useState(null);

  useEffect(() => {
    const onHash = () => { setRoute(readHash()); setPair(null); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try { localStorage.setItem('pharmasafe-theme', darkMode ? 'dark' : 'light'); } catch { /* not remembered */ }
  }, [darkMode]);

  useEffect(() => {
    const check = () => fetchHealth().then((r) => setOnline(r.gold_available)).catch(() => setOnline(false));
    check();
    const timer = setInterval(check, 15000);
    return () => clearInterval(timer);
  }, []);

  const navigate = useCallback((page, param) => {
    window.location.hash = `/${page}${param ? `/${encodeURIComponent(param)}` : ''}`;
  }, []);
  const openDrug = useCallback((drug) => { setPair(null); navigate('drugs', drug); }, [navigate]);

  const View = PAGES.find((p) => p.id === route.page).view;

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 z-40 bg-surface border-b lg:border-b-0 lg:border-r border-line lg:h-screen flex flex-col">
        <div className="flex items-center justify-between px-4 pt-3 lg:pt-5 lg:pb-4">
          <a href="#/overview" className="text-lg font-semibold tracking-tight rounded">PharmaSafe</a>
          <button className="btn px-2 border-transparent" onClick={() => setDarkMode((d) => !d)} aria-label={darkMode ? 'Use light theme' : 'Use dark theme'}>
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
        <nav aria-label="Main" className="flex lg:flex-col gap-1 px-3 py-2 overflow-x-auto [scrollbar-width:none] lg:flex-1">
          {PAGES.map(({ id, label, icon: Icon }) => (
            <a key={id} href={`#/${id}`} aria-current={route.page === id ? 'page' : undefined}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap ${route.page === id ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink hover:bg-sunken'}`}>
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" /> {label}
            </a>
          ))}
        </nav>
        <div className="px-4 pb-3 lg:pb-5 flex lg:block items-center justify-between gap-4">
          <label className="block text-xs text-muted">
            <span className="hidden lg:block mb-1">Count a drug when it is</span>
            <select value={rolePolicy} onChange={(e) => setRolePolicy(e.target.value)} className="field px-2 w-full" aria-label="Which drug roles to count">
              {Object.entries(POLICIES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </label>
          <div role="status" className="lg:mt-4 flex items-center gap-2 text-xs text-muted whitespace-nowrap">
            <span className={`w-2 h-2 rounded-full ${online ? 'bg-good' : online === null ? 'bg-muted' : 'bg-flag'}`} />
            {online ? 'API connected' : online === null ? 'Connecting' : 'API unavailable'}
          </div>
        </div>
      </aside>

      <main className="min-w-0">
        <Suspense fallback={<Loading />}>
          <View rolePolicy={rolePolicy} darkMode={darkMode} param={route.param} navigate={navigate} onOpenSignal={setPair} />
        </Suspense>
        <footer className="px-4 sm:px-6 lg:px-8 pb-8 max-w-[1400px] mx-auto text-xs text-muted">
          Based on voluntary FDA adverse event reports. A flag is a prompt to investigate, not evidence that a drug caused a reaction. Not medical advice.
        </footer>
      </main>

      {pair && <SignalDrawer pair={pair} rolePolicy={rolePolicy} onClose={() => setPair(null)} onOpenDrug={openDrug} />}
    </div>
  );
}
