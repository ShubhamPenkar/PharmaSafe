import React, { useMemo, useState } from 'react';
import Chart, { axis, chartTheme, tooltip } from '../components/Chart';
import DrugSearch from '../components/DrugSearch';
import { Card, Empty, LoadError, Loading, Notice, Page, Stats } from '../components/ui';
import { fetchDrugDetail, fetchTrends } from '../api/client';
import { num, quarterName, term, useAsync } from '../lib';

function QuarterChart({ quarters, series, darkMode, label }) {
  const option = useMemo(() => {
    const t = chartTheme(darkMode);
    return {
      color: [t.series, t.series2],
      grid: { top: series.length > 1 ? 40 : 16, right: 24, bottom: 32, left: 72 },
      legend: { show: series.length > 1, top: 0, left: 0, textStyle: { color: t.muted } },
      tooltip: tooltip(t, { trigger: 'axis', valueFormatter: (v) => num(v) }),
      xAxis: axis(t, { type: 'category', data: quarters, splitLine: { show: false } }),
      yAxis: axis(t, { type: 'value' }),
      series: series.map((s) => ({ type: 'line', name: s.name, data: s.data, lineStyle: { width: 2 }, symbol: 'circle', symbolSize: 8 })),
    };
  }, [quarters, series, darkMode]);
  return <Chart option={option} height={300} label={label} />;
}

/** One square per quarter, filled where the pair was a signal. */
const Quarters = ({ quarters, flagged }) => (
  <span className="inline-flex gap-1" role="img" aria-label={`A signal in ${flagged.length} of ${quarters.length} quarters`}>
    {quarters.map((q) => <span key={q} title={`${quarterName(q)}: ${flagged.includes(q) ? 'signal' : 'no signal'}`} className={`w-4 h-4 rounded ${flagged.includes(q) ? 'bg-series' : 'bg-line'}`} />)}
  </span>
);

export default function TemporalAnalytics({ darkMode, onOpenSignal, expert }) {
  const [drug, setDrug] = useState(null);
  const { data, error, reload } = useAsync(() => fetchTrends(), []);
  const detail = useAsync(() => (drug ? fetchDrugDetail(drug, 'primary', 1) : null), [drug]);
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const trend = data.quarterly_trends;
  const single = trend.length < 2;
  const latest = trend[trend.length - 1];
  const share = (n) => (latest?.cases && n != null ? `${num((100 * n) / latest.cases, 1)}% of reports` : null);
  const drugRows = detail.data?.quarterly_cases || [];
  return (
    <Page title="Reports over time" intro="How many reports reach the FDA every three months. More reports does not mean more people were harmed.">
      {single && <Notice>Only {latest ? quarterName(latest.report_quarter) : 'one quarter'} is loaded, so there is no trend to show yet. Load more quarters with the pipeline to fill in this page.</Notice>}
      {latest && (
        <Stats items={[
          { label: 'Latest three months', value: latest.cases, note: `reports in ${quarterName(latest.report_quarter)}` },
          { label: 'Serious reports', value: latest.serious_cases, note: share(latest.serious_cases) },
          { label: 'Mention a death', value: latest.death_cases, note: share(latest.death_cases) },
        ]} />
      )}
      {!single && (
        <>
          <Card title="All reports" note="Serious means death, a hospital stay, disability or another major harm. Q1 is January to March.">
            <QuarterChart darkMode={darkMode} label="Cases and serious cases per quarter" quarters={trend.map((q) => quarterName(q.report_quarter))}
              series={[{ name: 'All reports', data: trend.map((q) => q.cases) }, { name: 'Serious reports', data: trend.map((q) => q.serious_cases) }]} />
          </Card>
          <Card title={drug ? `${term(drug)} over time` : 'Follow one drug'} actions={<DrugSearch onSelect={setDrug} placeholder="Look up a drug" />}>
            {!drug ? <p className="text-sm text-muted">Pick a drug to see how its reports change.</p>
              : detail.loading ? <Loading /> : detail.error ? <LoadError error={detail.error} onRetry={detail.reload} />
              : <QuarterChart darkMode={darkMode} label={`${drug} cases per quarter`} quarters={drugRows.map((q) => quarterName(q.report_quarter))} series={[{ name: 'Reports', data: drugRows.map((q) => q.cases) }]} />}
          </Card>
          {expert && <Card title="Signals that keep coming back" note="The most reported pairs among those that stood out in the most quarters" flush>
            {!data.signal_persistence.length ? <Empty>No quarter-by-quarter signals. Run the pipeline's temporal step to build them.</Empty> : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr><th>Reaction and drug</th><th>Quarters as a signal</th><th className="num">Cases</th></tr></thead>
                  <tbody>
                    {data.signal_persistence.slice(0, 12).map((p) => (
                      <tr key={`${p.drug_name}|${p.reaction_term}`} onClick={() => onOpenSignal(p)} className="group cursor-pointer transition-colors hover:bg-sunken/60">
                        <td><button className="text-left font-semibold rounded group-hover:text-accent" onClick={(e) => { e.stopPropagation(); onOpenSignal(p); }}>{term(p.reaction_term)}</button><span className="block text-muted mt-0.5">{term(p.drug_name)}</span></td>
                        <td><Quarters quarters={trend.map((q) => q.report_quarter)} flagged={(p.flagged_quarters || '').split(',').filter(Boolean)} /></td>
                        <td className="num">{num(p.total_observed_cases)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>}
        </>
      )}
    </Page>
  );
}
