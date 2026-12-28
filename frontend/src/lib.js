import { useCallback, useEffect, useState } from 'react';

// Fewer cases than this without the drug makes ROR/PRR unstable, so such pairs are labelled
export const MIN_BACKGROUND = 10;

export const POLICIES = {
  primary: 'Main suspect',
  all_suspect: 'Any suspect',
  all_reported: 'Any mention',
};

export const OUTCOME_NAMES = {
  DE: 'Death', LT: 'Life-threatening', HO: 'Hospitalization', DS: 'Disability',
  CA: 'Congenital anomaly', RI: 'Required intervention', OT: 'Other serious',
};

export const LIMITS = [
  'Whether the drug caused the problem.',
  'How common a problem is, because nobody records how many people took the drug and were fine.',
  'Whether news coverage led to more reports.',
  'Whether the problem was really the illness being treated.',
];

export const isFlagged = (s) => s.screening_status === 'POTENTIAL_SIGNAL';
export const hasWeakBackground = (s) => (s.background_cases ?? s.c) < MIN_BACKGROUND;

const MONTHS = ['January', 'April', 'July', 'October', 'March', 'June', 'September', 'December'];
/** Two quarters as months: "July to December 2025" */
const months = (start, end) => {
  const [y1, q1] = start.split('Q'); const [y2, q2] = end.split('Q');
  return `${MONTHS[q1 - 1]}${y1 === y2 ? '' : ` ${y1}`} to ${MONTHS[+q2 + 3]} ${y2}`;
};
const percent = (share) => `${Math.round(share * 100)}%`;
/** Why a pair's report count may be raised by something other than the drug, or null: a short tag and full sentences. */
export function reportingCaution(s) {
  const p = s.reporting_pattern;
  if (!p) return null;
  const facts = [
    p.burst && `${percent(p.burst.share)} of these reports were sent or last updated in just six months, ${months(p.burst.start, p.burst.end)}.`,
    p.lawyer_share && `${percent(p.lawyer_share)} came from lawyers. Across all reports it is under 1%.`,
  ].filter(Boolean);
  return { tag: p.burst ? (p.lawyer_share ? 'Sudden burst, many from lawyers' : 'Sudden burst of reports') : 'Many reports from lawyers', facts: facts.join(' ') };
}

export const labelUrl = (id) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${id}`;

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

export const expected = (v) => (v == null ? '—' : v < 0.1 ? '<0.1' : num(v, v < 100 ? 1 : 0));

export const quarterName = (q) => q?.replace(/^(\d{4})Q(\d)$/, 'Q$2 $1');
export const quarterRange = (q) => (!q?.length ? '' : q.length === 1 ? quarterName(q[0]) : `${quarterName(q[0])} to ${quarterName(q[q.length - 1])}`);

/** How many times more cases than expected. */
export const timesExpected = (s) => (s.expected_cases > 0 ? s.observed_cases / s.expected_cases : null);
export const times = (v) => (v == null ? '—' : v >= 10 && v < 1000 ? `${num(v)}×` : v < 10 ? `${num(v, 1)}×` : `${ratio(v)}×`);

const KEEP = 'AIDS ALT AST BK CNS COVID CSF DNA DRESS ECG EEG GVHD HDL HIV HLA II III INR IV IVTH JC LDL MALT MB MRI PSA QRS QT RNA SARS SJS ST VI VII VIII IX XI XII XIII'.split(' ');
const SPECIAL = { IGA: 'IgA', IGE: 'IgE', IGG: 'IgG', IGM: 'IgM', PH: 'pH', COV: 'CoV', TC: 'Tc', '99M': '99m' };
const NAMES = 'BARR BARRE BUDD CHIARI EPSTEIN GUILLAIN HODGKIN JAKOB CREUTZFELDT JOHNSON KORSAKOFF LANGERHANS LEWY LYME NILE STEVENS WILLEBRAND ZIKA'.split(' ');
const capital = (w) => w.charAt(0) + w.slice(1).toLowerCase();

/** FDA terms arrive in capitals, which are slow to read. Sentence case, keeping abbreviations and people's names. */
export function term(text) {
  if (!text) return '';
  const out = text.replace(/\b(TO|OF|WITH|IN|AS) A (?=[A-Z])/g, '$1 a ').replace(/[A-Z0-9']+/g, (w) => {
    if (SPECIAL[w]) return SPECIAL[w];
    if (KEEP.includes(w) || /\d/.test(w) || w.length === 1) return w;
    return /'S?$/.test(w) || NAMES.includes(w) ? capital(w) : w.toLowerCase();
  });
  return /^[a-z]+(?![A-Za-z])/.test(out) ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}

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
