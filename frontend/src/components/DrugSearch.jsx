import React, { useId, useState } from 'react';
import { Search } from 'lucide-react';
import { searchDrugs, searchReactions } from '../api/client';
import { num, term, useAsync } from '../lib';
import { drugInfo, effectName, matchEffects, plainEffect } from '../plain';

/** Suggests drugs (`onSelect`), side effects (`onEffect`), or both. */
export default function DrugSearch({ onSelect, onEffect, placeholder = 'Search a drug or side effect', large = false, className = 'w-full sm:w-80' }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const list = useId();
  const q = query.trim();
  const { data, loading, error } = useAsync(() => (q.length < 2 ? null : Promise.all([
    onSelect ? searchDrugs(q, 25) : { items: [] }, onEffect ? searchReactions(q) : { items: [] },
  ])), [q], 200);
  const names = onEffect && q.length >= 2 ? [...new Set([...matchEffects(q), ...(data?.[1].items || []).map((r) => r.pt)])].slice(0, 5) : [];
  // Whole-name matches come first, then the most reported. A brand name therefore leads to its ingredient,
  // and an ingredient is not outranked by a bigger drug it is only combined with.
  const wanted = q.toUpperCase();
  const partial = (d) => (d.drug_key === wanted || d.matched_reported_name === wanted ? 0 : d.drug_key.startsWith(wanted) ? 1 : 2);
  // Misspelt and one-off names have a handful of reports; list them only when nothing better matches
  const known = (data?.[0].items || []).filter((d) => d.cases_any_role >= 50);
  const found = [...(known.length || names.length ? known : data?.[0].items || [])].sort((a, b) => partial(a) - partial(b) || b.cases_any_role - a.cases_any_role).slice(0, 5);
  const drugs = found.map((d) => ({
    key: `d-${d.drug_key}`, choose: () => onSelect(d.drug_key), title: term(d.drug_key), kind: 'Drug',
    note: drugInfo(d.drug_key) ? `${drugInfo(d.drug_key).brands}, for ${drugInfo(d.drug_key).use}`
      : d.matched_reported_name && d.matched_reported_name !== d.drug_key ? `Also called ${term(d.matched_reported_name)}` : `${num(d.cases_any_role)} reports`,
  }));
  const effects = names.map((name) => ({ key: `e-${name}`, choose: () => onEffect(name), title: effectName(name), kind: 'Side effect', note: plainEffect(name) && `Medical term: ${term(name)}` }));
  const exactEffect = effects[0]?.title.toLowerCase() === q.toLowerCase();
  const items = !exactEffect && found.some((d) => partial(d) < 2) ? [...drugs, ...effects] : [...effects, ...drugs];
  const show = open && q.length >= 2;

  const choose = (item) => { if (item) { item.choose(); setQuery(''); setOpen(false); } };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(items.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter' && !loading) choose(items[active]);
    else if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div className={`relative ${className}`} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Search className={`absolute text-muted ${large ? 'w-5 h-5 left-4 top-[1.125rem]' : 'w-4 h-4 left-3 top-3'}`} aria-hidden="true" />
      <input
        type="text" role="combobox" aria-expanded={show} aria-controls={list} aria-label={placeholder}
        aria-activedescendant={show && items[active] ? `${list}-${active}` : undefined}
        className={`field w-full ${large ? 'h-14 pl-12 text-base rounded-xl border-transparent' : 'pl-9'}`} placeholder={placeholder} value={query} onKeyDown={onKeyDown}
        onFocus={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }}
      />
      {show && (
        <ul id={list} role="listbox" className="absolute z-30 mt-2 w-full card text-ink shadow-xl overflow-hidden py-1">
          {items.map((item, i) => (
            <li
              key={item.key} id={`${list}-${i}`} role="option" aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} onClick={() => choose(item)} onMouseEnter={() => setActive(i)}
              className={`px-4 py-2.5 text-sm cursor-pointer flex justify-between gap-3 ${i === active ? 'bg-sunken' : ''}`}
            >
              <span className="min-w-0">
                <span className="block font-medium truncate">{item.title}</span>
                {item.note && <span className="block text-xs text-muted truncate">{item.note}</span>}
              </span>
              {onSelect && onEffect && <span className="text-xs text-muted shrink-0 mt-0.5">{item.kind}</span>}
            </li>
          ))}
          {!items.length && <li className="px-3 py-2 text-sm text-muted">{loading ? 'Searching…' : error ? 'Search is unavailable.' : 'Nothing found. Check the spelling.'}</li>}
        </ul>
      )}
    </div>
  );
}
