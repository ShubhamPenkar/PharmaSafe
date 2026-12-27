import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import SignalScatter from '../components/SignalScatter';
import SignalTable from '../components/SignalTable';
import { Card, Empty, LoadError, Loading, Page } from '../components/ui';
import { fetchSignals } from '../api/client';
import { download, errorText, MIN_BACKGROUND, num, useAsync } from '../lib';

const PAGE_SIZE = 50;
const DEFAULTS = { drug: '', reaction: '', minCases: '10', status: 'POTENTIAL_SIGNAL', sortBy: 'ROR_CI_lower', stable: true };
const CSV_COLUMNS = ['drug_name', 'reaction_term', 'observed_cases', 'expected_cases', 'background_cases', 'ROR', 'ROR_CI_lower', 'ROR_CI_upper', 'PRR', 'chi2_yates', 'screening_status'];

const Field = ({ label, children }) => <label className="block text-xs text-muted min-w-0"><span className="block mb-1">{label}</span>{children}</label>;

export default function SignalExplorer({ rolePolicy, darkMode, onOpenSignal }) {
  const [filters, setFilters] = useState(DEFAULTS);
  const [page, setPage] = useState(0);
  const [exportState, setExportState] = useState(null);
  const set = (key) => (e) => { setFilters((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })); setPage(0); };

  const query = {
    rolePolicy, drug: filters.drug.trim(), reaction: filters.reaction.trim(), status: filters.status, sortBy: filters.sortBy,
    minCases: Math.max(0, parseInt(filters.minCases, 10) || 0), minBackground: filters.stable ? MIN_BACKGROUND : 0,
  };
  const key = JSON.stringify(query);
  const table = useAsync(() => fetchSignals({ ...query, limit: PAGE_SIZE, offset: page * PAGE_SIZE }), [key, page], 250);
  const plot = useAsync(() => fetchSignals({ ...query, limit: 200 }), [key], 250);
  const total = table.data?.total ?? 0;
  const items = table.data?.items ?? [];
  const lastPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);

  const exportCsv = async () => {
    setExportState('working');
    try {
      const { items: rows } = await fetchSignals({ ...query, limit: 1000 });
      const csv = [CSV_COLUMNS.join(','), ...rows.map((r) => CSV_COLUMNS.map((c) => (typeof r[c] === 'string' ? `"${r[c].replace(/"/g, '""')}"` : r[c] ?? '')).join(','))].join('\n');
      download(`pharmasafe_signals_${rolePolicy}.csv`, csv, 'text/csv');
      setExportState(null);
    } catch (err) { setExportState(errorText(err)); }
  };

  return (
    <Page
      title="Signals" intro="Pairs ranked by how disproportionately they are reported. Select one to see the evidence."
      actions={<button className="btn" onClick={exportCsv} disabled={!items.length || exportState === 'working'}><Download className="w-4 h-4" />{total > 1000 ? 'Export top 1,000' : 'Export CSV'}</button>}
    >
      {exportState && exportState !== 'working' && <p role="alert" className="text-sm text-flag">Export failed. {exportState}</p>}
      <Card>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-[1fr_1fr_6rem_10rem_13rem] gap-3">
          <Field label="Drug"><input className="field w-full" value={filters.drug} onChange={set('drug')} placeholder="Any" /></Field>
          <Field label="Reaction"><input className="field w-full" value={filters.reaction} onChange={set('reaction')} placeholder="Any" /></Field>
          <Field label="Minimum cases"><input className="field w-full" type="number" min="0" value={filters.minCases} onChange={set('minCases')} /></Field>
          <Field label="Status">
            <select className="field w-full" value={filters.status} onChange={set('status')}>
              <option value="POTENTIAL_SIGNAL">Flagged</option><option value="NOT_FLAGGED">Not flagged</option><option value="All">All pairs</option>
            </select>
          </Field>
          <Field label="Rank by">
            <select className="field w-full" value={filters.sortBy} onChange={set('sortBy')}>
              <option value="ROR_CI_lower">ROR, lower 95% limit</option><option value="ROR">ROR</option><option value="PRR">PRR</option>
              <option value="observed_cases">Cases</option><option value="chi2_yates">Chi-square</option>
            </select>
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-[rgb(var(--accent))]" checked={filters.stable} onChange={set('stable')} />
            Hide unstable ratios (fewer than {MIN_BACKGROUND} cases of the reaction without the drug)
          </label>
          <button className="text-accent hover:underline" onClick={() => { setFilters(DEFAULTS); setPage(0); }}>Reset filters</button>
        </div>
      </Card>

      {plot.data?.items.length > 0 && (
        <Card title="Cases against strength" note={`${plot.data.total > 200 ? 'The top 200 pairs' : 'All pairs'} in the current ranking, on log scales. Select a point to open it.`}>
          <SignalScatter items={plot.data.items} onSelect={onOpenSignal} darkMode={darkMode} />
        </Card>
      )}

      <Card title={table.data ? `${num(total)} pairs` : 'Pairs'} flush>
        {table.error ? <LoadError error={table.error} onRetry={table.reload} />
          : !table.data ? <Loading />
          : !items.length ? <Empty>No pairs match. Lower the minimum cases or reset the filters.</Empty>
          : <div className={table.loading ? 'opacity-60' : ''}><SignalTable items={items} onSelect={onOpenSignal} /></div>}
        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-line text-sm text-muted">
            <span>{num(page * PAGE_SIZE + 1)} to {num(Math.min(total, (page + 1) * PAGE_SIZE))} of {num(total)}</span>
            <span className="flex gap-2">
              <button className="btn px-2" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft className="w-4 h-4" /></button>
              <button className="btn px-2" aria-label="Next page" disabled={page >= lastPage} onClick={() => setPage(page + 1)}><ChevronRight className="w-4 h-4" /></button>
            </span>
          </div>
        )}
      </Card>
    </Page>
  );
}
