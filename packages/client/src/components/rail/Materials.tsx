import { useEffect, useRef, useState } from 'react';
import { appBasePath } from '../../config.js';
import { sourceBook, sourceIds, townNames, type Illustration, type SourceId } from '../../content/railway.js';
import { citationNote, comparisons } from '../../store/railStudy.js';
import { Icon, Write, type WorkingProps } from './Shared.js';

function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  return ref;
}

function Original({id, image, close}: {id: SourceId; image: Illustration; close: () => void}) {
  const modal = useModal();
  const [zoom, setZoom] = useState(1);
  return <dialog className="rail-original" ref={modal} aria-label={'Original ' + id}
    onCancel={e => { e.preventDefault(); e.stopPropagation(); close(); }}>
    <div className="rail-reader-head">
      <strong>{id} · Original</strong>
      <button className="rail-btn" aria-label="Verkleinern" disabled={zoom === 1} onClick={() => setZoom(zoom - .5)}>−</button>
      <span>{zoom*100} %</span>
      <button className="rail-btn" aria-label="Vergrößern" disabled={zoom === 4} onClick={() => setZoom(zoom + .5)}>+</button>
      <button className="rail-x" aria-label="Original schließen" onClick={close}><Icon name="close"/></button>
    </div>
    <div className="rail-canvas" tabIndex={0} aria-label="Bild zum Verschieben">
      <img src={appBasePath + image.src} style={{width: zoom*100 + '%'}} alt={image.alt} />
    </div>
    <a className="rail-credit" href={image.url} target="_blank" rel="noreferrer">{image.credit} ↗</a>
  </dialog>;
}

function Figure({ id, image, paired = false }: { id: SourceId; image: Illustration; paired?: boolean }) {
  const [open, setOpen] = useState(false);
  return <figure className="rail-figure">
    <button className="rail-image" data-scan={!!image.crop}
      aria-label={paired ? 'Original ' + id + ' vergrößern' : 'Original vergrößern'} onClick={() => setOpen(true)}>
      {image.crop
        ? <svg viewBox={image.crop} role="img" aria-label={image.alt}>
          <image href={appBasePath + image.src} width={image.width} height={image.height}/>
        </svg>
        : <img src={appBasePath + image.src} alt={image.alt}/>}
      <span><Icon name="zoom"/> {image.crop ? 'Ganze Seite' : 'Vergrößern'}</span>
    </button>
    <figcaption><a href={image.url} target="_blank" rel="noreferrer">{image.credit} ↗</a></figcaption>
    {open && <Original id={id} image={image} close={() => setOpen(false)} />}
  </figure>;
}

function Population() {
  return <figure className="rail-population">
    <figcaption>Einwohnerinnen und Einwohner in Ebersbach</figcaption>
    {[[1880, 1501], [1910, 2804]].map(([date, n]) => <div key={date}>
      <strong>{date}</strong><span><i style={{width: n / 30 + '%'}} /></span><b>{n.toLocaleString('de-DE')}</b>
    </div>)}
    <small>Gleicher Maßstab · 0 bis 3.000 Menschen · B6</small>
  </figure>;
}

