import { expect, it } from 'vitest';
import { sharedOrigins } from './evidence.js';
import { burgEvidence, emptyInvestigation, exportInvestigation } from '../store/investigationProgress.js';
import { railEvidence, railMarkdown } from '../store/railStudy.js';
import { studyState } from '../content/railway.js';
import { blankWork, comparisonEvidence, comparisonText } from './comparison.js';
import { current } from './current.js';

it('zeigt Fundstellen beider Orte nur einmal, trennt Überarbeitung und unveränderte Vorlage', () => {
  const w = emptyInvestigation();
  expect(burgEvidence(w)[0].context).toContain('Vorlage');
  w.draftMap.garden.refs = ['M1A','M1B','M2B'];
  const first = burgEvidence(w);
  expect(first.map(e => e.id)).toEqual(['M1 A','M1 B','M2 B']);
  expect(first[0].context).toContain('Burggarten');
  expect(sharedOrigins(first)).toEqual(['M1 A und M1 B']);
  w.revisedMap = {...w.draftMap, church:{mark:'hint', note:'Erklärung', refs:['M3']},
    garden:{mark:'none', note:'Offen', refs:['M2A']}};
  w.step = 4;
  expect(burgEvidence(w).map(e => e.id)).toEqual(['M2 A','M3']);
  expect(burgEvidence(w)[0].url).toMatch(/#page=13/);
  expect(sharedOrigins(burgEvidence(w))).toEqual([]);
});

it('führt getrennte Abschnitte derselben Stadtgeschichte unabhängig von der Seitenzahl zusammen', () => {
  const w = studyState();
  w.pins = ['E2','E6','B3','B4','B5','E1'];
  w.notes.B4 = 'Wichtig';
  w.judgment = 'Mit [E2]';
  const used = railEvidence(w);
  expect(used).toHaveLength(6);
  expect(sharedOrigins(used)).toEqual(['E2 und E6','B3, B4 und B5']);
  expect(sharedOrigins([used[0], used[0]])).toEqual([]);
});

it('übernimmt nur tatsächlich zugewiesene Belege in die Übersicht und zeigt die Stellen an', () => {
  const w = blankWork(current);
  const [a,b] = current.spec.places;
  w.entries[a.id].refs = ['S1'];
  w.entries[b.id].refs = ['S4','S3'];
  const used = comparisonEvidence(current,w);
  expect(used.map(s => s.id)).toEqual(['S1','S3','S4']);
  expect(used[1].context).toContain('Heilbronn');
  expect(sharedOrigins(used)).toEqual(['S3 und S4']);
});

it('bewahrt spitze Klammern einer Abschrift in allen drei Markdown-Exporten als lesbaren Text', () => {
  const transcription = '„<b>Tor</b> & Straße“';
  const castle = emptyInvestigation();
  castle.draftMap.church.note = transcription;
  castle.evidence[0].claim = transcription;
  const rail = studyState();
  rail.judgment = transcription;
  const map = blankWork(current);
  map.entries[current.spec.places[0].id].claim = transcription;
  map.revision = transcription;
  const outputs = [
    exportInvestigation(castle, 'sek1'), railMarkdown(rail, 'kurs'), comparisonText(current, map, 'sek1'),
  ];
  for (const [i, text] of outputs.entries()) {
    expect(text).not.toContain('<b>');
    expect(text.split('„&lt;b&gt;Tor&lt;/b&gt; &amp; Straße“').length - 1).toBe([2,1,2][i]);
  }
  expect(map.revision).toBe(transcription);
});
