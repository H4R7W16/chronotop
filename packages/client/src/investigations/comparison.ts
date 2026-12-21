import { markdownText } from './markdown.js';
import type { Evidence } from './evidence.js';
import { check, levels, workKey, type Entry, type Inquiry, type Level } from './model.js';
import { createDraftStore, type StorageAccess } from './storedWork.js';

type Prompt = Record<Level, string>;
type Location = { name: string; point: readonly [number, number] };
export interface Place extends Location {
  id: string;
  year: string;
  sources: string[];
  prompt: Prompt;
}
export interface Source {
  workId?: string;
  id: string;
  title: string;
  kind: string;
  subject: string;
  created: string;
  text: string;
  help: Prompt;
  citation: string;
  url: string;
}
export interface ComparisonSpec extends Pick<Entry, 'id' | 'title' | 'question' | 'image' | 'modules' |
  'region' | 'button' | 'icon' | 'duration'> {
  event: string;
  imageAlt: string;
  origin?: Location;
  places: Place[];
  // The first source introduces the problem and supplies the opening image.
  sources: Source[];
  opening: Prompt;
  contrast: Prompt;
  challenge: string;
  explain: Prompt;
  teacher: string[];
}

interface Finding { claim: string; refs: string[] }
export interface ComparisonWork {
  visited?: number;
  step: number;
  active: string;
  observation: string;
  hypothesis: string;
  entries: Record<string, Finding>;
  comparison: string;
  limit: string;
  revision: string;
  reason: string;
}
export interface Comparison extends Inquiry<ComparisonWork> {
  spec: ComparisonSpec;
  prefix: string;
}

function validate(spec: ComparisonSpec) {
  function validIds(ids: string[]) {
    return ids.length > 0 && ids.every(id => /^[A-Za-z][A-Za-z0-9-]*$/.test(id)) && new Set(ids).size === ids.length;
  }
  const sources = spec.sources.map(s => s.id);
  if (!validIds([spec.id]) || !validIds(sources) || !validIds(spec.places.map(p => p.id)) ||
      spec.places.length < 2 || !/^[-\w]+$/.test(spec.event)) throw Error('Fall, Orte und Belege prüfen: ' + spec.id);
  for (const source of spec.sources) {
    if (!source.citation.trim() || new URL(source.url).protocol !== 'https:' ||
        !spec.places.some(p => p.sources.includes(source.id))) throw Error('Ungültiger Beleg: ' + source.id);
  }
  for (const place of spec.places) {
    if (!validIds(place.sources) || place.sources.some(id => !sources.includes(id))) throw Error('Beleg fehlt für ' + place.name);
  }
  for (const place of [...spec.places, ...(spec.origin ? [spec.origin] : [])]) {
    if (!place.point.every(x => Number.isFinite(x) && x >= 0 && x <= 100)) throw Error('Punkt außerhalb der Karte: ' + place.name);
  }
}

export function makeComparison(spec: ComparisonSpec): Comparison {
  validate(spec);
  const prefix = 'chronotop.comparison.v1:' + spec.id + ':';
  return {
    ...spec, spec, prefix, key: workKey(prefix), visited: 'visited',
    result: 'Kartenblatt', product: 'Eine Vergleichskarte mit eigenen Beschriftungen, Belegen und einem überarbeiteten Kartentext.',
    action: spec.button + ' untersuchen',
    steps: [
      { title: 'Bild lesen', short: 'Bild', inspect: w =>
        check(!!(w.observation.trim() || w.hypothesis.trim()), 'Was siehst du selbst, was hast du erschlossen?',
          [!!w.observation.trim(), 'Notiere ein Detail, das du auf dem Bild zeigen kannst.'],
          [!!w.hypothesis.trim(), 'Formuliere deine erste Vermutung zur Leitfrage.']) },
      { title: 'Orte belegen', short: 'Orte', inspect: w => {
        const started = Object.values(w.entries).some(row => row.refs.length || row.claim.trim());
        const place = spec.places.find(p => !w.entries[p.id].refs.length || !w.entries[p.id].claim.trim());
        if (!place) return { state: 'recorded', hint: 'Welches Wort auf deiner Karte könntest du mit welcher Stelle belegen?' };
        return { state: started ? 'partial' : 'open', hint: !w.entries[place.id].refs.length ?
          'Wähle für ' + place.name + ' einen Beleg aus.' : 'Schreibe die Kartenbeschriftung für ' + place.name + '.' };
      } },
      { title: 'Abwägen', short: 'Prüfen', inspect: (w,l) =>
        check(!!(w.comparison.trim() || w.limit.trim()), 'Welche zusätzliche Quelle würde deine offene Frage klären?',
          [!!w.comparison.trim(), spec.contrast[l]], [!!w.limit.trim(), 'Benenne eine Grenze deiner Belege.']) },
      { title: 'Karte erklären', short: 'Text', inspect: (w,l) =>
        check(!!(w.revision.trim() || w.reason.trim()), 'Würdest du dieselbe Bildunterschrift jetzt noch einmal wählen?',
          [!!w.revision.trim(), spec.explain[l]], [!!w.reason.trim(), 'Begründe, was du an deiner ersten Idee geändert oder beibehalten hast.']) },
    ],
  };
}

