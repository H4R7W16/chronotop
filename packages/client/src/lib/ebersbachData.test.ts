import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import type { Event, Place } from '@chronotop/shared';
import { getEventDate, getEventEndDate, isPlaceValidInRange } from './timelineUtils.js';
const data = JSON.parse(readFileSync(new URL('../../public/demo/demo-data.json', import.meta.url), 'utf8'));
const moduleData = data.moduleData['00000000-0000-0000-0000-000000000005'] as { events: Event[]; places: Place[] };
describe('Ebersbach: frühe Ortsreferenzen', () => {
  for (const id of ['eb-e01', 'eb-e03']) {
    it(`${id} verwendet einen ausdrücklich heutigen Bezugspunkt ohne vorgetäuschte historische Fläche`, () => {
      const event = moduleData.events.find(e => e.id === id)!;
      expect(event.place!.geometry?.type).toBe('Point');
      expect(String(event.place!.description)).toContain('heutige');
      expect(isPlaceValidInRange(event.place!.validFrom, event.place!.validTo, getEventDate(event) ?? undefined, getEventEndDate(event) ?? undefined)).toBe(true);
    });
  }
  it('behält die Datierung der rekonstruierten Kirchberg-Fläche bei', () => {
    expect(moduleData.places.find(p => p.id === 'eb-p38')).toMatchObject({ validFrom: '1400', geometry: { type: 'Polygon' } });
  });
});
