import React from 'react';
import { hasWeakBackground, num, timesExpected } from '../lib';

const LEVELS = [[50, 4, 'Far more than usual'], [10, 3, 'Much more than usual'], [1.5, 2, 'More than usual'], [0.67, 1, 'About usual'], [0, 0, 'Less than usual']];
const levelOf = (v) => LEVELS.find(([from]) => v >= from) || LEVELS[4];

/** "41 times". Very large values are not precise, so they are only given as "over 1,000 times". */
export const timesUsual = (v) => (v == null ? '—' : v > 1000 ? 'over 1,000 times' : `${num(v, v < 10 ? 1 : 0)} times`);

/** Four rising bars, like a phone signal. */
export const Bars = ({ value }) => (
  <span className="inline-flex items-end gap-[3px] h-6 shrink-0" aria-hidden="true">
    {[1, 2, 3, 4].map((i) => <span key={i} className={`w-1.5 rounded-sm ${i <= levelOf(value)[1] ? 'bg-series' : 'bg-line'}`} style={{ height: `${i * 25}%` }} />)}
  </span>
);

/** The bars beside the same thing in words. */
export function Compare({ signal }) {
  if (hasWeakBackground(signal)) return <span className="text-muted">Too few to compare</span>;
  const v = timesExpected(signal);
  const [, , words] = levelOf(v);
  return (
    <span className="inline-flex items-center gap-3">
      <Bars value={v} />
      <span>
        <b className="block font-semibold leading-tight sm:text-base">{words}</b>
        <span className="block text-muted text-xs sm:text-sm">{timesUsual(v)} as often</span>
      </span>
    </span>
  );
}

const MOST_DOTS = 200;

/** Counts as dots: the usual number of reports beside the number received. */
export function DotFigure({ signal, name, onHero = false }) {
  const v = timesExpected(signal);
  if (v == null) return null;
  const usual = v < 10 ? 10 : 1;
  const got = Math.round(v * usual);
  const quiet = onHero ? 'text-hero-muted' : 'text-muted';
  const Row = ({ label, count, dot }) => (
    <span className="grid grid-cols-[6.5rem_1fr] gap-3 items-start">
      <span className={`text-sm leading-tight break-words ${quiet}`}>{label}</span>
      <span className="flex flex-wrap gap-1.5 pt-0.5" aria-hidden="true">
        {Array.from({ length: Math.min(MOST_DOTS, count) }, (_, i) => <span key={i} className={`w-3 h-3 rounded-full ${dot}`} />)}
      </span>
    </span>
  );
  return (
    <span className="block space-y-3">
      <Row label="Usual" count={usual} dot={onHero ? 'border-2 border-hero-muted' : 'border-2 border-muted'} />
      <Row label={name} count={got} dot={onHero ? 'bg-hero-ink' : 'bg-series'} />
      <span className={`block text-sm ${quiet}`}>
        For every {usual === 1 ? '1 report' : `${usual} reports`} you would usually see, there {got === 1 ? 'was' : 'were'} {v > 1000 ? 'more than 1,000' : num(got)}.{got > MOST_DOTS && ` Only ${MOST_DOTS} dots are drawn.`}
      </span>
    </span>
  );
}
