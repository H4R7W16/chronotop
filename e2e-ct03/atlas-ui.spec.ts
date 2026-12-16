import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const eb = '#/learn/00000000-0000-0000-0000-000000000005';
const nf = '#/learn/00000000-0000-0000-0000-000000000004';
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const tools = (p: Page) => p.getByRole('navigation', { name: 'Kartenwerkzeuge' });
const panel = (p: Page) => p.locator('[data-chronotop-context-sheet]');
const map = (p: Page) => p.locator('.maplibregl-map');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.use({hasTouch: true});

test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => {
    const url = route.request().url();
    return url.includes('tile.') || url.includes('basemaps.')
      ? route.fulfill({ status: 200, contentType: 'image/png', body: pixel }) : route.abort();
  });
});

async function separateRegions(p: Page) {
  await expect(map(p)).toBeVisible();
  await expect.poll(() => p.evaluate(() => {
    const regions = ['.maplibregl-map', '[data-chronotop-timeline-dock]', '[data-chronotop-context-sheet]', '[data-chronotop-filter-sheet]']
      .map(sel => document.querySelector(sel)?.getBoundingClientRect()).filter((r): r is DOMRect => !!r && r.width > 0);
    return regions.every((r,i) => r.height > 55 && r.width > 180 && r.top >= -1 && r.bottom <= window.innerHeight + 1
      && regions.slice(i+1).every(t => r.right <= t.x+1 || t.right <= r.x+1 || r.bottom <= t.y+1 || t.bottom <= r.y+1));
  })).toBe(true);
  await expect(p.locator('.maplibregl-ctrl-attrib-inner a').first()).toBeVisible();
}

