import { useEffect, useRef, useState } from 'react';
import { appBasePath } from '../../config.js';
import { materials, moserScan, type PilotLevel } from '../../content/burgPilot.js';
import { citation, passages, refForSite, refs, siteNames, type MapChange, type RefId, type Site } from '../../content/burgMap.js';
import { Icon } from './BurgMap.js';

const labels = ['Moser · 1844', 'Stadt · 2024', 'M3 · Karte'];
// The full, unmodified scans stay available. The preview frames just the relevant lines.
const scans = {
  M1A: { page: 179, height: 4495, region: '190 2363 2020 409' },
  M1B: { page: 180, height: 4503, region: '385 1380 2022 338' },
};
type Scan = typeof scans[keyof typeof scans];

function Original({ scan }: { scan: Scan }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const url = appBasePath + 'burg/moser-' + scan.page + '.png';
  const [x, y, w, h] = scan.region.split(' ').map(Number);

  function focusPassage() {
    const box = viewport.current;
    if (!box) return;
    box.scrollTop = (y + h / 2) / scan.height * box.scrollHeight - box.clientHeight / 2;
    box.scrollLeft = (x + w / 2) / 2600 * box.scrollWidth - box.clientWidth / 2;
  }
  useEffect(() => { if (dialog.current?.open) focusPassage(); }, [zoom]);

  return <>
    <button className="burg-scan" type="button" aria-label={'Originalseite ' + scan.page + ' öffnen'}
      onClick={() => { setZoom(1); dialog.current?.showModal(); focusPassage(); }}>
      <svg viewBox={scan.region} role="img" aria-label={'Druckausschnitt von 1844, Seite ' + scan.page}>
        <image href={url} width="2600" height={scan.height} />
      </svg>
      <span><Icon name="zoom" /> Originalseite {scan.page} öffnen</span>
    </button>
    <dialog ref={dialog} className="burg-original" aria-label={'Originaldruck von 1844, Seite ' + scan.page}
      onCancel={event => event.stopPropagation()}>
      <div className="burg-scanbar">
        <h3>Moser 1844 · S. {scan.page}</h3>
        <div>
          <button type="button" className="burg-btn" aria-label="Verkleinern" disabled={zoom === 1}
            onClick={() => setZoom(zoom - .5)}><Icon name="none" /></button>
          <span>{zoom * 100} %</span>
          <button type="button" className="burg-btn" aria-label="Vergrößern" disabled={zoom === 3}
            onClick={() => setZoom(zoom + .5)}><Icon name="plus" /></button>
        </div>
        <button type="button" className="burg-btn" onClick={() => dialog.current?.close()} aria-label="Originalseite schließen"><Icon name="close" /></button>
      </div>
      <div className="burg-scan-page" ref={viewport} tabIndex={0} role="region" aria-label="Scan verschieben">
        <div style={{ width: zoom * 100 + '%' }}>
          <img src={url} width="2600" height={scan.height} alt={'Moser, Originalseite ' + scan.page}
            onLoad={() => { if (dialog.current?.open) focusPassage(); }} />
          <span aria-hidden="true" style={{
            top: y / scan.height * 100 + '%', height: h / scan.height * 100 + '%',
            left: x / 2600 * 100 + '%', width: w / 2600 * 100 + '%',
          }} />
        </div>
      </div>
      <p className="burg-muted">Die farbige Umrandung markiert die Lesestelle. Gemeinfreier Scan über{' '}
        <a target="_blank" rel="noreferrer" href={moserScan(scan.page)}>Wikimedia Commons</a>.</p>
    </dialog>
  </>;
}

interface ReaderProps {
  site: Site;
  active: RefId;
  attached: boolean;
  level: PilotLevel;
  selectRef: (id: RefId) => void;
  edit: (change: MapChange) => void;
  onQuestion: () => void;
  readOnly: boolean;
}

