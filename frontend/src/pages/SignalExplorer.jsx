import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import SignalScatter from '../components/SignalScatter';
import DrugSearch from '../components/DrugSearch';
import SignalTable, { drugLabel } from '../components/SignalTable';
import RolePolicy from '../components/RolePolicy';
import { Card, Empty, LoadError, Loading, Page, Segmented, Toggle } from '../components/ui';
import { fetchSignals } from '../api/client';
import { reportingCaution, download, errorText, MIN_BACKGROUND, num, term, useAsync } from '../lib';
import { effectName, plainEffect } from '../plain';

const PAGE_SIZE = 25;
const DEFAULTS = { drug: '', reaction: '', issues: false, minCases: '100', status: 'STANDS_OUT', sortBy: 'observed_cases', stable: true };
const EVERYDAY = ['ALOPECIA', 'WEIGHT INCREASED', 'WEIGHT DECREASED', 'INSOMNIA', 'HEADACHE', 'PRURITUS', 'ARTHRALGIA', 'MYALGIA', 'DEPRESSION', 'MEMORY IMPAIRMENT', 'HYPERTENSION', 'VISION BLURRED'];
const CSV_COLUMNS = ['drug_name', 'reaction_term', 'observed_cases', 'expected_cases', 'background_cases', 'ROR', 'ROR_CI_lower', 'ROR_CI_upper', 'PRR', 'chi2_yates', 'screening_status', 'stands_out', 'treated_illness', 'label_id', 'caution'];

const Field = ({ label, children }) => <label className="block text-sm text-muted min-w-0"><span className="block mb-1.5">{label}</span>{children}</label>;

