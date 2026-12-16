import { test, expect, type Page } from '@playwright/test';

const entry = '#/learn/00000000-0000-0000-0000-000000000005';
const open = (page: Page) => page.getByRole('button', { name: 'Burg-Pilot öffnen', exact: true }).click();
const step = (page: Page, index: number) => page.getByRole('navigation', { name: 'Untersuchungsschritte' })
  .getByRole('button', { name: new RegExp('^' + index + '\\.') }).click();

test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => route.abort());
  await page.goto(entry);
  await open(page);
});

test('zwei Entscheidungen, Ortsbelege, Rückfragen und schreibgeschützter Vergleich bleiben getrennt', async ({ page }) => {
  const pilot = page.getByRole('dialog');
  const button = (name: string | RegExp) => pilot.getByRole('button', { name, exact: typeof name === 'string' });
  const garden = button(/^Burggarten,/);
  const church = button(/^Veitskirche,/);
  await expect(church).toHaveAccessibleName(/Burg.*M1 A/);
  await button('Hinweis').click();
  await button(/Stadt · 2024/).click();
  await button(/M2 A als Beleg setzen/).click();
  await expect(church).toHaveAccessibleName(/Hinweis.*M1 A.*M2 A/);
  await expect(pilot.getByRole('status', { name: 'Rückfrage' })).toContainText(/unabhängig/);
  const reason = pilot.getByRole('textbox', { name: 'Meine Begründung zur Veitskirche' });
  await reason.fill('Beide nennen 1535.');
  await garden.click();
  await button('Burg').click();
  await button(/M2 B als Beleg setzen/).click();
  await expect(pilot.getByRole('status', { name: 'Rückfrage' })).toContainText('könnte');
  await pilot.getByRole('textbox', { name: 'Meine Begründung zum Burggarten' }).fill('Ein Ortsname.');
  await button('Vorlage ansehen').click();
  await expect(garden).toHaveAccessibleName(/Nur Ortsname/);
  await expect(button('Burg')).toBeDisabled();
  await button('Zurück zu meiner Karte').click();
  await expect(garden).toHaveAccessibleName(/Burg.*M2 B/);
  await step(page, 5);
  await button('Kein Zeichen').click();
  await button(/M2 B als Beleg lösen/).click();
  await church.click();
  await expect(reason).toHaveValue('Beide nennen 1535.');
  await reason.fill('Auch die Archäologie bleibt offen.');
  await page.reload();
  await open(page);
  await expect(reason).toHaveValue('Auch die Archäologie bleibt offen.');
  await expect(garden).toHaveAccessibleName('Burggarten, Nur Ortsname');
  await button('Erste Karte ansehen').click();
  await expect(garden).toHaveAccessibleName(/Burg.*M2 B/);
  await expect(reason).toHaveValue('Beide nennen 1535.');
  await expect(reason).not.toBeEditable();
  await button('Zurück zu meiner Karte').click();
  await expect(reason).toHaveValue('Auch die Archäologie bleibt offen.');
  await pilot.getByRole('combobox', { name: 'Lernstufe' }).selectOption('kurs');
  await expect(church).toHaveAccessibleName('Veitskirche, Burg, M1 A');
  await expect(reason).toHaveValue('');
});

