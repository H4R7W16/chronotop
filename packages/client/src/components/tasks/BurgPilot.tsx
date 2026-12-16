import { AtlasIcon } from '../layout/AtlasIcon.js';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from 'zustand';
import { isStaticDemo } from '../../config.js';
import { initialMap, passages, refForSite, type BurgMap, type MapChange, type RefId, type Site } from '../../content/burgMap.js';
import { steps, teacherNotes, type PilotLevel } from '../../content/burgPilot.js';
import {
  investigationStore, investigationKey, emptyInvestigation, exportInvestigation, type InvestigationPatch,
} from '../../store/investigationProgress.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { Icon, MapEditor, SiteMap } from './BurgMap.js';
import { SourceReader } from './BurgSources.js';
import { BurgWriting } from './BurgWriting.js';
import { BurgSheet, MapDecisions } from './BurgSheet.js';
import './burg.css';

const empty = emptyInvestigation();
const template = initialMap();
const prompts = [
  ['Dürfen wir hier eine Burg einzeichnen?', 'Die Vorlage setzt eine Burg an die Veitskirche. Wähle beide Orte auf der Karte aus und entscheide, was du zeigen würdest.', 'Zur Vermutung'],
  ['Welche Stelle stützt dein Zeichen?', 'Wähle einen Ort und ordne ihm passende Fundstellen zu. Halte anschließend zu jedem Material eine Belegnotiz fest.', 'Zu den Belegnotizen'],
  ['Wie weit tragen die Belege?', 'Vergleiche, was Moser berichtet und was die Stadt heute über die beiden Standorte schreibt. Überprüfe deine Zeichen.', 'Zum Quellenvergleich'],
  ['Was soll deine Karte erzählen?', 'Prüfe, wie deine Zeichen und die Belege zusammenpassen. Verfasse dann deinen ersten Kartentext.', 'Zum Kartentext'],
  ['Was bleibt, was änderst du?', 'Vergleiche mit der ersten Karte. Änderungen an Zeichen, Belegen und Ortsbegründungen bleiben hier als zweite Fassung erhalten.', 'Zur Überarbeitung'],
];

export interface BurgOverlay {
  map: BurgMap;
  revised: boolean;
  select: (site: Site) => void;
}

