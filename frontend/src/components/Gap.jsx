import React from 'react';
import { expected, num } from '../lib';

const FLOOR = 0.1; // expected counts below this sit at the left edge

/** Upper end of a shared log scale: the next power of ten above the largest value. */
export const scaleMax = (items) => 10 ** Math.max(1, Math.ceil(Math.log10(Math.max(1, ...items.map((s) => Math.max(s.observed_cases, s.expected_cases))))));
const position = (v, max) => (100 * Math.log10(Math.min(max, Math.max(FLOOR, v || FLOOR)) / FLOOR)) / Math.log10(max / FLOOR);

/**
 * The picture used across the app: a hollow dot where the count should be, a solid dot where it is.
 * On a log scale, the longer the line between them, the more the pair stands out.
 */
export function Gap({ signal: s, max, large = false, onHero = false }) {
  const from = position(s.expected_cases, max);
  const to = position(s.observed_cases, max);
  const dot = large ? 'w-5 h-5 -ml-2.5 -mt-2.5' : 'w-3 h-3 -ml-1.5 -mt-1.5';
  return (
    <span className={`relative block ${large ? 'h-8 mx-2.5' : 'h-5 mx-1.5'}`} role="img" aria-label={`${expected(s.expected_cases)} expected, ${num(s.observed_cases)} reported`}
      title={`${expected(s.expected_cases)} expected, ${num(s.observed_cases)} reported`}>
      <span className={`absolute inset-x-0 top-1/2 h-px ${onHero ? 'bg-hero-line' : 'bg-line'}`} />
      <span className={`grow-x absolute top-1/2 rounded-full ${large ? 'h-1.5 -mt-[3px]' : 'h-1 -mt-0.5'} ${onHero ? 'bg-hero-muted/50' : 'bg-series/35'}`}
        style={{ left: `${Math.min(from, to)}%`, width: `${Math.abs(to - from)}%` }} />
      <span className={`absolute top-1/2 rounded-full border-2 ${dot} ${onHero ? 'bg-hero border-hero-muted' : 'bg-surface border-muted'}`} style={{ left: `${from}%` }} />
      <span className={`absolute top-1/2 rounded-full ${dot} ${onHero ? 'bg-hero-ink' : 'bg-series'}`} style={{ left: `${to}%` }} />
    </span>
  );
}

export function GapAxis({ max }) {
  const ticks = [];
  for (let v = 1; v <= max; v *= 10) ticks.push(v);
  return (
    <span className="relative block h-4 mx-1.5 font-normal" aria-hidden="true">
      {ticks.map((v) => <span key={v} className="absolute -translate-x-1/2" style={{ left: `${position(v, max)}%` }}>{v >= 1000 ? `${v / 1000}k` : v}</span>)}
    </span>
  );
}

export const GapLegend = () => (
  <span className="inline-flex items-center gap-4 text-xs text-muted">
    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full border-2 border-muted" /> Expected</span>
    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-series" /> Reported</span>
  </span>
);
