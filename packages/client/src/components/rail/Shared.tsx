import type { ReactNode } from 'react';
import { type Level, type SourceId, type Study } from '../../content/railway.js';
import type { Change } from '../../store/railStudy.js';

export interface WorkingProps {
  work: Study;
  level: Level;
  edit: (change: Change) => void;
  read: (ids: SourceId[]) => void;
}

export function Write({label, value, change, hint, rows = 2, name, children}: {
  label: string; value: string; change: (value: string) => void;
  hint?: string; rows?: number; name?: string; children?: ReactNode;
}) {
  return <label className="rail-write">
    <strong>{label}</strong>
    {children}
    <textarea rows={rows} aria-label={name ?? label} placeholder={hint} value={value}
      onChange={event => change(event.currentTarget.value)} />
  </label>;
}

export function Train() {
  return <svg className="rail-engine" width="56" height="42" viewBox="0 0 64 48" fill="none"
    stroke="currentColor" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" aria-hidden="true">
    <path d="M3 42h58M8 32h47l4 4h-7M9 32V13h13v17M6 13h19M13 18h5v7h-5zM22 20h23q5 0 5 5v5M27 20v-3a4 4 0 0 1 8 0v3M41 20v-6l-3-6h10l-3 6v6M50 24h4v6M28 25h10M4 28h5"/>
    <path d="M11 35a6 6 0 1 0 12 0 6 6 0 1 0-12 0M26 35a6 6 0 1 0 12 0 6 6 0 1 0-12 0M42 37a4 4 0 1 0 8 0 4 4 0 1 0-8 0M17 35h15"/>
    <path d="M39 4C35 1 31 6 25 4" opacity=".76"/>
  </svg>;
}

const paths = {
  close: 'M6 6 18 18M6 18 18 6',
  next: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  check: 'm4 12 5 5 11-11',
  sheet: 'M5 3h10l4 4v14H5zM14 3v6h5M9 13h6M9 17h4',
  save: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  open: 'M9 5H5v14h14v-4M14 4h6v6m0-6L10 14',
  zoom: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6m-3-3v6',
  pin: 'M6 3h12v18l-6-4-6 4z',
  plus: 'M5 12h14M12 5v14',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 16v-5M12 7v.5',
};
export function Icon({name}: {name: keyof typeof paths}) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.85" aria-hidden="true"><path d={paths[name]} /></svg>;
}
