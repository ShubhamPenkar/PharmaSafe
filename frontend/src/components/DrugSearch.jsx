import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { searchDrugs } from '../api/client';
import { num, useAsync } from '../lib';

export default function DrugSearch({ onSelect, placeholder = 'Search ingredient or brand name' }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const q = query.trim();
  const { data, loading, error } = useAsync(() => (q.length >= 2 ? searchDrugs(q, 25) : null), [q], 200);
  // Whole-name matches come first, then the most reported. A brand name therefore leads to its ingredient,
  // and an ingredient is not outranked by a bigger drug it is only combined with.
  const wanted = q.toUpperCase();
  const partial = (d) => (d.drug_key === wanted || d.matched_reported_name === wanted ? 0 : d.drug_key.startsWith(wanted) ? 1 : 2);
  const items = [...(data?.items || [])].sort((a, b) => partial(a) - partial(b) || b.cases_any_role - a.cases_any_role).slice(0, 8);
  const show = open && q.length >= 2;

  const choose = (item) => { if (item) { onSelect(item.drug_key); setQuery(''); setOpen(false); } };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(items.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter' && !loading) choose(items[active]);
    else if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div className="relative w-full sm:w-80" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted" aria-hidden="true" />
      <input
        type="text" role="combobox" aria-expanded={show} aria-controls="drug-options" aria-label={placeholder}
        aria-activedescendant={show && items[active] ? `drug-option-${active}` : undefined}
        className="field w-full pl-9" placeholder={placeholder} value={query} onKeyDown={onKeyDown}
        onFocus={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }}
      />
      {show && (
        <ul id="drug-options" role="listbox" className="absolute z-30 mt-1 w-full card shadow-lg overflow-hidden py-1">
          {items.map((item, i) => (
            <li
              key={item.drug_key} id={`drug-option-${i}`} role="option" aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} onClick={() => choose(item)} onMouseEnter={() => setActive(i)}
              className={`px-3 py-2 text-sm cursor-pointer flex justify-between gap-3 ${i === active ? 'bg-sunken' : ''}`}
            >
              <span className="min-w-0">
                <span className="block font-medium truncate">{item.drug_key}</span>
                {item.matched_reported_name && item.matched_reported_name !== item.drug_key && (
                  <span className="block text-xs text-muted truncate">Reported as {item.matched_reported_name}</span>
                )}
              </span>
              <span className="text-muted tabular-nums shrink-0">{num(item.cases_any_role)}</span>
            </li>
          ))}
          {!items.length && <li className="px-3 py-2 text-sm text-muted">{loading ? 'Searching…' : error ? 'Search is unavailable.' : 'No matching drug.'}</li>}
        </ul>
      )}
    </div>
  );
}
