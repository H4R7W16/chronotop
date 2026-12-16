import { useRef, useState } from 'react';
import {
  criteria, explainLink, newLink, question, relations, signs, sourceBook, sourceIds, strengths, townNames,
  type Link, type SourceId,
} from '../../content/railway.js';
import { comparisons, describeSource, evidenceFor, filledLinks, writtenObservations } from '../../store/railStudy.js';
import { Icon, Write, type WorkingProps } from './Shared.js';

function Choice<T extends string>({ label, index, options, value, change }: {
  label: string; index: number; options: readonly T[]; value: T; change: (value: T) => void;
}) {
  return <label>{label}
    <select aria-label={label + ' ' + index} value={value} onChange={event => change(event.currentTarget.value as T)}>
      {options.map(o => <option key={o}>{o}</option>)}
    </select>
  </label>;
}

function Point({ name, index, value, note, pins, editNote, choose, read }: {
  name: string; index: number; value: Link['from']; note: string; pins: SourceId[];
  editNote: (text: string) => void; choose: (value: Link['from']) => void; read: (ids: SourceId[]) => void;
}) {
  return <div className="rail-point">
    <label>{name}
      <select aria-label={name + ' ' + index} value={value} onChange={event => choose(event.currentTarget.value as Link['from'])}>
        <option value="">Material wählen …</option>
        {(['es','eb'] as const).map(town => <optgroup label={townNames[town]} key={town}>
          {sourceIds.filter(id => sourceBook[id].town === town).map(id => <option key={id} value={id}>
            {pins.includes(id) ? '✓ ' : ''}{id} · {sourceBook[id].title}
          </option>)}
        </optgroup>)}
      </select>
    </label>
    {value && <button className="rail-textlink" onClick={() => read([value])}>{sourceBook[value].date} · {value} nachlesen</button>}
    <textarea rows={2} aria-label={name + ' in eigenen Worten ' + index} value={note}
      onChange={e => editNote(e.currentTarget.value)} placeholder={name === 'Ausgangspunkt' ? 'Was geschieht?' : 'Was ändert sich dadurch?'}/>
  </div>;
}

function Connection({ link, index, work, level, edit, read }: WorkingProps & { link: Link; index: number }) {
  const [confirm, setConfirm] = useState(false);
  const update = (patch: Partial<Link>) => edit(s => ({
    ...s, links: s.links.map(item => item.id === link.id ? { ...item, ...patch } : item),
  }));
  function remove() {
    edit(s => {
      const remaining = s.links.filter(l => l.id !== link.id);
      return { ...s, links: remaining.length ? remaining : [newLink('1')] };
    });
    setConfirm(false);
  }
  return <article className="rail-connection rail-card" aria-label={'Verbindung ' + index}>
    <div className="rail-connection-header">
      <h3>Verbindung {index}</h3>
      {confirm ? <div>
        <button className="rail-textlink" onClick={() => setConfirm(false)}>Abbrechen</button>
        <button className="rail-textlink" onClick={remove}>Jetzt löschen</button>
      </div> : <button className="rail-textlink" onClick={() => setConfirm(true)}>
        {work.links.length > 1 ? 'Entfernen' : 'Leeren'}
      </button>}
    </div>
    <div className="rail-flow">
      <Point name="Ausgangspunkt" index={index} value={link.from} pins={work.pins} read={read}
        choose={from => update({from})} note={link.cause} editNote={cause => update({cause})}/>
      <div className="rail-arrow">
        <Choice label="Beziehung" index={index} value={link.relation} options={relations} change={relation => update({relation})}/>
        <svg aria-hidden="true" viewBox="0 0 160 24"><path d="M2 12h152m-13-10 14 10-14 10" stroke="currentColor"
          strokeWidth="3" strokeLinecap="round" fill="none"/></svg>
        <button className="rail-textlink" onClick={() => update({
          from: link.to, to: link.from, cause: link.effect, effect: link.cause,
        })}>Richtung tauschen</button>
      </div>
      <Point name="Wirkung" index={index} value={link.to} pins={work.pins} read={read}
        choose={to => update({to})} note={link.effect} editNote={effect => update({effect})}/>
    </div>
    <div role="status" className="rail-prompt"><Icon name="info"/><span>{explainLink(link, level)}</span></div>
    <div className="rail-assess">
      <label>Für wen?
        <input aria-label={'Für wen ' + index} placeholder="Person oder Gruppe" value={link.perspective}
          onChange={event => update({perspective:event.currentTarget.value})}/>
      </label>
      <Choice label="Bewertung" index={index} options={signs} value={link.sign} change={sign => update({sign})}/>
      <Choice label="Sicherheit" index={index} options={strengths} value={link.strength} change={strength => update({strength})}/>
    </div>
    <Write label="Begründung" name={'Begründung ' + index} rows={3}
      hint={level === 'sek1' ? 'Das könnte zusammenhängen, weil … Mein Beleg dafür ist …' : 'Erkläre den Zusammenhang und prüfe eine alternative Erklärung.'}
      value={link.reason} change={reason => update({reason})}/>
  </article>;
}

