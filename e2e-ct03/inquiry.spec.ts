import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const valley = '#/learn/00000000-0000-0000-0000-000000000004';
const town = valley.slice(0, -1) + '5';
const current = valley + '?fall=strom';
const button = (view: Page | Locator, name: string) => view.getByRole('button', { name, exact: true });
const box = (view: Page | Locator, name: string) => view.getByRole('textbox', { name, exact: true });
const overview = (page: Page) => page.getByRole('dialog', { name: 'Mein Arbeitsweg' });

test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => route.abort());
  await page.setViewportSize({ width: 820, height: 1180 });
});

for (const [id, title, label, count, field, target] of [
  ['burg', 'Burg oder Burggarten?', 'Meine erste Vermutung', 5, 'Meine Abwägung', 'Abwägen'],
  ['eisenbahn', 'Eine Eisenbahn, zwei Geschichten', 'Erste Vermutung', 4, 'Mein Urteil', 'Urteil schreiben'],
] as const) {
  test(title + ' – Arbeitsweg berücksichtigt Eingaben und führt gezielt zurück', async ({page}) => {
    await page.goto(town + '?event=eb-e07&fall=' + id);
    const dialog = page.getByRole('dialog', { name: title, exact: true });
    await expect(dialog).toBeVisible({timeout:15000});
    await button(dialog, 'Arbeitsweg').click();
    const path = overview(page);
    const rows = path.getByRole('listitem');
    await expect(rows).toHaveCount(count);
    await expect(rows.first()).toContainText('Offen');
    await page.keyboard.press('Escape');
    await expect(button(dialog, 'Arbeitsweg')).toBeFocused();
    await box(dialog, label).fill('Erste Idee ohne Vorentscheidung');
    await button(dialog, 'Arbeitsweg').click();
    await expect(rows.first()).not.toContainText('Offen');
    await expect(rows.nth(1)).toContainText('Offen');
    await rows.filter({ hasText: target }).getByRole('button').click();
    await expect(box(dialog, field)).toBeVisible();
    await box(dialog, field).fill('Die eigene Begründung bleibt erhalten.');
    await button(dialog, 'Zur Hauptkarte').click();
    await expect(page).toHaveURL(/event=eb-e07/);
    await page.getByRole('link', {name:'Alle Module', exact:true}).click();
    const link = page.getByRole('link', { name: new RegExp(title.slice(0, 10)) });
    await expect(link).toContainText('Fortsetzen');
    await expect(link).toContainText(target);
    await link.click();
    await expect(box(dialog, field)).toHaveValue('Die eigene Begründung bleibt erhalten.');
    await dialog.getByRole('combobox', { name: 'Lernstufe' }).selectOption('kurs');
    await expect(box(dialog, label)).toHaveValue('');
    await button(dialog, 'Arbeitsweg').click();
    await expect(rows.first()).toContainText('Offen');
    await expect(path).toContainText('Kursstufe');
  });
}

test('die Kurzuntersuchung ist am richtigen Modul verankert und bewahrt die Kartenauswahl', async ({ page }) => {
  await page.goto('#/');
  const entry = page.getByRole('link', { name: /Strom für alle/ });
  await expect(entry).toHaveAttribute('href', new RegExp('004\\?fall=strom$'));
  await entry.click();
  const dialog = page.getByRole('dialog', {name:'Strom für alle?'});
  await expect(dialog).toBeVisible({timeout:15000});
  await button(dialog,'Zur Hauptkarte').click();
  await expect(page).not.toHaveURL(/fall=/);
  await page.goto(valley + '?event=nf-e02');
  await button(page, 'Strom untersuchen').click();
  await expect(dialog).toBeVisible({timeout:15000});
  await button(dialog,'Zur Hauptkarte').click();
  await expect(page).toHaveURL(/event=nf-e02/);
  await button(page, 'Strom untersuchen').click();
  await page.getByRole('link', {name: 'Verbindung auf der Hauptkarte zeigen'}).click();
  await expect(page).toHaveURL(/004\?event=nf-e08/);
  await expect(dialog).toHaveCount(0);
  await page.goto(town + '?fall=strom');
  await expect(button(page,'Burg-Pilot öffnen')).toBeVisible();
  await expect(button(page, 'Strom untersuchen')).toHaveCount(0);
  await expect(dialog).toHaveCount(0);
});