function Material({ id, work, edit, level }: WorkingProps & { id: SourceId }) {
  const m = sourceBook[id];
  const pinned = work.pins.includes(id);
  return <article className="rail-material" aria-label={id + ' ' + m.title}>
    <div className="rail-overline">{townNames[m.town]} · {m.date}</div>
    <div className="rail-material-title">
      <h3>{id} · {m.title}</h3>
      <button className="rail-btn rail-bookmark" aria-pressed={pinned}
        aria-label={pinned ? 'Beleg entfernen' : 'Als Beleg merken'} onClick={() => edit(s => ({
          ...s, pins: s.pins.includes(id) ? s.pins.filter(item => item !== id) : [...s.pins, id],
        }))}>
        <Icon name={pinned ? 'check' : 'pin'}/>{pinned ? 'Gemerkt' : 'Als Beleg merken'}
      </button>
    </div>
    <p className="rail-kind">{m.kind}{m.quote ? ' · Auszug und Lesehilfe' : id === 'E4' ? '' : ' · Zusammenfassung'}</p>
    {m.image && <Figure id={id} image={m.image}/>}
    {m.quote && <blockquote>„{m.quote}“</blockquote>}
    {id === 'B6' && <Population/>}
    <p className="rail-reading">{m.text}</p>
    <p className="rail-provenance">{m.citation} <a href={m.url} target="_blank" rel="noreferrer">Fundstelle öffnen ↗</a></p>
    <div className="rail-limit"><strong>Was bleibt offen?</strong> {m.limit}</div>
    <Write label={'Notiz zu ' + id} value={work.notes[id] ?? ''} rows={3}
      hint={level === 'sek1' ? 'Ich lese oder sehe … Daraus schließe ich …' : 'Befund, Deutung und Grenze …'}
      change={note => edit(s => ({ ...s, notes: { ...s.notes, [id]: note } }))}>
      <span>{level === 'sek1' ? m.prompt : m.deepen}</span>
    </Write>
  </article>;
}

function Together({work, read, edit, level}: WorkingProps) {
  const {es, eb} = work.pair;
  const key = es + '-' + eb;
  const saved = comparisons(work);
  function choose(left: SourceId, right: SourceId) {
    edit(s => ({ ...s, pair:{ es:left, eb:right } }));
  }
  return <section aria-label="Materialvergleich">
    <div className="rail-towns">
      {(['es','eb'] as const).map(town => {
        const id = work.pair[town], m = sourceBook[id];
        return <article className="rail-card rail-pair" key={town}>
          <div className="rail-overline">{townNames[town]}</div>
          <select aria-label={'Material ' + townNames[town]} value={id} onChange={event => {
            const next = event.target.value as SourceId;
            edit(s => ({ ...s, pair: { ...s.pair, [town]: next } }));
          }}>
            {sourceIds.filter(item => sourceBook[item].town === town).map(item =>
              <option key={item} value={item}>{work.pins.includes(item) ? '✓ ' : ''}{item} · {sourceBook[item].title}</option>)}
          </select>
          <p className="rail-provenance">{m.date} · {m.kind}</p>
          {m.image && <Figure image={m.image} id={id} paired/>}
          {m.quote && <blockquote>„{m.quote}“</blockquote>}
          <p>{m.text}</p>
          {work.notes[id]?.trim() && <p className="rail-personal"><strong>Meine Notiz </strong>{work.notes[id]}</p>}
          <p className="rail-limit"><strong>Grenze </strong>{m.limit}</p>
          <button className="rail-textlink" onClick={() => read([id])}>{id} vollständig lesen</button>
        </article>;
      })}
    </div>
    <div className="rail-card rail-comparison">
      <Write label={'Mein Vergleich · ' + es + ' und ' + eb} name="Mein Vergleich"
        value={work.compared[key] ?? ''} rows={3}
        hint="In beiden Orten … Während in Esslingen …, zeigt sich in Ebersbach …"
        change={value => edit(s => ({...s,compared:{...s.compared,[key]:value}}))}>
        <span>{level === 'sek1' ? 'Was ist ähnlich, was verschieden? Betrachte auch die Jahre und die betroffenen Gruppen.'
          : 'Sind beide Aussagen vergleichbar? Prüfe Gegenstand, Zeitraum und Perspektive der Verfasser.'}</span>
      </Write>
      {saved.length > 0 && <div className="rail-related"><small>Meine Vergleiche</small>
        {saved.map(p => <button key={p.key} className="rail-tag" aria-pressed={p.key === key}
          onClick={() => choose(p.left, p.right)}>{p.left} und {p.right}</button>)}
      </div>}
    </div>
  </section>;
}

