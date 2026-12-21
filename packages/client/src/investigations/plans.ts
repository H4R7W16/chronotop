import { initialMap, sites as burgSites } from '../content/burgMap.js';
import type { Investigation } from '../store/investigationProgress.js';
import type { Study } from '../content/railway.js';
import { question, railTitle, regionIds } from '../content/railRegion.js';
import { check, workKey, type Inquiry } from './model.js';

const template = initialMap();
export const burgPrefix = 'chronotop.investigation.v1:';
export const railPrefix = 'chronotop.rail.v1:';

export const burg = {
  id: 'burg', title: 'Burg oder Burggarten?', region: 'Ebersbach an der Fils',
  question: 'Was belegt der Name „Burggarten“ über den Ort?',
  product: 'Ein Kartenblatt mit zwei Fassungen und deiner Begründung.',
  duration: '45–90 Min.', image: 'burg/moser-179.png',
  icon: 'castle', button: 'Burg', action: 'Burg-Pilot öffnen', modules: [regionIds.eb],
  key: workKey(burgPrefix, regionIds.eb, 'burg'), visited: 'lastVisited',
  result: 'Kartenblatt',
  steps: [
    { title: 'Vermutung', short: 'Idee', label: '1. Vermutung',
      inspect: w => check(false, 'Was müsste sich finden lassen, damit du deine Meinung änderst?',
        [!!w.hypothesis.trim(), 'Halte fest, ob du an der Veitskirche eine Burg einzeichnen würdest.']) },
    { title: 'Belege', short: 'Belege', label: '2. Belege',
      inspect: w => {
        const sites = Object.values(w.draftMap);
        const started = w.evidence.some(e => e.claim.trim() || e.reference.trim() || e.status || e.limit.trim())
          || burgSites.some(id => {
            const row = w.draftMap[id], original = template[id];
            return row.note.trim() || row.mark !== original.mark || row.refs.join() !== original.refs.join();
          });
        return check(started, 'Wähle die Fundstelle, die am meisten an deiner ersten Idee geändert hat.',
          [w.evidence.every(e => e.claim.trim() && e.reference.trim()), 'Notiere für jedes Material eine Aussage mit genauer Fundstelle.'],
          [w.evidence.every(e => e.limit.trim() && e.status), 'Ordne jede Aussage ein und benenne ihre Grenze.'],
          [sites.every(s => s.refs.length && s.note.trim()), 'Verbinde beide Orte mit Fundstellen und begründe die Zeichen.']);
      } },
    { title: 'Abwägen', short: 'Prüfen', label: '3. Abwägen',
      inspect: (w,l) => check(false, 'Welche Zeit gehört zum Bericht, welche zum berichteten Geschehen?',
        [!!w.comparison.trim(), l === 'kurs' ? 'Prüfe, wie unabhängig die Berichte voneinander sind.' :
          'Vergleiche, was Moser und die heutige Stadtbroschüre über beide Orte sagen.']) },
    { title: 'Kartentext', short: 'Text', label: '4. Kartentext',
      inspect: w => check(false, 'Passen die Zeichen auf deiner Karte zu deinem Text?',
        [!!w.draft.trim(), 'Erkläre in einem ersten Kartentext, wie sicher deine Ortsangaben sind.']) },
    { title: 'Überarbeiten', short: 'Revision', label: '5. Überarbeiten',
      inspect: w => check(!!(w.revisedMap || w.revision.trim() || w.reason.trim() || w.transfer.trim()),
        'Welchen Befund würdest du bei einem neuen Ortsnamen zuerst suchen?',
        [!!w.revisedMap, 'Übernimm deine erste Karte oder ändere ihre Zeichen und Belege.'],
        [!!w.revision.trim(), 'Schreibe die neue Fassung deines Kartentexts.'],
        [!!w.reason.trim(), 'Begründe, was du beibehalten oder geändert hast.'],
        [!!w.transfer.trim(), 'Wende dein Vorgehen auf einen anderen Ortsnamen an.']) },
  ],
} satisfies Inquiry<Investigation>;

export const railway = {
  id: 'eisenbahn', title: railTitle, question, region: 'Neckar und Fils',
  product: 'Ein Kartenvergleich mit Wirkungspfeilen und deinem Urteil.',
  duration: '45–90 Min.', image: 'rail/maschinenfabrik-esslingen.jpg',
  icon: 'train', button: 'Eisenbahn', action: 'Eisenbahn untersuchen', modules: [regionIds.es, regionIds.eb],
  key: workKey(railPrefix), visited: 'visited', result: 'Ergebnisblatt',
  steps: [
    { title: 'Orte vergleichen', short: 'Karten', inspect: w => {
      const seen = Object.values(w.observations).some(v => v.trim());
      return check(seen || !!w.hypothesis.trim(), 'Unterscheide deine Beobachtung von dem, was du daraus folgerst.',
        [seen, 'Halte eine Beobachtung zu einem Ort und Jahr fest.'],
        [!!w.hypothesis.trim(), 'Für wen könnte die Bahn etwas verändern? Formuliere deine Vermutung.']);
    } },
    { title: 'Belege prüfen', short: 'Belege', inspect: (w, l) => {
      const ids = new Set([...w.pins, ...Object.keys(w.notes).filter(id => w.notes[id as keyof Study['notes']]?.trim())]);
      const compared = Object.values(w.compared).some(v => v.trim());
      return check(ids.size > 0 || compared, l === 'kurs' ? 'Sind die beiden Darstellungen unabhängig voneinander?' :
        'Was lässt sich mit deinem Material noch nicht beantworten?',
        [compared || ['E','B'].every(town => Array.from(ids).some(id => id.startsWith(town))),
          'Wähle je einen Beleg aus Esslingen und Ebersbach.'],
        [compared, 'Halte fest, was du beim Vergleich beider Materialien erkennst.']);
    } },
    { title: 'Verbindungen legen', short: 'Pfeile', inspect: (w,l) => {
      const links = w.links.filter(v => v.from || v.to || v.reason.trim() || v.perspective.trim() || v.cause.trim() || v.effect.trim());
      return check(!!links.length, l === 'kurs' ? 'Welche andere Ursache könnte denselben Befund erklären?' :
        'Zeigt der Pfeil einen Grund oder nur eine zeitliche Abfolge?',
        [!!links.length && links.every(v => v.from && v.to && v.from !== v.to), 'Verbinde zwei verschiedene Befunde pro Pfeil.'],
        [links.every(v => v.perspective.trim()), 'Nenne für jeden Pfeil die betroffene Gruppe.'],
        [links.every(v => v.reason.trim()), 'Begründe deine Pfeile mit den gewählten Belegen.']);
    } },
    { title: 'Urteil schreiben', short: 'Urteil', inspect: w => {
      const criterion = !!(w.criteria.length || w.standard.trim());
      return check(criterion || !!(w.judgment.trim() || w.counter.trim() || w.revision.trim()),
        'Würde ein anderer Maßstab dein Urteil verändern?',
        [criterion, 'Lege fest, woran du Fortschritt misst.'],
        [!!w.judgment.trim(), 'Formuliere dein Urteil für die Menschen an beiden Orten.'],
        [!!w.counter.trim(), 'Setze dich mit dem stärksten Einwand auseinander.'],
        [!!w.revision.trim(), 'Vergleiche dein Urteil mit der ersten Vermutung.']);
    } },
  ],
} satisfies Inquiry<Study>;
