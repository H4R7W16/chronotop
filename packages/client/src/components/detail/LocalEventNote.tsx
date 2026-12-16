import { useStore } from 'zustand';
import { useChronotopStore } from '../../store/useChronotopStore.js';
import { taskProgressKey, taskProgressStore } from '../../store/taskProgress.js';
import { AtlasIcon } from '../layout/AtlasIcon.js';

export function eventNoteKey(moduleId: string, eventId: string) {
  return taskProgressKey('demo', undefined, moduleId, 'note:' + eventId);
}

export function LocalEventNote({ eventId, title }: { eventId: string; title: string }) {
  const moduleId = useChronotopStore(s => s.currentModuleId);
  const key = eventNoteKey(moduleId ?? '', eventId);
  const note = useStore(taskProgressStore, state => state.records[key]?.draft ?? '');
  const storageAvailable = useStore(taskProgressStore, state => state.storageAvailable);
  if (!moduleId) return null;

  function download() {
    const file = new Blob([title + '\n\n' + note + '\n'], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'Chronotop-Notiz-' + eventId + '.txt';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }

  return (
    <section className="ct-note">
      <label>
        Meine Notiz
        <textarea value={note} rows={5} placeholder="Was zeigen Ort, Zeit und Quelle? Was bleibt offen?"
          onChange={event => taskProgressStore.getState().setDraft(key, event.target.value)}/>
      </label>
      {storageAvailable
        ? <p>Wird nur hier im Browser gespeichert. Wer dieses Gerät mit demselben Browser nutzt, kann die Notiz lesen.</p>
        : <p role="alert">Speicher nicht verfügbar. Sichere die Notiz vor dem Schließen als Textdatei.</p>}
      <button type="button" disabled={!note.trim()} onClick={download} title="Als Textdatei herunterladen">
        <AtlasIcon name="share" size={17}/> Notiz speichern
      </button>
    </section>
  );
}
