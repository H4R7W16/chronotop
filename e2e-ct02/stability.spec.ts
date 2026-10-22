import { test, expect, type Page } from '@playwright/test';

const EB = '00000000-0000-0000-0000-000000000005';
const ES = '00000000-0000-0000-0000-000000000003';
const entry = (module = EB, event = 'eb-e01', suffix = '') => `#/learn/${module}?event=${event}${suffix}`;
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');

async function mockMaps(page: Page, failure: () => 'none' | 'topo' | 'all' = () => 'none') {
  // Öffentliche Kartendienste im Test weder belasten noch als Testabhängigkeit verwenden.
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => {
    const url = route.request().url();
    if (url.includes('tile.') || url.includes('basemaps.')) {
      const fail = failure();
      return fail === 'all' || (fail === 'topo' && url.includes('opentopomap'))
        ? route.fulfill({ status: 503, body: 'Controlled tile failure' })
        : route.fulfill({ status: 200, contentType: 'image/png', body: pixel });
    }
    return route.abort();
  });
}
async function tasks(page: Page) {
  await page.getByRole('navigation', { name: 'Kontextbereich' }).getByRole('button', { name: /Aufgaben/ }).click();
  await expect(page.getByRole('textbox', { name: 'Antwortentwurf' }).first()).toBeVisible();
}

test('Entwurf überlebt Details, Quellen, Modulwechsel, Reload, Abgabe und Rücknahme', async ({ page }) => {
  await mockMaps(page);
  await page.goto(entry());
  await tasks(page);
  const draft = page.getByRole('textbox', { name: 'Antwortentwurf' }).first();
  await draft.fill('CT02: Höhe schützt vor Hochwasser. Beleg prüfen.');
  const nav = page.getByRole('navigation', { name: 'Kontextbereich' });
  await nav.getByRole('button', { name: 'Details', exact: true }).click();
  await nav.getByRole('button', { name: 'Quellen', exact: true }).click();
  await tasks(page);
  await expect(draft).toHaveValue('CT02: Höhe schützt vor Hochwasser. Beleg prüfen.');
  await page.goto(entry(ES, 'es-e01'));
  await tasks(page);
  await expect(draft).toHaveValue('');
  await draft.fill('Eigenständiger Esslinger Entwurf');
  await page.goto(entry());
  await tasks(page);
  await expect(draft).toHaveValue('CT02: Höhe schützt vor Hochwasser. Beleg prüfen.');
  await page.reload();
  await tasks(page);
  await expect(draft).toHaveValue('CT02: Höhe schützt vor Hochwasser. Beleg prüfen.');
  await page.getByRole('button', { name: 'Abschicken', exact: true }).first().click();
  await page.reload();
  await tasks(page);
  await expect(page.getByRole('button', { name: 'Aktualisieren', exact: true })).toHaveCount(1);
  await draft.fill('Überarbeiteter Entwurf');
  await expect(page.getByText(/Gespeichert: „CT02/)).toBeVisible();
  await page.getByRole('button', { name: 'Zurückziehen', exact: true }).click();
  await page.reload();
  await tasks(page);
  await expect(draft).toHaveValue('Überarbeiteter Entwurf');
  await expect(page.getByRole('button', { name: 'Aktualisieren', exact: true })).toHaveCount(0);
});

