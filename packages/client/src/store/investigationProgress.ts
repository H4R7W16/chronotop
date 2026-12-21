import { markdownText } from '../investigations/markdown.js';
import type { Evidence as EvidenceUse } from '../investigations/evidence.js';
import { createStore } from 'zustand/vanilla';
import { burg, burgPrefix as PREFIX } from '../investigations/plans.js';
import { BURG_VERSION, materials, moserScan, reviewCriteria, levelLabels, type PilotLevel } from '../content/burgPilot.js';
import {
  changeMap, describeMap, initialMap, marks, refs, sites, passages, siteNames,
  type BurgMap, type MapEdit, type RefId, type Site,
} from '../content/burgMap.js';

export interface Evidence { claim: string; reference: string; status: string; limit: string }

interface WrittenWork {
  lastVisited?: number;
  step: number;
  hypothesis: string;
  evidence: Evidence[];
  comparison: string;
  draft: string;
  revision: string;
  reason: string;
  transfer: string;
  checks: boolean[];
  feedbackSeen: boolean;
}

export interface Investigation extends WrittenWork {
  activeSite: Site;
  activeRef: RefId;
  draftMap: BurgMap;
  revisedMap: BurgMap | null;
}

export type InvestigationPatch = Partial<WrittenWork> & {
  activeSite?: Site;
  activeRef?: RefId;
  mapEdit?: MapEdit;
};

export const emptyInvestigation = (): Investigation => ({
  step: 0, hypothesis: '', comparison: '', draft: '', revision: '', reason: '', transfer: '',
  evidence: Array.from({ length: 3 }, () => ({ claim: '', reference: '', status: '', limit: '' })),
  checks: [false, false, false, false, false], feedbackSeen: false,
  activeSite: 'church', activeRef: 'M1A', draftMap: initialMap(), revisedMap: null,
});

// Keep the existing key so 1.0 work is also found on an offline device.
export const investigationKey = burg.key;

type StorageAccess = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem'>;
interface State {
  records: Record<string, Investigation>;
  storageAvailable: boolean;
  update: (key: string, patch: InvestigationPatch) => void;
}

const evidenceFields = ['claim', 'reference', 'status', 'limit'] as const;
function validWriting(value: unknown): value is WrittenWork {
  if (!value || typeof value !== 'object') return false;
  const v = value as WrittenWork;
  return (v.lastVisited === undefined || (Number.isFinite(v.lastVisited) && v.lastVisited >= 0))
    && Number.isInteger(v.step) && v.step >= 0 && v.step <= 4
    && ['hypothesis', 'comparison', 'draft', 'revision', 'reason', 'transfer'].every(k => typeof v[k as keyof WrittenWork] === 'string')
    && typeof v.feedbackSeen === 'boolean' && Array.isArray(v.checks) && v.checks.length === 5 && v.checks.every(x => typeof x === 'boolean')
    && Array.isArray(v.evidence) && v.evidence.length === 3 && v.evidence.every(e => e && evidenceFields.every(k => typeof e[k] === 'string'));
}

function readRecord(raw: string) {
  const work: unknown = JSON.parse(raw);
  if (!validWriting(work)) throw new Error('Unlesbarer Arbeitsstand');
  const record = work as Investigation;
  let intact = true;
  function recover(map: BurgMap, fallback: BurgMap): BurgMap {
    const result = { ...fallback };
    for (const site of sites) {
      const row = map?.[site];
      if (!row || !marks.includes(row.mark) || typeof row.note !== 'string' || !Array.isArray(row.refs)) {
        intact = false;
        continue;
      }
      const known = refs.filter(id => row.refs.includes(id));
      if (known.length !== row.refs.length) intact = false;
      result[site] = { mark: row.mark, note: row.note, refs: known };
    }
    return result;
  }

  const draftMap = record.draftMap === undefined ? initialMap() : recover(record.draftMap, initialMap());
  let revisedMap = null;
  if (record.revisedMap != null) {
    if (typeof record.revisedMap === 'object' && !Array.isArray(record.revisedMap)) {
      revisedMap = recover(record.revisedMap, draftMap);
    } else intact = false;
  }
  const activeSite = sites.includes(record.activeSite) ? record.activeSite : 'church';
  const activeRef = refs.includes(record.activeRef) ? record.activeRef : 'M1A';
  return { intact, value: { ...work, activeSite, activeRef, draftMap, revisedMap } };
}

