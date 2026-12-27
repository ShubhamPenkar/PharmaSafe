import React from 'react';
import { Badge, Card, Empty, LoadError, Loading, Page, PassBadge, Stat, StatRow } from '../components/ui';
import { fetchQualityReport } from '../api/client';
import { num, quarterRange, useAsync } from '../lib';

export default function DataQuality() {
  const { data, error, reload } = useAsync(fetchQualityReport, []);
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (!data.checks) return <Page title="Data quality"><Card><Empty>No audit found. Run the full pipeline to create one.</Empty></Card></Page>;

  const passed = data.checks.filter((c) => c.passed).length;
  const checks = [...data.checks].sort((a, b) => a.passed - b.passed);
  const loaded = data.silver?.quarters || [];
  const tables = Object.entries(data.silver?.tables || {}).filter(([, m]) => m.raw_rows != null);
  const kept = (m) => m.retained_rows ?? m.retained_report_versions;
  const archives = Object.entries(data.manifest_archives || {});
  const raw = tables.reduce((n, [, m]) => n + m.raw_rows, 0);
  const keptTotal = tables.reduce((n, [, m]) => n + kept(m), 0);
  return (
    <Page title="Data quality" intro="Where the data came from, what was removed, and whether the counts add up.">
      <StatRow>
        <Stat label="Checks passed" value={`${passed} of ${checks.length}`} note={`audited ${new Date(data.audit_timestamp).toLocaleDateString()}`} />
        <Stat label="Quarters loaded" value={`${loaded.length} of ${archives.length}`} note={quarterRange(loaded)} />
        <Stat label="Source rows" value={raw} note="across all tables" />
        <Stat label="Rows removed" value={raw - keptTotal} note={raw ? `${num((100 * (raw - keptTotal)) / raw, 2)}% duplicates and orphans` : null} />
      </StatRow>
      <Card title="Checks" note="Failures are listed first." flush>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Check</th><th>Detail</th><th>Result</th></tr></thead>
            <tbody>{checks.map((c) => <tr key={c.check}><td>{c.check}</td><td className="text-muted">{c.detail || '—'}</td><td><PassBadge passed={c.passed} /></td></tr>)}</tbody>
          </table>
        </div>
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
              <tr key={q}><td className="font-medium">{q}</td><td>{a.filename}</td><td className="num">{num(a.file_size_mb, 1)} MB</td>
                <td className="font-mono text-xs text-muted" title={a.sha256_checksum}>{a.sha256_checksum?.slice(0, 16)}…</td>
                <td>{loaded.includes(q) ? <Badge kind="good">Loaded</Badge> : <Badge>Not loaded</Badge>}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </Card>
    </Page>
  );
}
