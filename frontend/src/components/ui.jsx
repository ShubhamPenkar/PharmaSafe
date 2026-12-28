import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, Minus } from 'lucide-react';
import { hasWeakBackground, isFlagged, num, errorText, MIN_BACKGROUND } from '../lib';

export function Page({ title, intro, actions, children }) {
  return (
    <div className="wrap py-8 lg:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {intro && <p className="mt-2 text-muted">{intro}</p>}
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
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            {note && <p className="text-sm text-muted mt-0.5">{note}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={flush ? '' : `px-5 pb-5 ${title ? '' : 'pt-5'}`}>{children}</div>
    </section>
  );
}

/** Figures in one plain row, without a box around each. */
export const Stats = ({ items }) => (
  <dl className="grid grid-cols-2 lg:flex lg:flex-wrap gap-x-12 gap-y-5">
    {items.map(({ label, value, note }) => (
      <div key={label} className="min-w-0">
        <dt className="text-sm text-muted">{label}</dt>
        <dd className="mt-0.5 text-2xl font-semibold tracking-tight">{typeof value === 'number' ? num(value) : value ?? '—'}</dd>
        {note && <dd className="text-sm text-muted">{note}</dd>}
      </div>
    ))}
  </dl>
);

export const Segmented = ({ label, options, value, onChange }) => (
  <div role="group" aria-label={label} className="inline-flex p-1 rounded-lg bg-sunken">
    {options.map(([id, text]) => (
      <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
        className={`px-3 h-8 rounded-md text-sm font-medium transition-colors ${value === id ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>{text}</button>
    ))}
  </div>
);

const NOTICE = {
  info: ['bg-accent-soft text-ink', Info, 'text-accent'],
  warn: ['bg-warn-soft text-ink', AlertTriangle, 'text-warn'],
};
export function Notice({ kind = 'info', children }) {
  const [box, Icon, tint] = NOTICE[kind];
  return (
    <div className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm ${box}`}>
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

export const Toggle = ({ checked, onChange, children }) => (
  <label className="flex items-center gap-2 text-sm cursor-pointer">
    <input type="checkbox" className="w-4 h-4 accent-[rgb(var(--accent))]" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {children}
  </label>
);

export function StatusBadges({ signal }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {isFlagged(signal) ? <Badge kind="flag" icon={AlertTriangle}>Signal</Badge> : <Badge icon={Minus}>Not a signal</Badge>}
      {hasWeakBackground(signal) && (
        <Badge kind="warn" title={`Fewer than ${MIN_BACKGROUND} cases report this reaction without the drug, so the ratio is unstable`}>Unreliable comparison</Badge>
      )}
    </span>
  );
}

export const PassBadge = ({ passed }) =>
  passed ? <Badge kind="good" icon={CheckCircle2}>Passed</Badge> : <Badge kind="flag" icon={AlertTriangle}>Failed</Badge>;

/** Bars with every value printed, so the chart is also its own table. */
export function BarList({ items, onSelect }) {
  if (!items?.length) return <Empty>No data reported.</Empty>;
  const max = Math.max(...items.map((i) => i.value));
  const Row = onSelect ? 'button' : 'div';
  return (
    <ul className="space-y-1">
      {items.map((i) => (
        <li key={i.label}>
          <Row {...(onSelect ? { type: 'button', onClick: () => onSelect(i) } : {})}
            className={`group block w-full text-left text-sm px-2 py-1.5 -mx-2 box-content rounded-lg ${onSelect ? 'transition-colors hover:bg-sunken/60' : ''}`}>
            <span className="flex justify-between gap-3 mb-1.5">
              <span className={`truncate ${onSelect ? 'font-medium group-hover:text-accent' : ''}`} title={i.text || i.label}>{i.text || i.label}</span>
              <span className="tabular-nums text-muted">{i.shown ?? num(i.value)}</span>
            </span>
            <span className="block h-1.5 rounded-full bg-sunken overflow-hidden"><span className="grow-x block h-full rounded-full bg-series" style={{ width: `${Math.max(0.5, (100 * i.value) / max)}%` }} /></span>
          </Row>
        </li>
      ))}
    </ul>
  );
}

/** Each item as a share of the total. */
export const shares = (items) => {
  const total = items.reduce((n, i) => n + i.value, 0);
  return items.map((i) => ({ ...i, shown: total ? `${num((100 * i.value) / total)}%` : '—' }));
};
