import { describe, it, expect } from 'vitest';
import { createMapStyles, isOpenStreetMapStyle, FALLBACK_STYLE } from './mapStyle.js';

const MAP_STYLES = createMapStyles();

describe('Grundkarten ohne Konfiguration', () => {
  it('lädt die Standardkarte ohne CARTO-Schlüssel', () => {
    const source = MAP_STYLES[0].spec.sources.base as { tiles: string[]; attribution: string };
    expect(source.tiles).toEqual(['https://tile.openstreetmap.org/{z}/{x}/{y}.png']);
    expect(source.attribution).toContain('openstreetmap.org/copyright');
  });
  it('blendet die Grundkarte beim Hineinzoomen nicht aus', () => {
    for (const style of MAP_STYLES) {
      expect(style.spec.layers[0]).not.toHaveProperty('maxzoom');
      expect(style.spec.sources.base).toHaveProperty('maxzoom');
    }
  });
});

describe('optionaler Kartenanbieter', () => {
  it('verwendet CARTO nur mit konfiguriertem, URL-kodiertem Schlüssel', () => {
    const styles = createMapStyles(' test/? ');
    for (const style of styles.slice(0, 2)) {
      const source = style.spec.sources.base as { tiles: string[]; attribution: string };
      expect(source.tiles[0]).toContain('?key=test%2F%3F');
      expect(source.attribution).toContain('CARTO');
      expect(isOpenStreetMapStyle(style.spec)).toBe(false);
    }
    expect(isOpenStreetMapStyle(createMapStyles('   ')[0].spec)).toBe(true);
    expect(isOpenStreetMapStyle(FALLBACK_STYLE)).toBe(true);
  });
});
