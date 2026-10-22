import { dateInterval, dateRangesOverlap } from './calendar.js';
import type { Event, LocalizedString } from '@chronotop/shared';

function localized(value: LocalizedString, lang: string, fallback = ''): string {
  if (typeof value === 'string') return value || fallback;
  const direct = value[lang];
  if (direct) return direct;
  const de = value['de'];
  if (de) return de;
  return Object.values(value).find(v => v) ?? fallback;
}

function l(v: LocalizedString | undefined, lang = 'de'): string {
  return v ? localized(v, lang) : '';
}

// Liefert ein sortierbares Datum aus einem Ereignis
export function getEventDate(event: Event): string | null {
  if (!event.timeObject) return null;
  if (event.timeObject.type === 'instant') return event.timeObject.date ?? null;
  return event.timeObject.startDate ?? null;
}

export function getEventEndDate(event: Event): string | null {
  if (!event.timeObject) return null;
  if (event.timeObject.type === 'span') return event.timeObject.endDate ?? null;
  return event.timeObject.date ?? null;
}

// Sortiert Ereignisse nach Datum
export function sortEventsByDate(events: Event[]): Event[] {
  return [...events].sort((a, b) => {
    const da = dateInterval(getEventDate(a))?.start ?? Infinity;
    const db = dateInterval(getEventDate(b))?.start ?? Infinity;
    return da === db ? 0 : da - db;
  });
}

// Konvertiert ein ISO-Datum (YYYY oder YYYY-MM-DD) in eine fraktionale Jahreszahl
export function dateToYear(dateStr: string): number {
  return dateInterval(dateStr)?.start ?? NaN;
}

// Filter: passt das Ereignis zur Volltextsuche?
// Sucht in Titel, Beschreibung, Ort, Quellen, Akteuren, Begriffen.
export function eventMatchesSearch(event: Event, query: string, lang = 'de'): boolean {
  if (!query.trim()) return true;
  const q = query.toLowerCase();
  const haystack = [
    l(event.title, lang),
    l(event.description, lang),
    l(event.place?.name, lang),
    l(event.place?.description, lang),
    l(event.timeObject?.label, lang),
    ...(event.sources?.map(s => l(s.title, lang)) ?? []),
    ...(event.sources?.map(s => l(s.description, lang)) ?? []),
    ...(event.actors?.map(a => l(a.actor.name, lang)) ?? []),
    ...(event.actors?.map(a => a.role ?? '') ?? []),
    ...(event.concepts?.map(c => l(c.label, lang)) ?? []),
    ...(event.concepts?.map(c => l(c.description, lang)) ?? []),
  ].join(' ').toLowerCase();
  return haystack.includes(q);
}

/**
 * Prüft, ob die Geometrie eines Place im aktuellen Zeitfenster sichtbar sein soll.
 *
 * Ein Place ohne `validFrom`/`validTo` gilt als immer-sichtbar (Standard für Punkte
 * ohne explizite Datierung wie „Berlin").
 *
 * Mit Gültigkeit: Place ist sichtbar, wenn sein Gültigkeits-Intervall
 * mit dem aktiven Filter-Intervall überlappt.
 *
 * Beispiele:
 * - Place "Reich 1933-1945", Filter Cursor 1989  → unsichtbar
 * - Place "Reich 1933-1945", Filter Cursor 1938  → sichtbar
 * - Place "Berliner Mauer 1961-1989", kein Filter → sichtbar (immer wenn kein Filter aktiv)
 * - Place ohne Datierung, Filter Cursor 1850     → sichtbar (immer)
 */
export function isPlaceValidInRange(
  validFrom: string | undefined | null,
  validTo: string | undefined | null,
  filterFrom: string | undefined,
  filterTo: string | undefined,
): boolean {
  return dateRangesOverlap(validFrom, validTo, filterFrom, filterTo);
}

// Filter: liegt das Ereignis im Zeitbereich?
export function isEventInTimeRange(event: Event, from?: string, to?: string): boolean {
  if (!from && !to) return true;
  const start = getEventDate(event);
  const end = getEventEndDate(event);
  if (!start) return true;

  return dateRangesOverlap(start, end, from, to);
}

// Berechnet sinnvolle Tick-Abstände für die Achse (in Jahren)
export function computeTickStep(rangeYears: number, targetTicks = 8): number {
  const niceSteps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
  const ideal = rangeYears / targetTicks;
  for (const s of niceSteps) {
    if (s >= ideal) return s;
  }
  return niceSteps[niceSteps.length - 1];
}

// Verteilt Events auf Lanes (Bahnen), damit überlappende Spans nebeneinander liegen
export interface LayoutedEvent {
  event: Event;
  startYear: number;
  endYear: number;
  lane: number;
}

export function layoutEvents(events: Event[]): LayoutedEvent[] {
  const sorted = sortEventsByDate(events);
  const lanes: number[] = []; // pro Lane: das Endjahr des letzten Events
  const result: LayoutedEvent[] = [];

  for (const event of sorted) {
    const startStr = getEventDate(event);
    if (!startStr) continue;
    const start = dateToYear(startStr);
    const endStr = getEventEndDate(event);
    const end = endStr ? dateToYear(endStr) : start;

    let lane = 0;
    while (lane < lanes.length && lanes[lane] >= start - 0.1) lane++;
    if (lane === lanes.length) lanes.push(end);
    else lanes[lane] = Math.max(end, lanes[lane]);

    result.push({ event, startYear: start, endYear: end, lane });
  }
  return result;
}

/** Ein Datum im November gehört noch zum selben Kalenderjahr. */
export function formatYear(year: number): string {
  const calendarYear = Math.floor(year);
  return calendarYear < 0 ? `${-calendarYear} v. Chr.` : String(calendarYear);
}
