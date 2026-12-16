import { useId } from 'react';
import { reviewCriteria, feedback, type PilotLevel } from '../../content/burgPilot.js';
import { passages, citation, refForSite, siteNames, sites, type RefId, type Site } from '../../content/burgMap.js';
import type { Investigation, InvestigationPatch, Evidence } from '../../store/investigationProgress.js';
import { SourceComparison } from './BurgSources.js';

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  hint?: string;
}

function Field({ label, value, onChange, rows = 3, hint }: FieldProps) {
  const hintId = useId();
  return <label className="burg-field">
    <span>{label}</span>
    {hint && <small id={hintId}>{hint}</small>}
    <textarea aria-label={label} aria-describedby={hint ? hintId : undefined}
      value={value} rows={rows} onChange={event => onChange(event.target.value)} />
  </label>;
}

function EvidenceReview({ evidence }: { evidence: Evidence[] }) {
  return <details className="burg-help">
    <summary>Meine Belegnotizen nachlesen</summary>
    {evidence.map((e, i) => <p key={i} className="burg-prose"><strong>{i + 1}. {e.reference || 'Fundstelle fehlt'}</strong>
      <br/>{e.claim || 'Aussage fehlt'}<br/>{e.status} · Grenze der Aussage – {e.limit || 'noch offen'}</p>)}
  </details>;
}

interface Props {
  work: Investigation;
  level: PilotLevel;
  update: (patch: InvestigationPatch) => void;
  onRead: (id: RefId) => void;
  onCompleteSite: (site: Site) => void;
}

function EvidenceNotes({ work, level, update, onRead }: Props) {
  const edit = (index: number, patch: Partial<Evidence>) =>
    update({ evidence: work.evidence.map((row, i) => i === index ? { ...row, ...patch } : row) });
  const names = ['Moser', 'Stadtbroschüre', 'Heutige Karte'];
  const selected = work.activeRef;
  return <>
    <h3>Meine drei Belegnotizen</h3>
    <p>Unterscheide die Aussage des Materials von deiner eigenen Schlussfolgerung. Notiere auch, was jeweils offenbleibt.</p>
    {level === 'kurs' && <p>Prüfe am Wortlaut, wo Moser berichtet, behauptet oder vermutet. Unterscheide die erwähnten Dokumente von den Texten, die dir vorliegen.</p>}
    <div className="burg-notes">
      {work.evidence.map((e, i) => <fieldset key={i}>
        <legend>M{i + 1} · {names[i]}</legend>
        <button type="button" className="burg-link" onClick={() => onRead(refForSite(i, work.activeSite))}>Material nachlesen ↑</button>
        <Field label={'Aussage ' + (i + 1)} rows={3} value={e.claim} onChange={claim => edit(i, { claim })}
          hint={i === 2 ? 'Was erkennst du auf der Karte?' : 'Welche Aussage findest du im Text?'} />
        <Field label={'Fundstelle ' + (i + 1)} rows={2} value={e.reference} onChange={reference => edit(i, { reference })}
          hint={i === 2 ? 'Nenne den konkreten Ortsbezug.' : 'Nenne Abschnitt und Seite.'} />
        {passages[selected].material === i && !e.reference.trim() && <button className="burg-link" type="button"
          onClick={() => edit(i, { reference: citation(selected) })}>{citation(selected)} übernehmen</button>}
        <label className="burg-field">
          <span>Einordnung {i + 1}</span>
          <select aria-label={'Einordnung ' + (i + 1)} value={e.status} onChange={event => edit(i, { status: event.target.value })}>
            <option value="">Einordnung wählen</option>
            {['belegt (im Material)', 'überliefert', 'vermutet', 'heutige Beobachtung'].map(s => <option key={s}>{s}</option>)}
          </select>
        </label>
        <Field label={'Grenze ' + (i + 1)} value={e.limit} onChange={limit => edit(i, { limit })}
          hint="Was kannst du damit noch nicht belegen?" />
      </fieldset>)}
    </div>
    <details className="burg-help"><summary>Denkhilfe öffnen</summary>
      <p>{level === 'sek1' ? 'M1 A berichtet, dass … Ich ordne das als … ein, weil … Daraus folgt noch nicht, dass …'
        : 'Ein Text kann eine frühere Aussage nachweisen. Wie weit trägt die Aussage für die Existenz und Datierung eines Bauwerks?'}</p>
    </details>
  </>;
}

