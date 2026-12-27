import React from 'react';
import DrugSearch from '../components/DrugSearch';
import { BarList, Card, LoadError, Loading, Page, Stat, StatRow, StatusBadges } from '../components/ui';
import { fetchOverview } from '../api/client';
import { num, OUTCOME_NAMES, quarterRange, ratio, useAsync } from '../lib';

export default function Overview({ rolePolicy, navigate, onOpenSignal }) {
  const { data: d, loading, error, reload } = useAsync(() => fetchOverview(rolePolicy), [rolePolicy]);
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!d) return <Loading />;
  const c = d.criteria || {};
  return (
    <div className={loading ? 'opacity-60' : ''}>
      <Page
        title="Drug safety signals in FDA reports"
        intro={`Drug and reaction pairs reported together more often than expected. Data: ${quarterRange(d.quarters)}.`}
        actions={<DrugSearch onSelect={(drug) => navigate('drugs', drug)} />}
      >
        <StatRow>
          <Stat label="Unique cases" value={d.unique_cases} note={`from ${num(d.total_report_records_processed)} reports`} />
          <Stat label="Flagged pairs" value={d.potential_signals} note={`of ${num(d.drug_event_pairs_screened)} pairs screened`} />
          <Stat label="Drugs" value={d.distinct_drug_entities} note="active ingredients" />
          <Stat label="Reactions" value={d.distinct_reaction_terms} note="MedDRA preferred terms" />
        </StatRow>

        <Card
          title="Most reported pairs" note="Select a pair to see the evidence behind it." flush
          actions={<button className="btn" onClick={() => navigate('signals')}>Browse all signals</button>}
        >
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Drug</th><th>Reaction</th><th className="num">Cases</th><th className="num">ROR</th><th>Status</th></tr></thead>
              <tbody>
                {d.top_pairs.slice(0, 8).map((p) => (
                  <tr key={`${p.drug_name}|${p.reaction_term}`} className="cursor-pointer hover:bg-sunken" onClick={() => onOpenSignal(p)}>
                    <td className="font-medium">{p.drug_name}</td>
                    <td><button className="text-left text-accent hover:underline" onClick={(e) => { e.stopPropagation(); onOpenSignal(p); }}>{p.reaction_term}</button></td>
                    <td className="num">{num(p.observed_cases)}</td>
                    <td className="num">{ratio(p.ROR)}</td>
                    <td><StatusBadges signal={p} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid xl:grid-cols-2 gap-6">
          <Card title="Most reported drugs" note="Cases per active ingredient. Select one for its profile.">
            <BarList items={d.top_drugs.slice(0, 10).map((x) => ({ label: x.drug_key, value: x.cases }))} onSelect={(i) => navigate('drugs', i.label)} />
          </Card>
          <Card title="Most reported reactions" note="Cases per reaction, across all drugs.">
            <BarList items={d.top_reactions.slice(0, 10).map((x) => ({ label: x.pt, value: x.cases }))} />
          </Card>
          <Card title="Serious outcomes" note="A case can have more than one outcome, so these overlap.">
            <BarList items={d.outcomes.map((o) => ({ label: OUTCOME_NAMES[o.outc_cod] || o.outc_cod, value: o.cases }))} />
          </Card>
          <Card title="What gets flagged" note="A pair must meet every rule. They are deliberately permissive.">
            <dl className="text-sm divide-y divide-line">
              {[['Cases', c.min_cases, 'at least'], ['ROR, lower 95% limit', c.min_ror_ci_lower, 'above'], ['PRR', c.min_prr, 'at least'], ['Chi-square (Yates)', c.min_chi2, 'at least']]
                .filter(([, v]) => v != null)
                .map(([name, v, word]) => (
                  <div key={name} className="flex justify-between py-2"><dt>{name}</dt><dd className="text-muted tabular-nums">{word} {v}</dd></div>
                ))}
            </dl>
          </Card>
        </div>
      </Page>
    </div>
  );
}
