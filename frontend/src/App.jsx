import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import DrugSearch from './components/DrugSearch';
import SignalDrawer from './components/SignalDrawer';
import { Loading } from './components/ui';
import { fetchHealth } from './api/client';

const PAGES = [
  { id: 'overview', label: 'Home', view: lazy(() => import('./pages/Overview')) },
  { id: 'conditions', label: 'Diseases', view: lazy(() => import('./pages/Conditions')) },
  { id: 'drugs', label: 'Drugs', view: lazy(() => import('./pages/DrugExplorer')) },
  { id: 'signals', label: 'Side effects', view: lazy(() => import('./pages/SignalExplorer')) },
  { id: 'combinations', label: 'Drug pairs', view: lazy(() => import('./pages/DrugCombinations')) },
  { id: 'trends', label: 'Over time', view: lazy(() => import('./pages/TemporalAnalytics')) },
  { id: 'quality', label: 'How it works', view: lazy(() => import('./pages/DataQuality')) },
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
  const [expert, setExpertMode] = useState(() => { try { return localStorage.getItem('pharmasafe-expert') === '1'; } catch { return false; } });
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
  // Counting rules can only be changed with expert details on, so turning them off restores the default
  const setExpert = useCallback((on) => {
    setExpertMode(on);
    if (!on) setRolePolicy('primary');
    try { localStorage.setItem('pharmasafe-expert', on ? '1' : '0'); } catch { /* not remembered */ }
  }, []);
  const openEffect = useCallback((name) => navigate('signals', name), [navigate]);
  const openCondition = useCallback((id) => navigate('conditions', id), [navigate]);
  const openDrug = useCallback((drug) => { setPair(null); navigate('drugs', drug); }, [navigate]);

  // The evidence must use the same counting rule as the list it was opened from
  const openSignal = useCallback((signal, policy = 'primary') => setPair({ ...signal, policy }), []);

  const View = PAGES.find((p) => p.id === route.page).view;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 bg-surface border-b border-line">
        <div className="wrap flex flex-wrap items-center gap-x-6 lg:h-16">
          <a href="#/overview" className="flex items-center gap-2.5 h-14 lg:h-auto text-lg font-bold tracking-tight rounded">
            <svg viewBox="0 0 28 28" className="w-7 h-7" aria-hidden="true">
              <rect width="28" height="28" rx="8" className="fill-series" />
              <path d="M9 14h10" className="stroke-white" strokeWidth="2.5" /><circle cx="8.5" cy="14" r="3" className="fill-series stroke-white" strokeWidth="2" /><circle cx="19.5" cy="14" r="4" className="fill-white" />
            </svg>
            PharmaSafe
          </a>
          <nav aria-label="Main" className="order-last lg:order-none w-full lg:w-auto lg:flex-1 flex gap-5 lg:gap-6 overflow-x-auto [scrollbar-width:none] lg:self-stretch">
            {PAGES.map(({ id, label }) => (
              <a key={id} href={`#/${id}`} aria-current={route.page === id ? 'page' : undefined}
                className={`flex items-center h-11 lg:h-full border-b-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-inset ${route.page === id ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {route.page !== 'overview' && <DrugSearch className="hidden md:block w-64 xl:w-72" onSelect={openDrug} onEffect={openEffect} onCondition={openCondition} />}
            <button className="btn px-2.5 border-transparent" onClick={() => setDarkMode((d) => !d)} aria-label={darkMode ? 'Use light theme' : 'Use dark theme'}>
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>
      {online === false && <p role="status" className="bg-flag-soft text-flag text-sm text-center px-4 py-2">Not connected to the PharmaSafe API. Pages may not load until it is running.</p>}

      <main className="flex-1 min-w-0">
        <Suspense fallback={<Loading />}>
          <View rolePolicy={rolePolicy} onRolePolicy={setRolePolicy} expert={expert} onExpert={setExpert} darkMode={darkMode} param={route.param} navigate={navigate} onOpenSignal={openSignal} />
        </Suspense>
      </main>
      <footer className="border-t border-line">
        <p className="wrap py-6 text-sm text-muted">These are reports people chose to send to the FDA. They do not prove a drug caused a problem. This is not medical advice: ask a doctor or pharmacist before changing any medicine.</p>
      </footer>

      {pair && <SignalDrawer pair={pair} rolePolicy={pair.policy} onClose={() => setPair(null)} onOpenDrug={openDrug} />}
    </div>
  );
}