function Revision({ work, level, update, onCompleteSite }: Props) {
  const checks = reviewCriteria(level);
  const map = work.revisedMap ?? work.draftMap;
  const openSites = sites.filter(site => !map[site].refs.length || !map[site].note.trim());
  const missing = [
    !work.revisedMap && 'überarbeitete oder bewusst beibehaltene Karte',
    openSites.length > 0 && 'Belege oder Begründungen zu den Orten',
    !work.revision.trim() && 'Kartentext',
    !work.reason.trim() && 'Änderungsbegründung',
    !work.transfer.trim() && 'Transfer',
  ].filter(Boolean);
  return <>
    <h3>Wie verändert sich dein Urteil?</h3>
    <p>Lies die erste Fassung und prüfe sie mit einer anderen Person oder anhand des Vergleichsvorschlags. Entscheide auch für die Karte, was du beibehalten oder ändern willst.</p>
    <div className="burg-writing-grid">
      <div className="burg-stack">
        {work.hypothesis.trim() && <>
          <h4>Meine erste Vermutung</h4>
          <p className="burg-prose">{work.hypothesis}</p>
        </>}
        <h4>Mein erster Kartentext</h4>
        <p className="burg-prose">{work.draft || 'Du kannst deinen ersten Kartentext in Schritt 4 eintragen.'}</p>
        {openSites.length > 0 && <div className="burg-outstanding">
          <h4>Was fehlt auf meiner Karte?</h4>
          {openSites.map(site => {
            const fields = [!map[site].refs.length && 'Fundstelle', !map[site].note.trim() && 'Begründung'].filter(Boolean);
            return <button key={site} type="button" className="burg-link" onClick={() => onCompleteSite(site)}>
              {siteNames[site]} · {fields.join(' und ')} ergänzen
            </button>;
          })}
        </div>}
        <EvidenceReview evidence={work.evidence} />
        <fieldset className="burg-checks">
          <legend>Selbstprüfung</legend>
          {checks.map((item, index) => <label key={item}>
            <input type="checkbox" checked={work.checks[index]} onChange={event =>
              update({ checks: work.checks.map((v, n) => n === index ? event.target.checked : v) })} />
            <span>{item}</span>
          </label>)}
        </fieldset>
        <button type="button" className="burg-btn" disabled={!work.draft.trim()} aria-expanded={work.feedbackSeen}
          onClick={() => update({ feedbackSeen: !work.feedbackSeen })}>
          {work.feedbackSeen ? 'Vergleichsvorschlag ausblenden' : 'Vergleichsvorschlag ansehen'}
        </button>
        {!work.draft.trim() && <p className="burg-muted">Der Vorschlag wird nach dem ersten Kartentext verfügbar.</p>}
        {work.feedbackSeen && work.draft.trim() && <aside className="burg-help">
          <h4>Eine mögliche begründete Antwort</h4>
          <p>{feedback[level]}</p>
          <p>Wo unterscheidet sich die Begründung von deiner? Auch eine andere, gut belegte Entscheidung ist möglich.</p>
        </aside>}
      </div>
      <div className="burg-stack">
        <Field label="Mein überarbeiteter Kartentext" value={work.revision} onChange={revision => update({ revision })} rows={8} />
        {work.draft.trim() && !work.revision && <button className="burg-link" type="button" onClick={() => update({ revision: work.draft })}>
          Ersten Text als Ausgangspunkt übernehmen
        </button>}
        <Field label="Diese Änderung begründe ich so" value={work.reason} onChange={reason => update({ reason })}
          hint="Was hast du geändert oder bewusst beibehalten? Welche Stelle oder Rückmeldung gab den Ausschlag?" />
        <Field label="Transfer: Ein anderer Ortsname" value={work.transfer} onChange={transfer => update({ transfer })}
          hint="In einem anderen Ort heißt eine Straße Römerweg. Jemand möchte dort eine römische Straße einzeichnen. Was dürftest du zeigen? Welchen zusätzlichen Beleg würdest du verlangen?" />
        <p className="burg-muted">{missing.length ? 'Noch offen sind ' + missing.join(', ') + '.' : 'Karte, Text, Begründung und Transfer liegen vor.'} Besprich dein Urteil mit der Lerngruppe. Die Rückfragen bewerten deinen Text nicht.</p>
      </div>
    </div>
  </>;
}

