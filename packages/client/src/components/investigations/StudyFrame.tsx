import { sharedOrigins, type Evidence } from '../../investigations/evidence.js';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { levels, review, type Entry, type Inquiry, type Level, type Status } from '../../investigations/model.js';
import { AtlasIcon } from '../layout/AtlasIcon.js';
import './study.css';

type Props<W> = {
  item: Inquiry<W>;
  work: W;
  level: Level;
  saved: boolean;
  started: boolean;
  onLevel: (level: Level) => void;
  onStep: (step: number) => void;
  onClose: () => void;
  exportText: () => string;
  sources: () => Evidence[];
  style: { frame: string; main: string; print: string };
  result: ReactNode;
  children: ReactNode;
  overlay?: ReactNode;
  emblem?: ReactNode;
};

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], {type:'text/markdown;charset=utf-8'}));
  const anchor = document.createElement('a');
  anchor.download = name;
  anchor.href = url;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const stateNames = { open: 'Offen', partial: 'Begonnen', recorded: 'Festgehalten' };

function EvidenceList({ used }: { used: Evidence[] }) {
  const groups = sharedOrigins(used);
  if (!used.length) return <p>Noch keine Belege zugeordnet. Wähle im Material eine Fundstelle für deine Untersuchung aus.</p>;
  return <section className="path-evidence" aria-label="Zugeordnete Belege">
    {groups.map(ids => <div key={ids} className="path-shared">
      <strong>{ids}</strong> stammen aus derselben Darstellung. Welche weitere Quelle könnte den Befund bestätigen oder einschränken?
    </div>)}
    {used.map(source => <details key={source.id}>
      <summary>
        <span>{source.id} · {source.title}</span>
        <small>{source.context}</small>
      </summary>
      <div>
        <strong>{source.kind}</strong>
        <p>{source.text}</p>
        {source.caution && <p className="path-caution">{source.caution}</p>}
        <p>{source.citation}</p>
        <a href={source.url} target="_blank" rel="noreferrer">Fundstelle öffnen ↗</a>
      </div>
    </details>)}
    <p className="path-note">Zwei verschiedene Werke können dieselbe Überlieferung nutzen. Prüfe, worauf jede Angabe zurückgeht.</p>
  </section>;
}

function Path({ item, progress, step, level, close, visit, used }: {
  used: Evidence[];
  item: Entry; progress: Status[]; step: number; level: Level; close: () => void; visit: (i: number) => void;
}) {
  const [reading, showEvidence] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog className="study-path" ref={dialog} aria-labelledby="study-path-heading"
    onCancel={e => { e.preventDefault(); close(); }}>
    <div className="path-top">
      <div>
        <span className="path-eyebrow">{levels[level]} · {item.duration}</span>
        <h2 id="study-path-heading">Mein Arbeitsweg</h2>
      </div>
      <button type="button" className="study-button" aria-label="Arbeitsweg schließen" onClick={close}>
        <AtlasIcon name="close"/>
      </button>
    </div>
    <div className="path-views" role="group" aria-label="Arbeitsweg anzeigen">
      <button type="button" aria-pressed={!reading} onClick={() => showEvidence(false)}>Schritte</button>
      <button type="button" aria-pressed={reading} onClick={() => showEvidence(true)}>Meine Belege</button>
    </div>
    <div className="path-content" key={reading ? 'sources' : 'steps'}>
      {reading ? <EvidenceList used={used}/> : <>
      <strong>{item.question}</strong>
      <p>{item.product}</p>
      <ol>
        {item.steps.map((s, i) => <li key={s.title}>
          <button type="button" onClick={() => visit(i)} aria-current={step === i ? 'step' : undefined}>
            <span className="study-number">{i+1}</span>
            <span className="path-info">
              <span className="path-line">{s.title}
                <span data-state={progress[i].state}>{stateNames[progress[i].state]}</span>
              </span>
              <span className="path-help">{progress[i].hint}</span>
            </span>
            <AtlasIcon name="next" size={16}/>
          </button>
        </li>)}
      </ol>
      <p className="path-note">Die Anzeige berücksichtigt deine Einträge. Wie gut die Belege dein Urteil stützen, prüfst du selbst.</p>
      </>}
    </div>
  </dialog>;
}

