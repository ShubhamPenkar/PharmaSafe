import React from 'react';
import { Badge, Card, Empty, LoadError, Loading, Page, PassBadge, Stats } from '../components/ui';
import { Bars } from '../components/Compare';
import { fetchOverview, fetchQualityReport } from '../api/client';
import { LIMITS, num, quarterName, quarterRange, useAsync } from '../lib';

const STEPS = [
  ['People send reports', 'Patients, doctors and drug companies tell the FDA about problems people had while taking a drug.'],
  ['We tidy them up', 'We remove repeated versions of a report and group brand names, so Lipitor counts as atorvastatin.'],
  ['We compare', 'A problem stands out when it is reported at least 3 times as often with one drug as with the others, even after allowing for chance.'],
];
const RULES = [
  ['min_cases', 'Enough cases', 'at least', 'cases'], ['min_prr', 'Reported more often than with other drugs', 'at least', 'PRR'],
  ['min_ror_ci_lower', 'Still higher after allowing for uncertainty', 'above', 'ROR, lower 95% limit'], ['min_chi2', 'Unlikely to be chance', 'at least', 'chi-square'],
];

export default function DataQuality() {
  const overview = useAsync(() => fetchOverview(), []);
  const { data, error, reload } = useAsync(fetchQualityReport, []);
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (!data.checks) return <Page title="How it works"><Card><Empty>No audit found. Run the full pipeline to create one.</Empty></Card></Page>;

  const passed = data.checks.filter((c) => c.passed).length;
  const checks = [...data.checks].sort((a, b) => a.passed - b.passed);
  const loaded = data.silver?.quarters || [];
  const tables = Object.entries(data.silver?.tables || {}).filter(([, m]) => m.raw_rows != null);
  const kept = (m) => m.retained_rows ?? m.retained_report_versions;
  const archives = Object.entries(data.manifest_archives || {});
  const raw = tables.reduce((n, [, m]) => n + m.raw_rows, 0);
  const keptTotal = tables.reduce((n, [, m]) => n + kept(m), 0);
  return (
    <Page title="How it works" intro="Where the numbers come from, and what they can and cannot tell you.">
      <ol className="grid md:grid-cols-3 gap-6 lg:gap-10">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="border-t-2 border-series pt-4">
            <h2 className="font-semibold">{i + 1}. {title}</h2><p className="mt-1 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ol>
      <div className="grid lg:grid-cols-2 gap-8">
        <Card title="How to read the bars">
          <ul className="space-y-4">
            {[[90, 'Reported 50 or more times as often as usual'], [20, 'Reported 10 to 50 times as often'], [4, 'Reported a few times as often'], [1, 'Reported about as often as with other drugs']].map(([v, text]) => (
              <li key={v} className="grid grid-cols-[3rem_1fr] items-center"><Bars value={v} /><span>{text}</span></li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">More bars means more unusual, not more dangerous.</p>
        </Card>
        <Card title="What it cannot tell you">
          <ul className="space-y-3 text-sm">
            {LIMITS.map((x) => (
              <li key={x} className="flex gap-3"><span className="mt-2 w-1.5 h-1.5 rounded-full bg-series shrink-0" />{x}</li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="What the labels mean">
        <dl className="grid md:grid-cols-2 gap-6 text-sm">
          <div><dt className="font-semibold">Named on the official leaflet</dt><dd className="mt-1 text-muted">A computer looked for the problem in the drug's official US leaflet. We only do this for about 40 common drugs. It can miss problems written in other words, and now and then it gets one wrong, so check the leaflet itself.</dd></div>
          <div><dt className="font-semibold">Sudden burst, or many from lawyers</dt><dd className="mt-1 text-muted">We warn you when most reports of a problem fall in one half-year, unlike the drug's other reports, or when at least 1 in 10 came from lawyers. News, lawsuits and recalls can do this. The warning does not mean the side effect is false, and no warning does not prove it is true.</dd></div>
          <div><dt className="font-semibold">Drugs used for a disease</dt><dd className="mt-1 text-muted">These come from published Indian studies, national treatment guidelines and India's National List of Essential Medicines 2022, not from the FDA reports. India has no national survey of prescriptions, so each page names its sources and their limits, and says so when we found no study. They are not advice on what works best.</dd></div>
        </dl>
      </Card>
      <details open={passed < checks.length}>
        <summary className="link cursor-pointer w-fit text-lg">Details for experts</summary>
        <div className="space-y-8 mt-6">
        <Card title="What counts as a signal" note="A pair must pass all four tests. They are loose on purpose, so that fewer real problems slip through. About half of all pairs pass, so the app only says a problem stands out when it clears a higher bar.">
          {!overview.data ? <Loading /> : (
            <dl className="divide-y divide-line text-sm">
              {RULES.filter(([k]) => overview.data.criteria?.[k] != null).map(([k, name, word, unit]) => (
                <div key={k} className="flex justify-between gap-4 py-3"><dt>{name}</dt><dd className="text-muted text-right">{unit === 'cases' ? `${word} ${overview.data.criteria[k]} cases` : `${unit} ${word} ${overview.data.criteria[k]}`}</dd></div>
              ))}
              {overview.data.stands_out_criteria && (
                <div className="flex justify-between gap-4 py-3"><dt className="font-semibold">To stand out, it also needs</dt>
                  <dd className="text-muted text-right">ROR, lower 95% limit at least {overview.data.stands_out_criteria.min_ror_ci_lower}, {overview.data.stands_out_criteria.min_cases} cases, and {overview.data.stands_out_criteria.min_background} cases without the drug</dd></div>
              )}
            </dl>
          )}
        </Card>
      <Card title="Data checks" note={`Last run ${new Date(data.audit_timestamp).toLocaleDateString()}`}>
        <Stats items={[
          { label: 'Checks passed', value: `${passed} of ${checks.length}` },
          { label: 'Quarters loaded', value: `${loaded.length} of ${archives.length}`, note: quarterRange(loaded) },
          { label: 'Source rows', value: raw },
          { label: 'Rows removed', value: raw - keptTotal, note: raw ? `${num((100 * (raw - keptTotal)) / raw, 2)}% duplicates and orphans` : null },
        ]} />
        <details className="mt-6" open={passed < checks.length}>
          <summary className="link text-sm cursor-pointer w-fit">Show every check</summary>
          <div className="overflow-x-auto mt-3 border border-line rounded-lg">
            <table className="data-table">
              <thead><tr><th>Check</th><th>Detail</th><th>Result</th></tr></thead>
              <tbody>{checks.map((c) => <tr key={c.check}><td>{c.check}</td><td className="text-muted">{c.detail || '—'}</td><td><PassBadge passed={c.passed} /></td></tr>)}</tbody>
            </table>
          </div>
        </details>
      </Card>
      <Card title="Rows kept per table" flush>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Table</th><th className="num">Source rows</th><th className="num">Kept</th><th className="num">Removed</th><th className="num">Kept, %</th></tr></thead>
            <tbody>{tables.map(([name, m]) => (
              <tr key={name}><td className="font-medium">{name}</td><td className="num">{num(m.raw_rows)}</td><td className="num">{num(kept(m))}</td><td className="num">{num(m.raw_rows - kept(m))}</td>
                <td className="num">{m.raw_rows ? num((100 * kept(m)) / m.raw_rows, 2) : '—'}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </Card>
      <Card title="FDA source files" note="Checksums recorded when each file was downloaded." flush>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Quarter</th><th>File</th><th className="num">Size</th><th>SHA-256</th><th>In this build</th></tr></thead>
            <tbody>{archives.map(([q, a]) => (
              <tr key={q}><td className="font-medium">{quarterName(q)}</td><td>{a.filename}</td><td className="num">{num(a.file_size_mb, 1)} MB</td>
                <td className="font-mono text-xs text-muted" title={a.sha256_checksum}>{a.sha256_checksum?.slice(0, 16)}…</td>
                <td>{loaded.includes(q) ? <Badge kind="good">Loaded</Badge> : <Badge>Not loaded</Badge>}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </Card>
        </div>
      </details>
    </Page>
  );
}
