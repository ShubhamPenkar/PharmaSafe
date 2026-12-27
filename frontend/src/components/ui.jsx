import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, Minus } from 'lucide-react';
import { hasWeakBackground, isFlagged, num, errorText, MIN_BACKGROUND } from '../lib';

export function Page({ title, intro, actions, children }) {
  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {intro && <p className="mt-1 text-sm text-muted">{intro}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function Card({ title, note, actions, flush = false, className = '', children }) {
  return (
    <section className={`card min-w-0 ${className}`}>
      {title && (
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 pb-3">
          <div>
            <h2 className="text-base font-semibold">{title}</h2>
            {note && <p className="text-sm text-muted mt-0.5">{note}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={flush ? '' : `px-4 pb-4 ${title ? '' : 'pt-4'}`}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, note }) {
  return (
    <div className="px-4 py-3.5 bg-surface min-w-0">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tracking-tight">{typeof value === 'number' ? num(value) : value ?? '—'}</div>
      {note && <div className="mt-0.5 text-xs text-muted">{note}</div>}
    </div>
  );
}

export const StatRow = ({ children }) => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-line border border-line rounded-lg overflow-hidden">{children}</div>
);

const NOTICE = {
  info: ['bg-accent-soft text-ink', Info, 'text-accent'],
  warn: ['bg-warn-soft text-ink', AlertTriangle, 'text-warn'],
};
export function Notice({ kind = 'info', children }) {
  const [box, Icon, tint] = NOTICE[kind];
  return (
    <div className={`flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ${box}`}>
      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${tint}`} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function Loading({ label = 'Loading' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> {label}…
    </div>
  );
}

export const Empty = ({ children }) => <p className="py-12 px-4 text-center text-sm text-muted">{children}</p>;

export function LoadError({ error, onRetry }) {
  return (
    <div role="alert" className="py-10 px-4 text-center text-sm">
      <p className="text-flag">{errorText(error)}</p>
      {onRetry && <button className="btn mt-4" onClick={onRetry}>Retry</button>}
    </div>
  );
}

export function Badge({ kind = 'neutral', icon: Icon, title, children }) {
  const tone = { flag: 'bg-flag-soft text-flag', warn: 'bg-warn-soft text-warn', good: 'bg-good-soft text-good', neutral: 'bg-sunken text-muted' }[kind];
  return (
    <span title={title} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap ${tone}`}>
      {Icon && <Icon className="w-3 h-3" aria-hidden="true" />}{children}
    </span>
  );
}

export function StatusBadges({ signal }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {isFlagged(signal) ? <Badge kind="flag" icon={AlertTriangle}>Flagged</Badge> : <Badge icon={Minus}>Not flagged</Badge>}
      {hasWeakBackground(signal) && (
        <Badge kind="warn" title={`Fewer than ${MIN_BACKGROUND} cases report this reaction without the drug, so the ratio is unstable`}>Unstable ratio</Badge>
      )}
    </span>
  );
}

export const PassBadge = ({ passed }) =>
  passed ? <Badge kind="good" icon={CheckCircle2}>Passed</Badge> : <Badge kind="flag" icon={AlertTriangle}>Failed</Badge>;

/** Horizontal bars with every value printed, so the chart is also its own table. */
export function BarList({ items, onSelect }) {
  if (!items?.length) return <Empty>No data reported.</Empty>;
  const max = Math.max(...items.map((i) => i.value));
  const Row = onSelect ? 'button' : 'div';
  return (
    <ul className="space-y-1">
      {items.map((i) => (
        <li key={i.label}>
          <Row
            {...(onSelect ? { type: 'button', onClick: () => onSelect(i) } : {})}
            className={`w-full text-left grid grid-cols-[minmax(0,10rem)_1fr_auto] sm:grid-cols-[minmax(0,13rem)_1fr_auto] items-center gap-3 px-2 py-1 -mx-2 rounded text-sm ${onSelect ? 'hover:bg-sunken' : ''}`}
          >
            <span className="truncate" title={i.label}>{i.label}</span>
            <span className="h-3"><span className="block h-full rounded-r bg-series" style={{ width: `${Math.max(0.5, (100 * i.value) / max)}%` }} /></span>
            <span className="tabular-nums text-muted">{num(i.value)}</span>
          </Row>
        </li>
      ))}
    </ul>
  );
}
