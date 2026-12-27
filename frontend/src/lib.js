import { useCallback, useEffect, useState } from 'react';

// Fewer cases than this without the drug makes ROR/PRR unstable, so such pairs are labelled
export const MIN_BACKGROUND = 10;

export const POLICIES = {
  primary: 'Primary suspect',
  all_suspect: 'All suspect',
  all_reported: 'All reported',
};

export const OUTCOME_NAMES = {
  DE: 'Death', LT: 'Life-threatening', HO: 'Hospitalization', DS: 'Disability',
  CA: 'Congenital anomaly', RI: 'Required intervention', OT: 'Other serious',
};

export const isFlagged = (s) => s.screening_status === 'POTENTIAL_SIGNAL';
export const hasWeakBackground = (s) => (s.background_cases ?? s.c) < MIN_BACKGROUND;

export const num = (v, digits = 0) =>
  v == null ? '—' : v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

// Large ratios carry little usable precision, so they are rounded; exact values stay in exports and tooltips
export const ratio = (v) => {
  if (v == null) return '—';
  if (v >= 1e9) return '>1B';
  if (v >= 1e6) return `${Number((v / 1e6).toPrecision(2))}M`;
  if (v >= 1000) return `${Number((v / 1000).toPrecision(2))}k`;
  return num(v, v >= 100 ? 0 : 2);
};

export const expected = (v) => (v == null ? '—' : v < 0.1 ? '<0.1' : num(v, 1));

export const quarterRange = (q) => (!q?.length ? '' : q.length === 1 ? q[0] : `${q[0]} to ${q[q.length - 1]}`);

export function errorText(err) {
  if (err?.response?.status === 503) return 'The API is running but has no results yet. Run the pipeline first.';
  if (!err?.response || err.response.status >= 500) return 'Cannot reach the PharmaSafe API. Start it on port 8000, then retry.';
  return err.response.data?.detail?.toString() || err.message;
}

/** Runs an async function when deps change. Ignores stale responses and keeps the last data while reloading. */
export function useAsync(fn, deps, delay = 0) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    const timer = setTimeout(() => {
      Promise.resolve(fn())
        .then((data) => live && setState({ data, loading: false, error: null }))
        .catch((error) => live && setState({ data: null, loading: false, error }));
    }, delay);
    return () => { live = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: useCallback(() => setTick((t) => t + 1), []) };
}

export function download(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  link.click();
  URL.revokeObjectURL(url);
}