function Explorer({ effect, rolePolicy, onRolePolicy, darkMode, onOpenSignal, navigate, expert, onExpert }) {
  // One side effect has fewer pairs than the whole list, so it can start from fewer reports
  const start = effect ? { ...DEFAULTS, minCases: '10', sortBy: 'ROR_CI_lower' } : DEFAULTS;
  const [filters, setFilters] = useState(start);
  const [page, setPage] = useState(0);
  const [view, setView] = useState('table');
  const [exportState, setExportState] = useState(null);
  const set = (key) => (e) => { setFilters((f) => ({ ...f, [key]: e.target.value })); setPage(0); };

  const query = {
    rolePolicy, drug: filters.drug.trim(), reaction: effect || filters.reaction.trim(),
    exactReaction: Boolean(effect), hideIssues: !filters.issues && !effect && !filters.reaction.trim(), status: filters.status, sortBy: filters.sortBy,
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
      const csv = [CSV_COLUMNS.join(','), ...rows.map((x) => ({ ...x, caution: reportingCaution(x)?.facts })).map((r) => CSV_COLUMNS.map((c) => (typeof r[c] === 'string' ? `"${r[c].replace(/"/g, '""')}"` : r[c] ?? '')).join(','))].join('\n');
      download(`pharmasafe_signals_${rolePolicy}.csv`, csv, 'text/csv');
      setExportState(null);
    } catch (err) { setExportState(errorText(err)); }
  };

  const open = (signal) => onOpenSignal(signal, rolePolicy);
  const reset = () => { setFilters(start); onRolePolicy('primary'); setPage(0); };
  const name = effect && effectName(effect);
  const shownView = expert ? view : 'table';
  const pairs = shownView === 'chart' ? plot : table;
  const openEffect = (chosen) => navigate('signals', chosen);
  return (
    <Page
      title={effect ? name : 'Look up a side effect'}
      intro={effect ? `Which drugs is this reported with more than usual?${plainEffect(effect) ? ` The medical term is "${term(effect)}".` : ''}`
        : 'See which drugs it is reported with more than usual.'}
      actions={expert && <button className="btn" onClick={exportCsv} disabled={!items.length || exportState === 'working'}><Download className="w-4 h-4" />{total > 1000 ? 'Export top 1,000' : 'Export CSV'}</button>}
    >
      {exportState && exportState !== 'working' && <p role="alert" className="text-sm text-flag">Export failed. {exportState}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <DrugSearch key={effect} className="w-full sm:w-96" onEffect={openEffect} placeholder={effect ? 'Look up another side effect' : 'Look up a side effect, such as hair loss'} />
        {effect && <a href="#/signals" className="link text-sm">See all side effects</a>}
      </div>
      {!effect && (
        <ul className="flex flex-wrap gap-2" aria-label="Everyday side effects">
          {EVERYDAY.map((x) => <li key={x}><button className="btn rounded-full" onClick={() => openEffect(x)}>{effectName(x)}</button></li>)}
        </ul>
      )}
      {expert && (
        <div className="card p-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Drug contains"><input className="field w-full" value={filters.drug} onChange={set('drug')} placeholder="Any drug" /></Field>
          {!effect && <Field label="Medical term contains"><input className="field w-full" value={filters.reaction} onChange={set('reaction')} placeholder="Any term" /></Field>}
          <Field label="Order by">
            <select className="field w-full" value={filters.sortBy} onChange={set('sortBy')}>
              <option value="ROR_CI_lower">ROR, lower 95% limit</option><option value="observed_cases">Reports</option>
              <option value="ROR">ROR</option><option value="PRR">PRR</option><option value="chi2_yates">Chi-square</option>
            </select>
          </Field>
          <Field label="Show">
            <select className="field w-full" value={filters.status} onChange={set('status')}>
              <option value="STANDS_OUT">Stands out</option><option value="POTENTIAL_SIGNAL">All signals, including weak ones</option><option value="NOT_FLAGGED">Pairs that are not signals</option><option value="All">All pairs</option>
            </select>
          </Field>
          <Field label="Minimum reports"><input className="field w-full" type="number" min="0" value={filters.minCases} onChange={set('minCases')} /></Field>
          <RolePolicy value={rolePolicy} onChange={(v) => { onRolePolicy(v); setPage(0); }} />
          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Toggle checked={filters.stable} onChange={(stable) => { setFilters((f) => ({ ...f, stable })); setPage(0); }}>Hide unreliable comparisons (under {MIN_BACKGROUND} cases without the drug)</Toggle>
            {!effect && <Toggle checked={filters.issues} onChange={(issues) => { setFilters((f) => ({ ...f, issues })); setPage(0); }}>Include product problems</Toggle>}
            <button className="link text-sm ml-auto" onClick={reset}>Reset</button>
          </div>
        </div>
      )}

      <Card flush title={!table.data ? 'Loading' : filters.status !== 'STANDS_OUT' ? `${num(total)} pairs` : effect ? `${num(total)} ${total === 1 ? 'drug' : 'drugs'}` : 'Side effects that stand out'}
        note={shownView === 'chart' ? `${total > 200 ? 'The first 200' : 'All'} in this order. Further right means more cases, higher means it stands out more.` : filters.sortBy === 'ROR_CI_lower' ? 'Clearest first. Select one to see what it means.' : 'Select one to see what it means.'}
        actions={(
          <div className="flex flex-wrap items-center gap-4">
            {expert ? <Segmented label="View" options={[['table', 'List'], ['chart', 'Chart']]} value={view} onChange={setView} />
              : <Segmented label="Order" options={[['observed_cases', 'Most reports'], ['ROR_CI_lower', 'Most unusual']]} value={filters.sortBy} onChange={(sortBy) => { setFilters((f) => ({ ...f, sortBy })); setPage(0); }} />}
            <Toggle checked={expert} onChange={(on) => { if (!on) setFilters(start); setPage(0); onExpert(on); }}>Expert details</Toggle>
          </div>
        )}>
        {pairs.error ? <LoadError error={pairs.error} onRetry={pairs.reload} />
          : !pairs.data ? <Loading />
          : !pairs.data.items.length ? <Empty>{effect ? 'No drug stands out for this with enough reports.' : 'Nothing matches these filters.'}</Empty>
          : shownView === 'chart' ? <div className="px-5 pb-5"><SignalScatter items={plot.data.items} onSelect={open} darkMode={darkMode} /></div>
          : <div className={table.loading ? 'opacity-60' : ''}><SignalTable items={items} onSelect={open} expert={expert} {...(effect ? { label: drugLabel, heading: 'Drug' } : {})} /></div>}
        {shownView === 'table' && total > PAGE_SIZE && (
          <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-line text-sm text-muted">
            <span>{num(page * PAGE_SIZE + 1)} to {num(Math.min(total, (page + 1) * PAGE_SIZE))} of {num(total)}</span>
            <span className="flex gap-2">
              <button className="btn px-2.5" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft className="w-4 h-4" /></button>
              <button className="btn px-2.5" aria-label="Next page" disabled={page >= lastPage} onClick={() => setPage(page + 1)}><ChevronRight className="w-4 h-4" /></button>
            </span>
          </div>
        )}
      </Card>
    </Page>
  );
}

// "#/signals/FATIGUE" opens the drugs for one side effect
export default function SignalExplorer({ param, ...rest }) {
  return <Explorer key={param || ''} effect={param ? param.toUpperCase() : null} {...rest} />;
}
