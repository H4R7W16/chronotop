import { describe, expect, it } from 'vitest';
import { current } from './current.js';
import { makeComparison, comparisonStore, comparisonText, blankWork, type ComparisonSpec } from './comparison.js';
import { review } from './model.js';

function memory() {
  const values = new Map<string,string>();
  return {
    key(i: number) { return [...values.keys()][i] ?? null; },
    get length() { return values.size; },
    setItem(k: string, v: string) { values.set(k,v); },
    getItem(k: string) { return values.get(k) ?? null; },
  };
}

const key = () => current.key('demo', undefined, 'sek1');

describe('Wiederverwendbarer Ortsvergleich', () => {
  it('trägt einen weiteren Fall mit anderen Orten, anderer Belegzahl und ohne gemeinsame Ausgangsstation', () => {
    const spec: ComparisonSpec = { ...current.spec,
      id: 'flusstal', title: 'Ein Fluss', modules: ['test'], origin: undefined,
      sources: current.spec.sources.slice(0,2).map((s, i) => ({...s, id:'Q'+i})),
      places: ['Nord','Mitte','Süd'].map((name,i) => ({
        ...current.spec.places[0], id:'ort'+i, name, sources:['Q'+(i % 2)], point: [30, 20+i*25],
      })),
    };
    const study = makeComparison(spec);
    const work = blankWork(study);
    expect(study.key('demo',undefined,'sek1')).not.toBe(key());
    expect(Object.keys(work.entries)).toEqual(['ort0','ort1','ort2']);
    for (const [i, entry] of Object.values(work.entries).entries()) {
      if (i === 2) break;
      entry.claim = 'Befund'; entry.refs = ['Q'+i];
    }
    expect(review(study, work,'sek1')[1].state).toBe('partial');
    work.entries.ort2 = {claim:'Dritter Ort', refs:['Q0']};
    expect(review(study, work,'sek1')[1].state).toBe('recorded');
    const text = comparisonText(study,work,'sek1');
    expect(text).toContain('Süd');
    expect(text).toContain('Dritter Ort');
    expect(text).toContain('Q0');
    expect(text).not.toContain('Q2');
    expect(text).not.toContain('Strom für alle?');
  });

  it('weist unbekannte Belegverweise, unsichere Links, doppelte IDs und fehlende Ortsvergleiche zurück', () => {
    const spec = current.spec;
    const [a,b] = spec.places;
    for (const changes of [
      {places:[a]}, {places:[a,a]}, {places:[a, {...b,sources:['LÜCKE']}]},
      {sources:[...spec.sources,spec.sources[0]]},
      {sources:spec.sources.map(s=>({...s, url:'javascript:void(0)'}))},
      {id:'../test'}, {places:[a,{...b,point:[-9,15] as const}]},
    ]) expect(() => makeComparison({...spec,...changes})).toThrow();
  });

  it('trennt eine Ortsaussage von ihrem Beleg und erhält die erste Vermutung bei der Revision', () => {
    const work = blankWork(current);
    const [a,b] = current.spec.places;
    work.hypothesis = 'Anfang';
    work.entries[a.id] = {claim:'Tor',refs:[a.sources[0]]};
    work.entries[b.id].claim = 'Straße';
    expect(review(current,work,'sek1')[1].hint).toContain(b.name);
    work.entries[b.id].refs = [b.sources[0]];
    work.revision = 'Mein überarbeiteter Kartentext';
    work.reason = 'Das Bild allein reicht nicht aus.';
    const text = comparisonText(current,work,'kurs');
    for (const phrase of ['Anfang', 'Tor', 'Straße', work.revision, work.reason, 'Kursstufe',
      a.sources[0], b.sources[0], ...current.spec.sources.map(s=>s.url)]) expect(text).toContain(phrase);
    expect(review(current,work,'sek1').map(r=>r.state)).toEqual(['partial','recorded','open','recorded']);
  });

  it('isoliert defekte Daten, behält Texte und ignoriert unpassende Beleg- und Orts-IDs', () => {
    const db = memory();
    const [a,b] = current.spec.places;
    db.setItem(key(), JSON.stringify({step:99,active:'falsch',hypothesis:'Meine Idee',reason:42,entries:{
      [a.id]:{claim:'Mein Befund', refs:[b.sources[0], a.sources[0], '???', a.sources[0]]},
      extra:{claim:'fremd',refs:[]},
    }}));
    const work = comparisonStore(current,()=>db).getState().records[key()];
    expect(work).toMatchObject({step:0,active:a.id,hypothesis:'Meine Idee',reason:''});
    expect(work.entries[a.id]).toEqual({claim:'Mein Befund',refs:[a.sources[0]]});
    expect(work.entries.extra).toBeUndefined();
  });

  it('verliert bei Tabwechsel und blockiertem Speicher keine Eingaben', () => {
    const db = memory();
    const a = comparisonStore(current,()=>db), b = comparisonStore(current,()=>db);
    a.getState().edit(key(), w => ({...w,hypothesis:'Nicht verlieren'}));
    b.getState().edit(key(), w => ({...w,step:2}));
    a.getState().refresh(key());
    expect(a.getState().records[key()]).toMatchObject({step:2,hypothesis:'Nicht verlieren'});
    db.setItem = () => { throw Error('Voll'); };
    a.getState().edit(key(),w=>({...w,revision:'Sitzung'}));
    a.getState().refresh(key());
    a.getState().edit(key(),w=>({...w,step:3}));
    expect(a.getState().storageAvailable).toBe(false);
    expect(a.getState().records[key()].revision).toBe('Sitzung');
  });
});
