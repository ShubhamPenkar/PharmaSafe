import React from 'react';
import { POLICIES } from '../lib';

export default function RolePolicy({ value, onChange }) {
  return (
    <label className="block text-sm text-muted" title="Reports list every drug a person took and mark which ones are suspected">
      <span className="block mb-1.5">Count a drug as</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="field w-full">
        {Object.entries(POLICIES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
      </select>
    </label>
  );
}
