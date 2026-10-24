import { useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { BURG_VERSION, materials, steps, criteria, courseCriterion, feedback, teacherNotes, type PilotLevel } from '../../content/burgPilot.js';
import { investigationStore, investigationKey, emptyInvestigation, exportInvestigation, type Evidence, type Investigation } from '../../store/investigationProgress.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useChronotopStore } from '../../store/useChronotopStore.js';
import { isStaticDemo } from '../../config.js';
const empty=emptyInvestigation();
const fieldClass='w-full rounded-md border border-parchment-300 bg-white px-3 py-2 text-base text-ink-800 focus:outline-none focus:ring-2 focus:ring-burgundy-500';
const buttonBaseClass='min-h-[44px] rounded-md border border-parchment-300 px-4 py-2 font-semibold text-ink-800 focus-visible:outline-2 focus-visible:outline-burgundy-600 disabled:opacity-40';
const buttonClass=buttonBaseClass+' hover:bg-parchment-100';

export function BurgPilot({onClose,onMap}:{onClose:()=>void;onMap:()=>void}) {
  const user=useAuthStore(s=>s.user);
  const [level,setLevel]=useState<PilotLevel>(() => {
    const records=investigationStore.getState().records;
    const visited=(l:PilotLevel)=>records[investigationKey(isStaticDemo?'demo':'server',user?.id,l)]?.lastVisited??0;
    return visited('kurs')>visited('sek1')?'kurs':'sek1';
  });
  const key=investigationKey(isStaticDemo?'demo':'server',user?.id,level);
  const value=useStore(investigationStore,s=>s.records[key]??empty);
  const storageAvailable=useStore(investigationStore,s=>s.storageAvailable);
  const update=(patch:Partial<Investigation>)=>investigationStore.getState().update(key,patch);
  const dialog=useRef<HTMLDivElement>(null);const heading=useRef<HTMLHeadingElement>(null);const body=useRef<HTMLElement>(null);
  useEffect(()=>{const previous=document.activeElement as HTMLElement|null;heading.current?.focus();return()=>previous?.focus();},[]);
  useEffect(()=>{body.current?.scrollTo(0,0);heading.current?.focus();},[value.step,level]);
  const checks=level==='kurs'?[...criteria,courseCriterion]:criteria;
  const evidence=(i:number,patch:Partial<Evidence>)=>update({evidence:value.evidence.map((e,n)=>n===i?{...e,...patch}:e)});
  const exportWork=()=>{
    const blob=new Blob([exportInvestigation(value,level)],{type:'text/markdown;charset=utf-8'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='chronotop-burg-'+level+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  return <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="burg-heading" className="fixed inset-0 z-[100] flex flex-col bg-parchment-50 text-ink-800" onKeyDown={e=>{
    if(e.key==='Escape'){e.stopPropagation();onClose();}
    if(e.key==='Tab'){
      const nodes=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,textarea,select,a[href],summary')??[]).filter(el=>el.getClientRects().length>0);
      const first=nodes[0],last=nodes.at(-1);
      if(e.shiftKey&&(document.activeElement===first||document.activeElement===heading.current)){e.preventDefault();last?.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
    }
  }}>
    <header className="shrink-0 border-b border-parchment-300 bg-white px-4 py-3 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-burgundy-700">Ebersbach · Untersuchungsgang · Fassung {BURG_VERSION}</p><h1 id="burg-heading" className="font-serif text-2xl font-bold">Burg oder Burggarten?</h1></div>
        <div className="flex flex-wrap items-center gap-2"><label className="text-sm">Lernstufe<select aria-label="Lernstufe" className={fieldClass} value={level} onChange={e=>{const next=e.target.value as PilotLevel;setLevel(next);investigationStore.getState().update(investigationKey(isStaticDemo?'demo':'server',user?.id,next),{});}}><option value="sek1">Sek I (8–10)</option><option value="kurs">Kursstufe</option></select></label><button className={buttonClass} onClick={onClose}>Zur Karte / schließen</button></div>
      </div>
      <nav aria-label="Untersuchungsschritte" className="mx-auto mt-3 flex max-w-6xl gap-2 overflow-x-auto pb-1">{steps.map((s,i)=><button key={s} aria-current={value.step===i?'step':undefined} className={buttonBaseClass+' shrink-0 '+(value.step===i?'bg-burgundy-600 !text-white hover:bg-burgundy-700':'bg-white hover:bg-parchment-100')} onClick={()=>update({step:i})}>{i+1}. {s}</button>)}</nav>
    </header>
    <main ref={body} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <h2 ref={heading} tabIndex={-1} className="font-serif text-2xl font-semibold outline-none">{value.step+1}. {steps[value.step]}</h2>
        {value.step===0&&<section className="space-y-4">
          <p className="text-lg leading-relaxed">Eine Burg auf unserer Karte – was dürfen wir behaupten? Im heutigen Ebersbach gibt es einen „Burggarten“ und eine Burgüberlieferung bei der Veitskirche. Du verfasst einen Kartentext, der eine eigene Aussage mit Belegen verbindet und Unsicherheit erklärt.</p>
          <p>{level==='sek1'?'Du sammelst drei Belegnotizen und schreibst etwa 80–120 Wörter. Lesehilfen und Satzanfänge unterstützen dich.':'Du untersuchst außerdem die Überlieferungskette und die Unabhängigkeit der Darstellungen. Dein Kartentext umfasst ungefähr 150–200 Wörter und berücksichtigt ein Gegenargument.'} Der Umfang ist eine Orientierung. Entscheidend sind nachvollziehbare Belege.</p>
          <TextField label="Meine erste Vermutung" value={value.hypothesis} onChange={hypothesis=>update({hypothesis})} hint="Was könnte der Name Burggarten bedeuten? Was müsstest du wissen, bevor du eine Burg einzeichnest? Die erste Idee darf sich später ändern." />
          <p className="rounded-lg bg-white p-4">Dein Weg: Vermutung → Materialien prüfen → Belege abwägen → Kartentext → Rückmeldung und Überarbeitung. Du kannst jederzeit zurückgehen. Die Arbeitsstände beider Stufen bleiben getrennt erhalten.</p>
        </section>}
        <details key={value.step===1?'open':'lookup'} open={value.step===1} className="rounded-lg border border-parchment-300 bg-white p-4 sm:p-6">
          <summary className="min-h-[44px] cursor-pointer text-lg font-semibold">Materialien M1–M3 {value.step===1?'lesen':'nachschlagen'}</summary>
          <div className="mt-4 space-y-8">{materials.map(m=><article key={m.id} className="space-y-3 border-t border-parchment-200 pt-5">
            <h3 className="font-serif text-xl font-bold">{m.id} · {m.title}</h3><p className="text-sm leading-relaxed text-ink-600">{m.citation}</p><p className="rounded-md bg-parchment-100 p-3 text-sm">{m.status}</p>
            {m.sections.map(s=><div key={s.label}><h4 className="mb-1 font-semibold">{m.id} {s.label}</h4>{m.id==='M1'?<blockquote className="border-l-4 border-burgundy-200 pl-4 text-base leading-relaxed">{s.text}</blockquote>:<p className="leading-relaxed">{s.text}</p>}</div>)}
            {m.id==='M3'&&<><Orientation/><button className={buttonClass} onClick={onMap}>Ortsbezüge auf der Karte ansehen</button><p className="text-sm">Der Kartensprung öffnet das Burg-Ereignis und setzt Such-, Themen- und Zeitfilter zurück. Über „Burg-Pilot öffnen“ kommst du zu deinem Arbeitsstand zurück.</p></>}
            <p className="text-sm leading-relaxed">{m.context}</p>
            {m.reading&&<details open={level==='sek1'} className="rounded-md bg-verdigris-50 p-3"><summary className="min-h-[36px] cursor-pointer font-semibold">{m.id==='M1'?'Lesehilfe und Begriffe':'Begriffe klären'}</summary><p className="mt-2 leading-relaxed">{m.reading}</p>{m.id==='M1'&&<p className="mt-2 text-sm">Chor: Altarraum einer Kirche. Lagerbuch: Verzeichnis von Besitz und Rechten. Ministeriale: herrschaftlicher Dienstmann.</p>}</details>}
            <p className="text-xs text-ink-500">{m.rights}</p><a className="inline-block py-2 font-semibold text-burgundy-700 underline" href={m.url} target="_blank" rel="noreferrer">{m.id}: Vollständiges Original öffnen ↗</a>
          </article>)}</div>
        </details>
        {value.step===1&&<section className="space-y-5">
          <p>Halte drei verschiedene Belege fest: einen aus M1, einen aus M2 und einen Kartenbefund aus M3. Trenne die Aussage des Materials von deiner Schlussfolgerung. Nenne Abschnitt und Seite; ein bloßer Link reicht nicht.</p>
          {level==='kurs'&&<p>Prüfe im Originalwortlaut, wo Moser referiert, behauptet oder vermutet. Der Name eines Dokuments in M1 ersetzt nicht dessen eigene Prüfung.</p>}
          {value.evidence.map((e,i)=><fieldset key={i} className="space-y-3 rounded-lg border border-parchment-300 bg-white p-4"><legend className="px-2 font-bold">Beleg {i+1}</legend>
            <TextField label={'Aussage '+(i+1)} value={e.claim} onChange={claim=>evidence(i,{claim})} hint="Was steht im Material bzw. was beobachtest du?" rows={2}/>
            <TextField label={'Fundstelle '+(i+1)} value={e.reference} onChange={reference=>evidence(i,{reference})} hint="Zum Beispiel: M1 A, S. 179; M3, Stationspunkte." rows={1}/>
            <label className="block font-semibold">Einordnung {i+1}<select aria-label={'Einordnung '+(i+1)} className={fieldClass+' mt-1'} value={e.status} onChange={x=>evidence(i,{status:x.target.value})}><option value="">Einordnung wählen</option>{['belegt (im Material)','überliefert','vermutet','heutige Beobachtung'].map(s=><option key={s}>{s}</option>)}</select></label>
            <TextField label={'Grenze '+(i+1)} value={e.limit} onChange={limit=>evidence(i,{limit})} hint="Was lässt sich damit nicht belegen? Begründe auch deine Einordnung." rows={2}/>
          </fieldset>)}
          <Help level={level} basic="Beginne mit: M1 A berichtet, dass … / Ich ordne das als … ein, weil … / Daraus folgt noch nicht, dass …" advanced="Unterscheide Nachweis einer Textaussage und Nachweis eines Bauwerks. Eine Überlieferung ist ein Untersuchungsgegenstand; ihr Alter allein macht sie nicht zuverlässig." />
        </section>}
        {value.step===2&&<section className="space-y-4">
          <p>{level==='sek1'?'Vergleiche deine Belegnotizen. Was passt zusammen? Wo bleibt etwas offen? Erkläre den Unterschied zwischen einer heutigen Markierung, einer alten Erzählung und einem nachgewiesenen Burgbau.':'Rekonstruiere die Überlieferungskette: behauptetes mittelalterliches Geschehen → von Moser genannte ältere Dokumente → Darstellung 1844 → heutige Broschüre. Welche Glieder hast du selbst gelesen? Prüfe, ob übereinstimmende Aussagen unabhängige Belege sind. Nenne ein Gegenargument zu deinem bisherigen Urteil.'}</p>
          <EvidenceReview evidence={value.evidence}/>
          <TextField label="Meine Abwägung" value={value.comparison} onChange={comparison=>update({comparison})} rows={6}/>
          <Help level={level} basic="Ordne 1477, 1535, 1700, 1844 und heute zu: Datum eines erwähnten Verzeichnisses, eines Berichts, eines gelesenen Textes oder einer heutigen Darstellung? Keine dieser Zahlen ist automatisch das Baujahr einer Burg." advanced="Ähnlichkeit kann auf gemeinsamen Überlieferungen beruhen. Die direkte Abhängigkeit der Broschüre von Moser ist hier nicht nachgewiesen. Beurteile, was sich unter dieser Einschränkung trotzdem vertreten lässt." />
        </section>}
        {value.step===3&&<section className="space-y-4">
          <p>Schreibe deinen ersten Text für eine Person, die Ebersbach nicht kennt: Welche Aussage darf die Karte zur Burgfrage machen? Verwende mindestens zwei präzise Fundstellen, erläutere eine Unsicherheit und entscheide, wie die Karte den Ortsbezug zeigen sollte.</p>
          {level==='kurs'&&<p>Beziehe die Überlieferungskette, die mögliche Abhängigkeit der Darstellungen und ein Gegenargument ein. Benenne den nächsten sinnvollen Rechercheschritt.</p>}
          <EvidenceReview evidence={value.evidence}/>
          <TextField label="Mein erster Kartentext" value={value.draft} onChange={draft=>update({draft})} rows={9}/>
          <Help level={level} basic="Möglich ist die Aussage … Dafür spricht … (M…, Abschnitt…, S.…). Offen bleibt … Deshalb sollte die Karte …" advanced="Gewichte die Belege nach ihrer Aussagekraft für die Burgfrage. Ein vorsichtiges Urteil braucht eine positive Aussage ebenso wie eine begründete Grenze." />
        </section>}
        {value.step===4&&<section className="space-y-5">
          <p>Lies deinen Kartentext anhand der Kriterien. Bitte eine andere Person um einen konkreten Hinweis oder nutze den Vergleichsvorschlag. Überarbeite anschließend deinen Text und erkläre eine inhaltliche Änderung.</p>
          <details className="rounded-md bg-white p-4"><summary className="min-h-[36px] cursor-pointer font-semibold">Meinen ersten Kartentext lesen</summary><p className="whitespace-pre-wrap">{value.draft||'Noch kein Kartentext. Gehe zu Schritt 4.'}</p></details>
          <fieldset className="space-y-2"><legend className="mb-2 font-semibold">Selbstprüfung – keine automatische Bewertung</legend>{checks.map((c,i)=><label key={c} className="flex min-h-[44px] items-start gap-3 rounded-md bg-white p-3"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={value.checks[i]} onChange={e=>update({checks:value.checks.map((v,n)=>n===i?e.target.checked:v)})}/><span>{c}</span></label>)}</fieldset>
          <button className={buttonClass} disabled={!value.draft.trim()} onClick={()=>update({feedbackSeen:!value.feedbackSeen})}>{value.feedbackSeen?'Vergleichsvorschlag ausblenden':'Vergleichsvorschlag ansehen'}</button>
          {value.feedbackSeen&&<aside className="space-y-3 rounded-lg border border-verdigris-200 bg-verdigris-50 p-4"><h3 className="font-semibold">Eine mögliche begründete Antwort</h3><p className="leading-relaxed">{feedback[level]}</p><p>Übernimm den Text nicht einfach. Vergleiche seinen Belegbezug mit deinem Entwurf und entscheide selbst, welche Änderung nötig ist. Andere begründete Formulierungen sind möglich.</p></aside>}
          <TextField label="Mein überarbeiteter Kartentext" value={value.revision} onChange={revision=>update({revision})} rows={9}/>
          <TextField label="Diese Änderung begründe ich so" value={value.reason} onChange={reason=>update({reason})} hint="Nenne eine geänderte Aussage und die Fundstelle oder Rückmeldung, die dich dazu gebracht hat."/>
          <TextField label="Transfer: Ein anderer Ortsname" value={value.transfer} onChange={transfer=>update({transfer})} hint="In einem anderen Ort heißt eine Straße Römerweg. Jemand möchte dort eine römische Straße einzeichnen. Welche Aussage wäre zunächst zulässig, und welchen weiteren Beleg würdest du verlangen?"/>
          <p className="rounded-md bg-white p-4">{value.revision.trim()&&value.reason.trim()&&value.transfer.trim()?'Revision, Begründung und Transfer sind eingetragen. Prüfe vor dem Export deine Fundstellen.':'Noch zu ergänzen: '+[!value.revision.trim()&&'überarbeiteter Text',!value.reason.trim()&&'Änderungsbegründung',!value.transfer.trim()&&'Transfer'].filter(Boolean).join(', ')+'.'} Die fachliche Qualität besprichst du mit deiner Lehrperson oder Lerngruppe.</p>
        </section>}
        <div className="flex flex-wrap justify-between gap-3"><button className={buttonClass} disabled={value.step===0} onClick={()=>update({step:value.step-1})}>Zurück</button><button className={buttonClass} disabled={value.step===4} onClick={()=>update({step:value.step+1})}>Weiter</button></div>
        <details className="rounded-lg border border-parchment-300 p-4"><summary className="min-h-[44px] cursor-pointer font-semibold">Hinweise für Lehrpersonen</summary><div className="space-y-3">{teacherNotes.map(t=><p key={t}>{t}</p>)}</div></details>
      </div>
    </main>
    <footer className="shrink-0 border-t border-parchment-300 bg-white px-4 py-3"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3"><p className="max-w-3xl text-sm" role={storageAvailable?undefined:'alert'}>{storageAvailable?'Arbeitsstand wird in diesem Browser auf diesem Gerät gesichert. Keine Abgabe an eine Lehrkraft. Für eine eigene Kopie: Arbeitsstand exportieren.':'Browserspeicher nicht vollständig verfügbar. Neue Eingaben bleiben nur in dieser Sitzung erhalten. Exportiere deinen Arbeitsstand vor dem Schließen oder Neuladen.'}</p><button className={buttonClass} onClick={exportWork}>Arbeitsstand exportieren</button></div></footer>
  </div>;
}
function TextField({label,value,onChange,hint,rows=3}:{label:string;value:string;onChange:(v:string)=>void;hint?:string;rows?:number}){
  return <label className="block space-y-1"><span className="font-semibold">{label}</span>{hint&&<span className="block text-sm font-normal text-ink-600">{hint}</span>}<textarea aria-label={label} className={fieldClass+' block resize-y'} rows={rows} value={value} onChange={e=>onChange(e.target.value)}/></label>;
}
function Help({level,basic,advanced}:{level:PilotLevel;basic:string;advanced:string}){
  return <details className="rounded-md bg-verdigris-50 p-4"><summary className="min-h-[36px] cursor-pointer font-semibold">Denkhilfe öffnen</summary><p className="mt-2">{level==='sek1'?basic:advanced}</p></details>;
}
function EvidenceReview({evidence}:{evidence:Evidence[]}){
  return <details className="rounded-md border border-parchment-300 bg-white p-4"><summary className="min-h-[36px] cursor-pointer font-semibold">Meine Belegnotizen nachlesen</summary>{evidence.map((e,i)=><p key={i} className="mt-3 whitespace-pre-wrap"><strong>{i+1}. {e.reference||'Fundstelle fehlt'}</strong><br/>{e.claim||'Aussage fehlt'}<br/>{e.status} · Grenze: {e.limit||'noch offen'}</p>)}</details>;
}
function Orientation(){
  const places=useChronotopStore(s=>s.places);const church=places.find(p=>p.id==='eb-p06');const garden=places.find(p=>p.id==='eb-p03');
  if(!church||!garden)return <p>Ortsreferenzen noch nicht geladen. Der Textzugang zu M1 und M2 bleibt verfügbar.</p>;
  return <figure className="rounded-lg bg-parchment-100 p-3"><svg viewBox="0 0 500 190" role="img" aria-label="Heutige Stationspunkte: Veitskirche nordwestlich des Burggartens. Keine Burgumrisse." className="w-full"><path d="M450 70V25l-5 10m5-10 5 10" fill="none" stroke="currentColor" strokeWidth="2"/><text x="443" y="20" fontSize="16">N</text><circle cx="100" cy="65" r="8" fill="#7B2D42"/><text x="25" y="42" fontSize="17">Veitskirche</text><circle cx="340" cy="125" r="8" fill="#256b60"/><text x="285" y="155" fontSize="17">Burggarten</text><path d="M115 69L325 121" stroke="#80756a" strokeDasharray="5 5"/><text x="80" y="180" fontSize="13">Schematische Lage · keine Weg- oder Grenzlinie</text></svg><figcaption className="text-sm">M3: heutige Orientierung, nicht maßstäblich. Veitskirche und Burggarten sind unterschiedliche Ortsbezüge. Die gestrichelte Verbindung ist eine Lesehilfe.</figcaption></figure>;
}
