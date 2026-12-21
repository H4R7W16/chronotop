import { createStore } from 'zustand/vanilla';

export type StorageAccess = Pick<Storage, 'getItem' | 'setItem' | 'length' | 'key'>;
export interface Drafts<W> {
  records: Record<string, W>;
  storageAvailable: boolean;
  edit: (key: string, change: (previous: W) => W) => void;
  refresh: (key: string) => void;
}

// Read the latest copy before applying just the requested change. Once writes fail,
// keep editing the in-memory copy so a stale tab cannot replace an unsaved draft.
export function createDraftStore<W extends { visited?: number }>(
  prefix: string, empty: () => W, read: (raw: string) => W, access: () => StorageAccess,
) {
  const records: Record<string, W> = {};
  let storageAvailable = true;
  try {
    const storage = access();
    for (let i=0; i<storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(prefix)) continue;
      const raw = storage.getItem(key);
      if (raw) {
        try { records[key] = read(raw); } catch { storageAvailable = false; }
      }
    }
  } catch { storageAvailable = false; }
  return createStore<Drafts<W>>((set, get) => ({
    records, storageAvailable,
    edit(key, change) {
      let previous = get().records[key] ?? empty();
      let available = get().storageAvailable;
      if (available) {
        try {
          const raw = access().getItem(key);
          if (raw) previous = read(raw);
        } catch { available = false; }
      }
      const visited = Math.max(Date.now(), previous.visited ?? 0, ...Object.values(get().records).map(v => v.visited ?? 0)) + 1;
      const updated = { ...change(previous), visited };
      if (available) {
        try { access().setItem(key, JSON.stringify(updated)); } catch { available = false; }
      }
      set(s => ({ records: { ...s.records, [key]: updated }, storageAvailable: available }));
    },
    refresh(key) {
      if (!key.startsWith(prefix) || !get().storageAvailable) return;
      try {
        const raw = access().getItem(key);
        if (raw) set(s => ({ records: { ...s.records, [key]: read(raw) } }));
      } catch { set({ storageAvailable: false }); }
    },
  }));
}
