import { useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { appBasePath } from '../../config.js';
import {
  citation, marks, markNames, mapPrompt, passages, siteNames, sites,
  type BurgMap, type Site, type Mark, type RefId, type SiteDecision, type MapChange,
} from '../../content/burgMap.js';
import type { PilotLevel } from '../../content/burgPilot.js';

const drawings = {
  castle: 'M4 3v6l2 2-1 10h14l-1-10 2-2V3h-3v3h-3V3h-4v3H7V3zM6 11h12M10 21v-4a2 2 0 0 1 4 0v4',
  hint: 'M9 9a3 3 0 1 1 4.9 2.3c-1.6 1.2-1.9 1.7-1.9 3.2M12 17.5v.1',
  none: 'M5 12h14',
  compare: 'M12 2v20M9 5H3v14h6m6-14h6v14h-6',
  close: 'M5 5l14 14M19 5 5 19',
  page: 'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h6',
  print: 'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  back: 'm14 5-7 7 7 7',
  next: 'm10 5 7 7-7 7',
  plus: 'M5 12h14M12 5v14',
  check: 'm4 12 5 5L20 6',
  prompt: 'M6 18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-8l-6 4zM7 8h10M7 13h6',
  zoom: 'M16.5 16.5 21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM7.5 10.5h6M10.5 7.5v6',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6 2V5',
};

export function Icon({ name }: { name: keyof typeof drawings }) {
  return <svg className="burg-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {name === 'hint' && <circle cx="12" cy="12" r="9.5" strokeDasharray="3 3" />}
    <path d={drawings[name]} />
  </svg>;
}

export function markerLabel(site: Site, d: SiteDecision) {
  return [siteNames[site], d.mark === 'none' ? 'Nur Ortsname' : markNames[d.mark],
    ...d.refs.map(id => passages[id].id)].join(', ');
}

export function MarkerContent({ site, decision }: { site: Site; decision: SiteDecision }) {
  const { mark, refs } = decision;
  return <>
    <span className="burg-point-symbol" aria-hidden="true">
      {mark === 'hint' ? '?' : mark === 'castle' ? <Icon name="castle" /> : null}
    </span>
    <span className="burg-point-label">
      <strong>{siteNames[site]}</strong>
      <span>{mark === 'none' ? 'Nur Ortsname' : markNames[mark]}</span>
      {refs.length > 0 && <span className="burg-links">{refs.length > 2
        ? refs.length + ' Fundstellen' : refs.map(id => passages[id].id).join(' · ')}</span>}
    </span>
  </>;
}

interface MapProps {
  map: BurgMap;
  selected?: Site;
  onSelect?: (site: Site) => void;
}

export function SiteMap({ map, selected, onSelect }: MapProps) {
  return <figure className="burg-plan" aria-label="Heutige Ortsbezüge in Ebersbach">
    <img className="burg-base" src={appBasePath + 'burg/ebersbach.svg'} alt="Heutige Grundkarte von Ebersbach" />
    <span className="burg-today">Grundkarte von heute</span>
    <span className="burg-north" aria-label="Norden ist oben">N<svg width="16" height="19" viewBox="0 0 18 23" aria-hidden="true">
      <path d="M9 1 1 22l8-5 8 5z" fill="currentColor"/><path d="M9 4v12l6 3.5z" fill="white"/>
    </svg></span>
    {sites.map(site => {
      const row = map[site];
      const props = { className: 'burg-point', 'data-site': site, 'data-mark': row.mark };
      const content = <MarkerContent site={site} decision={row} />;
      return onSelect
        ? <button type="button" key={site} {...props} aria-label={markerLabel(site, row)}
            aria-pressed={selected === site} onClick={() => onSelect(site)}>{content}</button>
        : <span key={site} {...props}>{content}</span>;
    })}
    <span className="burg-scale">50 m</span>
    <a className="burg-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap-Mitwirkende</a>
    <figcaption className="sr-only">Die Veitskirche liegt nordwestlich des Burggartens. Deine Symbole zeigen eine Deutung dieser beiden heutigen Orte.</figcaption>
  </figure>;
}

const markHelp: Record<Mark, string> = {
  castle: 'Du trägst hier einen Burgstandort ein.',
  hint: 'Du markierst eine mögliche Spur.',
  none: 'Nur der heutige Ortsname bleibt stehen.',
};

interface EditorProps {
  map: BurgMap;
  site: Site;
  level: PilotLevel;
  edit: (change: MapChange) => void;
  select: (site: Site) => void;
  selectRef: (ref: RefId) => void;
  readOnly: boolean;
  comparison: ReactNode;
  banner?: ReactNode;
  quickRemove: boolean;
  noteRef: Ref<HTMLTextAreaElement>;
  promptRef: RefObject<HTMLDivElement | null>;
}

export function MapEditor({
  map, site, level, edit, select, selectRef, readOnly, comparison, banner, quickRemove, noteRef, promptRef,
}: EditorProps) {
  const choices = useRef<HTMLDivElement>(null);
  const current = map[site];
  const destination = site === 'church' ? 'zur Veitskirche' : 'zum Burggarten';
  return <section className="burg-editor" aria-label="Kartenentwurf">
    {banner}
    <SiteMap map={map} selected={site} onSelect={next => {
      select(next);
      requestAnimationFrame(() => choices.current?.scrollIntoView({ block: 'nearest' }));
    }} />
    <div className="burg-tools">
      <div className="burg-toolheading">
        <h3>{siteNames[site]}</h3>
        {comparison}
      </div>
      <div ref={choices} className="burg-choices" role="group" aria-label={'Zeichen für ' + siteNames[site]}>
        {marks.map(mark => <button key={mark} type="button" className="burg-choice" disabled={readOnly}
          aria-pressed={mark === current.mark} onClick={() => {
            edit({ mark });
            requestAnimationFrame(() => promptRef.current?.scrollIntoView({ block: 'nearest' }));
          }}>
          <Icon name={mark} />{markNames[mark]}
        </button>)}
      </div>
      <p className="burg-muted">{markHelp[current.mark]}</p>
      <div role="status" aria-label="Rückfrage" className="burg-prompt" ref={promptRef} tabIndex={-1}>
        <Icon name="prompt" />
        <span>{readOnly ? 'Du siehst die Vergleichsfassung. Was würdest du aus diesem Zeichen und den zugeordneten Belegen schließen?'
          : mapPrompt(site, current, level)}</span>
      </div>
      <div className="burg-linked" role="group" aria-label="Zugeordnete Fundstellen">
        <span>Fundstellen</span>
        {current.refs.length ? current.refs.map(id =>
          <span key={id} className="burg-chip">
            <button type="button" onClick={() => selectRef(id)} aria-label={citation(id) + ' nachlesen'}>{passages[id].id}</button>
            {quickRemove && !readOnly && <button type="button" aria-label={passages[id].id + ' als Beleg lösen · ' + siteNames[site]}
              title="Zuordnung lösen" onClick={() => edit({ ref: id, attach: false })}><Icon name="close" /></button>}
          </span>
        ) : <span>Noch keine zugeordnet</span>}
      </div>
      <label className="burg-field">
        <span>Meine Begründung {destination}</span>
        <textarea ref={noteRef} readOnly={readOnly} aria-label={'Meine Begründung ' + destination}
          value={current.note} onChange={event => edit({ note: event.target.value })} rows={2}
          placeholder={readOnly ? 'Keine Begründung eingetragen.' : level === 'sek1' ? 'Ich wähle dieses Zeichen, weil … Offen bleibt …' : 'Was trägt die Quelle? Wo liegen ihre Grenzen?'} />
      </label>
    </div>
  </section>;
}
