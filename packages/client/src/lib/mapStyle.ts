import type { StyleSpecification } from 'maplibre-gl';

export interface MapStyleOption {
  id: 'parchment' | 'modern' | 'topo' | 'historic';
  label: string;
  description: string;
  spec: StyleSpecification;
}

const osmAttribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const osmTiles = ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'];

export function createMapStyles(cartoKey?: string): MapStyleOption[] {
  const key = cartoKey?.trim();
  const cartoTiles = (style: string) => [`https://basemaps.cartocdn.com/${style}/{z}/{x}/{y}@2x.png?key=${encodeURIComponent(key!)}`];
  const attribution = key ? osmAttribution + ' &copy; <a href="https://carto.com/attributions">CARTO</a>' : osmAttribution;
  const raster = (tiles: string[], attribution: string, maxzoom: number, parchment = false): StyleSpecification => ({
    version: 8,
    sources: { base: { type: 'raster', tiles, tileSize: 256, attribution, maxzoom } },
    // maxzoom gehört an die Quelle: höhere Zoomstufen skalieren die letzte Kachel weiter.
    layers: [{ id: 'base-tiles', type: 'raster', source: 'base', ...(parchment ? {
      paint: { 'raster-saturation': -0.4, 'raster-contrast': 0.05, 'raster-brightness-min': 0.05, 'raster-brightness-max': 0.95 },
    } : {}) }],
  });
  return [
    { id: 'parchment', label: 'Pergament', description: 'Warm getönter Geschichtsstil',
      spec: raster(key ? cartoTiles('light_all') : osmTiles, attribution, 19, true) },
    { id: 'modern', label: 'Modern', description: 'Klare moderne Karte',
      spec: raster(key ? cartoTiles('rastertiles/voyager') : osmTiles, attribution, 19) },
    { id: 'topo', label: 'Topografisch', description: 'Mit Höhenlinien und Relief',
      spec: raster(['https://a.tile.opentopomap.org/{z}/{x}/{y}.png'], osmAttribution + ' &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)', 17) },
  ];
}

export const MAP_STYLES = createMapStyles(import.meta.env.VITE_CARTO_BASEMAP_API_KEY);
export const FALLBACK_STYLE = createMapStyles()[0].spec;

export function isOpenStreetMapStyle(style: StyleSpecification): boolean {
  const source = style.sources.base;
  return source?.type === 'raster' && source.tiles?.[0] === osmTiles[0];
}

/** Historische Karten müssen XYZ-Kacheln liefern. */
export function buildHistoricStyle(tileUrl: string, label: string): MapStyleOption {
  return { id: 'historic', label: 'Hist. Karte', description: label, spec: {
    version: 8,
    sources: { historic: { type: 'raster', tiles: [tileUrl], tileSize: 256, attribution: label, maxzoom: 19 } },
    layers: [{ id: 'historic-tiles', type: 'raster', source: 'historic' }],
  } };
}

export const DEFAULT_STYLE_ID: MapStyleOption['id'] = 'parchment';
export const DEFAULT_CENTER: [number, number] = [10.0, 50.0];
export const DEFAULT_ZOOM = 4;
export const mapStyle = MAP_STYLES[0].spec;