export function createInvestigationStore(getStorage: () => StorageAccess) {
  const records: Record<string, Investigation> = {};
  let storageAvailable = true;
  try {
    const storage = getStorage();
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      try {
        const { value, intact } = readRecord(storage.getItem(key) ?? 'null');
        records[key] = value;
        if (!intact) storageAvailable = false;
      } catch { storageAvailable = false; }
    }
  } catch { storageAvailable = false; }

  const unsaved = new Set<string>();
  return createStore<State>((set, get) => ({
    records, storageAvailable,
    update(key, { mapEdit, ...patch }) {
      const base = get().records[key] ?? emptyInvestigation();
      let latest = base;
      let saved = true;
      try {
        const raw = getStorage().getItem(key);
        if (raw && !unsaved.has(key)) {
          const restored = readRecord(raw);
          latest = restored.value;
          saved = restored.intact;
        }
      } catch { saved = false; }

      // Merge individual edits into the most recent tab's work, not the last rendered copy.
      const lastVisited = Math.max(Date.now(), latest.lastVisited ?? 0, ...Object.values(get().records).map(r => r.lastVisited ?? 0)) + 1;
      const value: Investigation = { ...latest, ...patch, lastVisited };
      if (patch.evidence) value.evidence = patch.evidence.map((row, i) => {
        const merged = { ...latest.evidence[i] };
        for (const field of evidenceFields) {
          if (row[field] !== base.evidence[i][field]) merged[field] = row[field];
        }
        return merged;
      });
      if (patch.checks) value.checks = patch.checks.map((check, i) => check === base.checks[i] ? latest.checks[i] : check);
      if (mapEdit?.phase === 'draft') value.draftMap = changeMap(latest.draftMap, mapEdit);
      if (mapEdit?.phase === 'revision') {
        // Copy on the first revision only. Reviewing a draft does not freeze a blank map.
        value.revisedMap = changeMap(latest.revisedMap ?? latest.draftMap, mapEdit);
      }

      try {
        getStorage().setItem(key, JSON.stringify(value));
        unsaved.delete(key);
      } catch {
        saved = false;
        unsaved.add(key);
      }
      set(s => ({ records: { ...s.records, [key]: value }, storageAvailable: s.storageAvailable && saved }));
    },
  }));
}

export const investigationStore = createInvestigationStore(() => window.localStorage);

export function burgEvidence(w: Investigation): EvidenceUse[] {
  const revision = w.step === 4 && w.revisedMap;
  const map = revision || w.draftMap;
  const template = initialMap();
  return refs.flatMap(id => {
    const used = sites.filter(site => map[site].refs.includes(id));
    if (!used.length) return [];
    const ref = passages[id];
    const m = materials[ref.material];
    const section = m.sections[ref.section];
    const context = used.map(site => {
      const row = map[site], original = template[site];
      const inherited = !revision && original.refs.includes(id) && row.mark === original.mark && !row.note.trim();
      return siteNames[site] + (inherited ? ' (Vorlage)' : '');
    });
    return [{
      id: ref.id, title: ref.short, workId: m.id,
      context: (revision ? 'Überarbeitete Karte' : 'Erste Karte') + ' · ' + context.join(' und '),
      kind: m.title + ' · ' + ref.page, text: section.text,
      citation: m.citation, caution: m.status,
      url: id === 'M2A' ? m.url.replace('#page=12','#page=13') : m.url,
    }];
  });
}

export function exportInvestigation(v: Investigation, level: PilotLevel): string {
  const sections = [
    '# Burg oder Burggarten?', levelLabels[level] + ' · Materialfassung ' + BURG_VERSION,
    'Arbeitsstand mit Selbstprüfung · Export vom ' + new Date().toISOString(),
    '## Erste Vermutung', markdownText(v.hypothesis),
    '## Belegnotizen', ...v.evidence.map((e, i) =>
      '### Beleg ' + (i + 1) + '\nAussage: ' + markdownText(e.claim) + '\n\nFundstelle: ' + markdownText(e.reference) + '\n\nEinordnung: ' + markdownText(e.status) + '\n\nGrenze: ' + markdownText(e.limit)),
    '## Abwägung', markdownText(v.comparison),
    '## Erste Karte', 'Die Vorlage setzt ein Burgzeichen bei der Veitskirche (M1 A) und lässt den Burggarten ohne Burgzeichen.',
    markdownText(describeMap(v.draftMap)), '## Erster Kartentext', markdownText(v.draft),
    '## Selbstprüfung', reviewCriteria(level).map((text, i) => '- [' + (v.checks[i] ? 'x' : ' ') + '] ' + text).join('\n'),
    '## Überarbeitete Karte', v.revisedMap ? markdownText(describeMap(v.revisedMap)) : 'Noch keine eigene Überarbeitung der Karte gesichert.',
    '## Überarbeiteter Kartentext', markdownText(v.revision), '## Begründung der Änderung', markdownText(v.reason), '## Transfer', markdownText(v.transfer),
    '## Materialnachweise', ...materials.map(m => m.id + ' – ' + m.citation + '\n\n' + m.url + '\n\n' + m.status),
    ...[179, 180].map(page => 'Moser, Originaldruck S. ' + page + ' · ' + moserScan(page)),
    'Grundkarte von heute © OpenStreetMap-Mitwirkende · https://www.openstreetmap.org/copyright',
  ];
  return sections.join('\n\n') + '\n';
}
