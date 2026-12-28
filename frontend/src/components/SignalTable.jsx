import React from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { Compare } from './Compare';
import { Gap, GapAxis, GapLegend, scaleMax } from './Gap';
import { Badge, StatusBadges } from './ui';
import { expected, num, ratio, reportingCaution, term } from '../lib';
import { drugInfo, effectName, plainEffect } from '../plain';

/** Everyday name first, with the medical one beside it when they differ. */
export const effectLabel = (s) => ({ title: effectName(s.reaction_term), medical: plainEffect(s.reaction_term) && term(s.reaction_term) });
const drugNote = (name) => (drugInfo(name) ? `${term(name)} (${drugInfo(name).brands})` : term(name));
const effectAndDrug = (s) => ({ ...effectLabel(s), sub: `with ${drugNote(s.drug_name)}` });
export const drugLabel = (s) => ({ title: term(s.drug_name), sub: drugInfo(s.drug_name) && `${drugInfo(s.drug_name).brands}, for ${drugInfo(s.drug_name).use}` });

/** One row per pair in plain words. `expert` adds the medical terms, the exact counts and the statistics. `extra` adds an expert column. */
export default function SignalTable({ items, onSelect, label = effectAndDrug, heading = 'Side effect', expert = false, extra }) {
  const max = scaleMax(items);
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th className="w-1/2">{heading}</th>
            <th>Compared with usual</th>
            <th className="num hidden sm:table-cell">Reports</th>
            {expert && (
              <>
                <th className="num">Expected</th>
                <th className="min-w-[14rem]"><span className="sr-only">Expected and reported cases, log scale</span><span className="block mb-2 font-normal"><GapLegend /></span><GapAxis max={max} /></th>
                {extra && <th className="num" title={extra.title}>{extra.head}</th>}
                <th className="num" title="Reporting odds ratio">ROR</th><th className="num">95% interval</th><th className="num" title="Proportional reporting ratio">PRR</th><th>Status</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {items.map((s) => {
            const { title, medical, sub } = label(s);
            const caution = reportingCaution(s);
            return (
              <tr key={`${s.drug_1 || ''}|${s.drug_2 || s.drug_name}|${s.reaction_term}`} onClick={onSelect && (() => onSelect(s))} className={onSelect ? 'group cursor-pointer transition-colors hover:bg-sunken/60' : ''}>
                <td className="[overflow-wrap:anywhere]">
                  {onSelect
                    ? <button type="button" onClick={(e) => { e.stopPropagation(); onSelect(s); }} className="text-left text-base leading-snug font-semibold rounded group-hover:text-accent">{title}</button>
                    : <span className="text-base leading-snug font-semibold">{title}</span>}
                  {sub && <span className="block text-muted mt-0.5">{sub}</span>}
                  {expert && medical && <span className="block text-muted mt-0.5">Medical term: {medical}</span>}
                  {s.treated_illness && <span className="block mt-1.5"><Badge title="Many reports give this as the reason for taking the drug">May be why people take it</Badge></span>}
                  {caution && <span className="block mt-1.5"><Badge kind="warn" icon={AlertTriangle} title={`${s.drug_1 ? 'For one of these drugs on its own: ' : ''}${caution.facts}`}>{caution.tag}</Badge></span>}
                  {s.label_id && <span className="block mt-1.5"><Badge kind="good" icon={Check} title="The drug's official leaflet names this problem">Named on the official leaflet</Badge></span>}
                  <span className="block sm:hidden text-muted mt-0.5">{num(s.observed_cases)} reports</span>
                </td>
                <td><Compare signal={s} /></td>
                <td className="num hidden sm:table-cell">{num(s.observed_cases)}</td>
                {expert && (
                  <>
                    <td className="num text-muted">{expected(s.expected_cases)}</td>
                    <td><Gap signal={s} max={max} /></td>
                    {extra && <td className="num text-muted">{extra.cell(s)}</td>}
                    <td className="num" title={num(s.ROR, 2)}>{ratio(s.ROR)}</td>
                    <td className="num text-muted">{ratio(s.ROR_CI_lower)} to {ratio(s.ROR_CI_upper)}</td>
                    <td className="num text-muted" title={num(s.PRR, 2)}>{ratio(s.PRR)}</td>
                    <td>{s.screening_status && <StatusBadges signal={s} />}</td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
