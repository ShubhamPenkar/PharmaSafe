import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { LineChart, ScatterChart } from 'echarts/charts';
import { GridComponent, LegendComponent, MarkLineComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([LineChart, ScatterChart, GridComponent, LegendComponent, MarkLineComponent, TooltipComponent, CanvasRenderer]);

export const chartTheme = (dark) => dark
  ? { series: '#1fa397', series2: '#dd6f38', ink: '#e8f0ee', muted: '#9bb0ac', line: '#2b3b39', surface: '#14201f' }
  : { series: '#00897b', series2: '#cf5a26', ink: '#12211f', muted: '#52655f', line: '#d9e2df', surface: '#ffffff' };

export const axis = (t, extra = {}) => ({
  nameLocation: 'middle', nameTextStyle: { color: t.muted, fontSize: 12 },
  axisLine: { lineStyle: { color: t.line } }, axisTick: { show: false },
  axisLabel: { color: t.muted, fontSize: 12 }, splitLine: { lineStyle: { color: t.line, opacity: 0.6 } }, ...extra,
});

export const tooltip = (t, extra = {}) => ({
  backgroundColor: t.surface, borderColor: t.line, textStyle: { color: t.ink, fontSize: 13 }, confine: true, ...extra,
});

export default function Chart({ option, height = 300, onClick, label }) {
  const box = useRef(null);
  const chart = useRef(null);
  const handler = useRef(onClick);
  handler.current = onClick;
  useEffect(() => {
    chart.current = echarts.init(box.current);
    chart.current.on('click', (p) => handler.current?.(p));
    const observer = new ResizeObserver(() => chart.current?.resize());
    observer.observe(box.current);
    return () => { observer.disconnect(); chart.current.dispose(); };
  }, []);
  useEffect(() => { chart.current.setOption({ backgroundColor: 'transparent', animation: false, textStyle: { fontFamily: "'Public Sans', system-ui, sans-serif" }, ...option }, true); }, [option]);
  return <div ref={box} role="img" aria-label={label} style={{ height }} className="w-full" />;
}
