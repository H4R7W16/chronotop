import { describe, it, expect } from 'vitest';
import { createInvestigationStore, investigationKey, emptyInvestigation, exportInvestigation } from './investigationProgress.js';
const memory = () => { const data = new Map<string,string>(); return { get length(){return data.size;}, key: (i:number)=>[...data.keys()][i]??null, getItem:(k:string)=>data.get(k)??null, setItem:(k:string,v:string)=>{data.set(k,v);} }; };
describe('Untersuchungsstand', () => {
  it('exportiert die tatsächliche Selbstprüfung der gewählten Lernstufe', () => {
    const work = { ...emptyInvestigation(), checks: [true, false, false, true, true] };
    const basic = exportInvestigation(work, 'sek1');
    const advanced = exportInvestigation(work, 'kurs');
    expect(basic).toContain('## Selbstprüfung');
    expect(basic).toContain('- [x] Ich beantworte');
    expect(basic).toContain('- [ ] Ich nenne');
    expect(basic).not.toContain('Ich prüfe die Unabhängigkeit');
    expect(advanced).toContain('- [x] Ich prüfe die Unabhängigkeit');
    expect(advanced).toContain('https://commons.wikimedia.org/wiki/File:OAG%C3%B6ppingen_180.png');
  });
  it('trennt Zeichen, Notizen und Fundstellen beim Überarbeiten an beiden Orten', () => {
    const storage = memory();
    const key = investigationKey('demo', undefined, 'kurs');
    const { update } = createInvestigationStore(() => storage).getState();
    update(key, { mapEdit: { phase: 'draft', site: 'garden', mark: 'hint', note: 'Ein Flurname.' } });
    update(key, { mapEdit: { phase: 'draft', site: 'garden', ref: 'M2B', attach: true } });
    update(key, { mapEdit: { phase: 'revision', site: 'church', mark: 'hint', note: 'Eine Überlieferung.' } });
    update(key, { mapEdit: { phase: 'revision', site: 'garden', ref: 'M2B', attach: false } });
    update(key, { mapEdit: { phase: 'revision', site: 'garden', mark: 'none' } });
    update(key, { mapEdit: { phase: 'draft', site: 'church', note: 'Erste Fassung' } });
    const value = createInvestigationStore(() => storage).getState().records[key];
    expect(value.draftMap).toEqual({
      church: { mark: 'castle', refs: ['M1A'], note: 'Erste Fassung' },
      garden: { mark: 'hint', refs: ['M2B'], note: 'Ein Flurname.' },
    });
    expect(value.revisedMap).toEqual({
      church: { mark: 'hint', refs: ['M1A'], note: 'Eine Überlieferung.' },
      garden: { mark: 'none', refs: [], note: 'Ein Flurname.' },
    });
    const result = exportInvestigation(value, 'kurs');
    for (const text of ['Erste Karte', 'Überarbeitete Karte', 'Veitskirche', 'Burggarten', 'Hinweis',
      'M1 A', 'S. 179', 'M2 B', 'S. 4 und 12', 'Eine Überlieferung.', 'Ein Flurname.', 'OpenStreetMap']) {
      expect(result).toContain(text);
    }
    expect(result).not.toContain('mapEdit');
  });
  it('setzt in zwei Tabs nur die tatsächlich bearbeitete Fundstelle und vererbt keine veralteten Zeichen', () => {
    const storage = memory();
    const key = investigationKey('demo', undefined, 'kurs');
    const a = createInvestigationStore(() => storage).getState();
    const b = createInvestigationStore(() => storage).getState();
    a.update(key, { mapEdit: { phase: 'draft', site: 'church', mark: 'hint', ref: 'M2A', attach: true } });
    b.update(key, { mapEdit: { phase: 'draft', site: 'church', ref: 'M1A', attach: false } });
    a.update(key, { mapEdit: { phase: 'draft', site: 'church', ref: 'M2A', attach: true } });
    b.update(key, { mapEdit: { phase: 'revision', site: 'garden', note: 'Noch offen' } });
    a.update(key, { step: 4 });
    const value = createInvestigationStore(() => storage).getState().records[key];
    expect(value.revisedMap?.church).toEqual({ mark: 'hint', refs: ['M2A'], note: '' });
    expect(value.revisedMap?.garden.note).toBe('Noch offen');
    expect(value.draftMap.garden.note).toBe('');
    expect(JSON.parse(storage.getItem(key)!)).not.toHaveProperty('mapEdit');
  });
  it('rettet Texte und die intakte Ortsentscheidung bei beschädigten Kartendaten', () => {
    const storage = memory();
    const key = investigationKey('demo', undefined, 'kurs');
    storage.setItem(key, JSON.stringify({
      ...emptyInvestigation(), draft: 'Karte mit Fehler', activeSite: 'unknown',
      draftMap: { church: { mark: 'hint', refs: ['M1A', 'falsch', 'M1A'], note: 'Überliefert' }, garden: null },
      revisedMap: 'invalid',
    }));
    const { records, storageAvailable } = createInvestigationStore(() => storage).getState();
    expect(records[key].draft).toBe('Karte mit Fehler');
    expect(records[key].draftMap.church).toEqual({ mark: 'hint', refs: ['M1A'], note: 'Überliefert' });
    expect(records[key].draftMap.garden.mark).toBe('none');
    expect(records[key].activeSite).toBe('church');
    expect(records[key].revisedMap).toBeNull();
    expect(storageAvailable).toBe(false);
  });
  it('öffnet eine echte 1.0-Arbeit mit Kartenentwurf, ohne die Texte umzuschreiben', () => {
    const storage = memory();
    const key = investigationKey('demo', undefined, 'sek1');
    const original = JSON.stringify({
      step: 4, hypothesis: 'Erster Gedanke', draft: 'Meine erste Erklärung',
      revision: 'Zweite Fassung', reason: 'Wegen M2', transfer: '', comparison: '',
      evidence: [1, 2, 3].map(n => ({ claim: 'Aussage ' + n, reference: '', status: '', limit: '' })),
      checks: [true, false, false, false, false], feedbackSeen: false,
    });
    storage.setItem(key, original);
    const state = createInvestigationStore(() => storage).getState();
    expect(state.storageAvailable).toBe(true);
    expect(state.records[key]).toMatchObject({
      revision: 'Zweite Fassung', step: 4, activeSite: 'church',
      draftMap: { church: { mark: 'castle', refs: ['M1A'] }, garden: { mark: 'none', refs: [] } },
      revisedMap: null,
    });
    expect(storage.getItem(key)).toBe(original);
    state.update(key, { activeSite: 'garden' });
    const saved = createInvestigationStore(() => storage).getState().records[key];
    expect(saved.evidence[1].claim).toBe('Aussage 2');
    expect(saved.draft).toBe('Meine erste Erklärung');
    expect(saved.activeSite).toBe('garden');
  });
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
