import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const EB='00000000-0000-0000-0000-000000000005';
const ES='00000000-0000-0000-0000-000000000003';
const entry='#/learn/'+EB+'?event=eb-e02';
async function localOnly(page:Page){await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort());}
async function open(page:Page){await page.getByRole('button',{name:'Burg-Pilot öffnen',exact:true}).click();await expect(page.getByRole('dialog',{name:'Burg oder Burggarten?'})).toBeVisible();}
async function step(page:Page,n:number){await page.getByRole('navigation',{name:'Untersuchungsschritte'}).getByRole('button',{name:new RegExp('^'+n+'\\.')}).click();}
for(const level of ['sek1','kurs']){
 test('vollständiger Untersuchungsgang '+level+' mit Wiederaufnahme und Export',async({page},testInfo)=>{
  await localOnly(page);if(level==='kurs')await page.setViewportSize({width:390,height:844});
  await page.goto(entry);await open(page);await page.getByRole('combobox',{name:'Lernstufe',exact:true}).selectOption(level);
  await page.getByRole('textbox',{name:'Meine erste Vermutung',exact:true}).fill('Der Name könnte an eine Burg erinnern.');
  await step(page,2);
  await expect(page.getByRole('heading',{name:'M1 · Eine Ortsbeschreibung von 1844'})).toBeVisible();
  await expect(page.getByRole('link',{name:'M1: Vollständiges Original öffnen ↗'})).toHaveAttribute('href',/wikisource/);
  for(let i=1;i<=3;i++){
   await page.getByRole('textbox',{name:'Aussage '+i,exact:true}).fill(i===1?'Moser berichtet über eine ältere Aussage.':i===2?'Die Broschüre nennt fehlende archäologische Belege.':'Die Kirche liegt nordwestlich des Burggartens.');
   await page.getByRole('textbox',{name:'Fundstelle '+i,exact:true}).fill(['M1 A, S. 179','M2 B, S. 12','M3, Stationspunkte'][i-1]);
   await page.getByRole('combobox',{name:'Einordnung '+i,exact:true}).selectOption(i===3?'heutige Beobachtung':'überliefert');
   await page.getByRole('textbox',{name:'Grenze '+i,exact:true}).fill('Kein Nachweis genauer Burgumrisse.');
  }
  await step(page,3);await page.getByRole('textbox',{name:'Meine Abwägung',exact:true}).fill('1844 ist das Datum des gelesenen Textes. Eine gemeinsame Überlieferung ist möglich.');
  await step(page,4);await page.getByRole('textbox',{name:'Mein erster Kartentext',exact:true}).fill('Erster Kartentext: M1 A überliefert eine Burg, M2 B nennt fehlende Nachweise.');
  await page.reload();await open(page);
  await expect(page.getByRole('combobox',{name:'Lernstufe',exact:true})).toHaveValue(level);
  await expect(page.getByRole('textbox',{name:'Mein erster Kartentext',exact:true})).toHaveValue(/Erster Kartentext/);
  await step(page,5);await page.getByRole('button',{name:'Vergleichsvorschlag ansehen',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Eine mögliche begründete Antwort'})).toBeVisible();
  await page.getByRole('checkbox').first().check();
  await page.getByRole('textbox',{name:'Mein überarbeiteter Kartentext',exact:true}).fill('Überarbeitet: M1 A (S. 179) berichtet 1844 über 1535. Die heutige Karte beweist keinen Burgbau.');
  await page.getByRole('textbox',{name:'Diese Änderung begründe ich so',exact:true}).fill('Ich trenne die Zeitebenen und begrenze die Aussage mit M2 B.');
  await page.getByRole('textbox',{name:'Transfer: Ein anderer Ortsname',exact:true}).fill('Der Name Römerweg genügt nicht. Ich benötige datierte archäologische Befunde.');
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Arbeitsstand exportieren',exact:true}).click();
  const file=await download;expect(file.suggestedFilename()).toBe('chronotop-burg-'+level+'.md');
  const output=await readFile((await file.path())!,'utf8');
  for(const text of ['Erster Kartentext:','Überarbeitet:','M1 A, S. 179','Römerweg','1844','https://de.wikisource.org','## Überarbeiteter Kartentext'])expect(output).toContain(text);
  expect(output).toContain('\n\n## Erster Kartentext\n\n');
  await testInfo.attach('Ergebnisexport',{body:output,contentType:'text/markdown'});
  await page.screenshot({path:testInfo.outputPath('revision-'+level+'.png')});
  const overflow=await page.getByRole('dialog').evaluate(el=>el.scrollWidth>el.clientWidth+1);expect(overflow).toBe(false);
  await step(page,2);await expect(page.getByRole('textbox',{name:'Fundstelle 1',exact:true})).toHaveValue('M1 A, S. 179');
 });
}
test('Stufenwechsel, Modulwechsel und Kartensprung erhalten getrennte Arbeitsstände',async({page})=>{
 await localOnly(page);await page.goto(entry+'&from=1933&to=1945');await open(page);
 await page.getByRole('textbox',{name:'Meine erste Vermutung',exact:true}).fill('Sek-I-Idee');
 await page.getByRole('combobox',{name:'Lernstufe',exact:true}).selectOption('kurs');
 await expect(page.getByRole('textbox',{name:'Meine erste Vermutung',exact:true})).toHaveValue('');
 await page.getByRole('textbox',{name:'Meine erste Vermutung',exact:true}).fill('Kurs-Idee');
 await step(page,2);await page.getByRole('button',{name:'Ortsbezüge auf der Karte ansehen',exact:true}).click();
 await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page).not.toHaveURL(/from=|to=/);await expect(page).toHaveURL(/event=eb-e02/);
 await page.goto('#/learn/'+ES+'?event=es-e01');await expect(page.getByRole('button',{name:'Burg-Pilot öffnen',exact:true})).toHaveCount(0);
 await page.goto(entry);await open(page);await page.getByRole('combobox',{name:'Lernstufe',exact:true}).selectOption('sek1');
 await expect(page.getByRole('textbox',{name:'Meine erste Vermutung',exact:true})).toHaveValue('Sek-I-Idee');
 await page.getByRole('combobox',{name:'Lernstufe',exact:true}).selectOption('kurs');await step(page,1);
 await expect(page.getByRole('textbox',{name:'Meine erste Vermutung',exact:true})).toHaveValue('Kurs-Idee');
});
test('Speicherfehler bleibt sichtbar und Export rettet den Sitzungsentwurf',async({page})=>{
 await page.addInitScript(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('chronotop.investigation.'))throw new DOMException('full','QuotaExceededError');return original.call(this,k,v);};});
 await localOnly(page);await page.goto(entry);await open(page);
 await page.getByRole('textbox',{name:'Meine erste Vermutung',exact:true}).fill('Nur in der Sitzung');
 await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Browserspeicher');
 await page.getByRole('button',{name:'Zur Hauptkarte',exact:true}).click();await open(page);
 await expect(page.getByRole('textbox',{name:'Meine erste Vermutung',exact:true})).toHaveValue('Nur in der Sitzung');
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Arbeitsstand exportieren',exact:true}).click();
 const output=await readFile((await (await pending).path())!,'utf8');expect(output).toContain('Nur in der Sitzung');
});

