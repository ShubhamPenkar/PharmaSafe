import React, { useId, useState } from 'react';
import { Search } from 'lucide-react';
import { fetchConditions, searchBrands, searchDrugs, searchReactions } from '../api/client';
import { num, term, useAsync } from '../lib';
import { drugInfo, drugTitle, effectName, matchEffects, plainEffect } from '../plain';

/** Suggests drugs (`onSelect`), side effects (`onEffect`) and diseases (`onCondition`), whichever are given. */
export default function DrugSearch({ onSelect, onEffect, onCondition, placeholder = onCondition ? 'Drug, disease or side effect' : 'Search a drug or side effect', large = false, className = 'w-full sm:w-80' }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const list = useId();
  const q = query.trim();
  const { data, loading, error } = useAsync(() => (q.length < 2 ? null : Promise.all([
    onSelect ? searchDrugs(q, 25) : { items: [] }, onEffect ? searchReactions(q) : { items: [] }, onCondition ? fetchConditions().catch(() => []) : [],
    onSelect ? searchBrands(q).catch(() => []) : [],
  ])), [q], 200);
  const names = onEffect && q.length >= 2 ? [...new Set([...matchEffects(q), ...(data?.[1].items || []).map((r) => r.pt)])].slice(0, 5) : [];
  // Whole-name matches come first, then the most reported. A brand name therefore leads to its ingredient,
  // and an ingredient is not outranked by a bigger drug it is only combined with.
  const wanted = q.toUpperCase();
  const partial = (d) => (d.other_name || d.drug_key === wanted || d.matched_reported_name === wanted ? 0 : d.drug_key.startsWith(wanted) ? 1 : 2);
  // Indian brands: one line per ingredient we have reports on, naming the brand it came from
  const exactBrand = (data?.[3] || []).some((b) => b.exact);
  const brands = (data?.[3] || []).filter((b) => b.exact || !exactBrand).flatMap((b) => b.ingredients.filter((i) => i.reports > 0).map((i) => {
    const others = b.ingredients.filter((o) => o !== i).map((o) => o.name.toLowerCase());
    const few = i.reports < 100 ? `. Only ${num(i.reports)} reports` : '';
    return { key: `b-${b.brand}-${i.drug_key}`, drug: i.drug_key, choose: () => onSelect(i.drug_key), title: drugTitle(i.drug_key), kind: 'Brand', note: `${others.length ? `In ${term(b.brand)}, with ${others.join(' and ')}` : `${term(b.brand)} contains this`}${few}` };
  })).filter((b, i, all) => all.findIndex((o) => o.drug === b.drug) === i).slice(0, 5);
  // Misspelt and one-off names have a handful of reports; list them only when nothing better matches
  const known = (data?.[0].items || []).filter((d) => d.cases_any_role >= 50);
  const found = [...(known.length || names.length || brands.length ? known : data?.[0].items || [])].sort((a, b) => partial(a) - partial(b) || b.cases_any_role - a.cases_any_role).slice(0, 5);
  const drugs = found.filter((d) => !brands.some((b) => b.drug === d.drug_key)).map((d) => ({
    key: `d-${d.drug_key}`, choose: () => onSelect(d.drug_key), title: drugTitle(d.drug_key), kind: 'Drug',
    note: drugInfo(d.drug_key) ? `${drugInfo(d.drug_key).brands}, for ${drugInfo(d.drug_key).use}`
      : d.matched_reported_name && d.matched_reported_name !== d.drug_key ? `Also called ${term(d.matched_reported_name)}` : `${num(d.cases_any_role)} reports`,
  }));
  const effects = names.map((name) => ({ key: `e-${name}`, choose: () => onEffect(name), title: effectName(name), kind: 'Side effect', note: plainEffect(name) && `Medical term: ${term(name)}` }));
  const conditions = (data?.[2] || []).filter((c) => [c.name, ...c.also].some((n) => n.toLowerCase().includes(q.toLowerCase())))
    .map((c) => ({ key: `c-${c.id}`, choose: () => onCondition(c.id), title: c.name, kind: 'Disease', note: 'See the drugs people use for it' }));
  const exactEffect = effects[0]?.title.toLowerCase() === q.toLowerCase();
  const items = [...conditions, ...(exactBrand ? brands : []), ...(!exactEffect && found.some((d) => partial(d) < 2) ? [...drugs, ...effects] : [...effects, ...drugs]), ...(exactBrand ? [] : brands)].slice(0, 8);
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
          {brands.length > 0 && <li role="presentation" className="px-4 py-2 border-t border-line text-xs text-muted">Our Indian brand list is unofficial and names two ingredients at most. Check the pack.</li>}
          {!items.length && <li className="px-3 py-2 text-sm text-muted">{loading ? 'Searching…' : error ? 'Search is unavailable.' : 'Nothing found. Check the spelling.'}</li>}
        </ul>
      )}
    </div>
  );
}
