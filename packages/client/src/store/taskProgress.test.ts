import { describe, it, expect } from 'vitest';
import { createTaskProgressStore, taskProgressKey } from './taskProgress.js';

function memoryStorage() {
  const data = new Map<string, string>();
  return { get length() { return data.size; }, key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } };
}
const key = taskProgressKey('demo', undefined, 'm1', 't1');
describe('Antwortentwürfe', () => {
  it('stellt Text, Leerung und Auswahl nach einem Neustart wieder her', () => {
    const storage = memoryStorage();
    const first = createTaskProgressStore(() => storage);
    first.getState().setDraft(key, 'Begründung mit Quelle');
    expect(createTaskProgressStore(() => storage).getState().records[key].draft).toBe('Begründung mit Quelle');
    first.getState().setDraft(key, '');
    expect(createTaskProgressStore(() => storage).getState().records[key].draft).toBe('');
    first.getState().setDraft(key, 'Option B');
    expect(createTaskProgressStore(() => storage).getState().records[key].draft).toBe('Option B');
  });
  it('trennt Module, Aufgaben, Benutzer und Betriebsarten', () => {
    const storage = memoryStorage();
    const store = createTaskProgressStore(() => storage);
    const keys = [key, taskProgressKey('demo', undefined, 'm2', 't1'), taskProgressKey('demo', undefined, 'm1', 't2'),
      taskProgressKey('server', 'u1', 'm1', 't1'), taskProgressKey('server', 'u2', 'm1', 't1')];
    keys.forEach((k, i) => store.getState().setDraft(k, String(i)));
    const reloaded = createTaskProgressStore(() => storage);
    keys.forEach((k, i) => expect(reloaded.getState().records[k].draft).toBe(String(i)));
  });
  it('bewahrt Demo-Abgabe getrennt vom weiterbearbeiteten Entwurf und zieht sie dauerhaft zurück', () => {
    const storage = memoryStorage();
    const store = createTaskProgressStore(() => storage);
    store.getState().submitDemo(key, { id: 'a1', taskId: 't1', value: 'abgegeben', submittedAt: '2026-10-22' });
    store.getState().setDraft(key, 'weiterbearbeitet');
    const reloaded = createTaskProgressStore(() => storage);
    expect(reloaded.getState().records[key]).toMatchObject({ draft: 'weiterbearbeitet', submitted: { value: 'abgegeben' } });
    reloaded.getState().retractDemo(key);
    expect(createTaskProgressStore(() => storage).getState().records[key]).toEqual({ draft: 'weiterbearbeitet' });
  });
  it('verliert bei Schreibfehlern nicht die laufende Eingabe', () => {
    const storage = memoryStorage();
    storage.setItem = () => { throw new Error('QuotaExceededError'); };
    const store = createTaskProgressStore(() => storage);
    expect(() => store.getState().setDraft(key, 'noch da')).not.toThrow();
    expect(store.getState().records[key].draft).toBe('noch da');
    expect(store.getState().storageAvailable).toBe(false);
  });
  it('übersteht gesperrten Speicher und beschädigte Einträge', () => {
    const blocked = createTaskProgressStore(() => { throw new Error('SecurityError'); });
    blocked.getState().setDraft(key, 'Sitzung');
    expect(blocked.getState().records[key].draft).toBe('Sitzung');
    expect(blocked.getState().storageAvailable).toBe(false);
    const storage = memoryStorage();
    storage.setItem(key, '{broken');
    const good = taskProgressKey('demo', undefined, 'm2', 't2');
    storage.setItem(good, JSON.stringify({ draft: 'intakt' }));
    const store = createTaskProgressStore(() => storage);
    expect(store.getState().records[good].draft).toBe('intakt');
    expect(store.getState().storageAvailable).toBe(false);
    expect(storage.getItem(key)).toBe('{broken');
  });
});
