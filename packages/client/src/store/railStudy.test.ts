import { describe, it, expect } from 'vitest';
import {
  panels, railYears, sourceIds, sourceBook, stationsFor, explainLink, newLink,
  isRailModule, regionIds, studyState, type Link, type SourceId,
} from '../content/railway.js';
import { createRailStore, railKey, railMarkdown } from './railStudy.js';

const key = railKey('demo', undefined, 'sek1');
function memory() {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: (i: number) => [...values.keys()][i] ?? null,
    getItem: (id: string) => values.get(id) ?? null,
    setItem: (id: string, value: string) => { values.set(id, value); },
  };
}
const link = (from: SourceId, to: SourceId): Link => ({ ...newLink('v1'), from, to });

describe('Eisenbahn im Neckar- und Filstal', () => {
  it('verbindet nur die beiden beteiligten Module und trennt ihre Quellen von den Kartendaten', () => {
    expect(isRailModule(regionIds.es)).toBe(true);
    expect(isRailModule(regionIds.eb)).toBe(true);
    expect(isRailModule('00000000-0000-0000-0000-000000000003')).toBe(false);
    expect(isRailModule(null)).toBe(false);
    expect(sourceIds).toHaveLength(12);
    for (const id of sourceIds) {
      const item = sourceBook[id];
      expect(item.url).toMatch(/^https:\/\//);
      expect(item.citation.length).toBeGreaterThan(15);
      expect(item.limit.length).toBeGreaterThan(20);
      expect(item.town).toBe(id.startsWith('E') ? 'es' : 'eb');
    }
    expect(sourceBook.E1.citation).toContain('1845');
    expect(sourceBook.B1.citation).toContain('1844');
    expect(sourceBook.B2.text).toContain('1847');
    expect(sourceBook.B4.text).toContain('250 Webstühlen');
  });

  it('verknüpft zwei Karten im gleichen Jahr oder denselben Ort in zwei verschiedenen Jahren', () => {
    for (const year of railYears) {
      expect(panels('both', year, 1844)).toEqual([{town:'es',year}, {town:'eb',year}]);
      for (const view of ['es','eb'] as const) {
        const pair = panels(view, year, year);
        expect(pair[0].year).not.toEqual(pair[1].year);
        expect(pair[0].town).toEqual(view);
        expect(pair[1]).toEqual({town:view,year});
        expect(panels(view, year, 1887)[0].year).toEqual(year === 1887 ? 1844 : 1887);
      }
    }
  });

  it('zeigt nur zeitlich zulässige Ortsbezüge und blendet Verkehrs- und Wirtschaftsebenen getrennt aus', () => {
    const layers = studyState().layers;
    const sites = (town:'es'|'eb', year:typeof railYears[number], overrides = {}) =>
      stationsFor(town, year, { ...layers, ...overrides }).map(s => s.id);
    expect(sites('es', 1844)).toContain('trade');
    expect(sites('es', 1844)).not.toContain('works');
    expect(sites('es', 1847)).toContain('works');
    expect(sites('es', 1887)).not.toContain('mettingen');
    expect(sites('es', 1913)).toContain('mettingen');
    expect(stationsFor('es', 1913, layers).find(site => site.id === 'works')?.label).toBe('Erstes Werk');
    expect(sites('eb', 1844)).not.toContain('station');
    expect(sites('eb', 1847)).toContain('station');
    expect(sites('eb', 1847)).not.toContain('mill');
    expect(sites('eb', 1887)).toContain('mill');
    expect(sites('eb', 1887, { work:false })).not.toContain('mill');
    expect(sites('eb', 1887, { traffic:false })).not.toContain('station');
    expect(sites('eb', 1887, { traffic:false })).toContain('mill');
    const seen = new Set<string>();
    for (const town of ['es','eb'] as const) for (const year of railYears) {
      for (const site of stationsFor(town, year, layers)) for (const id of site.sources) {
        expect(sourceBook[id].town).toEqual(town);
        expect(sourceBook[id].since).toBeLessThanOrEqual(year);
        seen.add(id);
      }
    }
    expect([...seen].sort()).toEqual([...sourceIds].sort());
  });

  it('unterscheidet Chronologie, zeitliche Lücke, Perspektive und bloße Gleichzeitigkeit', () => {
    expect(explainLink(link('B4', 'B2'), 'sek1')).toMatch(/früher|Reihenfolge/);
    expect(explainLink(link('B2', 'B4'), 'sek1')).toContain('40 Jahre');
    expect(explainLink(link('B2', 'E2'), 'sek1')).toMatch(/gleich|selben Jahr/i);
    expect(explainLink(link('E2', 'E2'), 'sek1')).toMatch(/verschiedene|zweite/);
    expect(explainLink(link('E4', 'B4'), 'kurs')).toMatch(/Bild|Ansicht/);
    expect(explainLink(link('B4', 'B6'), 'kurs')).toMatch(/Bevölkerung|Wachstum|Wohlstand/);
    expect(explainLink(link('B4', 'E5'), 'kurs')).toMatch(/früher|Reihenfolge/);
    expect(explainLink(link('E2', 'E6'), 'kurs')).toMatch(/selben|gleichen|gemeinsam/);
    expect(explainLink(link('B6', 'B4'), 'sek1')).toMatch(/1880|Zeitraum/);
  });
});

describe('Arbeitsstand der Eisenbahnuntersuchung', () => {
  it('bewahrt den zweiseitigen Materialvergleich mit beiden Fundstellen, auch beim Wechsel der Auswahl', () => {
    const storage = memory();
    const store = createRailStore(() => storage);
    store.getState().edit(key, s => ({...s, compared: { 'E3-B3':'Andere Interessen.', 'E1-B1':'Gewerbe in beiden Orten.' },
      pair: { es:'E3',eb:'B3' }, comparing:true }));
    const work = createRailStore(() => storage).getState().records[key];
    expect(work.pair).toEqual({ es:'E3',eb:'B3' });
    expect(work.comparing).toBe(true);
    const output = railMarkdown(work,'sek1');
    expect(output).toContain('Andere Interessen.');
    expect(output).toContain('Gewerbe in beiden Orten.');
    expect(output).toContain(sourceBook.E3.url);
    expect(output).toContain(sourceBook.B3.url);
    storage.setItem(key,JSON.stringify({...work, pair:{ es:'B1', eb:null }, compared:{...work.compared,'E2-B9':'falsch'} }));
    const recovered = createRailStore(() => storage).getState().records[key];
    expect(recovered.pair).toEqual({es:'E2',eb:'B2'});
    expect(recovered.compared).toEqual(work.compared);
  });

  it('hält Stufen, Personen und Betriebsarten getrennt und übernimmt den aktuellen Stand eines anderen Tabs', () => {
    const storage = memory();
    const a = createRailStore(() => storage);
    const b = createRailStore(() => storage);
    a.getState().edit(key, s => ({...s, hypothesis:'Meine Idee', notes:{ B1:'Fuhrleute' }}));
    b.getState().edit(key, s => ({...s, year:1887, links:[link('B2','B4')]}));
    a.getState().edit(key, s => ({...s, notes:{...s.notes, E2:'Zulieferung'}}));
    const saved = createRailStore(() => storage).getState().records[key];
    expect(saved).toMatchObject({year:1887,hypothesis:'Meine Idee',notes:{B1:'Fuhrleute',E2:'Zulieferung'}});
    expect(saved.links[0].to).toEqual('B4');
    expect(new Set([key,railKey('demo',undefined,'kurs'),railKey('server','a','sek1'),railKey('server','b','sek1')]).size).toBe(4);
  });

  it('liest verwertbaren Text aus fehlerhaften Daten und behält bei Schreibfehlern die Arbeit bis zum Export', () => {
    const storage = memory();
    storage.setItem(key,JSON.stringify({...studyState(),judgment:'Richtig gespeichert',year:2026,step:99,
      links:[null,{...link('B1','B2'),to:'unknown'}], notes:{E1:'Korrekt',fake:7}}));
    const s = createRailStore(() => storage);
    expect(s.getState().records[key].judgment).toBe('Richtig gespeichert');
    expect(s.getState().records[key].year).toBe(1847);
    expect(s.getState().records[key].step).toBe(0);
    expect(s.getState().records[key].notes).toEqual({E1:'Korrekt'});
    storage.setItem = () => { throw Error('quota'); };
    s.getState().edit(key,w=>({...w,judgment:'In der Sitzung'}));
    s.getState().edit(key,w=>({...w,step:3}));
    expect(s.getState().records[key].judgment).toBe('In der Sitzung');
    expect(s.getState().storageAvailable).toBe(false);
  });

  it('exportiert Beobachtungen, Verbindungen und das Urteil mit zitierfähigen Nachweisen', () => {
    const s = studyState();
    s.observations['eb-1847']='Die Trasse verläuft durch den Ort.';
    s.notes.E1='Gewerbe vor der Bahn';
    s.pins=['E1','B2'];
    s.links=[{...link('B2','B4'), cause:'Der Bahnhof eröffnet', effect:'Die Weberei startet', reason:'Ich vermute einen Zusammenhang.', perspective:'Weberinnen'}];
    const storage = memory();
    createRailStore(() => storage).getState().edit(key, () => s);
    expect(createRailStore(() => storage).getState().records[key].links[0]).toMatchObject({
      cause: 'Der Bahnhof eröffnet', effect: 'Die Weberei startet',
    });
    s.judgment='Für wen und wann?';
    s.counter='Der Gemeinderat handelte selbst.';
    const output=railMarkdown(s,'kurs');
    for (const word of ['Ebersbach','1847','Die Trasse','E1','Gewerbe vor der Bahn','B2','B4','Ich vermute',
      'Weberinnen','Der Bahnhof eröffnet','Die Weberei startet','Für wen und wann?','Der Gemeinderat','https://','Kursstufe','OpenStreetMap']) expect(output).toContain(word);
    expect(output).not.toContain('undefined');
  });
});
