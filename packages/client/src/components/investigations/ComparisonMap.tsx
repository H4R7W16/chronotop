import { useId } from 'react';
import type { Comparison, ComparisonWork } from '../../investigations/comparison.js';
import { AtlasIcon } from '../layout/AtlasIcon.js';

type MapProps = { item: Comparison; w: ComparisonWork };
type Select = (id: string) => void;

export function ComparisonMap({ item, w, select }: MapProps & { select?: Select }) {
  const { origin, places } = item.spec;
  const grid = useId();
  const x = (n: number) => n * 4.2;
  const y = (n: number) => n * 2.2;
  const label = (n: number) => n > 69 ? { x: -32, textAnchor: 'end' as const } : { x: 32, textAnchor: 'start' as const };
  const names = places.map(p => p.name + ' ' + p.year).join(', ');
  return <figure className="compare-diagram">
    <div>
      <svg viewBox="0 0 420 220" role="img" aria-label={origin ? 'Verbindungen von ' + origin.name + ' nach ' + names : 'Orte im Vergleich · ' + names}>
        <defs>
          <pattern id={grid} width="21" height="22" patternUnits="userSpaceOnUse">
            <path d="M21 0H0V22" fill="none" stroke="#1b5850" strokeOpacity=".12"/>
          </pattern>
        </defs>
        <rect width="420" height="220" fill={'url(#' + grid + ')'}/>
        {origin && <>
          {places.map(p => <path key={p.id} strokeWidth="3" strokeDasharray="7 5"
            stroke={select && p.id !== w.active ? '#8aa5a0' : '#216660'}
            d={'M' + x(origin.point[0]) + ' ' + y(origin.point[1]) + 'L' + x(p.point[0]) + ' ' + y(p.point[1])}/>)}
          <g transform={'translate(' + x(origin.point[0]) + ' ' + y(origin.point[1]) + ')'}>
            <rect x="-9" y="-9" width="18" height="18" transform="rotate(45)" fill="#a96c20" stroke="#fff" strokeWidth="2"/>
            <text x={origin.point[0] > 45 ? -20 : 20} y="6" textAnchor={origin.point[0] > 45 ? 'end' : 'start'}>{origin.name}</text>
          </g>
        </>}
        {places.map((p,i) => {
          const selected = select && p.id === w.active;
          const refs = w.entries[p.id].refs;
          return <g key={p.id} transform={'translate(' + x(p.point[0]) + ' ' + y(p.point[1]) + ')'}>
            {selected && <circle r="21" fill="none" stroke="#842e32" strokeWidth="1.5"/>}
            <circle r="15" fill={selected ? '#842e32' : '#1c625e'} stroke="white" strokeWidth="2"/>
            <text textAnchor="middle" y="5" className="cmp-index">{i + 1}</text>
            <text {...label(p.point[0])} y="-2">{p.name}</text>
            <text {...label(p.point[0])} className="cmp-year" y="16">{p.year}{refs.length > 0 && ' · ' + refs.join(' ')}</text>
          </g>;
        })}
        <g transform="translate(395 28)" fill="#274845">
          <path d="M0 -13 6 6 0 2 -6 6Z"/><text y="20" className="cmp-year" textAnchor="middle">N</text>
        </g>
      </svg>
      {select && places.map(p => <button key={p.id} type="button" className="compare-point"
        aria-label={p.name + ' auf der Karte auswählen'} aria-pressed={p.id === w.active}
        style={{left:p.point[0]+'%', top:p.point[1]+'%'}} onClick={() => select(p.id)}/>)}
    </div>
    <figcaption>{origin ? 'Schematische Verbindungen · kein genauer Verlauf' : 'Schematische Lage der Orte'} · ohne Maßstab</figcaption>
  </figure>;
}

export function Findings({ item, w, onEdit }: MapProps & { onEdit?: Select }) {
  return <div className="compare-findings">
    {item.spec.places.map((p,i) => {
      const row = w.entries[p.id];
      return <div key={p.id} className="compare-answer">
        <h3><span className="study-number">{i+1}</span>{p.name} · {p.year}
          {onEdit && <button type="button" aria-label={p.name + ' bearbeiten'} onClick={() => onEdit(p.id)}>
            <AtlasIcon name="edit" size={17}/>
          </button>}
        </h3>
        <p>{row.claim.trim() || 'Beschriftung noch offen'}</p>
        <small>Belege · {row.refs.join(', ') || 'noch keine ausgewählt'}</small>
      </div>;
    })}
  </div>;
}
