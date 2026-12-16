import {
  levels, panels, question, railTitle, sourceBook, townNames, type Level, type Study,
} from '../../content/railway.js';
import { citationNote, comparisons, describeSource, evidenceFor, filledLinks, mapCredit, writtenObservations } from '../../store/railStudy.js';
import { Geography } from './Compare.js';

export function Sheet({work, level}: {work: Study; level: Level}) {
  const sources = evidenceFor(work);
  const links = filledLinks(work);
  const notes = writtenObservations(work);
  const paired = comparisons(work);
  const pair = panels(work.view, work.year, work.peer);
  return <article className="rail-sheet">
    <div className="rail-overline">Chronotop · Neckar und Fils · {levels[level]}</div>
    <h2>{railTitle}</h2>
    <p className="rail-sheet-question">{question}</p>
    <div className="rail-sheet-maps">
      {pair.map(panel => <figure key={panel.town + panel.year}>
        <figcaption>{townNames[panel.town]} · bis {panel.year}</figcaption>
        <Geography {...panel} selected={work.layers}/>
      </figure>)}
    </div>
    <p className="rail-provenance">{mapCredit}</p>
    <h3>Erste Vermutung</h3>
    <p>{work.hypothesis || '—'}</p>
    {notes.length > 0 && <h3>Kartenbeobachtungen</h3>}
    {notes.map(o => <p key={o.town + o.year}><b>{townNames[o.town]} {o.year} [{o.source}] </b>{o.note}</p>)}
    {paired.length > 0 && <h3>Materialvergleich</h3>}
    {paired.map(p => <p key={p.key}><b>[{p.left}] und [{p.right}] </b>{p.text}</p>)}
    <h3>Meine Verbindungen</h3>
    {links.length === 0 && <p>—</p>}
    {links.map(l => <section key={l.id} className="rail-sheet-chain">
      <strong>{l.cause || describeSource(l.from)}{l.cause && l.from && ' [' + l.from + ']'} → {l.relation} → {l.effect || describeSource(l.to)}{l.effect && l.to && ' [' + l.to + ']'}</strong>
      <p>{[l.perspective, l.sign, l.strength].filter(Boolean).join(' · ')}</p>
      <p>{l.reason}</p>
    </section>)}
    <h3>Mein Maßstab</h3>
    <p>{work.criteria.join(' · ')}</p>
    <p>{work.standard || (work.criteria.length ? '' : '—')}</p>
    <h3>Mein Urteil</h3>
    <p>{work.judgment || '—'}</p>
    <h3>Einwand und Rückblick</h3>
    <p><b>Einwand </b>{work.counter || '—'}</p>
    <p><b>Rückblick </b>{work.revision || '—'}</p>
    <section className="rail-sheet-refs">
      <h3>Belege und eigene Notizen</h3>
      <p>{citationNote}</p>
      {!sources.length && <p>Markiere Belege, notiere Beobachtungen oder zitiere Kürzel wie [E1] im Urteil.</p>}
      {sources.map(id => {
        const m = sourceBook[id];
        return <section key={id}>
          <h4>{describeSource(id)} · {townNames[m.town]}</h4>
          <p>{m.citation} <a href={m.url} target="_blank" rel="noreferrer">Fundstelle ↗</a>
            {m.image && m.image.url !== m.url && <> · <a href={m.image.url} target="_blank" rel="noreferrer">Original ↗</a></>}</p>
          {work.notes[id]?.trim() && <p><b>Meine Notiz </b>{work.notes[id]}</p>}
          <p><b>Grenze </b>{m.limit}</p>
        </section>;
      })}
    </section>
  </article>;
}