test('vom Ausstellungsfoto zur eigenen Vergleichskarte, zum Arbeitsweg und zum gesicherten Ergebnis', async ({page},info) => {
  await page.goto(current);
  const dialog = page.getByRole('dialog',{name:'Strom für alle?', exact:true});
  await expect(dialog).toBeVisible({timeout:15000});
  await button(dialog,'Foto vergrößern').click();
  const original = page.getByRole('dialog', { name: 'Foto im Detail' });
  await expect(original).toBeVisible();
  await expect.poll(() => original.locator('img').evaluate((n:HTMLImageElement)=>n.naturalWidth)).toBe(1024);
  await page.keyboard.press('Escape');
  await expect(original).toHaveCount(0);
  await box(dialog,'Meine Bildbeobachtung').fill('Auf dem Tor steht 175 Km.');
  await box(dialog,'Meine erste Vermutung').fill('Vielleicht leuchtet überall Licht.');
  await button(dialog,'Weiter').click();
  await button(dialog,'S2 als Beleg').click();
  await expect(button(dialog,'S2 als Beleg')).toHaveAttribute('aria-pressed','true');
  await box(dialog,'Beschriftung für Frankfurt am Main').fill('Die 1.000 Lampen am Eingang <b>der Ausstellung</b>.');
  await button(dialog,'Heilbronn 1892').click();
  await expect(dialog).toContainText('S3 und S4');
  await button(dialog,'S3 als Beleg').click();
  await box(dialog,'Beschriftung für Heilbronn').fill('Licht an der Bahnhofstraße.');
  await page.setViewportSize({width:1180,height:820});
  await page.reload();
  await expect(box(dialog,'Beschriftung für Heilbronn')).toHaveValue('Licht an der Bahnhofstraße.');
  await expect(button(dialog,'S3 als Beleg')).toHaveAttribute('aria-pressed','true');
  await button(dialog,'Arbeitsweg').click();
  await expect(overview(page).getByRole('listitem').nth(1)).toContainText('Festgehalten');
  await button(overview(page),'Meine Belege').click();
  await expect(overview(page).locator('summary')).toHaveCount(2);
  await expect(overview(page)).toContainText('S2');
  await expect(overview(page)).toContainText('S3');
  await expect(overview(page)).not.toContainText('S4');
  await button(overview(page),'Schritte').click();
  await overview(page).getByRole('listitem').nth(2).getByRole('button').click();
  await expect(dialog).toContainText('1.000 Lampen');
  await expect(dialog).toContainText('Licht an der Bahnhofstraße.');
  await box(dialog,'Mein Vergleich').fill('Ausstellungsbesucher und Menschen auf dem Weg zum Bahnhof.');
  await box(dialog,'Grenze der Belege').fill('Wir wissen nichts über einzelne Wohnungen.');
  await button(dialog,'Weiter').click();
  await expect(dialog).toContainText('Vielleicht leuchtet überall Licht.');
  await box(dialog,'Mein Kartentext').fill('Die Strecke sagt nichts über den Zugang aller aus.');
  await box(dialog,'Meine Begründung').fill('Wegen S3 grenze ich die Aussage ein.');
  await button(dialog,'Zum Kartenblatt').click();
  const sheet = dialog.getByRole('article',{name:'Mein Kartenblatt'});
  await expect(sheet).toContainText('<b>der Ausstellung</b>');
  await expect(sheet).toContainText('Wegen S3');
  await expect(sheet.getByRole('link')).toHaveCount(4);
  await expect(sheet.getByRole('img',{name:/Verbindungen/})).toBeVisible();
  const ready = page.waitForEvent('download');
  await button(dialog,'Arbeitsstand exportieren').click();
  const file = await ready;
  expect(file.suggestedFilename()).toBe('chronotop-strom-sek1.md');
  const text = await readFile(await file.path(),'utf8');
  for (const part of ['auf dem Weg', 'Bahnhofstraße', 'Wegen S3', 'S2', 'einzelne Wohnungen', 'https://www.vde.com']) {
    expect(text).toContain(part);
  }
  expect(text).toContain('&lt;b&gt;der Ausstellung&lt;/b&gt;');
  await page.emulateMedia({media:'print'});
  await expect(page.locator('.compare-print')).toBeVisible();
  await expect(dialog).not.toBeVisible();
  if (info.project.name === 'chromium') await page.pdf({path: info.outputPath('strom.pdf'),preferCSSPageSize:true,printBackground:true});
  await page.emulateMedia({media:'screen'});
  await page.keyboard.press('Escape');
  await expect(box(dialog,'Mein Kartentext')).toHaveValue(/Die Strecke/);
  const level = dialog.getByRole('combobox',{name:'Lernstufe'});
  await level.selectOption('kurs');
  await expect(box(dialog,'Meine Bildbeobachtung')).toHaveValue('');
  await expect(dialog).toContainText('ausstellenden Firmen');
  await level.selectOption('sek1');
  await expect(box(dialog,'Mein Kartentext')).toHaveValue(/Die Strecke/);
});

