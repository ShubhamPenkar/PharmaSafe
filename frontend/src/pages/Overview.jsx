import React from 'react';
import { ArrowRight } from 'lucide-react';
import DrugSearch from '../components/DrugSearch';
import { DotFigure, timesUsual } from '../components/Compare';
import { BarList, Card, LoadError, Loading } from '../components/ui';
import { fetchConditions, fetchOverview, fetchSignalDetail } from '../api/client';
import { num, quarterRange, term, timesExpected, useAsync } from '../lib';
import { drugInfo, effectName } from '../plain';

const EXAMPLE = ['ATORVASTATIN', 'RHABDOMYOLYSIS']; // a well-known side effect, so readers can check the idea against it
const PRODUCT_ISSUE = /PRODUCT|DEVICE|DOSE|OFF LABEL|DRUG INEFFECTIVE/;

const QUESTIONS = [
  ['What does "more than usual" mean?', 'We count how often a problem is reported with one drug, then compare that with all other drugs. If it comes up far more, it stands out.'],
  ['Does that mean the drug is dangerous?', 'Not by itself. People may report the illness they already had, or news about a drug may lead to more reports.'],
  ['Should I stop taking my medicine?', 'No. Stopping suddenly can be harmful. Talk to a doctor or pharmacist first.'],
];

function Example({ onOpen }) {
  const { data } = useAsync(() => fetchSignalDetail(...EXAMPLE).catch(() => null), []);
  const s = data?.signal;
  if (!s) return <div className="hidden lg:block" />;
  return (
    <button onClick={() => onOpen(s)} className="group block w-full text-left rounded-2xl border border-hero-line p-6 sm:p-7 transition-colors hover:border-hero-muted focus-visible:ring-hero-ink focus-visible:ring-offset-hero">
      <span className="block text-hero-muted">Example: {term(s.drug_name)} ({drugInfo(s.drug_name).brands})</span>
      <span className="block text-2xl font-semibold leading-snug mt-1 mb-6">{effectName(s.reaction_term)} is reported {timesUsual(timesExpected(s))} as often as usual</span>
      <DotFigure signal={s} name={term(s.drug_name)} onHero />
      <span className="inline-flex items-center gap-1.5 mt-5 text-sm font-medium group-hover:underline underline-offset-4">See what this means <ArrowRight className="w-4 h-4" /></span>
    </button>
  );
}

// Diseases offered on Home; the rest are one click away
const COMMON = ['high-blood-pressure', 'type-2-diabetes', 'asthma', 'fever-and-pain', 'typhoid', 'tuberculosis', 'acid-reflux', 'depression'];

export default function Overview({ navigate, onOpenSignal }) {
  const { data: d, error, reload } = useAsync(() => fetchOverview(), []);
  const { data: conditions } = useAsync(() => fetchConditions().catch(() => []), []);
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!d) return <Loading />;
  const openDrug = (drug) => navigate('drugs', drug);
  const openEffect = (name) => navigate('signals', name);
  const known = d.top_drugs.filter((x) => drugInfo(x.drug_key)).slice(0, 6);
  return (
    <>
      <section className="bg-hero text-hero-ink">
        <div className="wrap py-12 lg:py-20 grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-16 items-center">
          <div>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08]">What side effects do people report?</h1>
            <p className="mt-4 text-lg text-hero-muted max-w-xl">Look up a medicine to see which problems come up more than usual, based on {num(d.unique_cases / 1e6, 1)} million reports sent to the FDA, the US drug safety agency.</p>
            <DrugSearch large className="w-full max-w-xl mt-8" onSelect={openDrug} onEffect={openEffect} onCondition={(id) => navigate('conditions', id)} placeholder="Try Dolo, asthma or hair loss" />
          </div>
          <Example onOpen={onOpenSignal} />
        </div>
      </section>

      <div className="wrap py-10 lg:py-14 space-y-12">
        {conditions?.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold tracking-tight">Start from a disease</h2>
            <p className="mt-1 text-muted">See which drugs people commonly use for it.</p>
            <ul className="flex flex-wrap gap-2 mt-5">
              {conditions.filter((c) => COMMON.includes(c.id)).map((c) => <li key={c.id}><button className="btn rounded-full" onClick={() => navigate('conditions', c.id)}>{c.name}</button></li>)}
              <li><a className="btn rounded-full" href="#/conditions">All {conditions.length} diseases</a></li>
            </ul>
          </section>
        )}
        <section>
          <h2 className="text-2xl font-bold tracking-tight">Drugs people report on most</h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
            {known.map((x) => (
              <li key={x.drug_key}>
                <button onClick={() => openDrug(x.drug_key)} className="card w-full h-full p-5 text-left flex flex-col transition-colors hover:border-accent">
                  <span className="block text-lg font-semibold">{drugInfo(x.drug_key).brands}</span>
                  <span className="block text-muted">{term(x.drug_key)}, for {drugInfo(x.drug_key).use}</span>
                  <span className="block text-sm mt-auto pt-3">{num(x.cases)} reports</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-bold tracking-tight">Good to know</h2>
          <dl className="grid md:grid-cols-3 gap-6 lg:gap-10 mt-5">
            {QUESTIONS.map(([q, a]) => <div key={q} className="border-t-2 border-series pt-4"><dt className="font-semibold text-lg leading-snug">{q}</dt><dd className="mt-2 text-muted">{a}</dd></div>)}
          </dl>
        </section>

        <Card title="Problems reported most, across all drugs" note="Select one to see which drugs it is reported with more than usual">
          <BarList items={d.top_reactions.filter((x) => !PRODUCT_ISSUE.test(x.pt)).slice(0, 8).map((x) => ({ label: x.pt, text: effectName(x.pt), value: x.cases }))} onSelect={(i) => openEffect(i.label)} />
        </Card>
        <p className="text-sm text-muted">Reports from {quarterRange(d.quarters)}. <a href="#/quality" className="link">How it works</a></p>
      </div>
    </>
  );
}