test('Startseite bietet Karten und beide Fälle direkt, Rückwege bleiben verständlich', async ({page}) => {
  await page.setViewportSize({width:768,height:1024});
  await page.goto('#/');
  await expect(page.getByRole('heading', { name: 'Untersuchungen', exact: true })).toBeVisible();
  await expect(page.getByRole('button', {name:/Karte erkunden/})).toHaveCount(3);
  for (const [title, query, launch] of [
    ['Eine Eisenbahn, zwei Geschichten', 'eisenbahn','Eisenbahn untersuchen'],
    ['Burg oder Burggarten?', 'burg','Burg-Pilot öffnen'],
  ]) {
    await page.getByRole('link',{name:new RegExp(title.slice(0,12))}).click();
    await expect(page).toHaveURL(new RegExp('fall='+query));
    const active = page.getByRole('dialog',{name:title,exact:true});
    await expect(active).toBeVisible();
    await active.getByText('Zur Hauptkarte',{exact:true}).click();
    await expect(active).toHaveCount(0);
    await expect(page).not.toHaveURL(/fall=/);
    await separateRegions(page);
    await button(page,launch).click();
    await expect(active).toBeVisible();
    await active.getByText('Zur Hauptkarte',{exact:true}).click();
    await page.getByRole('link',{name:'Alle Module',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Untersuchungen',exact:true})).toBeVisible();
  }
});

test('Aufgaben direkt öffnen, Entwurf beim Wechsel in die Ereignisliste behalten', async ({page}) => {
  await page.goto(eb);
  await tools(page).getByRole('button',{name:/Aufgaben/}).click();
  const answer=page.getByRole('textbox',{name:'Antwortentwurf'}).first();
  await answer.fill('Gedanke zum Ort');
  await separateRegions(page);
  await tools(page).getByRole('button',{name:/Ereignisse/}).click();
  const search = page.getByRole('searchbox',{name:'Ereignisse suchen'});
  await search.fill('Filsbahn');
  await panel(page).getByRole('button',{name:/Die Filsbahn in Ebersbach/}).click();
  await expect(page).toHaveURL(/event=eb-e07/);
  const tabs=panel(page).getByRole('navigation',{name:'Kontextbereich'});
  await expect(panel(page).getByRole('button',{name:/^Quellen/})).toHaveCount(1);
  await expect(panel(page).getByRole('heading',{name:/Die Filsbahn in Ebersbach/})).toHaveCount(1);
  await tabs.getByRole('button',{name:'Quellen',exact:true}).click();
  await expect(tabs.getByRole('button',{name:'Quellen',exact:true})).toHaveAttribute('aria-pressed','true');
  await tabs.getByRole('button',{name:/Aufgaben/}).click();
  await expect(answer).toHaveValue('Gedanke zum Ort');
  await tools(page).getByRole('button',{name:/Filter/}).click();
  await expect(page.locator('[data-chronotop-filter-sheet]')).toBeVisible();
  await separateRegions(page);
  await page.keyboard.press('Escape');
  await expect(answer).toHaveValue('Gedanke zum Ort');
});

test('die kompakte Zeitleiste ist lesbar und die Navigation respektiert aktive Filter', async ({page}) => {
  await page.goto(nf);
  const dock=page.getByRole('region',{name:'Zeitleiste',exact:true});
  await expect(dock).toContainText('1845');
  await expect(dock).toContainText('1914');
  const next=button(page,'Nächstes Ereignis');
  const prev=button(page,'Vorheriges Ereignis');
  await next.click();
  const first=await panel(page).locator('h2').first().textContent();
  await next.click();
  await expect(panel(page).locator('h2').first()).not.toHaveText(first!);
  await prev.click();
  await expect(panel(page).locator('h2').first()).toHaveText(first!);
  await tools(page).getByRole('button',{name:/Filter/}).click();
  await page.getByPlaceholder('Im Modul suchen…').fill('zzzz-kein-treffer');
  await expect(next).toBeDisabled();
  await expect(prev).toBeDisabled();
  await button(page,'Filter zurücksetzen').click();
  await button(page,'Einklappen').click();
  await expect(next).toBeEnabled();
  const resize=dock.getByRole('slider',{name:'Höhe der Zeitleiste'});
  await resize.focus();
  await page.keyboard.press('ArrowUp');
  await expect(resize).toHaveAttribute('aria-valuenow',/^[1-9]\d{2}$/);
  await page.keyboard.press('End');
  await expect(button(page,'Groß')).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('Home');
  await expect(button(page,'Mini')).toHaveAttribute('aria-pressed','true');
});

test('Karte, Maßstab, Zeitleiste und Lesebereich bleiben bei Drehung getrennt', async ({page}) => {
  await page.goto(eb+'?event=eb-e07');
  await expect(panel(page)).toBeVisible();
  for(const [width,height] of [[1366,900],[1180,820],[1024,768],[768,1024],[390,844],[320,680],[667,375]]) {
    await page.setViewportSize({width,height});
    await separateRegions(page);
    await expect.poll(()=>page.evaluate(()=>Array.from(document.querySelectorAll('body, [data-chronotop-context-sheet], nav, .ct-shell, .ct-atlas-tools'))
      .every(el=>el.scrollWidth <= el.clientWidth+1))).toBe(true);
    await button(page,'Groß').click();
    await separateRegions(page);
    await button(page,'Mini').click();
  }
  await page.setViewportSize({width:1024,height:768});
  await button(page,'Vollbild').click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Zeitleiste',exact:true})).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeVisible();
  await separateRegions(page);
});

test('ein Tipp auf überlagerte Orte bietet die Treffer einzeln an', async ({page}) => {
  await page.setViewportSize({width: 1180, height: 820});
  await page.goto(eb);
  await expect(map(page)).toBeVisible();
  await expect.poll(() => page.evaluate(() => {
    const m = (window as any).__chronotopMap;
    return m?.loaded() && m.getZoom() > 10;
  })).toBe(true);
  const point = await page.evaluate(() => {
    const {x,y} = (window as any).__chronotopMap.project([9.524, 48.715]);
    return { x, y };
  });
  await map(page).tap({ position: point });
  await expect(panel(page).getByRole('heading', { name: 'Ereignisse an dieser Stelle' })).toBeVisible();
  const options = panel(page).getByRole('listitem');
  const count = await options.count();
  expect(count).toBeGreaterThan(1);
  expect(count).toBeLessThan(17);
  await expect(page).not.toHaveURL(/event=/);
  await options.filter({hasText:'Mittelalterliche Anfänge'}).getByRole('button').tap();
  await expect(panel(page).locator('h2')).toContainText('Mittelalterliche Anfänge');
  await expect(page).toHaveURL(/event=eb-e02/);
});

test('die Filsbahn füllt den Kartenplatz, beim Drehen bleibt die Strecke sichtbar', async ({page}) => {
  await page.setViewportSize({width:1180,height:820});
  await page.goto(eb);
  await tools(page).getByRole('button',{name:/Ereignisse/}).click();
  await panel(page).getByRole('button',{name:/Die Filsbahn in Ebersbach/}).click();
  await expect(panel(page).locator('h2')).toContainText('Filsbahn');
  for (const [width,height] of [[1180,820],[768,1024],[390,844],[1024,768]]) {
    await page.setViewportSize({width,height});
    await expect.poll(() => page.evaluate(() => {
      const m = (window as any).__chronotopMap;
      if (!m?.loaded() || m.isMoving()) return false;
      const w = m.getContainer().clientWidth;
      const a = m.project([9.466547,48.707965]), b = m.project([9.569375,48.713899]);
      return a.x >= 1 && b.x <= w - 1 && b.x - a.x > w / 2;
    })).toBe(true);
    await expect(page.getByTitle('Ausgewähltes Ereignis im Kartenausschnitt zeigen')).toHaveCount(0);
  }
});

test('Jahreszahlen an Phasengrenzen bleiben in der großen Zeitleiste getrennt', async ({page}) => {
  await page.goto(eb);
  await button(page,'Groß').click();
  for (const width of [1180,768,390,320]) {
    await page.setViewportSize({width,height:820});
    await expect.poll(() => page.locator('.ct-time-full svg text').evaluateAll(nodes => {
      const rects = nodes.filter(el=>/^\d{4}$/.test(el.textContent ?? '')).map(el=>el.getBoundingClientRect())
        .filter(rect=>rect.width > 0).sort((a,b)=>a.x-b.x);
      return rects.length >= 3 && rects.every((r,i) => !i || r.left > rects[i-1].right + 2);
    })).toBe(true);
  }
});

test('Zeitfilter nennen die Epochen des Moduls und greifen nicht in die nächste Karte ein', async ({page}) => {
  await page.goto(nf);
  await button(page, 'Filter').tap();
  const filters = page.locator('[data-chronotop-filter-sheet]');
  await expect(filters).not.toContainText('bis 1800');
  await filters.getByRole('button',{name:/Industrieorte/}).tap();
  await expect(page).toHaveURL(/from=1860.*to=1888/);
  await filters.getByRole('searchbox').fill('Suchbegriff ohne Treffer');
  await page.getByRole('link',{name:'Alle Module',exact:true}).click();
  await page.getByRole('button',{name:/Karte erkunden.*Esslingen/}).tap();
  await expect(tools(page).getByRole('button',{name:/Ereignisse/})).toContainText('14');
  await button(page, 'Filter').tap();
  await expect(filters.getByRole('searchbox')).toHaveValue('');
  await expect(filters).not.toContainText('Industrieorte');
  await filters.getByRole('button',{name:/Ausgrenzung/}).tap();
  await expect(page).toHaveURL(/from=1935.*to=1938/);
  await button(page, 'Filter zurücksetzen').tap();
  await expect(page).not.toHaveURL(/from=|to=/);
});

test('von einem Punkt zur Strecke und zur großen Zeitleiste wechseln', async ({page}) => {
  await page.setViewportSize({width:1180,height:820});
  await page.goto(eb+'?event=eb-e02');
  await expect(panel(page).locator('h2')).toContainText('Mittelalterliche Anfänge');
  await expect.poll(()=>page.evaluate(()=> {
    const m=(window as any).__chronotopMap;
    return m?.loaded() && !m.isMoving() && m.getZoom() >= 13 && m.getPadding().left === 0;
  })).toBe(true);
  await tools(page).getByRole('button',{name:/Ereignisse/}).tap();
  await panel(page).getByRole('button',{name:/Die Filsbahn in Ebersbach/}).tap();
  await expect(page).toHaveURL(/event=eb-e07/);
  await button(page,'Groß').tap();
  await expect.poll(()=>page.evaluate(()=> {
    const m=(window as any).__chronotopMap;
    return m?.loaded() && !m.isMoving() && m.getContainer().clientHeight < 420 && m.getZoom() >= 11.6;
  })).toBe(true);
});

test('eine persönliche Notiz bleibt am Ereignis und taucht in der Liste wieder auf', async ({page}) => {
  await page.goto(eb+'?event=eb-e07');
  await button(page, 'Notizen').tap();
  const note = page.getByRole('textbox',{name:'Meine Notiz'});
  await expect(panel(page).getByRole('button',{name:'+ neu'})).toHaveCount(0);
  await note.fill('Der Bahnhof verschob den Weg zur Arbeit.');
  await button(page, 'Vorheriges Ereignis').tap();
  await button(page, 'Notizen').tap();
  await expect(note).toBeEmpty();
  await tools(page).getByRole('button',{name:/Ereignisse/}).tap();
  const row = panel(page).getByRole('button',{name:/Die Filsbahn in Ebersbach/});
  await expect(row).toContainText('Meine Notiz');
  await row.tap();
  await expect(page).toHaveURL(/event=eb-e07/);
  await page.reload();
  await button(page, 'Notizen').tap();
  await expect(note).toHaveValue('Der Bahnhof verschob den Weg zur Arbeit.');
  const download = page.waitForEvent('download');
  await button(page, 'Notiz speichern').tap();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/eb-e07.*\.txt$/);
  const saved = await readFile((await file.path())!, 'utf8');
  expect(saved).toContain('Die Filsbahn in Ebersbach');
  expect(saved).toContain('Der Bahnhof verschob den Weg zur Arbeit.');
});

test('bei blockiertem Speicher bleibt die Notiz bis zum Schließen lesbar', async ({page}) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key.startsWith('chronotop.task.v1:')) throw new DOMException('full', 'QuotaExceededError');
      return set.call(this, key, value);
    };
  });
  await page.goto(eb+'?event=eb-e02');
  await button(page,'Notizen').tap();
  const note = page.getByRole('textbox',{name:'Meine Notiz'});
  await note.fill('Nur vorübergehend verfügbar');
  await expect(panel(page).getByRole('alert')).toContainText('Speicher');
  await button(page,'Quellen').tap();
  await button(page,'Notizen').tap();
  await expect(note).toHaveValue('Nur vorübergehend verfügbar');
});

