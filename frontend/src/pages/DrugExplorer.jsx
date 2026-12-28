import React, { useState } from 'react';
import DrugSearch from '../components/DrugSearch';
import RolePolicy from '../components/RolePolicy';
import SignalTable, { effectLabel } from '../components/SignalTable';
import { BarList, Card, Empty, LoadError, Loading, Page, Segmented, shares, Toggle } from '../components/ui';
import { fetchDrugDetail, fetchOverview } from '../api/client';
import { num, OUTCOME_NAMES, quarterName, term, useAsync } from '../lib';
import { drugInfo, indianName } from '../plain';

const REACTION_LIMIT = 200;
const FIRST_ROWS = 10;
const AGE_ORDER = ['0-17', '18-44', '45-64', '65-74', '75+', 'Unknown'];
const SEX = { F: 'Female', M: 'Male' };
const COUNTED = { primary: 'as the main suspect', all_suspect: 'as a suspect', all_reported: 'among the drugs taken' };
const EMPTY = {
  standouts: 'Nothing is reported far enough above usual to stand out.',
  all: 'There are not enough reports to compare.', issues: 'No problems with using the product were reported often enough to list.',
};

function Picker({ onSelect, onEffect }) {
  const { data, error, reload } = useAsync(() => fetchOverview(), []);
  return (
    <Page title="Look up a drug" intro="Type a brand name or the ingredient. You can also type a side effect, such as hair loss.">
      <DrugSearch large className="w-full max-w-2xl [&_input]:!border-line" onSelect={onSelect} onEffect={onEffect} placeholder="Try Lipitor or Ozempic" />
      {error ? <LoadError error={error} onRetry={reload} /> : !data ? <Loading /> : (
        <section>
          <h2 className="text-lg font-semibold tracking-tight mb-3">Reported on most</h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.top_drugs.map((x) => {
              const info = drugInfo(x.drug_key);
              return (
                <li key={x.drug_key}>
                  <button onClick={() => onSelect(x.drug_key)} className="card w-full h-full px-5 py-4 text-left transition-colors hover:border-accent">
                    <span className="block font-semibold">{info ? info.brands : term(x.drug_key)}</span>
                    <span className="block text-sm text-muted mt-0.5">{info ? `${term(x.drug_key)}, for ${info.use}` : `${num(x.cases)} reports`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </Page>
  );
}

function QuarterBars({ rows }) {
  const max = Math.max(...rows.map((r) => r.cases));
  return (
    <div>
      <div className="flex items-end gap-1.5 h-28">
        {rows.map((r) => (
          <div key={r.report_quarter} className="group relative flex-1 h-full flex items-end" title={`${quarterName(r.report_quarter)}: ${num(r.cases)} reports`}>
            <div className="w-full rounded-t bg-series group-hover:opacity-80" style={{ height: `${Math.max(2, (100 * r.cases) / max)}%` }} />
            <span className="sr-only">{quarterName(r.report_quarter)}: {num(r.cases)} reports</span>
          </div>
        ))}
      </div>
      <div className="flex justify-between mt-2 text-xs text-muted" aria-hidden="true"><span>{quarterName(rows[0].report_quarter)}</span>{rows.length > 1 && <span>{quarterName(rows[rows.length - 1].report_quarter)}</span>}</div>
    </div>
  );
}

function Profile({ drug, rolePolicy, onRolePolicy, onOpenSignal, expert, onExpert }) {
  const [chosenView, setView] = useState(null);
  const [all, setAll] = useState(false);
  const { data: d, loading, error, reload } = useAsync(() => fetchDrugDetail(drug, rolePolicy, REACTION_LIMIT), [drug, rolePolicy]);
  if (error?.response?.status === 404) return <Page title={term(drug)}><Card><Empty>This drug is not in the loaded data. Try another name in the search above.</Empty></Card></Page>;
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!d) return <Loading />;

  const effects = d.reactions.filter((s) => !s.product_issue);
  const views = {
    standouts: effects.filter((s) => s.stands_out).sort((a, b) => a.treated_illness - b.treated_illness || !!a.reporting_pattern - !!b.reporting_pattern || b.ROR_CI_lower - a.ROR_CI_lower),
    all: effects,
    issues: d.reactions.filter((s) => s.product_issue),
  };
  const treated = views.standouts.filter((s) => s.treated_illness).length;
  const sideEffects = views.standouts.length - treated;
  const view = chosenView || (views.standouts.length ? 'standouts' : 'all');
  const list = views[view];
  const shown = all ? list : list.slice(0, FIRST_ROWS);
  const name = term(d.drug_key);
  const info = drugInfo(d.drug_key);
  const names = d.reported_names.filter((n) => n !== d.drug_key);
  const cases = d.quarterly_cases.reduce((n, q) => n + q.cases, 0);
  const byAge = [...d.age_bands].sort((a, b) => AGE_ORDER.indexOf(a.age_band) - AGE_ORDER.indexOf(b.age_band));
  return (
    <div className={loading ? 'opacity-60' : ''} aria-busy={loading}>
      <Page title={name} intro={info ? `${indianName(d.drug_key) ? `Called ${indianName(d.drug_key)} in India. ` : ''}Sold as ${info.brands}. Used for ${info.use}.` : indianName(d.drug_key) ? `Called ${indianName(d.drug_key)} in India.` : names.length ? `Also called ${names.slice(0, 3).map(term).join(', ')}` : null}>
        <p className="text-xl leading-relaxed max-w-3xl">
          <b className="font-semibold">{num(cases)} reports</b> name {name} {COUNTED[rolePolicy]}.{' '}
          {sideEffects > 0
            ? <>{d.reactions.length >= REACTION_LIMIT ? 'Among the problems reported most, ' : ''}<b className="font-semibold">{sideEffects} side {sideEffects === 1 ? 'effect stands' : 'effects stand'} out</b>.</>
            : 'No side effect clearly stands out.'}
          {treated > 0 && ` ${treated} more may be ${treated === 1 ? 'a reason' : 'reasons'} people take it.`}
        </p>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_19rem] gap-8 items-start">
          <Card title="What people report" flush actions={<Toggle checked={expert} onChange={onExpert}>Expert details</Toggle>}>
            <div className="px-5 pb-4">
              <Segmented label="What to show" options={[['standouts', 'Stands out'], ['all', 'Most common'], ['issues', 'Product problems']]} value={view} onChange={(v) => { setView(v); setAll(false); }} />
              <p className="mt-3 text-sm text-muted">
                {{ standouts: `Problems reported at least 3 times as often with ${name}, even after allowing for chance. Clearest first${views.standouts.some((s) => s.reporting_pattern) ? ', with doubtful ones last' : ''}.`, all: `Problems reported most often with ${name}, even if they are just as common with other drugs.`,
                  issues: 'Trouble with taking, storing or using the product, such as missed doses.' }[view]}
              </p>
            </div>
            {!list.length ? <Empty>{EMPTY[view]}</Empty> : (
              <>
                <SignalTable items={shown} label={effectLabel} heading={view === 'issues' ? 'Problem' : 'Side effect'} onSelect={(s) => onOpenSignal(s, rolePolicy)} expert={expert} />
                {list.some((s) => s.label_id) && <p className="px-5 py-4 border-t border-line text-sm text-muted">No leaflet label only means we did not find a match. The leaflet may use other words, so it does not mean the problem is new.</p>}
                {list.length > FIRST_ROWS && <div className="px-5 py-4 border-t border-line"><button className="link text-sm" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${num(list.length)}`}</button></div>}
              </>
            )}
          </Card>
          <div className="space-y-8">
            {expert && <RolePolicy value={rolePolicy} onChange={onRolePolicy} />}
            {d.quarterly_cases.length > 0 && <section><h2 className="font-semibold mb-3">Reports over time</h2><QuarterBars rows={d.quarterly_cases} /></section>}
            <section><h2 className="font-semibold">Serious outcomes</h2><p className="text-sm text-muted mb-2">What happened to the person. The drug may not be the reason.</p><BarList items={d.outcomes.map((o) => ({ label: OUTCOME_NAMES[o.outc_cod] || o.outc_cod, value: o.cases }))} /></section>
            <section><h2 className="font-semibold mb-2">Age of the person</h2><BarList items={shares(byAge.map((a) => ({ label: a.age_band, value: a.cases })))} /></section>
            <section><h2 className="font-semibold mb-2">Sex</h2><BarList items={shares(d.sex.map((s) => ({ label: SEX[s.sex_norm] || 'Unknown or other', value: s.cases })).reduce((out, s) => {
              const same = out.find((x) => x.label === s.label);
              if (same) same.value += s.value; else out.push(s);
              return out;
            }, []))} /></section>
          </div>
        </div>
      </Page>
    </div>
  );
}

export default function DrugExplorer({ param, navigate, ...rest }) {
  return param ? <Profile key={param} drug={param} {...rest} /> : <Picker onSelect={(drug) => navigate('drugs', drug)} onEffect={(name) => navigate('signals', name)} />;
}
