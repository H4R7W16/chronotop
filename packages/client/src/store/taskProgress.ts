import { createStore } from 'zustand/vanilla';

export interface SavedTaskAnswer { id: string; taskId: string; value: string; submittedAt: string }
export interface TaskProgress { draft: string; submitted?: SavedTaskAnswer }
type StorageAccess = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem'>;
const PREFIX = 'chronotop.task.v1:';

export function taskProgressKey(mode: 'demo' | 'server', userId: string | undefined, moduleId: string, taskId: string): string {
  return PREFIX + JSON.stringify([mode, mode === 'demo' ? 'local' : userId ?? 'anonymous', moduleId, taskId]);
}
interface ProgressState {
  records: Record<string, TaskProgress>;
  storageAvailable: boolean;
  setDraft: (key: string, draft: string) => void;
  submitDemo: (key: string, answer: SavedTaskAnswer) => void;
  retractDemo: (key: string) => void;
}

/** Ein Schlüssel je Aufgabe: andere Module, Benutzer und Aufgaben werden nicht überschrieben. */
export function createTaskProgressStore(getStorage: () => StorageAccess) {
  const records: Record<string, TaskProgress> = {};
  let storageAvailable = true;
  try {
    const storage = getStorage();
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      try {
        const value = JSON.parse(storage.getItem(key) ?? 'null');
        if (!value || typeof value.draft !== 'string') throw new Error('Ungültiger Entwurf');
        const answer = value.submitted;
        if (answer && !['id', 'taskId', 'value', 'submittedAt'].every(k => typeof answer[k] === 'string')) throw new Error('Ungültige Antwort');
        records[key] = { draft: value.draft, ...(answer ? { submitted: answer } : {}) };
      } catch {
        // Defekte Einträge nicht löschen; intakte Antworten trotzdem wiederherstellen.
        storageAvailable = false;
      }
    }
  } catch { storageAvailable = false; }

  return createStore<ProgressState>((set, get) => {
    const write = (key: string, value: TaskProgress) => {
      let saved = true;
      try { getStorage().setItem(key, JSON.stringify(value)); }
      catch { saved = false; }
      // Auch bei gesperrtem/vollen Speicher bleibt die Eingabe während der Sitzung erhalten.
      set(s => ({ records: { ...s.records, [key]: value }, storageAvailable: s.storageAvailable && saved }));
    };
    return {
      records, storageAvailable,
      setDraft: (key, draft) => write(key, { ...get().records[key], draft }),
      submitDemo: (key, answer) => write(key, { draft: get().records[key]?.draft ?? answer.value, submitted: answer }),
      retractDemo: key => write(key, { draft: get().records[key]?.draft ?? '' }),
    };
  });
}

export const taskProgressStore = createTaskProgressStore(() => window.localStorage);