export function BurgPilot({ onClose, onMap }: { onClose: () => void; onMap: (overlay: BurgOverlay) => void }) {
  const user = useAuthStore(s => s.user);
  const keyFor = (l: PilotLevel) => investigationKey(isStaticDemo ? 'demo' : 'server', user?.id, l);
  const [level, setLevel] = useState<PilotLevel>(() => {
    const records = investigationStore.getState().records;
    const visited = (l: PilotLevel) => records[keyFor(l)]?.lastVisited ?? 0;
    return visited('kurs') > visited('sek1') ? 'kurs' : 'sek1';
  });
  const key = keyFor(level);
  const work = useStore(investigationStore, s => s.records[key] ?? empty);
  const storageAvailable = useStore(investigationStore, s => s.storageAvailable);
  const update = (patch: InvestigationPatch) => investigationStore.getState().update(key, patch);
  const [comparing, setComparing] = useState(false);
  const [lookup, setLookup] = useState(false);
  const [sheet, setSheet] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLElement>(null);
  const reader = useRef<HTMLDivElement>(null);
  const writing = useRef<HTMLElement>(null);
  const note = useRef<HTMLTextAreaElement>(null);
  const question = useRef<HTMLDivElement>(null);
  const { step, activeSite: site, activeRef: active } = work;
  const revising = step === 4;
  const withMaterial = step < 2 || lookup;
  const sideTask = step === 2 || step === 3;
  const revision = revising && work.revisedMap;
  const edited = revision || work.draftMap;
  const previous = revising ? work.draftMap : template;
  const shown = comparing ? previous : edited;
  const viewLabel = comparing ? (revising ? 'Erste Karte · Leseansicht' : 'Vorlage · Leseansicht')
    : (revising ? 'Überarbeitete Karte' : 'Erste Karte');
  const [title, instruction, target] = prompts[step];
  const otherTitle = comparing ? 'Überarbeitete Karte' : 'Erste Karte';

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(() => {
    body.current?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step, level, sheet]);

  function select(next: Site) {
    if (next !== site) update({ activeSite: next, activeRef: refForSite(passages[active].material, next) });
  }
  function edit(change: MapChange) {
    if (!comparing) update({ mapEdit: { ...change, site, phase: revising ? 'revision' : 'draft' } });
  }
  function visit(next: number) {
    setComparing(false);
    setLookup(false);
    update({ step: next });
  }
  function focusPanel(panel: { current: HTMLElement | null }) {
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: 'start' });
    });
  }
  function read(id: RefId) {
    update({ activeRef: id });
    if (step >= 2) setLookup(true);
    focusPanel(reader);
  }
  function completeSite(next: Site) {
    const needsSource = !edited[next].refs.length;
    setComparing(false);
    setLookup(needsSource);
    update({ activeSite: next, activeRef: refForSite(passages[active].material, next) });
    focusPanel(needsSource ? reader : note);
  }
  function exportWork() {
    const blob = new Blob([exportInvestigation(work, level)], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'chronotop-burg-' + level + '.md';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const task = <section className="burg-writing burg-stack" ref={writing} tabIndex={-1} aria-label={steps[step]}>
    <BurgWriting work={work} level={level} update={update} onRead={read} onCompleteSite={completeSite} />
  </section>;
  const toggleMaterial = <button type="button" className="burg-link" onClick={() => {
    setLookup(!lookup);
    focusPanel(reader);
  }}>
    <Icon name={lookup ? 'back' : 'page'} />
    {lookup ? (step === 3 ? 'Zurück zum Kartentext' : 'Zurück zum Vergleich') : 'Material nachlesen'}
  </button>;
  return <>
    <dialog ref={dialog} className="burg-pilot" aria-labelledby="burg-heading"
      onKeyDown={event => event.stopPropagation()}
      onCancel={event => {
        event.preventDefault();
        if (sheet) setSheet(false);
        else onClose();
      }}>
      <header className="burg-header">
        <div className="burg-wrap burg-top">
          <div className="burg-brand">
            <span className="burg-emblem"><Icon name="castle" /></span>
            <div><p className="burg-eyebrow">Ebersbach an der Fils</p><h1 id="burg-heading">Burg oder Burggarten?</h1></div>
          </div>
          <div className="burg-actions">
            {sheet ? <>
              <button type="button" className="burg-btn" onClick={() => setSheet(false)}><Icon name="back" /> Zur Arbeit</button>
              <button type="button" className="burg-btn burg-primary" aria-label="Kartenblatt drucken" onClick={() => window.print()}><Icon name="print" /> Drucken / PDF</button>
            </> : <>
              <select aria-label="Lernstufe" value={level} onChange={event => {
                const next = event.target.value as PilotLevel;
                setComparing(false);
                setLookup(false);
                setLevel(next);
                investigationStore.getState().update(keyFor(next), {});
              }}>
                <option value="sek1">Sek I (8–10)</option><option value="kurs">Kursstufe</option>
              </select>
              <button type="button" className="burg-btn" aria-label="Kartenblatt ansehen" onClick={() => setSheet(true)}>
                <Icon name="page" /> Kartenblatt
              </button>
              <button type="button" className="burg-btn burg-close" onClick={onClose}>
                <AtlasIcon name="map" size={18}/><span>Zur Hauptkarte</span>
              </button>
            </>}
          </div>
        </div>
        {!sheet && <nav aria-label="Untersuchungsschritte" className="burg-wrap burg-steps">
          {steps.map((s, i) => <button key={s} type="button" aria-label={i + 1 + '. ' + s} aria-current={step === i ? 'step' : undefined}
            onClick={() => visit(i)}><span>{i + 1}</span><span>{s}</span></button>)}
        </nav>}
      </header>
      <main className="burg-main" ref={body}>
        {sheet ? <div className="burg-wrap">
          <h2 tabIndex={-1} ref={heading} className="sr-only">Kartenblatt</h2>
          <BurgSheet work={work} level={level} />
        </div> : <div className="burg-wrap" key={level + step}>
          <div className="burg-intro">
            <div><h2 ref={heading} tabIndex={-1}>{title}</h2><p>{instruction}</p></div>
            <button type="button" className="burg-link" onClick={() => {
              if (sideTask) setLookup(false);
              focusPanel(writing);
            }}>{target} ↓</button>
          </div>
          <div className={'burg-workbench' + (revising ? ' burg-revising' : sideTask ? ' burg-side-task' : '')}>
            <MapEditor site={site} map={shown} level={level} readOnly={comparing} edit={edit} select={select} selectRef={read}
              quickRemove={!withMaterial} noteRef={note} promptRef={question}
              banner={revising && <div className="burg-panel-head">
                <h3>{viewLabel}</h3>
                {!comparing && !work.revisedMap &&
                  <button type="button" className="burg-link" onClick={() => edit({})}><Icon name="check" />Karte so übernehmen</button>}
              </div>}
              comparison={<button type="button" className="burg-btn burg-compare" aria-pressed={comparing} onClick={() => setComparing(!comparing)}>
                <Icon name="compare" />{comparing ? 'Zurück zu meiner Karte' : revising ? 'Erste Karte ansehen' : 'Vorlage ansehen'}
              </button>} />
            <div className="burg-reading-column" ref={reader} tabIndex={-1}>
              {step >= 2 && <div className="burg-panel-head">
                {revising && !lookup && <h3>{otherTitle}</h3>}
                {toggleMaterial}
              </div>}
              {(step === 0 || (sideTask && !lookup)) && task}
              {withMaterial && <SourceReader site={site} level={level} active={active} readOnly={comparing}
                attached={shown[site].refs.includes(active)} edit={edit} selectRef={activeRef => update({ activeRef })}
                onQuestion={() => focusPanel(question)} />}
              {revising && !lookup && <section className="burg-reference" aria-label={otherTitle}>
                <SiteMap map={comparing ? edited : previous} />
                <div><MapDecisions map={comparing ? edited : previous} /></div>
              </section>}
            </div>
            <div className="burg-map-footer">
              <strong aria-live="polite">{viewLabel}</strong>
              <button type="button" className="burg-link" onClick={() => onMap({ map: edited, select, revised: !!revision })}>
                <Icon name="map" />Ortsbezüge auf der Karte ansehen
              </button>
            </div>
          </div>
          {revising && <p className="burg-subnote">{work.revisedMap
            ? 'Deine zweite Karte bleibt getrennt gespeichert. In den Schritten 1 bis 4 bearbeitest du die erste Karte.'
            : 'Deine erste Karte ist der Ausgangspunkt. Ändere sie oben oder übernimm sie unverändert. Begründe deine Entscheidung unten.'}</p>}
          {step === 1 && <p className="burg-subnote">Der Sprung zur großen Karte setzt die Filter zurück. Über einen Ortsmarker oder „Burg-Pilot öffnen“ kommst du zurück.</p>}
          {(step === 1 || revising) && task}
          <details className="burg-teacher">
            <summary>Hinweise für Lehrpersonen</summary>
            {teacherNotes.map(text => <p key={text}>{text}</p>)}
          </details>
        </div>}
      </main>
      {!sheet && <footer className="burg-footer">
        <div className="burg-wrap">
          <p role={storageAvailable ? undefined : 'alert'}>{storageAvailable
            ? 'Lokal in diesem Browser · Keine automatische Abgabe'
            : 'Browserspeicher eingeschränkt. Sichere deine Arbeit vor dem Schließen über den Export.'}</p>
          <button type="button" className="burg-btn burg-export" aria-label="Arbeitsstand exportieren" title="Arbeitsstand als Markdown exportieren" onClick={exportWork}>
            <Icon name="download" /><span>Arbeitsstand </span>exportieren
          </button>
          <div className="burg-actions">
            <button type="button" className="burg-btn" disabled={!step} onClick={() => visit(step - 1)} aria-label="Zurück">
              <Icon name="back" /><span>Zurück</span>
            </button>
            {revising
              ? <button type="button" className="burg-btn burg-primary" onClick={() => setSheet(true)}>Zum Kartenblatt <Icon name="next" /></button>
              : <button type="button" className="burg-btn burg-primary" onClick={() => visit(step + 1)}>Weiter <Icon name="next" /></button>}
          </div>
        </div>
      </footer>}
    </dialog>
    {createPortal(<div className="burg-print" aria-hidden="true"><BurgSheet work={work} level={level} /></div>, document.body)}
  </>;
}
