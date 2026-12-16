import { AtlasIcon } from '../layout/AtlasIcon.js';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from 'zustand';
import { isStaticDemo } from '../../config.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { railKey, railMarkdown, railStore, type Change } from '../../store/railStudy.js';
import { levels, railTitle, studyState, type Level, type SourceId } from '../../content/railway.js';
import { Icon, Train } from './Shared.js';
import { Compare } from './Compare.js';
import { Archive, Reader } from './Materials.js';
import { Connections, Judgment } from './Reasoning.js';
import { Sheet } from './Sheet.js';
import './rail.css';

const steps = ['Orte vergleichen', 'Belege prüfen', 'Verbindungen legen', 'Urteil schreiben'];
const short = ['Karten', 'Belege', 'Pfeile', 'Urteil'];
const empty = studyState();

export default function RailCase({ onClose }: { onClose: () => void }) {
  const userId = useAuthStore(s => s.user?.id);
  const keyFor = (level: Level) => railKey(isStaticDemo ? 'demo' : 'server', userId, level);
  const [level, setLevel] = useState<Level>(() => {
    const { records } = railStore.getState();
    return (records[keyFor('kurs')]?.visited ?? 0) > (records[keyFor('sek1')]?.visited ?? 0) ? 'kurs' : 'sek1';
  });
  const key = keyFor(level);
  const work = useStore(railStore, s => s.records[key] ?? empty);
  const saved = useStore(railStore, s => s.storageAvailable);
  const edit = (change: Change) => railStore.getState().edit(key, change);
  const [sheet, setSheet] = useState(false);
  const [reader, read] = useState<SourceId[] | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLElement>(null);
  const { step } = work;
  const props = { work, level, edit, read };

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    const refresh = (event: StorageEvent) => {
      if (event.key === key) railStore.getState().refresh(key);
    };
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      node.close();
    };
  }, [key]);
  useEffect(() => {
    body.current?.scrollTo(0, 0);
    body.current?.focus({ preventScroll: true });
  }, [step, level, sheet]);

  function visit(next: number) {
    setSheet(false);
    edit(s => ({ ...s, step: next }));
  }
  function exportText() {
    const blob = new Blob([railMarkdown(work,level)], {type:'text/markdown;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.download = 'chronotop-eisenbahn-' + level + '.md';
    anchor.href = url;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function done() {
    if (sheet) setSheet(false);
    else onClose();
  }

  return <>
    <dialog ref={dialog} lang="de" className="rail-case" aria-label={railTitle} onCancel={e => {
      e.preventDefault();
      if (e.target === e.currentTarget) done();
    }}>
      <header className="rail-head">
        <div className="rail-width">
          <Train />
          <div className="rail-brand"><span>Chronotop · Neckar und Fils</span><h1>{railTitle}</h1></div>
          {!sheet && <select aria-label="Lernstufe" value={level} onChange={e => {
            const next = e.target.value as Level;
            railStore.getState().edit(keyFor(next), s => s);
            setLevel(next);
          }}>
            {(['sek1','kurs'] as const).map(l => <option key={l} value={l}>{levels[l]}</option>)}
          </select>}
          {!sheet && <button className="rail-btn rail-result" aria-label="Ergebnisblatt" onClick={() => setSheet(true)}>
            <Icon name="sheet"/><span>Ergebnisblatt</span>
          </button>}
          {sheet && <button className="rail-btn rail-result" onClick={() => window.print()} aria-label="Ergebnisblatt drucken">
            <Icon name="sheet"/><span>Drucken / PDF</span>
          </button>}
          <button type="button" className="rail-btn rail-return" onClick={done}
            aria-label={sheet ? 'Ergebnisblatt schließen' : undefined}>
            <AtlasIcon name={sheet ? 'back' : 'map'} size={18}/><span>{sheet ? 'Zur Arbeit' : 'Zur Hauptkarte'}</span>
          </button>
        </div>
      </header>
      {!sheet && <nav aria-label="Untersuchungsschritte" className="rail-nav">
        <div className="rail-width">
          {steps.map((name,i) => <button key={i} aria-label={name} onClick={() => visit(i)} aria-current={step === i ? 'step' : undefined}>
            <span className="rail-counter">{i+1}</span><span className="rail-long">{name}</span><span className="rail-short">{short[i]}</span>
          </button>)}
        </div>
      </nav>}
      <main className="rail-main" ref={body} tabIndex={-1} aria-label={sheet ? 'Mein Ergebnis' : steps[step]}>
        <div className="rail-width">
          {sheet ? <Sheet work={work} level={level} /> : <>
            {step === 0 && <Compare {...props} />}
            {step === 1 && <Archive {...props} />}
            {step === 2 && <Connections {...props} />}
            {step === 3 && <Judgment {...props} />}
          </>}
        </div>
      </main>
      <footer className="rail-foot">
        <div className="rail-width">
          <div className="rail-storage" role="status">
            {saved ? <><Icon name="check"/><span>{railStore.getState().records[key] ? 'Lokal gespeichert' : 'Lokaler Entwurf'}<span className="rail-wide"> · {levels[level]} · nur in diesem Browser</span></span></>
              : <strong>Nur in dieser Sitzung<span className="rail-wide"> · Bitte Text speichern</span></strong>}
          </div>
          {sheet || !saved ? <button className="rail-btn" aria-label="Text speichern" onClick={exportText}>
            <Icon name="save"/><span>Text speichern</span>
          </button> : null}
          {sheet ? <button className="rail-btn rail-primary" onClick={() => setSheet(false)}>Bearbeiten</button> : <>
            {step > 0 && <button className="rail-btn rail-back" aria-label="Zurück" onClick={() => visit(step-1)}>
              <Icon name="back"/><span>Zurück</span>
            </button>}
            <button className="rail-btn rail-primary" onClick={() => step === 3 ? setSheet(true) : visit(step + 1)}>
              {step === 3 ? 'Zum Ergebnis' : 'Weiter'}<Icon name="next"/>
            </button>
          </>}
        </div>
      </footer>
      {reader && <Reader {...props} ids={reader} onClose={() => read(null)} />}
    </dialog>
    {createPortal(<div className="rail-print" aria-hidden="true"><Sheet work={work} level={level}/></div>, document.body)}
  </>;
}
