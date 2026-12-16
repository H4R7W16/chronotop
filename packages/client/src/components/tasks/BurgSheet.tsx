import { citation, siteNames, sites, markNames, type BurgMap } from '../../content/burgMap.js';
import { BURG_VERSION, levelLabels, materials, type PilotLevel } from '../../content/burgPilot.js';
import type { Investigation } from '../../store/investigationProgress.js';
import { SiteMap } from './BurgMap.js';

export function MapDecisions({ map }: { map: BurgMap }) {
  return <>{sites.map(site => {
      const row = map[site];
      return <div key={site} className="burg-result">
        <h4>{siteNames[site]} · {markNames[row.mark]}</h4>
        <p className="burg-muted">{row.refs.map(citation).join(' · ') || 'Keine Fundstelle zugeordnet'}</p>
        <p className="burg-prose">{row.note || 'Begründung offen'}</p>
      </div>;
    })}</>;
}

function Version({ map, title, caption }: { map: BurgMap; title: string; caption: string }) {
  return <section aria-label={title} className="burg-version">
    <h3>{title}</h3>
    <SiteMap map={map} />
    <MapDecisions map={map} />
    <div className="burg-caption">
      <h4>Kartentext</h4>
      <p className="burg-prose">{caption || 'Noch kein Kartentext.'}</p>
    </div>
  </section>;
}

export function BurgSheet({ work, level }: { work: Investigation; level: PilotLevel }) {
  return <article className="burg-sheet" aria-label="Mein Kartenblatt">
    <div className="burg-sheet-head">
      <p className="burg-eyebrow">Chronotop · Ebersbach an der Fils · {levelLabels[level]}</p>
      <h2>Burg oder Burggarten?</h2>
      <p>Die Karte zeigt heutige Orte. Ein Turm behauptet einen Burgstandort, ein Fragezeichen markiert einen Hinweis. Ein Punkt bezeichnet nur den heutigen Ort.</p>
    </div>
    <div className={'burg-pair' + (work.revisedMap ? '' : ' burg-single')}>
      <Version map={work.draftMap} title="Erste Karte" caption={work.draft} />
      {work.revisedMap && <Version map={work.revisedMap} title="Überarbeitete Karte" caption={work.revision} />}
    </div>
    {!work.revisedMap && <div className="burg-result">
      <h3>Überarbeitung der Karte noch offen</h3>
      <p>In Schritt 5 kannst du die Karte ändern oder die erste Fassung bewusst übernehmen.</p>
      {work.revision && <p className="burg-prose">{work.revision}</p>}
    </div>}
    {work.reason && <section className="burg-result"><h3>Meine Entscheidung</h3><p className="burg-prose">{work.reason}</p></section>}
    <section className="burg-sheet-sources">
      <h3>Material und Kartengrundlage</h3>
      {materials.map(m => <p key={m.id}><a href={m.url} target="_blank" rel="noreferrer">{m.id}</a> · {m.citation}</p>)}
      <p>Ausgangsvorlage von Chronotop, Fassung {BURG_VERSION} · Burg bei der Veitskirche mit M1 A, Burggarten ohne Burgzeichen. Die gedruckten Zeichen sind Teil eines Arbeitsstands.</p>
    </section>
  </article>;
}
