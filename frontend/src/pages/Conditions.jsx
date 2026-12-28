import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Badge, Card, Empty, LoadError, Loading, Notice, Page } from '../components/ui';
import { fetchCondition, fetchConditions } from '../api/client';
import { labelUrl, num, term, useAsync } from '../lib';
import { drugTitle, effectName } from '../plain';

const nameOf = (parts) => { const name = parts.map((p) => drugTitle(p).toLowerCase()).join(' + '); return name.charAt(0).toUpperCase() + name.slice(1); };

function Picker({ onOpen }) {
  const { data, error, reload } = useAsync(fetchConditions, []);
  return (
    <Page title="Search by disease" intro="Pick a disease to see which drugs are used for it in India.">
      {error ? <LoadError error={error} onRetry={reload} /> : !data ? <Loading /> : !data.length ? <Card><Empty>No disease data found.</Empty></Card> : (
        [...new Set(data.map((c) => c.group))].map((group) => (
        <section key={group}>
        <h2 className="text-lg font-semibold mb-3">{group}</h2>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.filter((c) => c.group === group).map((c) => (
            <li key={c.id}>
              <button onClick={() => onOpen(c.id)} className="card w-full h-full p-5 text-left transition-colors hover:border-accent">
                <span className="block text-lg font-semibold">{c.name}</span>
                <span className="block text-sm text-muted mt-1">{c.top_drugs.map(nameOf).join(', ')}</span>
              </button>
            </li>
          ))}
        </ul>
        </section>
        ))
      )}
    </Page>
  );
}

function Drug({ drug, onOpenDrug }) {
  const linked = drug.parts.filter((p) => drug.reports[p]);
  return (
    <li className="px-5 py-5 grid md:grid-cols-[minmax(0,1fr)_16rem] gap-x-8 gap-y-3">
      <div className="min-w-0">
        <h3 className="text-lg font-semibold leading-snug">{nameOf(drug.parts)}</h3>
        {drug.brand && <p className="text-sm text-muted">Sold as {drug.brand} and other brands</p>}
        {drug.essential && <p className="mt-2"><Badge kind="good" icon={Check}>On India's essential medicines list</Badge></p>}
        {drug.note && <p className="mt-2 text-sm">{drug.note}</p>}
        {drug.standouts.length > 0 && <p className="mt-2 text-sm"><span className="text-muted">Reported more than usual: </span>{drug.standouts.map((r) => effectName(r)).join(', ')}</p>}
      </div>
      <div className="text-sm">
        {drug.share != null ? (
          <>
            <p><b className="text-lg font-semibold">{num(drug.share)}%</b> <span className="text-muted">{drug.share_of}</span></p>
            <span className="block h-2 mt-1 rounded-full bg-sunken overflow-hidden" aria-hidden="true"><span className="block h-full rounded-full bg-series" style={{ width: `${drug.share}%` }} /></span>
          </>
        ) : drug.finding && <p className="font-semibold">{drug.finding}</p>}
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {linked.map((p) => (
            <button key={p} className="link inline-flex items-center gap-1" onClick={() => onOpenDrug(p)}>
              {drug.parts.length > 1 ? `${term(p)} side effects` : 'See its side effects'} <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ))}
          {!linked.length && <span className="text-muted">No side effect reports in our data</span>}
          {drug.label_id && <a className="link" href={labelUrl(drug.label_id)} target="_blank" rel="noreferrer">US leaflet</a>}
        </div>
      </div>
    </li>
  );
}

function Condition({ id, navigate }) {
  const { data: c, error, reload } = useAsync(() => fetchCondition(id), [id]);
  const back = <a href="#/conditions" className="btn">All diseases</a>;
  if (error?.response?.status === 404) return <Page title="Disease not found" actions={back}><Card><Empty>We only cover a few common diseases so far.</Empty></Card></Page>;
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!c) return <Loading />;
  const by = (basis) => c.drugs.filter((d) => d.basis === basis);
  const [studied, guided, listed] = [by('study'), by('guideline'), by('listed')];
  const rows = (drugs) => (
    <ul className="divide-y divide-line border-t border-line">
      {drugs.map((d) => <Drug key={d.parts.join('+')} drug={d} onOpenDrug={(p) => navigate('drugs', p)} />)}
    </ul>
  );
  return (
    <Page title={c.name} intro="Drugs used for this in India." actions={back}>
      <Notice>This is general information, not advice on what is best for you. The right drug depends on your age, other illnesses and other medicines, so ask a doctor or pharmacist.</Notice>
      {c.caution && <Notice kind="warn">{c.caution}</Notice>}
      {studied.length > 0 && <Card title="What Indian studies found" note="We show a percentage only where a study gives a clear one. Some people take more than one drug." flush>{rows(studied)}</Card>}
      {guided.length > 0 && <Card title="What the national guideline says" note="This is what the government advises, not a count of what doctors prescribe." flush>{rows(guided)}</Card>}
      {listed.length > 0 && <Card title={`${studied.length || guided.length ? 'Also on' : 'On'} India's essential medicines list`} note="Medicines on the government's list that are used for this. We found no clear figure for how often." flush>{rows(listed)}</Card>}
      <Card title="Where this comes from">
        <ul className="space-y-3 text-sm max-w-3xl">
          {c.studies.map((s) => <li key={s.url}>{s.text} {s.limits && <span className="text-muted">{s.limits}</span>} <a className="link" href={s.url} target="_blank" rel="noreferrer">Open the source</a></li>)}
          <li>Essential medicines: <a className="link" href={c.essential_list.url} target="_blank" rel="noreferrer">{c.essential_list.name}</a>, Government of India.</li>
          <li className="text-muted">India has no national survey of what doctors prescribe, {studied.length ? 'so these studies show a part of the country, not all of it.' : 'and we found no good Indian study of what is used most for this.'} The side effect reports come mostly from the US.</li>
        </ul>
      </Card>
    </Page>
  );
}

export default function Conditions({ param, navigate }) {
  return param ? <Condition key={param} id={param} navigate={navigate} /> : <Picker onOpen={(id) => navigate('conditions', id)} />;
}
