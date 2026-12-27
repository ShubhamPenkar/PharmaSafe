import React, { useMemo, useState } from 'react';
import Chart, { axis, chartTheme, tooltip } from '../components/Chart';
import DrugSearch from '../components/DrugSearch';
import { Card, Empty, LoadError, Loading, Notice, Page, Stat, StatRow } from '../components/ui';
import { fetchDrugDetail, fetchTrends } from '../api/client';
import { num, useAsync } from '../lib';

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

export default function TemporalAnalytics({ rolePolicy, darkMode, onOpenSignal }) {
  const [drug, setDrug] = useState(null);
  const { data, error, reload } = useAsync(() => fetchTrends(), []);
  const detail = useAsync(() => (drug ? fetchDrugDetail(drug, rolePolicy, 1) : null), [drug, rolePolicy]);
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const trend = data.quarterly_trends;
  const single = trend.length < 2;
  const latest = trend[trend.length - 1];
  const share = (n) => (latest?.cases && n != null ? `${num((100 * n) / latest.cases, 1)}% of cases` : null);
  const drugRows = detail.data?.quarterly_cases || [];
  return (
    <Page title="Trends" intro="How reporting changes from quarter to quarter. This shows how much was reported, not how often reactions occur.">
      {single && <Notice>Only {latest?.report_quarter || 'one quarter'} is loaded, so there is no trend to show yet. Load more quarters with the pipeline to fill in this page.</Notice>}
      {latest && (
        <StatRow>
          <Stat label="Latest quarter" value={latest.report_quarter} />
          <Stat label="Cases" value={latest.cases} />
          <Stat label="Serious cases" value={latest.serious_cases} note={share(latest.serious_cases)} />
          <Stat label="Cases with a death" value={latest.death_cases} note={share(latest.death_cases)} />
        </StatRow>
      )}
      {!single && (
        <>
          <Card title="Cases per quarter">
            <QuarterChart darkMode={darkMode} label="Cases and serious cases per quarter" quarters={trend.map((q) => q.report_quarter)}
              series={[{ name: 'All cases', data: trend.map((q) => q.cases) }, { name: 'Serious cases', data: trend.map((q) => q.serious_cases) }]} />
          </Card>
          <Card title={drug ? `${drug} per quarter` : 'One drug over time'} actions={<DrugSearch onSelect={setDrug} />}>
            {!drug ? <Empty>Search for a drug to see its cases per quarter.</Empty>
              : detail.loading ? <Loading /> : detail.error ? <LoadError error={detail.error} onRetry={detail.reload} />
              : <QuarterChart darkMode={darkMode} label={`${drug} cases per quarter`} quarters={drugRows.map((q) => q.report_quarter)} series={[{ name: 'Cases', data: drugRows.map((q) => q.cases) }]} />}
          </Card>
          <Card title="Most persistent signals" note="Pairs flagged in the most quarters." flush>
            {!data.signal_persistence.length ? <Empty>No quarter-by-quarter signals. Run the pipeline's temporal step to build them.</Empty> : <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>Drug</th><th>Reaction</th><th className="num">Quarters flagged</th><th className="num">Quarters observed</th><th className="num">Cases</th></tr></thead>
                <tbody>
                  {data.signal_persistence.slice(0, 25).map((p) => (
                    <tr key={`${p.drug_name}|${p.reaction_term}`}>
                      <td className="font-medium">{p.drug_name}</td>
                      <td><button className="text-left text-accent hover:underline" onClick={() => onOpenSignal(p)}>{p.reaction_term}</button></td>
                      <td className="num">{p.quarters_flagged}</td><td className="num">{p.quarters_observed}</td><td className="num">{num(p.total_observed_cases)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>}
          </Card>
        </>
      )}
    </Page>
  );
}