export function Connections(props: WorkingProps) {
  const { work, edit, read } = props;
  const container = useRef<HTMLDivElement>(null);
  function add() {
    edit(s => ({ ...s, links: [...s.links, newLink(crypto.randomUUID())] }));
    requestAnimationFrame(() => {
      const card = container.current?.lastElementChild;
      card?.scrollIntoView({block:'start'});
      card?.querySelector('select')?.focus({preventScroll:true});
    });
  }
  return <>
    <div className="rail-intro">
      <h2>Wie lassen sich die Veränderungen erklären?</h2>
      <p>Formuliere für jeden Ort eine Verbindung. Wähle zwei Belege, beschrifte den Pfeil und begründe deine Entscheidung.</p>
    </div>
    {!!work.pins.length && <div className="rail-related"><strong>Gemerkt</strong>
      {work.pins.map(id => <button className="rail-tag" key={id} onClick={() => read([id])}>{id} · {sourceBook[id].title}</button>)}
    </div>}
    <div className="rail-connections" ref={container}>
      {work.links.map((link, i) => <Connection key={link.id} {...props} link={link} index={i+1}/>)}
    </div>
    <button className="rail-btn rail-add" onClick={add}><Icon name="plus"/>Verbindung ergänzen</button>
  </>;
}

function Notebook({work, read}: WorkingProps) {
  const observations = writtenObservations(work);
  const links = filledLinks(work);
  const notes = sourceIds.filter(id => work.notes[id]?.trim());
  return <aside className="rail-notebook rail-card">
    <h3>Mein Notizbuch</h3>
    <h4>Erste Vermutung</h4>
    <p>{work.hypothesis || 'Noch keine Vermutung festgehalten.'}</p>
    {comparisons(work).map(p => <div key={p.key}>
      <h4>Vergleich · {p.left} und {p.right}</h4>
      <p>{p.text}</p>
    </div>)}
    {links.map((link,i) => <div key={link.id} className="rail-outline">
      <h4>Verbindung {i+1}{link.perspective && ' · ' + link.perspective}</h4>
      <p>{link.cause || describeSource(link.from)}</p>
      <strong>↓ {link.relation}</strong>
      <p>{link.effect || describeSource(link.to)}</p>
      <small>{link.sign} · {link.strength}</small>
      <p>{link.reason}</p>
    </div>)}
    {observations.length > 0 && <details className="rail-details"><summary>Meine Kartenbeobachtungen</summary>
      {observations.map(o => <p key={o.town + o.year}><strong>{townNames[o.town]} {o.year} </strong>{o.note}</p>)}
    </details>}
    {notes.length > 0 && <details className="rail-details"><summary>Meine Materialnotizen</summary>
      {notes.map(id => <p key={id}><button className="rail-textlink" onClick={() => read([id])}>{id}</button> {work.notes[id]}</p>)}
    </details>}
  </aside>;
}

