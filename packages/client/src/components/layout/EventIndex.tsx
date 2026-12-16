import { useStore } from 'zustand';
import { isStaticDemo } from '../../config.js';
import { taskProgressStore } from '../../store/taskProgress.js';
import { eventNoteKey } from '../detail/LocalEventNote.js';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Event } from '@chronotop/shared';
import { useLocalized } from '../../i18n/useLocalized.js';
import { eventMatchesSearch } from '../../lib/timelineUtils.js';
import { AtlasIcon } from './AtlasIcon.js';

interface EventIndexProps {
  events: Event[];
  selected: string | null;
  onSelect: (id: string) => void;
  onReset?: () => void;
  onShowAll?: () => void;
}

export function EventIndex({ events, selected, onSelect, onReset, onShowAll }: EventIndexProps) {
  const records = useStore(taskProgressStore, state => state.records);
  const loc = useLocalized();
  const { i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const results = events.filter(event => eventMatchesSearch(event, query.trim(), i18n.language));

  return (
    <div className="ct-index">
      <div className="ct-index-query">
        {!onShowAll && <label>
          <AtlasIcon name="search" size={18}/>
          <input type="search" value={query} onChange={e => setQuery(e.target.value)}
            aria-label="Ereignisse suchen" placeholder="Ereignisse suchen…"/>
        </label>}
        <div>
          <p aria-live="polite">{results.length} {results.length === 1 ? 'Ereignis' : 'Ereignisse'}</p>
          {onShowAll && <button type="button" onClick={onShowAll}>Alle anzeigen</button>}
          {onReset && <button type="button" onClick={onReset}>Filter zurücksetzen</button>}
        </div>
      </div>
      {results.length ? (
        <ol>
          {results.map(event => (
            <li key={event.id}>
              <button type="button" aria-current={event.id === selected ? 'true' : undefined}
                onClick={() => onSelect(event.id)}>
                <span>
                  {event.timeObject && <small>{loc(event.timeObject.label)}</small>}
                  <strong>{loc(event.title)}</strong>
                  {event.place && <span><AtlasIcon name="pin" size={14}/>{loc(event.place.name)}</span>}
                  {isStaticDemo && records[eventNoteKey(event.moduleId, event.id)]?.draft.trim() &&
                    <span className="ct-noted"><AtlasIcon name="edit" size={14}/>Meine Notiz</span>}
                </span>
                <AtlasIcon name="next" size={18}/>
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <div className="ct-empty">
          <p>Kein passendes Ereignis gefunden.</p>
          {query && <button type="button" onClick={() => setQuery('')}>Suche löschen</button>}
        </div>
      )}
    </div>
  );
}