test('gesperrter Browserspeicher zeigt Warnung und erhält Text beim Panelwechsel', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key.startsWith('chronotop.task.v1:')) throw new DOMException('full', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await mockMaps(page);
  await page.goto(entry());
  await tasks(page);
  await page.getByRole('textbox', { name: 'Antwortentwurf' }).first().fill('Trotz Speicherfehler');
  await expect(page.getByRole('alert').filter({ hasText: 'Browserspeicher' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Kontextbereich' }).getByRole('button', { name: 'Details', exact: true }).click();
  await tasks(page);
  await expect(page.getByRole('textbox', { name: 'Antwortentwurf' }).first()).toHaveValue('Trotz Speicherfehler');
});

test('Zeitgrenze 1945 und Auswahl bleiben beim Reload erhalten', async ({ page }) => {
  await mockMaps(page);
  await page.goto(entry(ES, 'es-e14', '&from=1938&to=1945'));
  await expect(page.getByRole('button', { name: /Filter/ }).first()).toContainText('1');
  await expect(page).toHaveURL(/from=1938.*to=1945/);
  await page.reload();
  await expect(page.getByRole('button', { name: /Filter/ }).first()).toContainText('1');
  await expect(page).toHaveURL(/from=1938.*to=1945/);
  // Das Ende des Krieges im Mai darf durch die Jahresobergrenze nicht verschwinden.
  await expect(page.getByRole('heading', { name: /^3. Mai-7. Juli 1945:/ }).first()).toBeVisible();
  await expect(page.getByRole('option', { name: /10. November 1938:.*1938$/ })).toBeVisible();
});

test('Grundkartenwechsel, Fallback, Totalausfall und Wiederholung erhalten die Auswahl', async ({ page }) => {
  let failure: 'none' | 'topo' | 'all' = 'none';
  await mockMaps(page, () => failure);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(entry());
  const styles = page.getByRole('combobox', { name: 'Kartendarstellung auswählen' });
  await expect(styles).toBeVisible();
  await expect(page.locator('.maplibregl-ctrl-attrib-inner')).toContainText('OpenStreetMap');
  await page.locator('.maplibregl-ctrl-attrib-inner').getByRole('link', { name: 'OpenStreetMap', exact: true }).click({ trial: true });
  failure = 'topo';
  await styles.selectOption('topo');
  await expect(page.getByRole('status')).toContainText('Ersatzkarte: OpenStreetMap');
  await expect(page).toHaveURL(/event=eb-e01/);
  failure = 'all';
  await page.getByRole('button', { name: 'Grundkarte erneut laden' }).click();
  await expect(page.getByRole('status')).toContainText('Grundkarte nicht vollständig verfügbar');
  await tasks(page);
  await page.getByRole('textbox', { name: 'Antwortentwurf' }).first().fill('Auch ohne Grundkarte');
  failure = 'none';
  await page.getByRole('button', { name: 'Grundkarte erneut laden' }).click();
  await expect(page.getByRole('status')).toHaveCount(0);
  await styles.selectOption('modern');
  await expect(page).toHaveURL(/event=eb-e01/);
  await expect(page.getByRole('textbox', { name: 'Antwortentwurf' }).first()).toHaveValue('Auch ohne Grundkarte');
  expect(errors).toEqual([]);
});

test('Tablet-Hochformat: Quellenangabe und Antworten bleiben mit großer Zeitleiste erreichbar', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await mockMaps(page);
  await page.goto(entry());
  await tasks(page);
  await page.getByRole('textbox', { name: 'Antwortentwurf' }).first().fill('Tablet-Entwurf');
  await page.getByRole('button', { name: 'Groß', exact: true }).click();
  const attribution = page.locator('.maplibregl-ctrl-attrib-inner').getByRole('link', { name: 'OpenStreetMap', exact: true });
  await attribution.click({ trial: true });
  await page.getByRole('button', { name: 'Mini', exact: true }).click();
  await page.reload();
  await tasks(page);
  await expect(page.getByRole('textbox', { name: 'Antwortentwurf' }).first()).toHaveValue('Tablet-Entwurf');
  await attribution.click({ trial: true });
});

test('historische XYZ-Karte kann ausfallen, ohne die Auswahl zu verlieren', async ({ page }) => {
  await mockMaps(page);
  await page.route('**/demo/demo-data.json', async route => {
    const response = await route.fetch();
    const payload = await response.json();
    payload.moduleData[EB].module.basemapUrl = 'https://example.invalid/history/{z}/{x}/{y}.png';
    payload.moduleData[EB].module.basemapLabel = 'Kontrollierte Testkarte';
    await route.fulfill({ response, json: payload });
  });
  await page.goto(entry());
  await page.getByRole('combobox', { name: 'Kartendarstellung auswählen' }).selectOption('historic');
  await expect(page.getByRole('status')).toContainText('Ersatzkarte: OpenStreetMap');
  await expect(page).toHaveURL(/event=eb-e01/);
  await expect(page.getByRole('heading', { name: 'Topografie als Ausgangspunkt: Höhe, Bach und Fils', exact: true }).first()).toBeVisible();
});
