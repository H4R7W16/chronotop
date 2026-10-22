import { describe, it, expect } from 'vitest';
import type { Event } from '@chronotop/shared';
import { isEventInTimeRange, isPlaceValidInRange, sortEventsByDate, dateToYear, formatYear } from './timelineUtils.js';

const instant = (date: string) => ({ id: date, timeObject: { type: 'instant', date } } as Event);
describe('inklusive Kalendergrenzen', () => {
  it('schließt den 3. Mai bei bis 1945 ein', () => {
    expect(isEventInTimeRange(instant('1945-05-03'), undefined, '1945')).toBe(true);
    expect(isEventInTimeRange(instant('1946-01-01'), undefined, '1945')).toBe(false);
  });
  it('schließt den 10. November bei einer Ortsgültigkeit bis 1938 ein', () => {
    expect(isPlaceValidInRange('1900', '1938', '1938-11-10', '1938-11-10')).toBe(true);
    expect(isPlaceValidInRange('1900', '1938', '1939', undefined)).toBe(false);
  });
  it('behandelt Monats- und Jahresangaben als ganze Intervalle', () => {
    expect(isEventInTimeRange(instant('2000-02-29'), '2000-02', '2000-02')).toBe(true);
    expect(isEventInTimeRange(instant('2000-03-01'), undefined, '2000-02')).toBe(false);
    expect(isEventInTimeRange(instant('1945'), '1945-12-31', '1945-12-31')).toBe(true);
  });
  it('vergleicht unterschiedlich lange und vorchristliche Jahreszahlen numerisch', () => {
    expect(isEventInTimeRange(instant('962'), '0900', '1000')).toBe(true);
    expect(isEventInTimeRange(instant('-0044-03-15'), '-0100', '-0001')).toBe(true);
    expect(sortEventsByDate(['1000', '-0044', '962', '-0100'].map(instant)).map(e => e.id))
      .toEqual(['-0100', '-0044', '962', '1000']);
  });
  it('lässt offene Zeiträume und undatierte Ereignisse zu', () => {
    const open = { timeObject: { type: 'span', startDate: '1900' } } as Event;
    expect(isEventInTimeRange(open, '2000', undefined)).toBe(true);
    expect(isEventInTimeRange({} as Event, '2000', '2001')).toBe(true);
  });
  it('positioniert Monatsanfänge nach den tatsächlichen Monatstagen', () => {
    expect(dateToYear('2000-03-01')).toBeCloseTo(2000 + 60 / 366, 8);
    expect(dateToYear('1900-03-01')).toBeCloseTo(1900 + 59 / 365, 8);
  });
});

describe('Kalenderjahre in der Anzeige', () => {
  it('rundet späte Monate nicht ins nächste Jahr', () => {
    expect(formatYear(dateToYear('1938-11-10'))).toBe('1938');
    expect(formatYear(dateToYear('-0044-12-31'))).toBe('44 v. Chr.');
  });
});
