import { describe, expect, it } from 'vitest';
import { studyState } from '../content/railway.js';
import { regionIds } from '../content/railRegion.js';
import { emptyInvestigation, investigationKey } from '../store/investigationProgress.js';
import { railKey } from '../store/railStudy.js';
import { investigations, forModule, findInvestigation, burg, railway } from './catalog.js';
import { review, preferredLevel, resumePoint, type Level } from './model.js';

describe('Untersuchungskatalog', () => {
  it('führt von jedem erlaubten Modul zum selben Fall, verwirft fremde und unbekannte Links', () => {
    expect(forModule(regionIds.eb).map(i => i.id)).toEqual(['burg', 'eisenbahn']);
    expect(forModule(regionIds.es).map(i => i.id)).toEqual(['eisenbahn', 'strom']);
    expect(findInvestigation(regionIds.es, 'burg')).toBeUndefined();
    expect(findInvestigation(null, 'eisenbahn')).toBeUndefined();
    expect(findInvestigation(regionIds.eb, 'toString')).toBeUndefined();
    expect(new Set(investigations.map(i => i.id)).size).toBe(investigations.length);
    for (const item of investigations) {
      for (const id of item.modules) expect(findInvestigation(id, item.id)).toBe(item);
      expect(item.steps.length).toBeGreaterThan(1);
      expect(new Set(item.steps.map(s => s.title)).size).toBe(item.steps.length);
    }
  });

  it('behält die bisherigen Schlüssel und trennt Fälle, Lernstufen und Benutzer', () => {
    for (const level of ['kurs', 'sek1'] as const) {
      expect(burg.key('demo', 'someone', level)).toBe('chronotop.investigation.v1:' +
        JSON.stringify(['demo', 'local', regionIds.eb, 'burg', level]));
      expect(railway.key('server', 'abc', level)).toBe('chronotop.rail.v1:' + JSON.stringify(['server', 'abc', level]));
      expect(burg.key('server', undefined, level)).toBe(investigationKey('server', undefined, level));
      expect(railway.key('demo', undefined, level)).toBe(railKey('demo', undefined, level));
    }
    const keys = investigations.flatMap(c => (['sek1','kurs'] as Level[]).flatMap(l => [
      c.key('demo', undefined, l), c.key('server', 'A', l), c.key('server', 'B', l),
    ]));
    expect(new Set(keys).size).toEqual(keys.length);
  });

  it('zeigt nur die zuletzt verwendete gültige Stufe, nie den Text der Lernenden', () => {
    const data: Record<string, string> = {
      sek1: JSON.stringify({ lastVisited: 100, step: 1, claim: 'Ein privater Text' }),
      kurs: JSON.stringify({ lastVisited: 121, step: 4 }),
    };
    const get = (level: Level) => data[level];
    expect(resumePoint(burg, get)).toEqual({ level: 'kurs', step: 4 });
    data.kurs = '{kaputt';
    expect(resumePoint(burg, get)).toEqual({ level: 'sek1', step: 1 });
    data.kurs = JSON.stringify({ visited: 150, step: 4 });
    expect(resumePoint(railway, get)).toBeUndefined();
    expect(resumePoint(burg, () => { throw Error('Speicher aus'); })).toBeUndefined();
    expect(preferredLevel({ sek1: 10, kurs: 20 })).toBe('kurs');
    expect(preferredLevel({})).toBe('sek1');
  });
});

describe('Arbeitsweg aus fachlichen Teilschritten', () => {
  it('unterscheidet Navigation, Teilbefund und begründete Überarbeitung', () => {
    const work = emptyInvestigation();
    work.step = 4;
    work.hypothesis = '   ';
    expect(review(burg, work, 'sek1').every(s => s.state === 'open')).toBe(true);
    work.hypothesis = 'Meine Vermutung';
    work.evidence[0].claim = 'Etwas berichtet';
    work.revision = 'Neuer Text';
    let path = review(burg, work, 'sek1');
    expect(path.map(s => s.state)).toEqual(['recorded','partial','open','open','partial']);
    expect(path[1].hint).toMatch(/Fundstelle/);
    expect(path[4].hint).toMatch(/Karte|begründe/i);
    work.revisedMap = work.draftMap;
    work.reason = 'Grund';
    work.transfer = 'Übertragung';
    path = review(burg, work, 'kurs');
    expect(path[4].state).toBe('recorded');
    expect(path[2].hint).toMatch(/unabhängig/i);
  });

  it('wertet einen vorausgefüllten Pfeil oder bloßes Durchblättern nicht als Beleg', () => {
    const work = studyState();
    work.step = 3;
    expect(review(railway, work, 'kurs').every(s => s.state === 'open')).toBe(true);
    work.pins = ['B2','B4'];
    work.links[0].from = 'B2';
    work.links[0].to = 'B2';
    work.links[0].reason = 'Aussage';
    work.links[0].perspective = 'Gruppe';
    const result = () => review(railway, work, 'sek1');
    expect(result()[1].state).toBe('partial');
    expect(result()[2].state).toBe('partial');
    expect(result()[2].hint).toMatch(/verschiedene/);
    work.links[0].to = 'B4';
    expect(result()[2].state).toBe('recorded');
    work.links.push({...work.links[0], reason: '', id:'2'});
    expect(result()[2].state).toBe('partial');
  });
});