export function BurgWriting(props: Props) {
  const { work, level, update, onRead } = props;
  const basic = level === 'sek1';
  switch (work.step) {
    case 0:
      return <>
        <Field label="Meine erste Vermutung" rows={2} value={work.hypothesis} onChange={hypothesis => update({ hypothesis })}
          hint="Was könnte der Name Burggarten bedeuten? Was müsstest du wissen, bevor du hier eine Burg einzeichnest?" />
        <p className="burg-muted">Die Vermutung bleibt zum Vergleich erhalten. In den nächsten Schritten prüfst du beide Orte und schreibst einen Kartentext.</p>
      </>;
    case 1:
      return <EvidenceNotes {...props} />;
    case 2:
      return <>
        <SourceComparison onRead={onRead} />
        <EvidenceReview evidence={work.evidence} />
        <Field label="Meine Abwägung" value={work.comparison} onChange={comparison => update({ comparison })} rows={6}
          hint={basic ? 'Wer berichtet was? Vergleiche die Überlieferung, die Spuren und die heutige Lage. Was bleibt offen?'
            : 'Welche Glieder der Überlieferungskette hast du selbst gelesen? Prüfe die Unabhängigkeit der Texte und nenne ein Gegenargument.'} />
        <details className="burg-help"><summary>Denkhilfe öffnen</summary>
          <p>{basic ? 'Ordne die Daten den Verzeichnissen, Berichten und Darstellungen zu. Welches davon könnte ein Baujahr belegen?'
            : 'Es ist offen, ob die Stadt direkt auf Moser zurückgreift. Wie belastbar ist die Übereinstimmung bei einer gemeinsamen älteren Überlieferung?'}</p>
        </details>
      </>;
    case 3:
      return <>
        <h3>Mein Begleittext zur ersten Karte</h3>
        <p>Schreibe für jemanden, der Ebersbach noch nie besucht hat. Beziehe beide Orte ein, nenne mindestens zwei präzise Fundstellen und erläutere eine Unsicherheit.</p>
        <p>{basic ? 'Als Orientierung genügen etwa 80–120 Wörter.' : 'Beziehe Überlieferung, mögliche Abhängigkeiten und ein Gegenargument ein. Nenne den nächsten Rechercheschritt. Etwa 150–200 Wörter sind eine Orientierung.'}</p>
        <EvidenceReview evidence={work.evidence} />
        {work.comparison && <details className="burg-help"><summary>Meine Abwägung nachlesen</summary><p className="burg-prose">{work.comparison}</p></details>}
        <Field label="Mein erster Kartentext" value={work.draft} onChange={draft => update({ draft })} rows={7} />
        <details className="burg-help"><summary>Denkhilfe öffnen</summary>
          <p>{basic ? 'Möglich ist … Dafür spricht … (M…, S.…). Offen bleibt … Deshalb zeigt meine Karte …'
            : 'Gewichte deine Belege. Formuliere sowohl eine positive Aussage als auch eine begründete Grenze.'}</p>
        </details>
      </>;
    case 4:
      return <Revision {...props} />;
    default:
      return null;
  }
}
