import React, { useState } from 'react';
import { X } from 'lucide-react';
import DrugSearch from '../components/DrugSearch';
import { Badge, Card, Empty, LoadError, Loading, Notice, Page, StatusBadges } from '../components/ui';
import { fetchCombinations } from '../api/client';
import { expected, num, ratio, useAsync } from '../lib';

export default function DrugCombinations() {
  const [drug, setDrug] = useState(null);
  const [reliable, setReliable] = useState(true);
  const { data, loading, error, reload } = useAsync(() => fetchCombinations(drug, 'POTENTIAL_SIGNAL', 100, !reliable), [drug, reliable]);
  // Null when the data was built before the pipeline counted short reports
  const mostlyLong = (s) => s.short_report_cases != null && s.short_report_cases * 2 < s.observed_cases;
  return (
    <Page
      title="Combinations" intro="Drugs reported in the same case, counting primary and secondary suspects."
      actions={drug ? <button className="btn" onClick={() => setDrug(null)}>{drug} <X className="w-4 h-4" aria-label="Clear drug" /></button> : <DrugSearch onSelect={setDrug} placeholder="Filter reactions by drug" />}
    >
      <Notice kind="warn">Two drugs in one report does not mean they interact. Many pairs are standard treatment given together, or the same patient reported several times.</Notice>
      {error ? <Card><LoadError error={error} onRetry={reload} /></Card> : !data ? <Card><Loading label="Loading combinations" /></Card> : (
        <div className={`space-y-6 ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
          <Card title={drug ? `Reactions reported with ${drug} and another drug` : 'Reactions reported with a drug pair'} note="Top 100 flagged, ranked by the lower limit of the ROR." flush
            actions={(
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-[rgb(var(--accent))]" checked={reliable} onChange={(e) => setReliable(e.target.checked)} /> Hide unreliable pairs
              </label>
            )}>
            <p className="px-4 pb-3 text-sm text-muted">
              Short reports list 5 drugs or fewer. A pair seen mostly in longer reports is unreliable: one patient with 20 drugs, reported again and again, creates hundreds of pairs.
            </p>
            {!data.signals.length ? <Empty>{reliable ? 'No reliable flagged reactions. Untick the box to see the rest.' : 'No flagged reactions for this combination.'}</Empty> : (
              <div className="overflow-auto max-h-[34rem]">
                <table className="data-table">
                  <thead><tr><th>Drug pair</th><th>Reaction</th><th className="num">Cases</th><th className="num">In short reports</th><th className="num">Expected</th><th className="num">ROR</th><th>Status</th></tr></thead>
                  <tbody>
                    {data.signals.map((s) => (
                      <tr key={`${s.drug_1}|${s.drug_2}|${s.reaction_term}`}>
                        <td className="font-medium">{s.drug_1} + {s.drug_2}</td><td>{s.reaction_term}</td>
                        <td className="num">{num(s.observed_cases)}</td><td className="num">{num(s.short_report_cases)}</td><td className="num text-muted">{expected(s.expected_cases)}</td>
                        <td className="num" title={num(s.ROR, 2)}>{ratio(s.ROR)}</td><td><span className="inline-flex flex-wrap gap-1"><StatusBadges signal={s} />{mostlyLong(s) && <Badge kind="warn">Mostly long reports</Badge>}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          {!drug && (
            <Card title="Drugs most often reported together" note="Lift is how many times more often than chance." flush>
              {!data.top_pairs.length ? <Empty>No combination data. Run the full pipeline to build it.</Empty> : (
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead><tr><th>First drug</th><th>Second drug</th><th className="num">Shared cases</th><th className="num">Expected</th><th className="num">Lift</th></tr></thead>
                    <tbody>
                      {data.top_pairs.map((p) => (
                        <tr key={`${p.drug_1}|${p.drug_2}`}>
                          <td className="font-medium">{p.drug_1}</td><td className="font-medium">{p.drug_2}</td><td className="num">{num(p.pair_cases)}</td>
                          <td className="num text-muted">{expected(p.expected_pair_cases)}</td><td className="num">{ratio(p.lift)}×</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </Page>
  );
}
