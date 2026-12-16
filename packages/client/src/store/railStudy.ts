import { createStore } from 'zustand/vanilla';
import {
  criteria, layers, levels, newLink, question, railTitle, railYears, relations, signs,
  sourceBook, sourceIds, stopNotes, strengths, studyState, townNames,
  type Level, type Link, type SourceId, type Study,
} from '../content/railway.js';

const prefix = 'chronotop.rail.v1:';
// Intentionally shared between the two modules. Work never leaves the browser.
export const railKey = (mode: 'demo' | 'server', userId: string | undefined, level: Level) =>
  prefix + JSON.stringify([mode, mode === 'demo' ? 'local' : userId ?? 'anonymous', level]);

export type Change = (previous: Study) => Study;
type StorageAccess = Pick<Storage, 'getItem' | 'setItem' | 'length' | 'key'>;
interface RailStore {
  records: Record<string, Study>;
  storageAvailable: boolean;
  edit: (key: string, change: Change) => void;
  refresh: (key: string) => void;
}

const towns = ['es', 'eb'] as const;
function read(raw: string): Study {
  const value = JSON.parse(raw);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Arbeitsstand unlesbar');
  const work = studyState();
  const v = value as Study;
  if (typeof v.visited === 'number' && Number.isFinite(v.visited)) work.visited = v.visited;
  for (const field of ['hypothesis', 'standard', 'judgment', 'counter', 'revision'] as const) {
    if (typeof v[field] === 'string') work[field] = v[field];
  }
  if ([0,1,2,3].includes(v.step)) work.step = v.step;
  if (railYears.includes(v.year)) work.year = v.year;
  if (railYears.includes(v.peer)) work.peer = v.peer;
  if (v.view === 'es' || v.view === 'eb') work.view = v.view;
  if (sourceIds.includes(v.active)) work.active = v.active;
  if (typeof v.comparing === 'boolean') work.comparing = v.comparing;
  for (const town of towns) {
    const id = v.pair?.[town];
    if (sourceIds.includes(id) && sourceBook[id].town === town) work.pair[town] = id;
  }
  for (const [key, text] of Object.entries(v.compared ?? {})) {
    if (validPair(key) && typeof text === 'string') work.compared[key] = text;
  }
  for (const layer of Object.keys(layers) as (keyof typeof layers)[]) {
    if (typeof v.layers?.[layer] === 'boolean') work.layers[layer] = v.layers[layer];
  }
  for (const town of towns) for (const year of railYears) {
    const id = town + '-' + year;
    if (typeof v.observations?.[id] === 'string') work.observations[id] = v.observations[id];
  }
  for (const id of sourceIds) if (typeof v.notes?.[id] === 'string') work.notes[id] = v.notes[id];
  if (Array.isArray(v.pins)) work.pins = sourceIds.filter(id => v.pins.includes(id));
  if (Array.isArray(v.criteria)) work.criteria = criteria.filter(c => v.criteria.includes(c));
  if (Array.isArray(v.links)) {
    const seen = new Set<string>();
    const recovered: Link[] = [];
    for (const link of v.links) {
      if (!link || typeof link.id !== 'string' || seen.has(link.id)) continue;
      seen.add(link.id);
      const item = newLink(link.id);
      if (sourceIds.includes(link.from as SourceId)) item.from = link.from;
      if (sourceIds.includes(link.to as SourceId)) item.to = link.to;
      if (relations.includes(link.relation)) item.relation = link.relation;
      if (strengths.includes(link.strength)) item.strength = link.strength;
      if (signs.includes(link.sign)) item.sign = link.sign;
      if (typeof link.cause === 'string') item.cause = link.cause;
      if (typeof link.effect === 'string') item.effect = link.effect;
      if (typeof link.perspective === 'string') item.perspective = link.perspective;
      if (typeof link.reason === 'string') item.reason = link.reason;
      recovered.push(item);
    }
    if (recovered.length) work.links = recovered;
  }
  return work;
}

export function createRailStore(access: () => StorageAccess) {
  const records: Record<string, Study> = {};
  let storageAvailable = true;
  try {
    const storage = access();
    for (let i=0; i<storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(prefix)) continue;
      const raw = storage.getItem(key);
      if (raw) {
        try { records[key] = read(raw); } catch { storageAvailable = false; }
      }
    }
  } catch { storageAvailable = false; }
  return createStore<RailStore>((set, get) => ({
    records, storageAvailable,
    edit(key, change) {
      let previous = get().records[key] ?? studyState();
      let available = get().storageAvailable;
      if (available) {
        try {
          const raw = access().getItem(key);
          if (raw) previous = read(raw);
        } catch { available = false; }
      }
      const updated = { ...change(previous), visited: Date.now() };
      if (available) {
        try { access().setItem(key, JSON.stringify(updated)); } catch { available = false; }
      }
      set(s => ({ records: { ...s.records, [key]: updated }, storageAvailable: available }));
    },
    refresh(key) {
      if (!key.startsWith(prefix) || !get().storageAvailable) return;
      try {
        const raw = access().getItem(key);
        if (raw) set(s => ({ records: { ...s.records, [key]: read(raw) } }));
      } catch { set({ storageAvailable: false }); }
    },
  }));
}