export function Archive(props: WorkingProps) {
  const { work, edit, level } = props;
  const { active, pins } = work;
  const content = useRef<HTMLDivElement>(null);
  function select(id: SourceId) {
    edit(s => ({ ...s, active: id, pair:{ ...s.pair, [sourceBook[id].town]:id } }));
    content.current?.closest('main')?.scrollTo(0, 0);
  }
  return <>
    <div className="rail-archive-top">
      <div className="rail-intro">
        <h2>Welche Belege tragen deine Vermutung?</h2>
        <p>{work.comparing ? 'Wähle für jeden Ort ein Material. Deine Notiz bleibt beim jeweiligen Paar.' :
          level === 'sek1' ? 'Merke dir je einen Beleg pro Ort und suche einen Einwand.' :
          'Unterscheide zeitgenössische Quellen, spätere Deutungen und Zahlen. Wessen Stimme fehlt?'}</p>
      </div>
      <div role="group" aria-label="Leseansicht" className="rail-switch">
        <button aria-pressed={!work.comparing} onClick={() => edit(s => ({ ...s, comparing:false }))}>Einzeln lesen</button>
        <button aria-pressed={work.comparing} onClick={() => edit(s => ({ ...s, comparing:true }))}>Gegenüberstellen</button>
      </div>
    </div>
    {work.comparing ? <Together {...props}/> : <div className="rail-archive">
      <aside className="rail-index" aria-label="Materialauswahl">
        <select className="rail-index-select" aria-label="Material wählen" value={active} onChange={event => select(event.target.value as SourceId)}>
          {sourceIds.map(id => <option key={id} value={id}>{pins.includes(id) ? '✓ ' : ''}{id} · {sourceBook[id].title}</option>)}
        </select>
        {(['es','eb'] as const).map(town => <section key={town}>
          <h3>{townNames[town]}</h3>
          {sourceIds.filter(id => sourceBook[id].town === town).map(id => <button key={id}
            aria-label={'Material ' + id} aria-pressed={active === id} onClick={() => select(id)}>
            <span className="rail-code">{id}</span>
            <span>{sourceBook[id].title}</span>
            {pins.includes(id) ? <Icon name="pin"/> : work.notes[id]?.trim() ? <Icon name="check"/> : null}
          </button>)}
        </section>)}
        <small>{pins.length} von 12 gemerkt</small>
      </aside>
      <div className="rail-card rail-paper" ref={content}>
        <Material key={active} id={active} {...props}/>
        <p className="rail-dependence"><Icon name="info"/>{citationNote}</p>
      </div>
    </div>}
  </>;
}

export function Reader({ ids, onClose, ...props }: WorkingProps & { ids: SourceId[]; onClose: () => void }) {
  const ref = useModal();
  const [active, setActive] = useState(ids[0]);
  const content = useRef<HTMLDivElement>(null);
  return <dialog ref={ref} className="rail-reader" aria-label="Material nachlesen" onCancel={e => {
    e.preventDefault(); e.stopPropagation(); onClose();
  }}>
    <div className="rail-reader-head">
      <button className="rail-btn" onClick={onClose}><Icon name="back"/>{props.work.step === 0 ? 'Zurück zum Vergleich' : 'Zurück zur Arbeit'}</button>
      <button className="rail-x" aria-label="Material schließen" onClick={onClose}><Icon name="close"/></button>
    </div>
    {ids.length > 1 && <div className="rail-related" role="group" aria-label="Belege zum Ort">
      {ids.map(id => <button className="rail-tag" key={id} aria-pressed={id === active} onClick={() => {
        setActive(id);
        content.current?.scrollTo(0,0);
      }}>{id} · {sourceBook[id].title}</button>)}
    </div>}
    <div ref={content} className="rail-reader-body">
      <Material key={active} {...props} id={active} />
    </div>
  </dialog>;
}
