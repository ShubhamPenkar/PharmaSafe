import React from 'react';
import { StatusBadges } from './ui';
import { expected, num, ratio } from '../lib';

export default function SignalTable({ items, onSelect, showDrug = true }) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            {showDrug && <th>Drug</th>}
            <th>Reaction</th>
            <th className="num">Cases</th>
            <th className="num" title="Cases expected if the drug and reaction were reported independently">Expected</th>
            <th className="num" title="Reporting odds ratio">ROR</th>
            <th className="num">95% interval</th>
            <th className="num" title="Proportional reporting ratio">PRR</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((s) => (
            <tr key={`${s.drug_name}|${s.reaction_term}`} onClick={() => onSelect(s)} className="cursor-pointer hover:bg-sunken">
              {showDrug && <td className="font-medium">{s.drug_name}</td>}
              <td>
                <button type="button" onClick={(e) => { e.stopPropagation(); onSelect(s); }} className="text-left text-accent hover:underline">{s.reaction_term}</button>
              </td>
              <td className="num font-medium">{num(s.observed_cases)}</td>
              <td className="num text-muted">{expected(s.expected_cases)}</td>
              <td className="num font-medium" title={num(s.ROR, 2)}>{ratio(s.ROR)}</td>
              <td className="num text-muted">{ratio(s.ROR_CI_lower)} to {ratio(s.ROR_CI_upper)}</td>
              <td className="num text-muted" title={num(s.PRR, 2)}>{ratio(s.PRR)}</td>
              <td><StatusBadges signal={s} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