export function Judgment(props: WorkingProps) {
  const { work, edit, level, read } = props;
  const relevant = evidenceFor(work);
  const cites = relevant.length ? relevant : sourceIds;
  const yearCheck = level === 'kurs' ? 'Welche Werte lagen damals nahe? Begründe auch deinen heutigen Maßstab.' :
    'Woran erkennst du Fortschritt? Wähle aus und erkläre, was für dich am meisten zählt.';
  const field = useRef<HTMLTextAreaElement>(null);
  function insert(id: SourceId) {
    const input = field.current!;
    const start = input.selectionStart, end = input.selectionEnd;
    const label = (start && !/\s/.test(input.value[start-1]) ? ' ' : '') + '[' + id + ']';
    const judgment = input.value.slice(0,start) + label + input.value.slice(end);
    edit(s => ({ ...s, judgment }));
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start+label.length, start+label.length);
    });
  }
  return <>
    <div className="rail-intro"><h2>{question}</h2><p>{yearCheck}</p></div>
    <div className="rail-verdict">
      <section className="rail-card rail-paper">
        <div className="rail-related" role="group" aria-label="Maßstäbe">
          {criteria.map(c => <button key={c} className="rail-tag" aria-pressed={work.criteria.includes(c)}
            onClick={() => edit(s => ({ ...s, criteria: s.criteria.includes(c) ? s.criteria.filter(k => k !== c) : [...s.criteria,c] }))}>
            {work.criteria.includes(c) && <Icon name="check"/>}{c}</button>)}
        </div>
        <Write label="Mein Maßstab" hint="Fortschritt bedeutet für mich …" value={work.standard}
          change={standard => edit(s => ({ ...s, standard }))}/>
        <label className="rail-write">
          <strong>Mein Urteil</strong>
          <span>Vergleiche zwei Gruppen und beide Orte. Unterscheide die ersten Jahre und die späteren Folgen. Nenne deine Belege im Text.</span>
          <textarea aria-label="Mein Urteil" ref={field} rows={5} value={work.judgment}
            placeholder="Für … in … war …, weil … Für … sah es anders aus. Später …"
            onChange={event => {
              const judgment = event.currentTarget.value;
              edit(s => ({ ...s, judgment }));
            }}/>
        </label>
        <div className="rail-insert">
          <small>Beleg einfügen</small>
          {cites.map(id => <button className="rail-tag" key={id} onClick={() => insert(id)}
            aria-label={id + ' einfügen'} title={sourceBook[id].title}>{id}</button>)}
          <button className="rail-textlink" onClick={() => read([...sourceIds])}>Alle nachlesen</button>
        </div>
        <Write label="Mein stärkster Einwand" value={work.counter}
          hint={level === 'kurs' ? 'Prüfe eine Gegenposition und die Grenzen der Belege.' : 'Dagegen spricht … Trotzdem / Deshalb …'}
          change={counter => edit(s => ({ ...s, counter }))}/>
        <Write label="Rückblick" value={work.revision} hint="An meiner ersten Vermutung ändere oder behalte ich …, weil …"
          change={revision => edit(s => ({ ...s, revision }))}/>
        <details className="rail-details">
          <summary>Mein Urteil selbst prüfen</summary>
          <ul>
            <li>Nenne ich für beide Orte konkrete Gruppen und Zeiträume?</li>
            <li>Erkläre ich mit einem Beleg je Ort, was die Bahn verändert haben könnte?</li>
            <li>Gehe ich auf einen Einwand und mindestens eine unsichere Aussage ein?</li>
            <li>Wird deutlich, welcher Maßstab für mein Urteil entscheidend ist?</li>
            {level === 'kurs' && <li>Trenne ich zeitgenössische Sichtweisen, spätere Darstellungen und mein Werturteil?</li>}
          </ul>
        </details>
      </section>
      <Notebook {...props}/>
    </div>
  </>;
}