test('bei gesperrtem Speicher bleiben alle Schritte auf schmalen Geräten und der Export erreichbar',async ({page})=>{
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blockiert','SecurityError'); } });
  });
  await page.setViewportSize({width:320,height:780});
  await page.goto(current);
  const dialog = page.getByRole('dialog',{name:'Strom für alle?'});
  await expect(dialog.getByRole('alert')).toContainText('Nur in dieser Sitzung',{timeout:15000});
  await box(dialog,'Meine erste Vermutung').fill('Lokal in der Sitzung.');
  for (const name of ['Bild lesen','Orte belegen','Abwägen','Karte erklären','Kartenblatt ansehen']) {
    await button(dialog,name).click();
    await expect.poll(() => dialog.evaluate(root => Array.from(root.querySelectorAll('header,main,footer,nav,article,section'))
      .filter(el => el.scrollWidth > el.clientWidth + 2).map(el=>el.className))).toEqual([]);
  }
  await button(dialog,'Kartenblatt schließen').click();
  await button(dialog,'Zur Hauptkarte').click();
  await button(page,'Strom untersuchen').click();
  await button(dialog,'Bild lesen').click();
  await expect(box(dialog,'Meine erste Vermutung')).toHaveValue('Lokal in der Sitzung.');
  const ready = page.waitForEvent('download');
  await button(dialog,'Arbeitsstand exportieren').click();
  expect(await readFile(await (await ready).path(),'utf8')).toContain('Lokal in der Sitzung.');
});

