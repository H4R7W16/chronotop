import { Link } from 'react-router-dom';
import { appBasePath } from '../../config.js';
import {
  chronology, layers, panels, question, railYears, regionIds, stationsFor, stopNotes, townNames,
  type Layers, type Panel, type SourceId, type View, type Year,
} from '../../content/railway.js';
import { Icon, Write, type WorkingProps } from './Shared.js';

export function Geography({ town, year, selected, read }: Panel & {
  selected: Layers; read?: (ids: SourceId[]) => void;
}) {
  const sites = stationsFor(town, year, selected);
  const image = (name: string) => <img alt="" data-rail={name} draggable={false}
    src={appBasePath + 'rail/' + town + '-' + name + '.svg'} width="1000" height="520" />;
  const es = town === 'es';
  return <div className="rail-geography" role="group" aria-label={'Karte ' + townNames[town] + ' bis ' + year}>
    {selected.base && image('plan')}
    {image('river')}
    {selected.traffic && !es && image('road')}
    {selected.traffic && year > 1844 && image('track')}
    <span className="rail-north" aria-label="Norden">N</span>
    <span className={'rail-river rail-river-' + town}>{es ? 'Neckar' : 'Fils'}</span>
    <span className="rail-scale">500 m</span>
    <svg aria-hidden="true" className="rail-leaders" viewBox="0 0 1000 520">
      {sites.map(({ id, layer, point: [x,y], caption: [a,b] }) => <g key={id} data-layer={layer}>
        <line x1={x} y1={y} x2={a} y2={b} stroke="white" strokeWidth="8" />
        <line x1={x} y1={y} x2={a} y2={b} stroke="currentColor" strokeWidth="4" />
        <circle cx={x} cy={y} r={13} fill="currentColor" stroke="white" strokeWidth={4} />
      </g>)}
    </svg>
    {sites.map(site => {
      const [x,y] = site.caption;
      const style = { left: x/10 + '%', top: y/5.2 + '%' };
      return read ? <button className="rail-site" data-layer={site.layer} style={style} key={site.id}
        title={site.sources.join(' · ') + ' ansehen'} onClick={() => read(site.sources)}>
        <span>{site.label}</span>
      </button> : <span className="rail-site" data-layer={site.layer} style={style} key={site.id}><span>{site.label}</span></span>;
    })}
  </div>;
}

function TownCard({ town, year, work, read, edit }: Panel & WorkingProps) {
  const label = townNames[town];
  const [sentence, id] = stopNotes[town][year];
  const key = town + '-' + year;
  const event = town === 'es' ? 'nf-e02' : year >= 1887 ? 'eb-e08' : 'eb-e07';
  return <article className="rail-town rail-card" aria-label={label + ' ' + year}>
    <div className="rail-town-header">
      <h3>{label} <span>· {year}</span></h3>
      <Link to={'/learn/' + regionIds[town] + '?event=' + event} aria-label={label + ' im Modul öffnen'} title="Untersuchung verlassen und Ort im Modul ansehen">
        Zum Modul <Icon name="open" />
      </Link>
    </div>
    <Geography town={town} year={year} selected={work.layers} read={read} />
    <div className="rail-town-body">
      <button className="rail-finding" onClick={() => read([id])}>
        <span className="rail-code">{id}</span><span>{sentence}</span>
      </button>
      <Write label="Meine Beobachtung" name={'Beobachtung ' + label + ' ' + year}
        value={work.observations[key] ?? ''} hint="Was fällt dir hier auf?"
        change={value => edit(s => ({ ...s, observations: { ...s.observations, [key]: value } }))} />
    </div>
  </article>;
}