test('älterer zweiter Tab erhält Text nach bloßer Navigation; Kartensteuerung ohne Überdeckung',async({page})=>{
 await localOnly(page);await page.goto(entry);
 const controls=[page.getByRole('button',{name:'Burg-Pilot öffnen',exact:true}),page.getByRole('button',{name:'Filter',exact:true}),page.getByRole('combobox',{name:'Kartendarstellung auswählen',exact:true})];
 const boxes=await Promise.all(controls.map(c=>c.boundingBox()));
 for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){
  const x=boxes[a]!,y=boxes[b]!;expect(x.x<y.x+y.width&&x.x+x.width>y.x&&x.y<y.y+y.height&&x.y+x.height>y.y).toBe(false);
 }
 await page.getByRole('button',{name:'Filter',exact:true}).click();
 await expect(page.locator('[data-chronotop-filter-sheet]')).toBeVisible();
 await controls[0].click({trial:true});
 await controls[2].click({trial:true});
 await page.getByRole('button',{name:'Filter',exact:true}).click();
 await open(page);const other=await page.context().newPage();await localOnly(other);await other.goto(entry);await open(other);
 await step(page,4);await page.getByRole('textbox',{name:'Mein erster Kartentext',exact:true}).fill('Neuer Text aus dem ersten Tab');
 await step(other,2);await other.getByRole('combobox',{name:'Lernstufe',exact:true}).selectOption('sek1');
 await page.reload();await open(page);await step(page,4);
 await expect(page.getByRole('textbox',{name:'Mein erster Kartentext',exact:true})).toHaveValue('Neuer Text aus dem ersten Tab');
 await other.close();
});

// SC 1.4.3: visible text must retain at least 4.5:1 contrast, including hover/focus.
for (const level of ['sek1','kurs']) {
 test('lesbarer Kontrast aktiver Untersuchungsschritte bei Hover und Tastatur: '+level, async ({page}) => {
  await localOnly(page); await page.goto(entry); await open(page);
  await page.getByRole('combobox',{name:'Lernstufe',exact:true}).selectOption(level);
  const navigation=page.getByRole('navigation',{name:'Untersuchungsschritte'});
  for (let n=1;n<=5;n++) {
   await step(page,n);
   const active=navigation.getByRole('button',{name:new RegExp('^'+n+'\\.')});
   await expect(active).toHaveAttribute('aria-current','step');
   const readable=async (state:string) => {
    const ratio=await active.evaluate(el=>{
     const style=getComputedStyle(el);
     const luminance=(css:string)=>{
      const channels=(css.match(/[\d.]+/g)??[]).map(Number);
      if(channels.length<3||(channels.length===4&&channels[3]!==1))throw Error('Opaque RGB colors required');
      const linear=channels.slice(0,3).map(c=>{const s=c/255;return s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4;});
      return linear[0]*0.2126+linear[1]*0.7152+linear[2]*0.0722;
     };
     const fg=luminance(style.color),bg=luminance(style.backgroundColor);
     return (Math.max(fg,bg)+0.05)/(Math.min(fg,bg)+0.05);
    });
    expect(ratio,level+' Schritt '+n+' '+state).toBeGreaterThanOrEqual(4.5);
   };
   await active.hover(); await readable('Hover');
   await page.mouse.move(1,1); await readable('Normal');
   await active.focus(); await active.press('Tab'); await page.keyboard.press('Shift+Tab');
   await expect(active).toBeFocused(); await readable('Tastaturfokus');
  }
 });
}
