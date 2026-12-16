/** Chronotop · Ebersbach. A point is a contemporary location, never a castle footprint. */
export const sites = ['church', 'garden'] as const;
export type Site = typeof sites[number];
export const siteNames = { church: 'Veitskirche', garden: 'Burggarten' };
export const marks = ['castle', 'hint', 'none'] as const;
export type Mark = typeof marks[number];
export const markNames = { castle: 'Burg', hint: 'Hinweis', none: 'Kein Zeichen' };
export const refs = ['M1A', 'M1B', 'M2A', 'M2B', 'M3'] as const;
export type RefId = typeof refs[number];

export const passages = {
  M1A: { id: 'M1 A', page: 'S. 179', short: 'Bericht von 1535', material: 0, section: 0 },
  M1B: { id: 'M1 B', page: 'S. 180', short: 'Spuren und Flurname', material: 0, section: 1 },
  M2A: { id: 'M2 A', page: 'S. 4 und 13', short: 'Kirchberg', material: 1, section: 0 },
  M2B: { id: 'M2 B', page: 'S. 4 und 12', short: 'Flurname', material: 1, section: 1 },
  M3: { id: 'M3', page: 'Stationen 3 und 6', short: 'Heutige Lage', material: 2, section: 0 },
} satisfies Record<RefId, { id: string; page: string; short: string; material: number; section: number }>;

export function citation(id: RefId) {
  return passages[id].id + ', ' + passages[id].page;
}

export interface SiteDecision {
  mark: Mark;
  refs: RefId[];
  note: string;
}
export type BurgMap = Record<Site, SiteDecision>;
export type MapChange = {
  mark?: Mark;
  note?: string;
} & ({ ref: RefId; attach: boolean } | { ref?: never });
export type MapEdit = MapChange & { site: Site; phase: 'draft' | 'revision' };

// Absichtlich zu bestimmter Redaktionsvorschlag. Auch das Weglassen ist begründbar.
export function initialMap(): BurgMap {
  return {
    church: { mark: 'castle', refs: ['M1A'], note: '' },
    garden: { mark: 'none', refs: [], note: '' },
  };
}

export function changeMap(map: BurgMap, edit: MapEdit): BurgMap {
  const decision = map[edit.site];
  const next = {
    mark: edit.mark ?? decision.mark,
    note: edit.note ?? decision.note,
    refs: refs.filter(id => id === edit.ref ? edit.attach : decision.refs.includes(id)),
  };
  return { ...map, [edit.site]: next };
}

export function describeMap(map: BurgMap) {
  return sites.map(site => {
    const d = map[site];
    const sources = d.refs.map(citation).join(' · ') || 'Keine Fundstelle zugeordnet';
    return ['### ' + siteNames[site] + ' – ' + markNames[d.mark], sources, d.note || 'Begründung offen'].join('\n\n');
  }).join('\n\n');
}

export function refForSite(material: number, site: Site): RefId {
  if (material === 2) return 'M3';
  if (material === 1) return site === 'church' ? 'M2A' : 'M2B';
  return site === 'church' ? 'M1A' : 'M1B';
}

/** Rückfragen betreffen ausschließlich die sichtbare Auswahl, nie die Richtigkeit des Freitextes. */
export function mapPrompt(site: Site, { mark, refs: chosen }: SiteDecision, level: 'sek1' | 'kurs') {
  const has = (id: RefId) => chosen.includes(id);
  if (!chosen.length) return mark === 'none'
    ? 'Auch das Weglassen ist eine Entscheidung. Welche Stelle könnte deine Zurückhaltung begründen?'
    : 'Welcher Satz stützt dein Zeichen? Wähle eine Fundstelle und verknüpfe sie mit diesem Ort.';
  if (chosen.length === 1 && has('M3')) {
    return 'Die heutige Karte zeigt die Lage der beiden Orte. Welche zusätzliche Quelle bräuchtest du für eine Aussage über das Mittelalter?';
  }
  if (site === 'garden' && !has('M1B') && !has('M2B')) {
    return 'Deine Textstelle bezieht sich auf die Kirche. Was verbindet diese Aussage mit dem Burggarten? Prüfe auch die Abschnitte B.';
  }
  if (site === 'church' && !has('M1A') && !has('M1B') && !has('M2A')) {
    return 'M2 B beschreibt den Burggarten. Welche Textstelle nennt die Kirche als möglichen Standort?';
  }
  if (mark === 'castle') {
    if (site === 'garden') return has('M2B')
      ? 'Die Stadt schreibt, der Name könnte an eine Burg erinnern. Wie sicher wirkt dein Burgzeichen dagegen?'
      : 'Moser nennt einen Flurnamen. Welche Spur würde den Bau genau hier belegen?';
    if (has('M2A')) return 'Das Burgzeichen legt einen gesicherten Standort nahe. Wie erklärst du, dass die Stadt keinen archäologischen Nachweis nennt?';
    if (has('M1B')) return 'Moser erwähnt sichtbare Spuren. Was müsstest du darüber wissen, um die Burg genau hier einzuzeichnen?';
    return 'Wer die Karte sieht, vermutet genau hier eine Burg. Wie genau lässt sich der Standort mit Mosers Text bestimmen?';
  }
  if (mark === 'none') return site === 'church'
    ? 'Was geht ohne Burgzeichen verloren? Wie könntest du die Überlieferung erwähnen, ohne den Standort festzulegen?'
    : 'Was sagt der Flurname aus? Würdest du die mögliche Deutung trotz des fehlenden Zeichens im Kartentext erwähnen?';
  if (site === 'garden') return has('M1B') && has('M2B')
    ? 'Was belegen die erwähnten Verzeichnisse über den Namen? Welche Deutung ergänzt die Stadt?'
    : 'Worauf bezieht sich dein Fragezeichen genau – auf den Namen, die Lage oder die Existenz einer Burg?';
  if (has('M1A') && has('M2A')) return level === 'kurs'
    ? 'Beide Darstellungen greifen auf 1535 zurück. Wie würdest du ihre Unabhängigkeit prüfen? Welche Aussage bleibt bei einer gemeinsamen Vorlage tragfähig?'
    : 'Beide Texte nennen 1535. Sind das zwei unabhängige Hinweise auf den Standort? Was erfährst du nur aus der Broschüre?';
  if (has('M1B') && has('M2A')) return 'Moser nennt Spuren, die Stadt vermisst einen archäologischen Nachweis. Wie könnten beide Aussagen zusammenpassen?';
  if (has('M2A')) return 'Welchen Unterschied macht es, ob ein Nachweis fehlt oder ein Standort ausgeschlossen ist?';
  if (has('M1B')) return 'Wie sicher ist Moser selbst? Prüfe die Formulierung „Sie mögen“ im Zusammenhang.';
  return 'Wofür steht dein Fragezeichen? Was erfährst du bei Moser 1844 über die Mitteilung von 1535?';
}