export function StudyFrame<W extends { step: number }>({
  item, level, work, onStep, onLevel, onClose, saved, started, exportText, sources, style, result, children, overlay, emblem,
}: Props<W>) {
  const { step } = work;
  const dialog = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);
  const pathButton = useRef<HTMLButtonElement>(null);
  const [sheet, showSheet] = useState(false);
  const [path, showPath] = useState(false);
  const last = step === item.steps.length - 1;
  const progress = review(item, work, level);
  const isMap = item.result === 'Kartenblatt';
  const exportLabel = isMap ? 'Arbeitsstand exportieren' : 'Text speichern';

  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useLayoutEffect(() => {
    main.current?.scrollTo(0,0);
    main.current?.focus({ preventScroll: true });
  }, [level, step, sheet]);

  function done() {
    if (sheet) showSheet(false);
    else onClose();
  }
  function hidePath() {
    showPath(false);
    requestAnimationFrame(() => pathButton.current?.focus({preventScroll:true}));
  }
  function jump(next: number) {
    showPath(false);
    showSheet(false);
    onStep(next);
    if (next === step) requestAnimationFrame(() => {
      main.current?.scrollTo(0,0);
      main.current?.focus({ preventScroll:true });
    });
  }

  return <>
    <dialog ref={dialog} className={'study-frame ' + style.frame} aria-labelledby="study-heading" lang="de"
      onKeyDown={e => e.stopPropagation()} onCancel={e => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        done();
      }}>
      <header className="study-head">
        <div className="study-width study-top">
          <div className="study-brand">
            {emblem ?? <AtlasIcon name={item.icon} size={29}/>}
            <div><p>{item.region}</p><h1 id="study-heading">{item.title}</h1></div>
          </div>
          <div className="study-actions">
            {!sheet && <select aria-label="Lernstufe" value={level} onChange={e => onLevel(e.target.value as Level)}>
              <option value="sek1">{levels.sek1}</option>
              <option value="kurs">{levels.kurs}</option>
            </select>}
            <button type="button" ref={pathButton} className="study-button" aria-haspopup="dialog" onClick={() => showPath(true)}>
              <AtlasIcon name="tasks" size={17}/>Arbeitsweg
            </button>
            {sheet ? <button type="button" className="study-button" onClick={() => window.print()} aria-label={item.result + ' drucken'}>
              <AtlasIcon name="print" size={17}/>Drucken / PDF
            </button> : <button type="button" className="study-button"
              aria-label={isMap ? 'Kartenblatt ansehen' : item.result} onClick={() => showSheet(true)}>
              <AtlasIcon name="sources" size={17}/>{item.result}
            </button>}
          </div>
          <button type="button" className="study-button study-exit" onClick={done}
            aria-label={sheet ? item.result + ' schließen' : undefined}>
            <AtlasIcon name={sheet ? 'back' : 'map'} size={18}/>{sheet ? 'Zur Arbeit' : 'Zur Hauptkarte'}
          </button>
        </div>
      </header>
      {!sheet && <nav aria-label="Untersuchungsschritte" className="study-nav">
        <div className="study-width">
          {item.steps.map((s,i) => <button key={s.title} type="button" aria-label={s.label ?? s.title}
            aria-current={step === i ? 'step' : undefined} onClick={() => jump(i)}>
            <span className="study-number" data-state={progress[i].state}>{i + 1}</span>
            <span className="study-full">{s.title}</span><span className="study-short">{s.short}</span>
          </button>)}
        </div>
      </nav>}
      <main className={'study-main ' + style.main} ref={main} tabIndex={-1}
        aria-label={sheet ? 'Mein Ergebnis' : item.steps[step].title}>
        {sheet ? result : children}
      </main>
      <footer className="study-bottom">
        <div className="study-width">
          <p role={saved ? 'status' : 'alert'}>{saved ?
            <>{started ? 'Lokal gespeichert' : 'Lokaler Entwurf'}<span> · nur in diesem Browser</span></> :
            <>Nur in dieser Sitzung<span> · Browserspeicher eingeschränkt. Bitte exportieren.</span></>}</p>
          <button type="button" className="study-button study-download" aria-label={exportLabel}
            title="Als Markdown-Datei herunterladen" onClick={() => download('chronotop-' + item.id + '-' + level + '.md', exportText())}>
            <AtlasIcon name="share" size={17}/><span>{exportLabel}</span>
          </button>
          {sheet ? <button type="button" className="study-button study-next" onClick={done}>Bearbeiten</button> : <>
            <button type="button" className="study-button study-prev" disabled={!step} aria-label="Zurück" onClick={() => jump(step - 1)}>
              <AtlasIcon name="previous" size={17}/><span>Zurück</span>
            </button>
            <button type="button" className="study-button study-next" onClick={() => last ? showSheet(true) : jump(step + 1)}>
              {last ? (isMap ? 'Zum Kartenblatt' : 'Zum Ergebnis') : 'Weiter'}<AtlasIcon name="next" size={17}/>
            </button>
          </>}
        </div>
      </footer>
      {path && <Path used={sources()} item={item} step={step} level={level} progress={progress} close={hidePath} visit={jump}/>}
      {overlay}
    </dialog>
    {createPortal(<div className={style.print} aria-hidden="true">{result}</div>, document.body)}
  </>;
}