export const railStore = createRailStore(() => localStorage);
export const mapCredit = 'Heutige Orientierung und Bahnverlauf © OpenStreetMap-Mitwirkende, ODbL 1.0, https://www.openstreetmap.org/copyright · 16.12.2026. Historische Bezüge schematisch. Alte Straße nach Chronotop, Geschichtspfad Ebersbach S. 29–30, 38–40, CC BY-SA 4.0.';
export const citationNote = 'B2 bis B6 beruhen auf demselben städtischen Geschichtspfad. E2 und E6 teilen eine Darstellung. Mehrere Einträge sind daher keine unabhängigen Bestätigungen.';

export function writtenObservations(s: Study) {
  return railYears.flatMap(year => towns.flatMap(town => {
    const note = s.observations[town + '-' + year];
    return note?.trim() ? [{ town, year, note, source: stopNotes[town][year][1] }] : [];
  }));
}
function validPair(key: string) {
  const [left, right, ...extra] = key.split('-') as SourceId[];
  return !extra.length && sourceIds.includes(left) && sourceBook[left].town === 'es'
    && sourceIds.includes(right) && sourceBook[right].town === 'eb';
}

export function comparisons(s: Study) {
  return Object.entries(s.compared).flatMap(([key, text]) => {
    const [left, right] = key.split('-') as SourceId[];
    return text.trim() && validPair(key) ? [{ left, right, key, text }] : [];
  });
}

export function filledLinks(s: Study) {
  return s.links.filter(link => link.from || link.to || link.cause.trim() || link.effect.trim() || link.perspective.trim() || link.reason.trim());
}
export function evidenceFor(s: Study) {
  const cited = [s.judgment, s.counter, s.revision, s.standard, s.hypothesis, ...Object.values(s.notes),
    ...Object.values(s.observations), ...Object.values(s.compared), ...s.links.flatMap(l => [l.cause, l.effect, l.reason])].join(' ');
  const locations = writtenObservations(s);
  const pairs = comparisons(s);
  return sourceIds.filter(id => s.pins.includes(id) || s.notes[id]?.trim() ||
    s.links.some(l => l.from === id || l.to === id) || locations.some(o => o.source === id) ||
    pairs.some(p => p.left === id || p.right === id) ||
    new RegExp('\\b' + id + '\\b', 'i').test(cited));
}

export const describeSource = (id: SourceId | '') =>
  id ? id + ' · ' + sourceBook[id].title + ' (' + sourceBook[id].date + ')' : '…';

export function railMarkdown(s: Study, level: Level) {
  const safe = (value: string) => value.trim().replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') || '—';
  const lines = [
    '# ' + railTitle + ' · ' + levels[level], question,
    '## Erste Vermutung', safe(s.hypothesis),
    '## Kartenbeobachtungen',
    ...writtenObservations(s).map(o => '- ' + townNames[o.town] + ' ' + o.year + ' [' + o.source + '] · ' + safe(o.note)),
    mapCredit, '## Materialvergleich',
    ...comparisons(s).map(p => '[' + p.left + '] und [' + p.right + '] · ' + safe(p.text)),
    '## Meine Verbindungen',
  ];
  for (const l of filledLinks(s)) lines.push(
    '### ' + describeSource(l.from) + ' → ' + l.relation + ' → ' + describeSource(l.to),
    safe(l.cause) + ' → ' + safe(l.effect),
    [safe(l.perspective), l.sign, l.strength].join(' · '), safe(l.reason));
  lines.push('## Mein Maßstab', s.criteria.join(' · '), safe(s.standard), '## Mein Urteil', safe(s.judgment),
    '### Einwand', safe(s.counter), '### Rückblick', safe(s.revision), '## Belege und Notizen', citationNote);
  for (const id of evidenceFor(s)) {
    const m = sourceBook[id];
    lines.push('### ' + describeSource(id) + ' · ' + townNames[m.town], m.citation, m.url);
    if (m.image && m.url !== m.image.url) lines.push('Originalseite · ' + m.image.url);
    if (s.notes[id]?.trim()) lines.push('Meine Notiz · ' + safe(s.notes[id]!));
    lines.push('Aussagegrenze · ' + m.limit);
  }
  return lines.join('\n\n') + '\n';
}