test('Übersicht und Auswahl wechseln den Ausschnitt, der Lesebereich bleibt erhalten', async ({page}) => {
  await page.setViewportSize({width:1024,height:768});
  await page.goto(eb+'?event=eb-e02');
  const zoom=()=>page.evaluate(()=>{const m=(window as any).__chronotopMap;return m?.loaded() && !m.isMoving() ? m.getZoom() : -1;});
  await expect.poll(zoom).toBeGreaterThan(13);
  await expect(page.locator('.ct-map-number')).toHaveText('2');
  await button(page, 'Kartenübersicht').tap();
  await expect.poll(zoom).toBeGreaterThan(0);
  await expect.poll(zoom).toBeLessThan(13);
  await expect(panel(page).locator('h2')).toContainText('Mittelalterliche Anfänge');
  await button(page,'Zur Auswahl').tap();
  await expect.poll(zoom).toBeGreaterThan(13);
  await button(page,'Schließen').tap();
  await button(page,'Kartenübersicht').tap();
  await expect.poll(zoom).toBeGreaterThan(0);
  await expect.poll(zoom).toBeLessThan(13);
  await expect(panel(page)).toHaveCount(0);
});

test('Kartenebenen und Zeitfilter blenden dieselben Orte und Verbindungen aus', async ({page}) => {
  await page.goto(eb);
  await button(page,'Filter').tap();
  const filters=page.locator('[data-chronotop-filter-sheet]');
  const points=filters.getByRole('checkbox',{name:/Punkte/});
  await expect(points).toHaveAccessibleName(/Punkte\s*[1-9]/);
  const numberOfFeatures=(id:string)=>page.evaluate(id=>{
    const m=(window as any).__chronotopMap;
    if (!m?.loaded() || !m.getLayer(id)) return -1;
    return m.queryRenderedFeatures({layers:[id]}).length;
  },id);
  await expect.poll(()=>numberOfFeatures('event-shapes-point')).toBeGreaterThan(0);
  await points.uncheck();
  await expect.poll(()=>numberOfFeatures('event-shapes-point')).toBe(0);
  await points.check();
  await expect.poll(()=>numberOfFeatures('event-shapes-point')).toBeGreaterThan(0);
  await expect.poll(()=>numberOfFeatures('movement-node')).toBeGreaterThan(0);
  await filters.getByRole('button',{name:/Nachkrieg/}).tap();
  await expect.poll(()=>numberOfFeatures('movement-node')).toBe(0);
  await button(page,'Filter zurücksetzen').tap();
  await expect.poll(()=>numberOfFeatures('movement-node')).toBeGreaterThan(0);
});

