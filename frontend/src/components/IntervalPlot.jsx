import React from 'react';
import { num, ratio } from '../lib';

/** ROR and PRR with 95% intervals on one log axis whose ends are whole powers of ten. */
export default function IntervalPlot({ signal: s }) {
  const rows = [
    ['ROR', s.ROR, s.ROR_CI_lower, s.ROR_CI_upper],
    ['PRR', s.PRR, s.PRR_CI_lower, s.PRR_CI_upper],
  ].filter((r) => r.slice(1).every((v) => v > 0));
  if (!rows.length) return null;
  const lo = Math.floor(Math.log10(Math.min(0.9, ...rows.map((r) => r[2]))));
  const hi = Math.ceil(Math.log10(Math.max(10, ...rows.map((r) => r[3]))));
  const x = (v) => (100 * (Math.log10(v) - lo)) / (hi - lo);
  const step = Math.ceil((hi - lo) / 5);
  const ticks = [];
  for (let p = lo; p <= hi; p += 1) if (p % step === 0) ticks.push(p);
  const tickLabel = (p) => (p >= 6 ? `${num(10 ** (p - 6))}M` : p >= 3 ? `${num(10 ** (p - 3))}k` : `${10 ** p}`);

  return (
    <div className="grid grid-cols-[2.5rem_1fr_auto] gap-x-4 text-sm">
      {rows.map(([name, v, low, high]) => (
        <React.Fragment key={name}>
          <span className="py-2 text-muted">{name}</span>
          <span className="relative block" title={`${name} ${num(v, 2)}, 95% interval ${num(low, 2)} to ${num(high, 2)}`}>
            <span className="absolute inset-y-0 border-l border-dashed border-muted" style={{ left: `${x(1)}%` }} />
            <span className="absolute top-1/2 h-0.5 -mt-px bg-series" style={{ left: `${x(low)}%`, width: `${x(high) - x(low)}%` }} />
            <span className="absolute top-1/2 w-2.5 h-2.5 -mt-[5px] -ml-[5px] rounded-full bg-series ring-2 ring-surface" style={{ left: `${x(v)}%` }} />
          </span>
          <span className="py-2 text-right tabular-nums"><b className="font-semibold">{ratio(v)}</b> <span className="text-muted">({ratio(low)} to {ratio(high)})</span></span>
        </React.Fragment>
      ))}
      <span />
      <span className="relative h-6 border-t border-line text-xs text-muted">
        {ticks.map((p) => <span key={p} className="absolute top-1 -translate-x-1/2 tabular-nums" style={{ left: `${x(10 ** p)}%` }}>{tickLabel(p)}</span>)}
      </span>
      <span />
    </div>
  );
}
