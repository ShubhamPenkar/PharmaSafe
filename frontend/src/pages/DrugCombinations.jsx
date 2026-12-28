import React, { useState } from 'react';
import { X } from 'lucide-react';
import DrugSearch from '../components/DrugSearch';
import SignalTable, { effectLabel } from '../components/SignalTable';
import { Card, Empty, LoadError, Loading, Page, Segmented, Toggle } from '../components/ui';
import { fetchCombinations } from '../api/client';
import { num, term, useAsync } from '../lib';

const drugs = (s) => `${term(s.drug_1)} and ${term(s.drug_2)}`;

export default function DrugCombinations({ expert, onExpert }) {
  const [drug, setDrug] = useState(null);
  const [reliable, setReliable] = useState(true);
  const [chosenView, setView] = useState('reactions');
  const { data, loading, error, reload } = useAsync(() => fetchCombinations(drug, 'POTENTIAL_SIGNAL', 100, !reliable), [drug, reliable]);
  const view = drug ? 'reactions' : chosenView;
  return (
    <Page title="Two drugs together" intro="Problems reported more than usual when people were taking both drugs. This does not mean the drugs clash: many are simply prescribed together.">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {drug ? <button className="btn" onClick={() => setDrug(null)}>{term(drug)} <X className="w-4 h-4" aria-label="Clear drug" /></button> : <DrugSearch onSelect={setDrug} placeholder="Look up one of the drugs" />}
        {!drug && <Segmented label="Show" options={[['reactions', 'Side effects'], ['together', 'Often taken together']]} value={view} onChange={setView} />}
      </div>
      {error ? <Card><LoadError error={error} onRetry={reload} /></Card> : !data ? <Card><Loading label="Loading combinations" /></Card> : (
        <div className={loading ? 'opacity-60' : ''} aria-busy={loading}>
          {view === 'reactions' ? (
            <Card title={drug ? `${term(drug)} with another drug` : 'Pairs that stand out'} note={`${data.signals.length === 100 ? 'The first 100' : num(data.signals.length)}, clearest first`} flush actions={<Toggle checked={expert} onChange={(on) => { if (!on) setReliable(true); onExpert(on); }}>Expert details</Toggle>}>
              {expert && <div className="px-5 pb-3 text-sm">
                <Toggle checked={reliable} onChange={setReliable}>Hide unreliable pairs</Toggle>
                <p className="mt-1 ml-6 text-muted">These come mostly from long reports, where one person taking 20 drugs creates hundreds of pairs.</p>
              </div>}
              {!data.signals.length ? <Empty>{reliable ? 'Nothing stands out with enough reports to be sure.' : 'Nothing stands out for this drug.'}</Empty>
                : <SignalTable items={data.signals} expert={expert} label={(s) => ({ ...effectLabel(s), sub: `with ${drugs(s)}` })}
                    extra={{ head: 'In short reports', title: 'Cases from reports listing 5 drugs or fewer', cell: (s) => num(s.short_report_cases) }} />}
            </Card>
          ) : (
            <Card title="Drugs most often reported together" note="Compared with how often they would appear together by chance" flush>
              {!data.top_pairs.length ? <Empty>No combination data. Run the full pipeline to build it.</Empty>
                : <SignalTable heading="Drugs" label={(s) => ({ title: drugs(s) })} items={data.top_pairs.map((p) => ({ ...p, observed_cases: p.pair_cases, expected_cases: p.expected_pair_cases, background_cases: p.cases_drug_1 }))} />}
            </Card>
          )}
        </div>
      )}
    </Page>
  );
}
