import { expect, test, type Page } from '@playwright/test';
import type { Map as Atlas } from 'maplibre-gl';

declare global {
  interface Window {
    __chronotopMap: Atlas;
    originalAtlas: Atlas;
    atlasSizes: number[][];
    lossDriver: WEBGL_lose_context;
  }
}

const event = '#/learn/00000000-0000-0000-0000-000000000005?event=eb-e07';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const landscape = { width: 1180, height: 820 };
const portrait = { width: 820, height: 1180 };

test.use({ viewport: landscape, hasTouch: true });

test.beforeEach(async ({ page }) => {
  // A known tile color lets the test inspect the composited page, even if
  // WebGL reports a healthy drawing buffer while the actual screen is blank.
  const tile = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#168bd7';
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL().split(',')[1];
  });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => {
    const url = route.request().url();
    return url.includes('tile.') || url.includes('basemaps.')
      ? route.fulfill({ contentType: 'image/png', body: Buffer.from(tile, 'base64') })
      : route.abort();
  });
  await page.goto(event);
  await expect(page.getByRole('heading', { name: /Die Filsbahn in Ebersbach/ })).toBeVisible();
  await expectPainted(page);
  await page.evaluate(() => {
    const map = window.originalAtlas = window.__chronotopMap;
    window.atlasSizes = [];
    map.on('resize', () => window.atlasSizes.push([map.getCanvas().width, map.getCanvas().height]));
  });
});

async function expectPainted(page: Page) {
  await expect.poll(async () => {
    const ready = await page.evaluate(() => {
      const map = window.__chronotopMap;
      return map?.loaded() && !map.isMoving()
        && map.getCanvas().clientWidth === map.getContainer().clientWidth
        && map.getCanvas().clientHeight === map.getContainer().clientHeight;
    });
    if (!ready) return false;
    const box = await page.locator('.maplibregl-canvas').boundingBox();
    if (!box) return false;
    const shot = await page.screenshot({ clip: {
      x: box.x + box.width / 4, y: box.y + box.height / 4,
      width: box.width / 2, height: box.height / 2,
    } });
    return page.evaluate(async png => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + png;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 16;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0, 16, 16);
      const data = ctx.getImageData(0, 0, 16, 16).data;
      let blue = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 2] - data[i] > 45 && data[i + 1] - data[i] > 20) blue++;
      }
      return blue > 100;
    }, shot.toString('base64'));
  }, { message: 'Die Kartenkacheln sind im sichtbaren Bild angekommen', timeout: 10_000 }).toBe(true);
}

async function loseContext(page: Page) {
  await page.evaluate(async () => {
    const map = window.__chronotopMap;
    const canvas = map.getCanvas();
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    const driver = gl?.getExtension('WEBGL_lose_context');
    if (!driver) throw new Error('WEBGL_lose_context fehlt');
    window.lossDriver = driver;
    const lost = map.once('webglcontextlost');
    driver.loseContext();
    await lost;
  });
}

test('Drehen, Zeitleiste und Vollbild zeichnen dieselbe Karte weiter', async ({ page }) => {
  await button(page, 'Groß').tap();
  await expectPainted(page);
  await page.setViewportSize(portrait);
  await expectPainted(page);
  await button(page, 'Mini').tap();
  await expectPainted(page);
  await button(page, 'Vollbild').tap();
  await expectPainted(page);
  await button(page, 'Vollbild beenden').tap();
  await page.setViewportSize(landscape);
  await expectPainted(page);
  expect(await page.evaluate(() => window.originalAtlas === window.__chronotopMap)).toBe(true);
  const sizes = await page.evaluate(() => window.atlasSizes);
  expect(sizes.length).toBeGreaterThanOrEqual(4);
  expect(sizes.filter(([w, h], i) => w === sizes[i - 1]?.[0] && h === sizes[i - 1]?.[1])).toEqual([]);
});

test('eine ausgeblendete Karte behält ihre nutzbare Größe', async ({ page }) => {
  await page.evaluate(async () => {
    const element = window.__chronotopMap.getContainer();
    element.style.display = 'none';
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    element.style.display = '';
  });
  await expectPainted(page);
  expect(await page.evaluate(() => window.atlasSizes)).toEqual([]);
});

test('eine kurze Grafikunterbrechung erlaubt einen Wechsel des Ereignisses', async ({ page }) => {
  await loseContext(page);
  await button(page, 'Nächstes Ereignis').tap();
  await expect(page).not.toHaveURL(/event=eb-e07/);
  await page.evaluate(() => window.lossDriver.restoreContext());
  await expectPainted(page);
  await expect(page.getByRole('navigation', { name: 'Kontextbereich' })).toBeVisible();
  expect(await page.evaluate(() => window.originalAtlas === window.__chronotopMap)).toBe(true);
});

test('bei bleibendem Grafikverlust kommen Kartenausschnitt und Notiz automatisch zurück', async ({ page }) => {
  await button(page, 'Notizen').tap();
  const note = page.getByRole('textbox', { name: 'Meine Notiz' });
  await note.fill('Bahnhof und Fluss vergleichen.');
  await button(page, 'Kartenübersicht').tap();
  await expectPainted(page);
  const position = await page.evaluate(() => {
    const map = window.__chronotopMap;
    map.jumpTo({ center: [9.51, 48.71], zoom: 13.25, bearing: 8, pitch: 10 });
    return [...map.getCenter().toArray(), map.getZoom(), map.getBearing(), map.getPitch()];
  });
  await loseContext(page);
  await button(page, 'Groß').tap();
  await page.setViewportSize(portrait);
  await expect.poll(() => page.evaluate(() => window.originalAtlas !== window.__chronotopMap),
    { timeout: 8000 }).toBe(true);
  await expectPainted(page);
  await expect(page.locator('.maplibregl-canvas')).toHaveCount(1);
  await expect(note).toHaveValue('Bahnhof und Fluss vergleichen.');
  await expect(button(page, 'Groß')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Zur Auswahl')).toBeVisible();
  await expect(page).toHaveURL(/event=eb-e07/);
  const restored = await page.evaluate(() => {
    const map = window.__chronotopMap;
    return [...map.getCenter().toArray(), map.getZoom(), map.getBearing(), map.getPitch()];
  });
  restored.forEach((value, index) => expect(value).toBeCloseTo(position[index], 5));
  await button(page, 'Zur Auswahl').tap();
  await expectPainted(page);
});

test('bleibt das nächste Kartenbild aus, bleibt der Aufgabenentwurf beim Neuaufbau erhalten', async ({ page }) => {
  await page.getByRole('navigation', { name: 'Kontextbereich' }).getByRole('button', { name: 'Aufgaben' }).tap();
  const draft = page.getByRole('textbox', { name: 'Antwortentwurf' }).first();
  await draft.fill('Die Karte zeigt den Verlauf der Fils.');
  await page.evaluate(() => {
    // Simulate a stalled renderer without sending a webglcontextlost event.
    // Finish the last scheduled frame, then stop only the old renderer.
    const map = window.originalAtlas;
    map.triggerRepaint = () => {};
    map.redraw();
    map.redraw = () => map;
  });
  await button(page, 'Groß').tap();
  await expectPainted(page);
  expect(await page.evaluate(() => window.originalAtlas !== window.__chronotopMap)).toBe(true);
  await expect(draft).toHaveValue('Die Karte zeigt den Verlauf der Fils.');
  await expect(page).toHaveURL(/event=eb-e07/);
});