export function blankWork(item: Comparison): ComparisonWork {
  return {
    step: 0, active: item.spec.places[0].id, observation: '', hypothesis: '', comparison: '', limit: '', revision: '', reason: '',
    entries: Object.fromEntries(item.spec.places.map(p => [p.id, {claim: '', refs: []}])),
  };
}

export function comparisonStore(item: Comparison, access: () => StorageAccess) {
  function read(raw: string) {
    const row = JSON.parse(raw);
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw Error('Unlesbarer Arbeitsstand');
    const w = blankWork(item);
    for (const field of ['observation','hypothesis','comparison','limit','revision','reason'] as const) {
      if (typeof row[field] === 'string') w[field] = row[field];
    }
    if (Number.isFinite(row.visited)) w.visited = row.visited;
    if (Number.isInteger(row.step) && item.steps[row.step]) w.step = row.step;
    for (const place of item.spec.places) {
      if (place.id === row.active) w.active = row.active;
      const data = row.entries?.[place.id];
      const entry = w.entries[place.id];
      if (typeof data?.claim === 'string') entry.claim = data.claim;
      if (Array.isArray(data?.refs)) entry.refs = place.sources.filter(id => data.refs.includes(id));
    }
    return w;
  }
  return createDraftStore(item.prefix, () => blankWork(item), read, access);
}

export function comparisonEvidence(item: Comparison, w: ComparisonWork): Evidence[] {
  return item.spec.sources.flatMap(s => {
    const places = item.spec.places.filter(p => w.entries[p.id].refs.includes(s.id));
    if (!places.length) return [];
    return [{
      id: s.id, title: s.title, workId: s.workId ?? s.id, text: s.text, url: s.url,
      context: places.map(p => p.name + ' · ' + p.year).join(', '),
      kind: s.kind + ' · ' + s.created, citation: s.citation,
    }];
  });
}

export function comparisonText(item: Comparison, w: ComparisonWork, level: Level) {
  return [
    '# ' + item.title, item.question, levels[level] + ' · ' + item.region,
    '## Bildbeobachtung', markdownText(w.observation), '## Erste Vermutung', markdownText(w.hypothesis),
    '## Meine Karte', ...item.spec.places.map(p => {
      const row = w.entries[p.id];
      return '### ' + (item.spec.origin ? item.spec.origin.name + ' → ' : '') + p.name + ' · ' + p.year +
        '\n\n' + markdownText(row.claim) + '\n\nBelege: ' + (row.refs.join(', ') || 'noch keine ausgewählt');
    }),
    '## Vergleich', markdownText(w.comparison), '## Grenzen der Belege', markdownText(w.limit),
    '## Mein Kartentext', markdownText(w.revision), '## Begründung der Überarbeitung', markdownText(w.reason),
    '## Materialnachweise', ...item.spec.sources.map(s => s.id + ' · ' + s.citation + '\n\n' + s.url),
  ].join('\n\n') + '\n';
}
