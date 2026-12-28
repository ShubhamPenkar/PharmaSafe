import React, { useMemo } from 'react';
import Chart, { axis, chartTheme, tooltip } from './Chart';
import { num, ratio, term } from '../lib';

const compact = (v) => (v >= 1e6 ? `${num(v / 1e6)}M` : v >= 1000 ? `${num(v / 1000)}k` : `${v}`);

export default function SignalScatter({ items, onSelect, darkMode }) {
  const option = useMemo(() => {
    const t = chartTheme(darkMode);
    return {
      grid: { top: 16, right: 24, bottom: 52, left: 64 },
      tooltip: tooltip(t, {
        formatter: ({ data }) => {
          const s = data.signal;
          return `<b>${echartsSafe(term(s.drug_name))}</b><br/>${echartsSafe(term(s.reaction_term))}<br/>${num(s.observed_cases)} cases, ROR ${ratio(s.ROR)}`;
        },
      }),
      xAxis: axis(t, { type: 'log', name: 'Observed cases', nameGap: 32, axisLabel: { color: t.muted, formatter: compact } }),
      yAxis: axis(t, { type: 'log', name: 'Reporting odds ratio', nameGap: 46, axisLabel: { color: t.muted, formatter: compact } }),
      series: [{
        type: 'scatter', symbolSize: 11, cursor: 'pointer',
        itemStyle: { color: t.series, opacity: 0.75, borderColor: t.surface, borderWidth: 1.5 },
        emphasis: { itemStyle: { opacity: 1 }, scale: 1.4 },
        data: items.filter((s) => s.ROR > 0 && s.observed_cases > 0).map((s) => ({ value: [s.observed_cases, s.ROR], signal: s })),
        markLine: {
          silent: true, symbol: 'none', lineStyle: { color: t.muted, type: 'dashed' },
          label: { formatter: 'No difference (1)', color: t.muted, position: 'insideEndTop' }, data: [{ yAxis: 1 }],
        },
      }],
    };
  }, [items, darkMode]);
  return <Chart option={option} height={320} onClick={(p) => p.data?.signal && onSelect(p.data.signal)} label="Scatter of observed cases against reporting odds ratio" />;
}

const echartsSafe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
