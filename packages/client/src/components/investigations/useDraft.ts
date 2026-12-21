import { useEffect, useState } from 'react';
import { useStore, type StoreApi } from 'zustand';
import { isStaticDemo } from '../../config.js';
import { preferredLevel, type Entry, type Level } from '../../investigations/model.js';
import type { Drafts } from '../../investigations/storedWork.js';
import { useAuthStore } from '../../store/useAuthStore.js';

export function useLevel(item: Entry, records: Record<string, { visited?: number; lastVisited?: number }>) {
  const user = useAuthStore(s => s.user?.id);
  const keyFor = (level: Level) => item.key(isStaticDemo ? 'demo' : 'server', user, level);
  const [level, setLevel] = useState<Level>(() => preferredLevel({
    sek1: records[keyFor('sek1')]?.[item.visited],
    kurs: records[keyFor('kurs')]?.[item.visited],
  }));
  return { level, setLevel, key: keyFor(level), keyFor };
}

export function useDraft<W extends { visited?: number; step: number }>(
  item: Entry, store: StoreApi<Drafts<W>>, empty: W,
) {
  const { level, setLevel, key, keyFor } = useLevel(item, store.getState().records);
  const record = useStore(store, s => s.records[key]);
  const saved = useStore(store, s => s.storageAvailable);
  const edit = (change: (work: W) => W) => store.getState().edit(key, change);
  function changeLevel(next: Level) {
    store.getState().edit(keyFor(next), s => s);
    setLevel(next);
  }
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key === key) store.getState().refresh(key);
    };
    store.getState().refresh(key);
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [store, key]);
  return { level, work: record ?? empty, started: !!record, saved, edit, changeLevel };
}
