import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const valley = '#/learn/00000000-0000-0000-0000-000000000004';
const eb = '#/learn/00000000-0000-0000-0000-000000000005';
const direct = valley + '?fall=eisenbahn';
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Eine Eisenbahn, zwei Geschichten', exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const box = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const choice = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true });

test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => route.abort());
});

test('zwei synchronisierte Karten, gleiche Maßstäbe und Zeitvergleich', async ({page}, info) => {
  await page.setViewportSize({width:1024,height:768});
  await page.goto(direct);
  await expect(dialog(page)).toBeVisible();
  const maps = dialog(page).locator('.rail-geography');
  await expect(maps).toHaveCount(2);
  await expect(button(page,'Bahnhof')).toBeVisible();
  await expect(button(page,'Weberei')).toHaveCount(0);
  await page.screenshot({path:info.outputPath('vergleich.png')});
  await button(page, '1844').click();
  await expect(maps.locator('[data-rail="track"]')).toHaveCount(0);
  await expect(button(page,'Bahnhof')).toHaveCount(0);
  await button(page,'1887').click();
  await expect(maps.locator('[data-rail="track"]')).toHaveCount(2);
  await expect(button(page,'Weberei')).toBeVisible();
  await button(page,'Wirtschaft').click();
  await expect(button(page,'Weberei')).toHaveCount(0);
  await expect(button(page,'Bahnhof')).toBeVisible();
  await button(page,'Verkehr').click();
  await expect(maps.locator('[data-rail="track"]')).toHaveCount(0);
  await button(page,'Wirtschaft').click();
  await button(page,'Verkehr').click();
  await box(page,'Beobachtung Ebersbach 1887').fill('Die Weberei liegt westlich des Bahnhofs.');
  await choice(page,'Kartenvergleich').selectOption('eb');
  await choice(page,'Vergleichsjahr links').selectOption('1847');
  await expect(maps.nth(0).getByRole('button',{name:'Weberei'})).toHaveCount(0);
  await expect(maps.nth(1).getByRole('button',{name:'Weberei'})).toBeVisible();
  await page.setViewportSize({width:768,height:1024});
  await expect.poll(async () => (await maps.nth(1).boundingBox())!.x).toBeGreaterThan(360);
  await page.screenshot({path:info.outputPath('zeitvergleich.png')});
  await button(page,'Weberei').click();
  await expect(page.getByText(/250 Webstühlen/).last()).toBeVisible();
  await button(page,'Zurück zum Vergleich').click();
  await expect(box(page,'Beobachtung Ebersbach 1887')).toHaveValue(/westlich/);
  await choice(page,'Kartenvergleich').selectOption('both');
  await button(page,'1913').click();
  await expect(button(page,'Mettingen')).toBeVisible();
});

