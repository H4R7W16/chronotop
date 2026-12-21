import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { appBasePath } from '../../config.js';
import {
  blankWork, comparisonEvidence, comparisonStore, comparisonText, type Comparison, type ComparisonWork,
} from '../../investigations/comparison.js';
import { levels, type Level } from '../../investigations/model.js';
import { AtlasIcon } from '../layout/AtlasIcon.js';
import { StudyFrame } from './StudyFrame.js';
import { useDraft } from './useDraft.js';
import { ComparisonMap, Findings } from './ComparisonMap.js';
import './comparison.css';

// Keep drafts available on return to the map even if localStorage is blocked.
const drafts = new WeakMap<Comparison, ReturnType<typeof comparisonStore>>();
function storeFor(item: Comparison) {
  let store = drafts.get(item);
  if (!store) {
    store = comparisonStore(item, () => localStorage);
    drafts.set(item, store);
  }
  return store;
}

function Photo({ item, close }: { item: Comparison; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState(false);
  useLayoutEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog className="compare-detail" aria-label="Foto im Detail" ref={ref}
    onCancel={e => { e.preventDefault(); close(); }}>
    <div>
      <button className="study-button" type="button" onClick={() => setDetail(!detail)}>
        <AtlasIcon name="search"/>{detail ? 'Gesamtbild' : 'Ausschnitt vergrößern'}
      </button>
      <button className="study-button" type="button" aria-label="Foto schließen" onClick={close}><AtlasIcon name="close"/></button>
    </div>
    <div className="compare-zoom" data-detail={detail} tabIndex={0}>
      <img src={appBasePath + item.image} alt={item.spec.imageAlt}/>
    </div>
  </dialog>;
}

function Result({ item, w, level }: { item: Comparison; w: ComparisonWork; level: Level }) {
  const row = (title: string, value: string) => <div className="compare-answer">
    <h3>{title}</h3><p>{value.trim() || 'Noch offen'}</p>
  </div>;
  return <article className="compare-sheet" aria-label="Mein Kartenblatt">
    <div className="compare-stamp">Chronotop · {item.region} · {levels[level]}</div>
    <h2>{item.title}</h2><p>{item.question}</p>
    <div className="compare-columns">
      <ComparisonMap item={item} w={w}/>
      <Findings item={item} w={w}/>
    </div>
    <div className="compare-final">{row('Mein Kartentext', w.revision)}</div>
    <div className="compare-answers">
      {row('Bildbeobachtung', w.observation)}
      {row('Erste Vermutung', w.hypothesis)}
      {row('Vergleich', w.comparison)}
      {row('Grenze der Belege', w.limit)}
    </div>
    {row('Meine Begründung', w.reason)}
    <div className="compare-references">
      <h3>Materialnachweise</h3>
      {item.spec.sources.map(s => <p key={s.id}><a href={s.url} target="_blank" rel="noreferrer">{s.id} · {s.title}</a> – {s.citation}</p>)}
    </div>
  </article>;
}

type TextKey = 'observation' | 'hypothesis' | 'comparison' | 'limit' | 'revision' | 'reason';

export default function ComparisonCase({ item, onClose }: { item: Comparison; onClose: () => void }) {
  const { level, work: w, saved, started, changeLevel, edit } = useDraft(item, storeFor(item), blankWork(item));
  const [zoom, setZoom] = useState(false);
  const spec = item.spec;
  const place = spec.places.find(p => p.id === w.active)!;
  const entry = w.entries[place.id];
  const sources = spec.sources.filter(s => place.sources.includes(s.id));
  const first = spec.sources[0];
  const step = w.step;
  const select = (active: string) => edit(prev => ({ ...prev, active }));
  const change = (apply: (row: typeof entry) => typeof entry) => edit(prev => ({
    ...prev, entries: { ...prev.entries, [place.id]: apply(prev.entries[place.id]) },
  }));
  function field(key: TextKey, name: string, prompt: string, rows = 3) {
    return <label className="compare-field">
      <strong>{name}</strong><span>{prompt}</span>
      <textarea aria-label={name} rows={rows} value={w[key]} onChange={event => {
        const value = event.target.value;
        edit(prev => ({...prev, [key]: value}));
      }}/>
    </label>;
  }
  const image = <button type="button" className="compare-image" aria-label="Foto vergrößern" onClick={() => setZoom(true)}>
    <img alt={spec.imageAlt} src={appBasePath + item.image} />
    <span><AtlasIcon name="search" size={16}/>Vergrößern</span>
  </button>;
  const mapLink = <Link className="compare-atlas" to={'/learn/' + spec.modules[0] + '?event=' + spec.event}>
    <AtlasIcon name="map" size={18}/>Verbindung auf der Hauptkarte zeigen
  </Link>;
  const evidence = <div className="compare-board">
    <ComparisonMap item={item} w={w}/>
    <Findings item={item} w={w} onEdit={active => edit(prev => ({ ...prev, step: 1, active }))}/>
  </div>;

  return <StudyFrame item={item} level={level} work={w} saved={saved} started={started}
    style={{ frame: 'compare-case', main: 'compare-main', print: 'compare-print' }}
    onLevel={changeLevel} onStep={step => edit(prev => ({...prev,step}))} onClose={onClose}
    sources={() => comparisonEvidence(item,w)}
    exportText={() => comparisonText(item,w,level)} result={<Result item={item} level={level} w={w}/>}
    overlay={zoom && <Photo item={item} close={() => setZoom(false)}/>}>
    <div className="study-width compare-space" key={level + step}>
      <h2>{[item.question, 'Was darf auf deine Karte?', 'Wie weit tragen deine Belege?', 'Was bleibt von deiner ersten Idee?'][step]}</h2>
      {step === 0 && <div className="compare-columns">
        <div>
          <figure className="compare-panel compare-photo">
            {image}
            <figcaption>
              <div><strong>{first.id} · {first.title}</strong><p>{first.kind} · {first.subject}</p></div>
              <a href={first.url} target="_blank" rel="noreferrer">Bildnachweis ↗</a>
            </figcaption>
          </figure>
          {mapLink}
        </div>
        <div className="compare-panel compare-writing">
          <p className="compare-lead">{spec.opening[level]}</p>
          {field('observation','Meine Bildbeobachtung','Beschreibe ein Detail, das du anderen zeigen kannst.')}
          {field('hypothesis','Meine erste Vermutung','Welche Antwort auf die Leitfrage vermutest du? Im letzten Schritt greifst du sie wieder auf.')}
          <details><summary>Lesehilfe zum Bild</summary><p>{spec.imageAlt}</p></details>
        </div>
      </div>}
      {step === 1 && <div className="compare-columns compare-edit">
        <div className="compare-board">
          <div className="compare-places" role="group" aria-label="Ort und Jahr">
            {spec.places.map(p => <button key={p.id} type="button" aria-pressed={p === place} onClick={() => select(p.id)}>
              {p.name} <strong>{p.year}</strong>
            </button>)}
          </div>
          <ComparisonMap item={item} w={w} select={select}/>
          <label className="compare-field">
            <strong>Beschriftung für {place.name}</strong>
            <span>{place.prompt[level]}</span>
            <textarea rows={3} value={entry.claim} aria-label={'Beschriftung für ' + place.name}
              onChange={e => { const claim = e.target.value; change(row => ({...row, claim})); }}/>
          </label>
          <div className="compare-chosen" role="status">Belege für {place.name} · {entry.refs.join(', ') || 'noch keine ausgewählt'}</div>
        </div>
        <section className="compare-sources" aria-label={'Material für ' + place.name} key={place.id}>
          <div className="compare-source-intro">Wähle passende Belege für deine Beschriftung.</div>
          {sources.map(s => {
            const attached = entry.refs.includes(s.id);
            const same = sources.filter(other => s.workId && other.workId === s.workId);
            return <article className="compare-panel compare-source" key={s.id} data-selected={attached}>
              <div className="compare-stamp">{s.kind} · {s.created}</div>
              <h3>{s.id} · {s.title}</h3>
              <div className="compare-extract">
                {s === first && image}
                <p>{s.text}</p>
              </div>
              {same.length > 1 && s === same[0] &&
                <p className="compare-caution">{new Intl.ListFormat('de').format(same.map(other => other.id))} stammen aus derselben Darstellung. Was bedeutet das für deinen Vergleich?</p>}
              <div className="compare-buttons">
                <button type="button" className="study-button" aria-pressed={attached} aria-label={s.id + ' als Beleg'}
                  onClick={() => change(row => ({...row, refs: place.sources.filter(id =>
                    id === s.id ? !row.refs.includes(id) : row.refs.includes(id))}))}>
                  <AtlasIcon name="pin" size={17}/>{attached ? s.id + ' entfernen' : s.id + ' als Beleg'}
                </button>
                <details>
                  <summary>{level === 'sek1' ? 'Lesehilfe' : 'Vertiefung'} &amp; Fundstelle</summary>
                  <p>{s.help[level]}</p><p>{s.citation}</p>
                  <a href={s.url} target="_blank" rel="noreferrer">Fundstelle öffnen ↗</a>
                </details>
              </div>
            </article>;
          })}
        </section>
      </div>}
      {step === 2 && <div className="compare-columns">
        {evidence}
        <section className="compare-panel compare-writing">
          <p className="compare-lead">{spec.challenge}</p>
          {field('comparison','Mein Vergleich',spec.contrast[level],4)}
          {field('limit','Grenze der Belege','Was kannst du noch nicht sagen? Nenne eine Quelle, die dir helfen würde.',3)}
        </section>
      </div>}
      {step === 3 && <div className="compare-columns">
        {evidence}
        <section className="compare-panel compare-writing">
          <div className="compare-first"><strong>Meine erste Vermutung</strong>
            <p>{w.hypothesis.trim() || 'Noch offen. Du kannst im ersten Schritt jederzeit eine Vermutung ergänzen.'}</p>
          </div>
          {(w.comparison || w.limit) && <details><summary>Meinen Vergleich nachlesen</summary>
            <p>{w.comparison}</p><p>{w.limit}</p></details>}
          {field('revision','Mein Kartentext',spec.explain[level],4)}
          {field('reason','Meine Begründung','Welcher Beleg hat deine Vermutung verändert oder bestärkt? Erkläre warum.')}
        </section>
      </div>}
      <details className="compare-teacher">
        <summary>Hinweise für Lehrpersonen</summary>
        {spec.teacher.map(note => <p key={note}>{note}</p>)}
      </details>
    </div>
  </StudyFrame>;
}
