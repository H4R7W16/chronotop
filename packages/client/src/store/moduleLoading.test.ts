import { beforeEach, describe, it, expect, vi } from 'vitest';
vi.mock('../api/client.js', () => ({ api: Object.fromEntries(
  ['getModule', 'getEvents', 'getPlaces', 'getTimeObjects', 'getSources', 'getActors', 'getConcepts', 'getMovements', 'getTasks']
    .map(name => [name, vi.fn().mockResolvedValue([])])
) }));
import { api } from '../api/client.js';
import { useChronotopStore as store } from './useChronotopStore.js';

beforeEach(() => {
  store.setState(store.getInitialState(), true);
  vi.mocked(api.getModule).mockImplementation(async id => ({ id } as Awaited<ReturnType<typeof api.getModule>>));
});
describe('Modul laden', () => {
  it('erhält bereits aus der URL gelesene Zeitgrenzen', async () => {
    store.getState().setTimeFilter({ from: '1938', to: '1945' });
    await store.getState().loadModuleData('m1');
    expect(store.getState().timeFilter).toEqual({ from: '1938', to: '1945' });
  });
  it('lässt eine verspätete alte Antwort nicht das neuere Modul überschreiben', async () => {
    let finish!: (value: Awaited<ReturnType<typeof api.getModule>>) => void;
    vi.mocked(api.getModule).mockImplementation(id => id === 'slow'
      ? new Promise(resolve => { finish = resolve; })
      : Promise.resolve({ id } as Awaited<ReturnType<typeof api.getModule>>));
    const slow = store.getState().loadModuleData('slow');
    await store.getState().loadModuleData('new');
    finish({ id: 'slow' } as Awaited<ReturnType<typeof api.getModule>>);
    await slow;
    expect(store.getState().currentModuleId).toBe('new');
  });
});