export function SourceReader({ site, active, attached, level, selectRef, edit, readOnly, onQuestion }: ReaderProps) {
  const passage = passages[active];
  const material = materials[passage.material];
  const excerpt = material.sections[passage.section];
  const options = refs.filter(id => passages[id].material === passage.material);
  const pageLinks = active === 'M2A' ? [4, 13] : [4, 12];
  const action = passage.id + (attached ? ' als Beleg lösen' : ' als Beleg setzen');
  return <section className="burg-reader" aria-label="Fundstellen und Originale">
    <div className="burg-source-tabs" role="group" aria-label="Material wählen">
      {labels.map((label, index) => <button type="button" key={label} aria-pressed={index === passage.material}
        onClick={() => selectRef(refForSite(index, site))}>{label}</button>)}
    </div>
    <div className="burg-reading" key={active}>
      <h3>{material.id} · {material.title}</h3>
      {options.length > 1 && <div role="group" className="burg-passages" aria-label="Abschnitt wählen">
        {options.map(id => <button key={id} type="button" aria-pressed={id === active} onClick={() => selectRef(id)}>
          {passages[id].id.slice(-1)} · {passages[id].page}
        </button>)}
      </div>}
      {(active === 'M1A' || active === 'M1B') && <Original scan={scans[active]} />}
      <div className="burg-source-note" aria-live="polite">
        <span className="burg-eyebrow">{passage.id} · {passage.material === 0 ? 'Originalwortlaut' : passage.material === 1 ? 'Zusammenfassung' : 'Beobachtungsauftrag'}</span>
        {passage.material === 0 ? <blockquote>{excerpt.text}</blockquote> : <p>{excerpt.text}</p>}
      </div>
      <div className="burg-attach">
        <button type="button" className="burg-btn" aria-pressed={attached} disabled={readOnly}
          aria-label={action + ' · ' + siteNames[site]} onClick={() => edit({ ref: active, attach: !attached })}>
          <Icon name={attached ? 'check' : 'plus'} />{attached ? passage.id + ' lösen' : passage.id + ' zuordnen'}
        </button>
        <span>{attached ? 'Verknüpft mit ' : 'Für '}{siteNames[site]}</span>
        {attached && !readOnly && <button type="button" className="burg-link" onClick={onQuestion}>
          <Icon name="prompt" />Zur Rückfrage
        </button>}
      </div>
      {material.reading && <details className="burg-help">
        <summary>{passage.material === 0 ? 'Lesehilfe und Begriffe' : 'Begriffe klären'}</summary>
        <p>{material.reading}</p>
        {passage.material === 0 && <p>Der Chor ist der Altarraum einer Kirche. Ein Lagerbuch verzeichnet Besitz und Rechte. Ministeriale standen im Dienst eines Herrschers.</p>}
      </details>}
      <details className="burg-help">
        <summary>Herkunft und Kontext</summary>
        <p>{material.citation}</p><p>{material.status}</p><p>{material.context}</p><p>{material.rights}</p>
      </details>
      <div className="burg-original-links">
        {passage.material === 1 ? pageLinks.map(number => <a key={number} href={material.url.replace(/#page=\d+$/, '#page=' + number)}
          target="_blank" rel="noreferrer">Broschüre S. {number}</a>)
          : <a href={material.url} target="_blank" rel="noreferrer" aria-label={material.id + ': Vollständiges Original öffnen ↗'}>
            {passage.material === 0 ? 'Vollständigen Text lesen' : 'Stationsplan der Stadt öffnen'} ↗
          </a>}
      </div>
      {level === 'kurs' && <p className="burg-muted">Prüfe für {citation(active)}, wessen Aussage du tatsächlich liest und worauf sie beruht.</p>}
    </div>
  </section>;
}

export function SourceComparison({ onRead }: { onRead: (id: RefId) => void }) {
  const sequence: [string, string, RefId][] = [
    ['1477', 'Lagerbuch', 'M1B'],
    ['1535', 'Bericht über eine Burg', 'M1A'],
    ['1700', 'Lagerbuch', 'M1B'],
    ['1844', 'Gedruckte Ortsbeschreibung', 'M1B'],
    ['2024', 'Rückblick der Stadt', 'M2A'],
    ['Heute', 'Lage der beiden Orte', 'M3'],
  ];
  return <section className="burg-comparison">
    <h3>Welche Zeit meint die Jahreszahl?</h3>
    <div className="burg-periods" role="group" aria-label="Überlieferung und Darstellungen">
      {['Nur erwähnt oder wiedergegeben', 'Direkt einsehbar oder verlinkt'].map((title, i) => <div key={title}>
        <h4>{title}</h4>
        <div className="burg-dates">
          {sequence.slice(i * 3, i * 3 + 3).map(([date, text, id]) =>
            <button type="button" key={date} onClick={() => onRead(id)}>
              <strong>{date}</strong><span>{text}</span><small>{passages[id].id} nachlesen</small>
            </button>)}
        </div>
      </div>)}
    </div>
    <p>Welches dieser Daten sagt etwas über die Bauzeit einer möglichen Burg aus?</p>
    <div className="burg-juxtapose">
      <div><h4>M1 B · 1844 · Originalwortlaut</h4>
        <blockquote>„… wovon noch Spuren sichtbar sind …“</blockquote></div>
      <div><h4>M2 A · 2024 · Zusammenfassung</h4>
        <p>Für beide Standorte fehlt laut Stadt ein archäologischer Nachweis.</p></div>
    </div>
    <p>Schließen sich diese Aussagen aus? Erkläre, was du über die Spuren wissen müsstest.</p>
  </section>;
}