test('Lernstufe und Kartenlegende lassen sich auch mit schmalem geteiltem Bildschirm lesen', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto(current);
  const study = page.getByRole('dialog',{ name: 'Strom für alle?', exact:true });
  await button(study,'Orte belegen').click();
  for (const name of ['Frankfurt am Main 1891', 'Heilbronn 1892']) {
    await button(study,name).click();
    const points = study.locator('figure svg g').filter({ has: page.locator('circle') });
    const clear = await points.evaluateAll(nodes => nodes.map(g => {
      const symbol = g.querySelector('circle')!.getBoundingClientRect();
      const names = [...g.querySelectorAll('text:not([text-anchor="middle"])')].map(t=>t.getBoundingClientRect());
      const box = g.closest('svg')!.getBoundingClientRect();
      return names.every(r => r.left >= box.left && r.right <= box.right &&
        (r.left > symbol.right + 2 || r.right < symbol.left - 2));
    }));
    expect(clear).toEqual([true,true]);
  }
  const level = study.getByRole('combobox',{name:'Lernstufe'});
  await level.selectOption('kurs');
  const contrast = await level.evaluate(el => {
    const css = getComputedStyle(el);
    function brightness(value:string) {
      const [r,g,b,a=1] = (value.match(/[\d.]+/g) ?? []).map(Number);
      if (a < 1) return NaN; // A translucent fill can be replaced by a light native background.
      const [x,y,z] = [r,g,b].map(n=>n/255).map(v=>v<=0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4);
      return 0.2126*x+0.7152*y+0.0722*z;
    }
    const fg = brightness(css.color), bg = brightness(css.backgroundColor);
    return (Math.max(fg,bg)+0.05)/(Math.min(fg,bg)+0.05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
});

test('Belegübersicht unterscheidet Vorlage und eigene Zuordnungen und bewahrt den Schreibort', async ({page}) => {
  await page.goto(town + '?fall=burg');
  const dialog = page.getByRole('dialog',{name:'Burg oder Burggarten?'});
  const path = overview(page);
  await button(dialog,'Arbeitsweg').click();
  await button(path,'Meine Belege').click();
  await expect(path).toContainText('Vorlage');
  await expect(path).toContainText('M1 A');
  await page.keyboard.press('Escape');
  await dialog.getByRole('button',{name:/^Burggarten,/}).click();
  await dialog.getByRole('button',{name:/M1 B als Beleg setzen/}).click();
  await button(dialog,'4. Kartentext').click();
  await box(dialog,'Mein erster Kartentext').fill('Meine Version.');
  await button(dialog,'Arbeitsweg').click();
  await button(path,'Meine Belege').click();
  await expect(path).toContainText('M1 A und M1 B');
  await path.locator('summary').filter({hasText:'M1 B'}).click();
  await expect(path.getByText(/Sie mögen, wenigstens/)).toBeVisible();
  await expect(path.getByRole('link')).toHaveAttribute('href',/wikisource/);
  await button(path,'Arbeitsweg schließen').click();
  await expect(box(dialog,'Mein erster Kartentext')).toHaveValue('Meine Version.');
  await expect(button(dialog,'4. Kartentext')).toHaveAttribute('aria-current','step');
});

test('zwei Belege an einem Wirkungspfeil sind nicht automatisch zwei unabhängige Darstellungen',async ({page}) => {
  await page.goto(valley + '?fall=eisenbahn');
  const dialog = page.getByRole('dialog',{name:'Eine Eisenbahn, zwei Geschichten'});
  const path = overview(page);
  await button(dialog,'Arbeitsweg').click();
  await button(path,'Meine Belege').click();
  await expect(path).toContainText('Noch keine Belege');
  await button(path,'Arbeitsweg schließen').click();
  await button(dialog,'Verbindungen legen').click();
  await dialog.getByRole('combobox',{name:'Ausgangspunkt 1'}).selectOption('B2');
  await dialog.getByRole('combobox',{name:'Wirkung 1'}).selectOption('B4');
  await button(dialog,'Urteil schreiben').click();
  await button(dialog,'Arbeitsweg').click();
  await button(path,'Meine Belege').click();
  await expect(path).toContainText('B2 und B4');
  await expect(path).toContainText('derselben Darstellung');
  await expect(path.locator('summary')).toHaveCount(2);
  await path.locator('summary').filter({hasText:'B4'}).click();
  await expect(path).toContainText('1887');
  await expect(path.getByRole('link')).toHaveAttribute('href',/#page=28/);
  await page.keyboard.press('Escape');
  await expect(box(dialog,'Mein Urteil')).toBeVisible();
});