test('Originale und heutige Karte bleiben ohne externe Anfragen lesbar, Fundstellen bleiben zuordenbar', async ({ page }) => {
  await step(page, 2);
  const pilot = page.getByRole('dialog');
  await expect(pilot.getByRole('img', { name: 'Heutige Grundkarte von Ebersbach' })).toBeVisible();
  for (const [label, number] of [['A', 179], ['B', 180]] as const) {
    await pilot.getByRole('button', { name: new RegExp('^' + label + ' · S. ' + number) }).click();
    await pilot.getByRole('button', { name: 'Originalseite ' + number + ' öffnen' }).click();
    const scan = pilot.getByRole('img', { name: 'Moser, Originalseite ' + number, exact: true });
    await expect.poll(() => scan.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(1000);
    await pilot.getByRole('button', { name: 'Vergrößern', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect(scan).not.toBeVisible();
    await expect(pilot).toBeVisible();
  }
  await pilot.getByRole('button', { name: /Stadt · 2024/ }).click();
  await expect(pilot.getByRole('link', { name: 'Broschüre S. 13' })).toHaveAttribute('href', /#page=13$/);
  await pilot.getByRole('button', { name: /M3 · Karte/ }).click();
  await pilot.getByRole('button', { name: /M3 als Beleg setzen/ }).click();
  await pilot.getByRole('button', { name: /Moser · 1844/ }).click();
  await pilot.getByRole('button', { name: /M1 A als Beleg lösen/ }).click();
  await expect(pilot.getByRole('status', { name: 'Rückfrage' })).toContainText(/heutige/i);
  await step(page, 3);
  await expect(pilot.getByRole('group', {name:'Überlieferung und Darstellungen'})).toContainText('1535');
});

test('das Kartenblatt druckt beide Fassungen mit tatsächlichen Belegen und escaped Freitext', async ({ page }, info) => {
  const pilot = page.getByRole('dialog');
  await pilot.getByRole('button', { name: 'Hinweis', exact: true }).click();
  await pilot.getByRole('textbox', { name: 'Meine Begründung zur Veitskirche' }).fill('Im Bericht von 1535.');
  await step(page, 4);
  await pilot.getByRole('textbox', { name: 'Mein erster Kartentext' }).fill('Mein erster Entwurf.');
  await step(page, 5);
  await pilot.getByRole('button', { name: 'Kein Zeichen', exact: true }).click();
  await pilot.getByRole('textbox', { name: 'Mein überarbeiteter Kartentext' }).fill('Eine Spur <i>bleibt</i> offen.');
  await pilot.getByRole('textbox', { name: 'Diese Änderung begründe ich so' }).fill('Keine genaue Lage.');
  await pilot.getByRole('button', { name: 'Kartenblatt ansehen', exact: true }).click();
  const sheet = pilot.getByRole('article', { name: 'Mein Kartenblatt' });
  for (const text of ['Mein erster Entwurf.', 'Eine Spur <i>bleibt</i> offen.', 'Keine genaue Lage.', 'M1 A, S. 179', 'Im Bericht von 1535.']) {
    await expect(sheet).toContainText(text);
  }
  await expect(sheet.locator('i')).toHaveCount(0);
  await expect(sheet.getByRole('img', { name: 'Heutige Grundkarte von Ebersbach' })).toHaveCount(2);
  await expect(sheet.getByRole('region', {name:'Erste Karte'})).toContainText('Hinweis');
  await expect(sheet.getByRole('region', {name:'Überarbeitete Karte'})).toContainText('Kein Zeichen');
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('button', { name: 'Kartenblatt drucken' })).not.toBeVisible();
  const pdf = await page.pdf({ path: info.outputPath('kartenblatt.pdf'), format: 'A4', preferCSSPageSize: true });
  expect(pdf.byteLength).toBeGreaterThan(15000);
  await page.emulateMedia({ media: 'screen' });
  await page.keyboard.press('Escape');
  await expect(pilot.getByRole('textbox', { name: 'Mein überarbeiteter Kartentext' })).toHaveValue('Eine Spur <i>bleibt</i> offen.');
});

test('direkter Einstieg, Tastatur und Rückkehr zur großen Karte mit eigenem Standort', async ({ page }) => {
  const pilot = page.getByRole('dialog');
  await page.keyboard.press('Escape');
  await expect(pilot).toHaveCount(0);
  await page.goto(entry + '?fall=burg');
  await expect(pilot).toBeVisible();
  const garden = pilot.getByRole('button', { name: /^Burggarten,/ });
  await garden.focus();
  await page.keyboard.press('Enter');
  await expect(garden).toHaveAttribute('aria-pressed', 'true');
  await pilot.getByRole('button', { name: 'Hinweis', exact: true }).click();
  await step(page, 2);
  await pilot.getByRole('button', { name: 'Ortsbezüge auf der Karte ansehen' }).click();
  await expect(pilot).not.toBeVisible();
  await expect(page).not.toHaveURL(/fall=burg/);
  const marker = page.getByRole('button', { name: /Meine Karte.*Burggarten.*Hinweis/ });
  await expect(marker).toBeVisible();
  await marker.click();
  await expect(garden).toHaveAttribute('aria-pressed', 'true');
  await expect(garden).toHaveAccessibleName(/Hinweis/);
  await page.keyboard.press('Escape');
  await page.goto('#/learn/00000000-0000-0000-0000-000000000003?event=es-e01');
  await expect(marker).toHaveCount(0);
});

test('die aktuelle Aufgabe steht neben der Karte und erlaubt den Rückweg zur Fundstelle', async ({ page }, info) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  const pilot = page.getByRole('dialog');
  const map = pilot.getByRole('img', { name: 'Heutige Grundkarte von Ebersbach' });
  await expect(pilot.getByRole('textbox', { name: 'Meine erste Vermutung' })).toBeInViewport({ ratio: 1 });
  await step(page, 3);
  const timeline = pilot.getByRole('group', { name: 'Überlieferung und Darstellungen' });
  await expect(timeline).toBeInViewport({ ratio: 1 });
  await expect(timeline.getByRole('button')).toHaveCount(6);
  await page.screenshot({path: info.outputPath('abwaegen.png')});
  await timeline.getByRole('button', { name: /^1700/ }).click();
  await expect(pilot.getByRole('button', { name: 'Originalseite 180 öffnen' })).toBeVisible();
  await pilot.getByRole('button', { name: 'Zurück zum Vergleich' }).click();
  await expect(timeline).toBeVisible();
  await step(page, 4);
  const text = pilot.getByRole('textbox', { name: 'Mein erster Kartentext' });
  await expect(text).toBeInViewport({ ratio: 0.6 });
  await text.fill('Die Karte zeigt eine Spur.');
  await pilot.getByRole('button', { name: 'Material nachlesen', exact: true }).click();
  await pilot.getByRole('button', { name: 'Zum Kartentext ↓' }).click();
  await expect(text).toHaveValue('Die Karte zeigt eine Spur.');
  await step(page, 5);
  await expect(map).toHaveCount(2);
  await pilot.getByRole('button', { name: 'Hinweis', exact: true }).click();
  await expect(pilot.getByRole('region', { name: 'Erste Karte' })).toContainText('Burg');
  await page.screenshot({path: info.outputPath('ueberarbeiten.png')});
  await pilot.getByRole('button', { name: 'Erste Karte ansehen' }).click();
  await expect(pilot.getByRole('region', { name: 'Überarbeitete Karte' })).toContainText('Hinweis');
});

test('Überarbeitung zeigt die Ausgangsvermutung und führt zu offenen Ortsbegründungen', async ({ page }) => {
  const pilot = page.getByRole('dialog');
  const hypothesis = 'Vielleicht war es ein Garten, der zu einer Burg gehörte.';
  await pilot.getByRole('textbox', { name: 'Meine erste Vermutung' }).fill(hypothesis);
  await step(page, 5);
  await pilot.getByRole('button', { name: 'Karte so übernehmen' }).click();
  await expect(pilot.getByText(hypothesis)).toBeVisible();
  const garden = pilot.getByRole('button', {name:'Burggarten · Fundstelle und Begründung ergänzen'});
  await garden.click();
  await expect(pilot.getByRole('button', {name:/^Burggarten,/})).toHaveAttribute('aria-pressed', 'true');
  await pilot.getByRole('textbox', { name: 'Meine Begründung zum Burggarten' }).fill('Eine Deutung des Namens.');
  await expect(pilot.getByRole('button', {name:'Burggarten · Fundstelle ergänzen'})).toBeVisible();
  await pilot.getByRole('button', { name: /M1 B als Beleg setzen/ }).click();
  await expect(pilot.getByRole('button', {name:/Burggarten · .*ergänzen/})).toHaveCount(0);
  await pilot.getByRole('button', { name:'Veitskirche · Begründung ergänzen' }).click();
  await expect(pilot.getByRole('textbox', { name: 'Meine Begründung zur Veitskirche' })).toBeFocused();
});

test('auf dem Telefon stehen Zeitebenen und Schreibauftrag vor der Kartenbearbeitung', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const pilot = page.getByRole('dialog');
  await step(page, 3);
  const when = pilot.getByRole('group', {name:'Überlieferung und Darstellungen'});
  await expect(when).toBeInViewport();
  await expect(when).toContainText('Nur erwähnt');
  await expect(when).toContainText('Direkt einsehbar');
  await page.screenshot({path: info.outputPath('zeiten-mobil.png')});
  await step(page, 4);
  await expect(pilot.getByRole('heading', { name: 'Mein Begleittext zur ersten Karte' })).toBeInViewport();
});

test('nach Antippen eines Orts und eines Zeichens sind Auswahl und Rückfrage erreichbar', async ({ page }) => {
  const pilot = page.getByRole('dialog');
  for (const [width, height] of [[390, 780], [1024, 768]]) {
    await page.setViewportSize({ width, height });
    await step(page, 2);
    await step(page, 1);
    const site = width === 390 ? /^Burggarten,/ : /^Veitskirche,/;
    await pilot.getByRole('button', { name: site }).click();
    const sign = pilot.getByRole('button', { name: 'Hinweis', exact: true });
    await expect(sign).toBeInViewport({ratio: 1});
    await sign.click();
    const prompt = pilot.getByRole('status', {name:'Rückfrage'});
    await expect(prompt).toBeInViewport({ratio: 1});
    await pilot.getByRole('button', {name:'Stadt · 2024'}).click();
    await pilot.getByRole('button', {name:/M2 . als Beleg setzen/}).click();
    await pilot.getByRole('button', {name:'Zur Rückfrage'}).click();
    await expect(prompt).toBeFocused();
    await expect(prompt).toBeInViewport({ratio: 1});
  }
});

test('Kursstufenblatt enthält längere Fassungen, beide Orte und die Entscheidung', async ({ page }, info) => {
  const pilot = page.getByRole('dialog');
  await pilot.getByRole('combobox', { name: 'Lernstufe' }).selectOption('kurs');
  const field = (name: string) => pilot.getByRole('textbox', { name });
  await field('Meine Begründung zur Veitskirche').fill('Moser nennt einen Bericht von 1535 über den Chor der Kirche. Wie genau sich der Standort bestimmen lässt, ist offen.');
  await pilot.getByRole('button', { name: /^Burggarten,/ }).click();
  await pilot.getByRole('button', { name: 'Hinweis', exact: true }).click();
  await pilot.getByRole('button', { name: /M1 B als Beleg setzen/ }).click();
  await field('Meine Begründung zum Burggarten').fill('Der Name ist überliefert. Über ein konkretes Gebäude an diesem Punkt sagt er wenig aus.');
  await step(page, 4);
  const context = 'Wer heute in Ebersbach unterwegs ist, kann von der Veitskirche zum Burggarten gehen. '
    + 'Die beiden Orte liegen nah beieinander. Auf der heutigen Grundkarte sind beide als eigene Punkte zu erkennen. '
    + 'Das Alter eines Gebäudes lässt sich aus dieser Karte allein nicht ablesen. Moser beschreibt die Geschichte des Ortes im Jahr 1844. '
    + 'Er nennt einen Bericht von 1535 und spricht auch von noch sichtbaren Spuren (M1 A und B, S. 179–180). '
    + 'Am Burggarten fällt der Name auf. Moser verweist dafür auf ältere Lagerbücher. '
    + 'Der Name könnte sich auf eine Burg beziehen, doch auch ein anderer Ursprung ist denkbar. '
    + 'Wir müssten herausfinden, welchen Bereich die Bezeichnung damals genau meinte. '
    + 'Es wäre interessant zu prüfen, ob man die älteren Einträge heute noch im Archiv lesen kann. ';
  const first = context + 'Ich habe bei der Kirche eine Burg eingezeichnet, weil der Bericht den Chor erwähnt. '
    + 'Im Burggarten steht ein Fragezeichen für die mögliche Verbindung zwischen dem Namen und einer Burg.';
  const second = context + 'Beide Darstellungen erwähnen den Bericht von 1535. Ob die Stadt eine weitere unabhängige Quelle kannte, bleibt offen. '
    + 'Ein archäologischer Nachweis fehlt laut Stadt (M2 A, S. 4 und 13). Meine beiden Fragezeichen beziehen sich daher auf unterschiedliche Hinweise. '
    + 'Über den genauen Standort einer Burg sagen sie nichts aus.';
  await field('Mein erster Kartentext').fill(first);
  await step(page, 5);
  await pilot.getByRole('button', { name: /^Veitskirche,/ }).click();
  await pilot.getByRole('button', { name: 'Hinweis', exact: true }).click();
  await pilot.getByRole('button', { name: 'Material nachlesen', exact: true }).click();
  await pilot.getByRole('button', { name: /Stadt · 2024/ }).click();
  await pilot.getByRole('button', { name: /M2 A als Beleg setzen/ }).click();
  await field('Mein überarbeiteter Kartentext').fill(second);
  const reason = 'Das Burgzeichen schien mir zu sicher. Die beiden Texte könnten dieselbe ältere Überlieferung aufgreifen. '
    + 'Eine Untersuchung der von Moser erwähnten Spuren würde mir bei der Entscheidung helfen.';
  await field('Diese Änderung begründe ich so').fill(reason);
  await page.emulateMedia({media:'print'});
  const print = page.locator('.burg-print');
  for (const part of [first, second, reason, 'M2 A, S. 4 und 13']) await expect(print).toContainText(part);
  await page.pdf({ path: info.outputPath('kursblatt.pdf'), format: 'A4', preferCSSPageSize: true });
});

for (const width of [320, 390, 768, 1024, 1366]) {
  test('Karte bleibt bedienbar bei ' + width + ' px', async ({ page }, info) => {
    await page.setViewportSize({ width, height: width < 500 ? 780 : 900 });
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: /^Veitskirche,/ })).toBeVisible();
    await page.screenshot({path: info.outputPath('einstieg-' + width + '.png')});
    const heading = await dialog.getByRole('heading', { level: 1 }).boundingBox();
    const close = await dialog.getByRole('button', { name: 'Zur Karte / schließen' }).boundingBox();
    expect(heading!.x + heading!.width).toBeLessThanOrEqual(close!.x - 3);
    const overlaps = await dialog.locator('figure').evaluate(figure => {
      const boxes = Array.from(figure.querySelectorAll('.burg-today, .burg-point-label, .burg-credit, .burg-scale'))
        .map(n => n.getBoundingClientRect());
      return boxes.some((a, i) => boxes.slice(i + 1).some(b =>
        a.left < b.right && b.left < a.right && a.top - 3 < b.bottom && b.top - 3 < a.bottom));
    });
    expect(overlaps).toBe(false);
    await dialog.getByRole('button', { name: /^Burggarten,/ }).click();
    await dialog.getByRole('button', { name: 'Hinweis', exact: true }).click();
    await dialog.getByRole('button', { name: /M1 B als Beleg setzen/ }).click();
    await expect(dialog.getByRole('button', { name: /^Burggarten,/ })).toHaveAccessibleName(/Hinweis.*M1 B/);
    await page.screenshot({path: info.outputPath('entwurf-' + width + '.png')});
    for (const n of [1, 2, 3, 4, 5]) {
      await step(page, n);
      const overflow = await dialog.evaluate(el => [el, ...el.querySelectorAll('main,nav,header,footer,section,figure')].filter(s => s.scrollWidth > s.clientWidth + 2).map(s => s.tagName + '.' + s.className));
      expect(overflow).toEqual([]);
    }
    await dialog.getByRole('button', { name: 'Karte so übernehmen' }).click();
    await dialog.getByRole('button', { name: 'Kartenblatt ansehen', exact: true }).click();
    const sheet = dialog.getByRole('article', { name: 'Mein Kartenblatt' });
    await expect(sheet.getByRole('region', {name:'Überarbeitete Karte'})).toContainText('M1 B, S. 180');
    expect(await sheet.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  });
}