export function Compare(props: WorkingProps) {
  const { work, edit, level } = props;
  const { view, year, peer } = work;
  const pair = panels(view, year, peer);
  const both = view === 'both';
  const traffic = work.layers.traffic;
  return <>
    <div className="rail-intro">
      <h2>{question}</h2>
      <p>{level === 'sek1' ? 'Wechsle das Jahr und tippe auf einen Ort in der Karte. Was änderte sich für die Menschen dort?'
        : 'Vergleiche Standortbedingungen und Veränderungen. Trenne Kartenbeobachtung und historische Deutung.'}</p>
    </div>
    <div className="rail-years" role="group" aria-label={both ? 'Gemeinsames Jahr' : 'Jahr rechts'}>
      {railYears.map(date => <button key={date} aria-label={String(date)} aria-pressed={year === date}
        onClick={() => edit(s => ({ ...s, year: date, peer: !both && date === pair[0].year ? s.year : s.peer }))}>
        <span className="rail-year-dot"/><strong>{date}</strong><span className="rail-year-note">{chronology[date]}</span>
      </button>)}
    </div>
    <div className="rail-toolbar">
      <div className="rail-view">
        <select aria-label="Kartenvergleich" value={view} onChange={event => {
          const next = event.target.value as View;
          edit(s => ({...s, view:next}));
        }}>
          <option value="both">Beide Orte · gleiches Jahr</option>
          <option value="es">Esslingen · zwei Jahre</option>
          <option value="eb">Ebersbach · zwei Jahre</option>
        </select>
        {!both && <label>Links
          <select aria-label="Vergleichsjahr links" value={pair[0].year} onChange={event => {
            const value = Number(event.target.value) as Year;
            edit(s => ({ ...s, peer: value }));
          }}>
            {railYears.filter(date => date !== year).map(date => <option key={date}>{date}</option>)}
          </select>
        </label>}
      </div>
      <div className="rail-layers" role="group" aria-label="Ebenen für beide Karten">
        {(Object.keys(layers) as (keyof Layers)[]).map(key => <button key={key} aria-pressed={work.layers[key]}
          onClick={() => edit(s => ({ ...s, layers: { ...s.layers, [key]: !s.layers[key] } }))}>
          <span className="rail-swatch" data-layer={key}>{work.layers[key] && <Icon name="check"/>}</span>
          {layers[key]}
        </button>)}
      </div>
    </div>
    {!both && <p className="rail-map-hint">Die Zeitleiste steuert die rechte Karte. Links wählst du das Vergleichsjahr.</p>}
    <div className="rail-towns" aria-live="polite">
      {pair.map((panel,i) => <TownCard key={i} {...panel} {...props} />)}
    </div>
    <div className="rail-legend">
      {traffic && pair.some(p => p.year > 1844) && <span><i className="rail-track-key"/>Bahn</span>}
      {traffic && view !== 'es' && <span><i className="rail-road-key"/>Alte Straße</span>}
      <span>Spuren bis zum gewählten Jahr · heutige Lage, vereinfacht</span>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap-Mitwirkende</a>
    </div>
    <details className="rail-details">
      <summary>Wie liest man die Karten?</summary>
      <p>Beide Karten zeigen 3,6 km Breite, Norden ist oben. Linien und Punkte sind Orientierungshilfen.
        Die Bahn folgt ungefähr der heutigen Strecke. Die alte Straße ist nach dem Ebersbacher Geschichtspfad
        rekonstruiert (S. 29–30, 38–40). Gewässer, Straßen und Grünflächen zeigen heutige Verhältnisse.
        Auch der Neckar hat seinen Lauf verändert.</p>
      <p>Ein Punkt zeigt einen Ortsbezug, keine genaue Adresse oder Grundstücksgrenze.
        Frühere Spuren bleiben für den Vergleich sichtbar. Daraus folgt kein Fortbestand eines Betriebs.
        Die Zeitstände bündeln Ereignisse bis zum jeweiligen Jahr. Bild E4 und Rückblick B5 sind nur ungefähr datierbar.</p>
      <p>Die Strecke führte von Cannstatt nach Esslingen (1845), weiter nach Plochingen (1846) und über Ebersbach
        nach Süßen (1847). Vergleiche E2 und B2.
        Kartengrundlage © OpenStreetMap-Mitwirkende, ODbL 1.0, Stand 16.12.2026. Straßenrekonstruktion Chronotop, CC BY-SA 4.0.</p>
    </details>
    <div className="rail-hypothesis rail-card">
      <Write label="Erste Vermutung" value={work.hypothesis} hint="Für … könnte die Bahn … bedeutet haben, weil …"
        change={hypothesis => edit(s => ({ ...s, hypothesis }))} />
    </div>
  </>;
}