for (const [label, target] of [['Startseite', '#/'], ['Direktlink', eb+'?event=eb-e07']]) {
  test(label + ' lädt nach einer unterbrochenen Datenanfrage erneut', async ({page}) => {
    let blocked = true;
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/demo/demo-data.json', route => blocked ? route.abort('failed') : route.continue());
    await page.goto(target);
    await expect(page.getByRole('alert')).toContainText('geladen');
    blocked = false;
    await button(page, 'Erneut versuchen').tap();
    if (target === '#/') {
      await expect(page.getByRole('button',{name:/Karte erkunden/})).toHaveCount(3);
    } else {
      await expect(panel(page).locator('h2')).toContainText('Filsbahn');
      await expect(page).toHaveURL(/event=eb-e07/);
    }
    expect(errors).toEqual([]);
  });
}

test('Modulinfos und die weiteren Werkzeuge bleiben am Tablet erreichbar', async ({page}) => {
  await page.setViewportSize({width:768,height:1024});
  await page.goto('#/');
  const card = page.locator('.ct-postcard').first();
  await card.locator('summary').tap();
  await expect(card.locator('details > div')).toBeVisible();
  await card.locator('summary').tap();
  const title = await card.locator('h2').boundingBox();
  await page.touchscreen.tap(title!.x + 25, title!.y + 10);
  await expect(page).toHaveURL(/\/learn\/.*005/);
  const trigger=button(page, 'Weitere Werkzeuge');
  await trigger.tap();
  await expect(page.locator('.ct-popover a')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded','false');
});

test('Karte neu laden erneuert nur die Kartenfläche, die Notiz und die Ansicht bleiben erhalten', async ({page}) => {
  await page.setViewportSize({width:1024,height:768});
  await page.goto(eb+'?event=eb-e02');
  await button(page, 'Notizen').tap();
  const note=page.getByRole('textbox',{name:'Meine Notiz'});
  await note.fill('Kirche mit der Quelle vergleichen.');
  await button(page,'Groß').tap();
  const old=await page.locator('.maplibregl-canvas').elementHandle();
  await button(page,'Weitere Werkzeuge').tap();
  await button(page,'Karte neu laden').tap();
  await expect.poll(()=>old!.evaluate(element=>element.isConnected)).toBe(false);
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  await expect(page.locator('.ct-map-number')).toHaveText('2');
  await expect(note).toHaveValue('Kirche mit der Quelle vergleichen.');
  await expect(button(page,'Groß')).toHaveAttribute('aria-pressed','true');
  await expect(page).toHaveURL(/event=eb-e02/);
});
