import React, { useState } from 'react';
import DrugSearch from '../components/DrugSearch';
import SignalTable from '../components/SignalTable';
import { BarList, Card, Empty, LoadError, Loading, Page, Stat, StatRow } from '../components/ui';
import { fetchDrugDetail, fetchOverview } from '../api/client';
import { isFlagged, num, OUTCOME_NAMES, POLICIES, quarterRange, useAsync } from '../lib';

const REACTION_LIMIT = 200;
const AGE_ORDER = ['0-17', '18-44', '45-64', '65-74', '75+', 'Unknown'];
const SEX = { F: 'Female', M: 'Male' };

function Picker({ rolePolicy, onSelect }) {
  const { data, error, reload } = useAsync(() => fetchOverview(rolePolicy), [rolePolicy]);
  return (
    <Page title="Drugs" intro="Search for a drug to see who reported it, what happened, and which reactions stand out." actions={<DrugSearch onSelect={onSelect} />}>
      <Card title="Most reported drugs" note="Or start with one of these.">
        {error ? <LoadError error={error} onRetry={reload} /> : !data ? <Loading /> : <BarList items={data.top_drugs.map((x) => ({ label: x.drug_key, value: x.cases }))} onSelect={(i) => onSelect(i.label)} />}
      </Card>
    </Page>
  );
}

function Profile({ drug, rolePolicy, onSelect, onOpenSignal }) {
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const { data: d, loading, error, reload } = useAsync(() => fetchDrugDetail(drug, rolePolicy, REACTION_LIMIT), [drug, rolePolicy]);
  const search = <DrugSearch onSelect={onSelect} placeholder="Search another drug" />;
  if (error?.response?.status === 404) return <Page title={drug} actions={search}><Card><Empty>This drug is not in the loaded data. Search for another name.</Empty></Card></Page>;
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!d || loading) return <Loading />;

  const flagged = d.reactions.filter(isFlagged);
  const shown = flaggedOnly ? flagged : d.reactions;
  const names = d.reported_names.filter((n) => n !== d.drug_key);
  const capped = d.reactions.length >= REACTION_LIMIT;
  const byAge = [...d.age_bands].sort((a, b) => AGE_ORDER.indexOf(a.age_band) - AGE_ORDER.indexOf(b.age_band));
  return (
    <Page title={d.drug_key} intro={names.length ? `Also reported as ${names.slice(0, 6).join(', ')}${names.length > 6 ? ` and ${names.length - 6} more` : ''}.` : null} actions={search}>
      <StatRow>
        <Stat label="Cases counted" value={d.quarterly_cases.reduce((n, q) => n + q.cases, 0)} note={POLICIES[rolePolicy].toLowerCase()} />
        <Stat label="Cases in any role" value={d.summary.cases_any_role} note={`${num(d.role_distribution.c)} as a concomitant drug`} />
        <Stat label="Flagged reactions" value={flagged.length} note={capped ? `among the ${REACTION_LIMIT} most reported` : `of ${num(d.reactions.length)} with enough cases`} />
        <Stat label="Reporting period" value={quarterRange([...new Set(d.reporting_period || [])]) || '—'} />
      </StatRow>
      <Card
        title="Reported reactions" note="Most reported first. Select one to see the evidence." flush
        actions={(
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-[rgb(var(--accent))]" checked={flaggedOnly} onChange={(e) => setFlaggedOnly(e.target.checked)} /> Flagged only
          </label>
        )}
      >
        {shown.length ? <div className="max-h-[34rem] overflow-y-auto"><SignalTable items={shown} onSelect={onOpenSignal} showDrug={false} /></div>
          : <Empty>{flaggedOnly ? 'No flagged reactions for this drug.' : 'No reaction has enough cases to analyse.'}</Empty>}
      </Card>
      <div className="grid xl:grid-cols-3 gap-6">
        <Card title="Serious outcomes" note="A case can have several."><BarList items={d.outcomes.map((o) => ({ label: OUTCOME_NAMES[o.outc_cod] || o.outc_cod, value: o.cases }))} /></Card>
        <Card title="Age"><BarList items={byAge.map((a) => ({ label: a.age_band, value: a.cases }))} /></Card>
        <Card title="Sex"><BarList items={d.sex.map((s) => ({ label: SEX[s.sex_norm] || s.sex_norm || 'Unknown', value: s.cases }))} /></Card>
      </div>
    </Page>
  );
}

export default function DrugExplorer({ param, rolePolicy, navigate, onOpenSignal }) {
  const select = (drug) => navigate('drugs', drug);
  return param ? <Profile key={param} drug={param} rolePolicy={rolePolicy} onSelect={select} onOpenSignal={onOpenSignal} /> : <Picker rolePolicy={rolePolicy} onSelect={select} />;
}
