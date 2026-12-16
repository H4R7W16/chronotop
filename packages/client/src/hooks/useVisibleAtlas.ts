import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { localized, type Place } from '@chronotop/shared';
import { useChronotopStore } from '../store/useChronotopStore.js';
import { isEventInTimeRange, sortEventsByDate, eventMatchesSearch, isPlaceValidInRange } from '../lib/timelineUtils.js';
import { eventMatchesTheme, movementMatchesTheme, placeMatchesTheme } from '../lib/themeFilters.js';

export function isPointPlace(place: Place) {
  return !place.geometry || place.geometry.type === 'Point';
}

// Count each place once, even when several events share it. A route linked to
// a filtered event must not keep selecting that hidden event on the map.
export function useVisibleAtlas() {
  const { i18n: { language } } = useTranslation();
  const events = useChronotopStore(s => s.events);
  const places = useChronotopStore(s => s.places);
  const movements = useChronotopStore(s => s.movements);
  const search = useChronotopStore(s => s.searchQuery).trim().toLowerCase();
  const time = useChronotopStore(s => s.timeFilter);
  const themes = useChronotopStore(s => s.themeFilter);

  return useMemo(() => {
    const visibleEvents = sortEventsByDate(events.filter(event =>
      isEventInTimeRange(event, time.from, time.to)
      && eventMatchesSearch(event, search, language)
      && eventMatchesTheme(event, themes, language)
    ));
    const byId = new Map(visibleEvents.map(event => [event.id, event]));
    const mappedEvents = visibleEvents.filter(event => event.place);
    const linked = new Set(mappedEvents.map(event => event.place!.id));
    const visiblePlaces = places.filter(place =>
      isPlaceValidInRange(place.validFrom, place.validTo, time.from, time.to)
      && (linked.has(place.id) || (
        placeMatchesSearch(place, search, language)
        && placeMatchesTheme(place, themes, language)
      ))
    );
    const standalone = visiblePlaces.filter(place => !linked.has(place.id));
    const visibleMovements = movements.filter(movement => {
      const event = movement.eventId ? byId.get(movement.eventId) : undefined;
      if (movement.eventId && !event) return false;
      if (!event && search && ![movement.name, movement.description].some(s => s?.toLowerCase().includes(search))) return false;
      return movementMatchesTheme(movement, themes, event, language);
    });

    return { visibleEvents, mappedEvents, visiblePlaces, standalone, visibleMovements };
  }, [events, places, movements, search, language, time.from, time.to, themes]);
}

function placeMatchesSearch(place: Place, query: string, lang: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [
    localized(place.name, lang),
    place.description ? localized(place.description, lang) : '',
    place.wikidataId ?? '',
  ].some(value => value.toLowerCase().includes(q));
}
