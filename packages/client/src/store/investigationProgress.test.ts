import { describe, it, expect } from 'vitest';
import { createInvestigationStore, investigationKey, emptyInvestigation, exportInvestigation } from './investigationProgress.js';
const memory = () => { const data = new Map<string,string>(); return { get length(){return data.size;}, key: (i:number)=>[...data.keys()][i]??null, getItem:(k:string)=>data.get(k)??null, setItem:(k:string,v:string)=>{data.set(k,v);} }; };
describe('Untersuchungsstand', () => {
  it('ein alter Tab darf mit Navigation keine neueren Texte oder Belege überschreiben',()=>{
    const storage=memory(); const a=createInvestigationStore(()=>storage); const b=createInvestigationStore(()=>storage);
    const key=investigationKey('demo',undefined,'sek1');
    a.getState().update(key,{draft:'Neu in Tab A',revision:'Revision in A',evidence:[{claim:'Aussage A',reference:'M1 A',status:'überliefert',limit:'offen'},...emptyInvestigation().evidence.slice(1)]});
    b.getState().update(key,{step:2});
    let restored=createInvestigationStore(()=>storage).getState().records[key];
    expect(restored).toMatchObject({draft:'Neu in Tab A',revision:'Revision in A',step:2});
    expect(restored.evidence[0].claim).toBe('Aussage A');
    a.getState().update(key,{evidence:[a.getState().records[key].evidence[0],{claim:'Notiz A2',reference:'M2',status:'überliefert',limit:''},emptyInvestigation().evidence[2]]});
    b.getState().update(key,{evidence:[b.getState().records[key].evidence[0],b.getState().records[key].evidence[1],{claim:'Notiz B3',reference:'M3',status:'heutige Beobachtung',limit:''}]});
    restored=createInvestigationStore(()=>storage).getState().records[key];
    expect(restored.evidence.map(e=>e.claim)).toEqual(['Aussage A','Notiz A2','Notiz B3']);
  });
  it('erhält alle Denkstände über Wiederaufnahme, Stufen- und Benutzerwechsel', () => {
    const storage=memory(); const store=createInvestigationStore(()=>storage);
    const key=investigationKey('server','lea','sek1');
    store.getState().update(key,{ hypothesis:'Vielleicht eine Burg?', draft:'Älterer Entwurf', revision:'Überarbeitet', comparison:'M1 und M2', step:4, evidence:[{claim:'Name',reference:'M1 B',status:'überliefert',limit:'Kein Bauplan'},...emptyInvestigation().evidence.slice(1)] });
    store.getState().update(investigationKey('server','lea','kurs'),{hypothesis:'Andere Untersuchung'});
    store.getState().update(investigationKey('server','tom','sek1'),{draft:'Tom'});
    const restored=createInvestigationStore(()=>storage).getState().records[key];
    expect(restored).toMatchObject({hypothesis:'Vielleicht eine Burg?',draft:'Älterer Entwurf',revision:'Überarbeitet',step:4});
    expect(restored.evidence[0].reference).toBe('M1 B');
  });
  it('erhält Eingaben bei Schreibfehler im Speicher und meldet fehlende Sicherung', () => {
    const storage=memory(); storage.setItem=()=>{throw Error('quota');};
    const store=createInvestigationStore(()=>storage); store.getState().update('key',{draft:'nicht verlieren'});
    expect(store.getState().records.key.draft).toBe('nicht verlieren'); expect(store.getState().storageAvailable).toBe(false);
  });
  it('überspringt defekte Einträge, ohne andere Stände zu verlieren', () => {
    const storage=memory(); const key=investigationKey('demo',undefined,'sek1');
    storage.setItem(key, JSON.stringify({...emptyInvestigation(), draft:'intakt'}));
    storage.setItem(investigationKey('demo',undefined,'kurs'),JSON.stringify({evidence:null}));
    const state=createInvestigationStore(()=>storage).getState();
    expect(state.records[key].draft).toBe('intakt'); expect(state.storageAvailable).toBe(false);
  });
  it('exportiert eigene Belege, beide Textfassungen und zitierfähige Materialnachweise', () => {
    const output=exportInvestigation({...emptyInvestigation(),draft:'Erster Text',revision:'Besserer Text',evidence:[{claim:'Überlieferung',reference:'M1 A, S. 179',status:'überliefert',limit:'nicht selbst ausgegraben'}]},'kurs');
    expect(output).toContain('\n\n## Erster Kartentext\n\n');
    for(const text of ['Erster Text','Besserer Text','M1 A, S. 179','nicht selbst ausgegraben','1844','https://de.wikisource.org','Kursstufe']) expect(output).toContain(text);
  });
});
