import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { isEventInTimeRange } from './timelineUtils.js';
const data=JSON.parse(readFileSync(new URL('../../public/demo/demo-data.json',import.meta.url),'utf8'));
const eb=data.moduleData['00000000-0000-0000-0000-000000000005'];
const es=data.moduleData['00000000-0000-0000-0000-000000000003'];
describe('Fachlich korrigierte Daten im ausgelieferten Modul',()=>{
 it('datiert die heutige Burggarten-Koordinate nicht ins Mittelalter zurück',()=>{
   const point=eb.places.find((p:any)=>p.id==='eb-p03');expect(point.validFrom??null).toBe(null);expect(point.certainty).toBe('contested');
 });
 it('zeigt Luftschutz 1943 und nicht im Wohnungsbau-Zeitfenster',()=>{
   const air=eb.events.find((e:any)=>e.id==='eb-e17'); expect(air).toBeDefined();
   expect(isEventInTimeRange(air,'1943','1943')).toBe(true); expect(isEventInTimeRange(air,'1900','1931')).toBe(false);
   expect(eb.events.find((e:any)=>e.id==='eb-e09').placeId).toBe('eb-p05');
 });
 it('führt den Prozess 1933 auch außerhalb des 30. Januar auf',()=>{
   expect(isEventInTimeRange(es.events.find((e:any)=>e.id==='es-e01'),'1933-03','1933-03')).toBe(true);
 });
 it('ordnet Krankenmorden keine pauschalen Unternehmensakteure zu',()=>{
   expect(es.events.find((e:any)=>e.id==='es-e08').actors.map((a:any)=>a.actor.id)).not.toContain('es-a10');
 });
});