test('vom Original zum Urteil, Modulwechsel, lokale Wiederaufnahme und Ausdruck', async ({page}, info) => {
  await page.setViewportSize({width:1180,height:820});
  await page.goto(valley + '?event=nf-e02');
  await button(page,'Eisenbahn untersuchen').click();
  await box(page,'Erste Vermutung').fill('Die Bahn bringt überall Arbeit.');
  await button(page,'Belege prüfen').click();
  for (const id of ['E1','B1','E4']) {
    await button(page,'Material ' + id).click();
    await button(page,'Original vergrößern').click();
    const zoom = page.getByRole('dialog',{name:'Original ' + id});
    await expect(zoom).toBeVisible();
    await expect.poll(() => zoom.locator('img').evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(1000);
    await page.keyboard.press('Escape');
    await expect(zoom).toHaveCount(0);
    await expect(dialog(page)).toBeVisible();
    await page.screenshot({path:info.outputPath('original-'+id+'.png')});
  }
  await button(page,'Material B1').click();
  await box(page,'Notiz zu B1').fill('Fuhrleute und Weber sind schon 1844 genannt.');
  await button(page,'Als Beleg merken').click();
  await button(page,'Material B6').click();
  await expect(dialog(page)).toContainText('2.804');
  await button(page,'Verbindungen legen').click();
  await choice(page,'Ausgangspunkt 1').selectOption('B2');
  await choice(page,'Wirkung 1').selectOption('B4');
  await expect(dialog(page)).toContainText('40 Jahre');
  await box(page,'Für wen 1').fill('Weberinnen');
  await choice(page,'Bewertung 1').selectOption('Chance');
  await box(page,'Begründung 1').fill('Die Bahn konnte Rohstoffe bringen, doch der Bürgermeister warb ebenfalls für die Industrie.');
  await page.screenshot({path:info.outputPath('pfeile.png')});
  await button(page,'Verbindung ergänzen').click();
  await choice(page,'Ausgangspunkt 2').selectOption('E3');
  await choice(page,'Wirkung 2').selectOption('E2');
  await box(page,'Für wen 2').fill('Arbeiter');
  await box(page,'Begründung 2').fill('Der Staatsauftrag half beim Aufbau des Werks.');
  await button(page,'Urteil schreiben').click();
  await button(page,'Einkommen').click();
  await box(page,'Mein Urteil').fill('Der Nutzen unterschied sich. Für Fuhrleute fielen Aufträge weg.');
  await button(page,'B1 einfügen').click();
  await expect(box(page,'Mein Urteil')).toHaveValue(/\[B1\]/);
  await box(page,'Mein stärkster Einwand').fill('Für die Weberei fehlen Lohndaten.');
  await page.reload();
  await expect(box(page,'Mein Urteil')).toHaveValue(/Fuhrleute/);
  await choice(page,'Lernstufe').selectOption('kurs');
  await expect(box(page,'Erste Vermutung')).toHaveValue('');
  await choice(page,'Lernstufe').selectOption('sek1');
  await page.screenshot({path:info.outputPath('urteil.png')});
  await button(page,'Untersuchung schließen').click();
  await expect(page).toHaveURL(/event=nf-e02/);
  await expect(page).not.toHaveURL(/fall=eisenbahn/);
  await page.goto(eb);
  await expect(button(page,'Burg-Pilot öffnen')).toBeVisible();
  await button(page,'Eisenbahn untersuchen').click();
  await expect(box(page,'Mein Urteil')).toHaveValue(/Fuhrleute/);
  await button(page,'Ergebnisblatt').click();
  await expect(dialog(page)).toContainText('Staatsauftrag');
  const download = page.waitForEvent('download');
  await button(page,'Text speichern').click();
  const md = await readFile(await (await download).path(), 'utf8');
  for (const word of ['Fuhrleute','Lohndaten','Weberinnen','Staatsauftrag','B1','E2','https://']) expect(md).toContain(word);
  await page.emulateMedia({media:'print'});
  await expect(page.locator('.rail-print')).toBeVisible();
  await page.pdf({path:info.outputPath('bahnblatt.pdf'), format:'A4', preferCSSPageSize:true, printBackground:true});
});

test('Gegenüberstellung bleibt am Belegpaar und fließt mit Quellen ins Ergebnis ein', async ({page},info) => {
  await page.setViewportSize({width:768,height:1024});
  await page.goto(direct);
  await button(page,'Belege prüfen').click();
  await button(page,'Gegenüberstellen').click();
  const left=choice(page,'Material Esslingen');
  const right=choice(page,'Material Ebersbach');
  await left.selectOption('E3');
  await right.selectOption('B3');
  await box(page,'Mein Vergleich').fill('Aufträge für ein Werk, weniger Aufträge auf der Straße.');
  await left.selectOption('E1');
  await expect(box(page,'Mein Vergleich')).toHaveValue('');
  await right.selectOption('B1');
  await box(page,'Mein Vergleich').fill('In beiden Orten gab es vorher Gewerbe.');
  await page.screenshot({path:info.outputPath('quellenpaar.png')});
  await button(page,'Original B1 vergrößern').click();
  await expect(page.getByRole('dialog',{name:'Original B1'})).toBeVisible();
  await page.keyboard.press('Escape');
  await button(page,'E1 vollständig lesen').click();
  await button(page,'Original vergrößern').click();
  await page.keyboard.press('Escape');
  await button(page,'Zurück zur Arbeit').click();
  await page.reload();
  await expect(box(page,'Mein Vergleich')).toHaveValue(/beiden Orten/);
  await left.selectOption('E3');
  await right.selectOption('B3');
  await expect(box(page,'Mein Vergleich')).toHaveValue(/Straße/);
  await button(page,'Ergebnisblatt').click();
  await expect(dialog(page)).toContainText('vorher Gewerbe');
  await expect(dialog(page)).toContainText('weniger Aufträge');
  await expect(dialog(page).getByRole('link',{name:/Fundstelle/})).toHaveCount(4);
});

test('kleines Display, blockierter Speicher und Wechsel zurück zur Karte', async ({page},info) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k,v) {
      if (k.startsWith('chronotop.rail.')) throw new Error('Speicher voll');
      return set.call(this,k,v);
    };
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto(eb + '?fall=eisenbahn');
  await box(page,'Erste Vermutung').fill('Die Bahn ermöglicht Reisen.');
  await expect(dialog(page)).toContainText('Nur in dieser Sitzung');
  for (const name of ['Belege prüfen','Verbindungen legen','Urteil schreiben','Orte vergleichen']) {
    await button(page,name).click();
    await expect.poll(()=>dialog(page).evaluate(el=>Array.from(el.querySelectorAll('main,header,footer,nav')).every(child=>child.scrollWidth<=child.clientWidth+1))).toBe(true);
    await page.screenshot({path:info.outputPath('mobil-'+name.split(' ')[0]+'.png')});
  }
  await expect(box(page,'Erste Vermutung')).toHaveValue(/Reisen/);
  await page.getByRole('link',{name:'Esslingen im Modul öffnen'}).click();
  await expect(page).toHaveURL(/004\?event=nf-e02/);
  await expect(dialog(page)).toHaveCount(0);
  await button(page,'Eisenbahn untersuchen').click();
  await expect(box(page,'Erste Vermutung')).toHaveValue(/Reisen/);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
});
