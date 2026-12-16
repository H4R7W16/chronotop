import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const files = (path: string) => readFileSync(new URL('../../public/' + path, import.meta.url));
const raw = files('demo/demo-data.json').toString('utf8');
const modules = Object.values(JSON.parse(raw).moduleData) as {events: {id:string;title:string;description:string}[]}[];
describe('Quellen und Anschluss an die bestehenden Module', () => {
  for (const id of ['nf-e02', 'eb-e07', 'eb-e08']) {
    it('öffnet die Deutung beim Einstieg ' + id, () => {
      const row = modules.flatMap(m => m.events).find(e => e.id === id)!;
      expect(row.description.trim()).toMatch(/\?$/);
      expect(row.title).not.toMatch(/erzeugt Industrie|schneidet und verbindet|Industrie entsteht/);
      expect(raw).not.toContain('Eisenbahn erzeugt Industrie');
      expect(raw.split(row.title).length).toBeGreaterThanOrEqual(3);
    });
  }
  it('liefert beide Kartengrundlagen, Bahnebenen und drei Originale lokal aus', () => {
    for (const city of ['es','eb']) {
      for (const layer of ['plan','river','track']) {
        const svg = files('rail/' + city + '-' + layer + '.svg').toString('utf8');
        expect(svg).toContain('viewBox="0 0 1000 520"');
        expect(svg).toContain('OpenStreetMap');
        expect(svg).toContain('<path');
        expect(svg).not.toMatch(/<script|<image|href=|NaN/);
      }
    }
    for (const file of ['rail/esslingen-114.png','burg/moser-179.png','rail/maschinenfabrik-esslingen.jpg']) {
      expect(files(file).length).toBeGreaterThan(150000);
    }
  });
});
