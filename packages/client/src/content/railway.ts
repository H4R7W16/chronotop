import type { Level } from '../investigations/model.js';
import type { Town } from './railRegion.js';
export * from './railRegion.js';

export const railYears = [1844, 1847, 1887, 1913] as const;
export type Year = typeof railYears[number];
export type View = 'both' | Town;
export { levels, type Level } from '../investigations/model.js';
export const layers = { traffic: 'Verkehr', work: 'Wirtschaft', base: 'Ortsplan heute' };
export type Layers = Record<keyof typeof layers, boolean>;
export type Panel = { town: Town; year: Year };

export function panels(view: View, year: Year, peer: Year): [Panel, Panel] {
  if (view === 'both') return [{ town: 'es', year }, { town: 'eb', year }];
  const other = peer !== year ? peer : year === 1844 ? 1847 : 1844;
  return [{ town: view, year: other }, { town: view, year }];
}

export const chronology: Record<Year, string> = {
  1844: 'Vor dem ersten Zug',
  1847: 'Die Strecke öffnet',
  1887: 'Vier Jahrzehnte später',
  1913: 'Neue Standorte',
};
export const sourceIds = ['E1','E2','E3','E4','E5','E6','B1','B2','B3','B4','B5','B6'] as const;
export type SourceId = typeof sourceIds[number];
export type Illustration = {
  src: string; width: number; height: number; crop?: string; alt: string; credit: string; url: string;
};
export type Material = {
  town: Town;
  workId?: string;
  /** Erstes Vergleichsjahr, in dem das Material angeboten wird. Kein Entstehungsdatum. */
  since: Year;
  date: string;
  title: string;
  kind: string;
  text: string;
  quote?: string;
  image?: Illustration;
  citation: string;
  url: string;
  limit: string;
  prompt: string;
  deepen: string;
};

const cityEs = 'https://stadtgefaehrten.esslingen.de/start/mwb/ergebnispraesentation.html';
const cityEb = 'https://www.ebersbach.de/resources/02%20Datenobjekte/PDF-Dateien/Stadtarchiv/Geschichtspfad%20Ebersbach%20an%20der%20Fils_web.pdf';
const pathCitation = 'Stadt Ebersbach an der Fils / Uwe Geiger, Geschichtspfad Ebersbach an der Fils, PDF-Fassung 2024, S. ';
const cityCitation = 'Stadt Esslingen, Stadtgefährten, Mettingen, Weil, Brühl, Ergebnispräsentation, ';
export const sourceBook: Record<SourceId, Material> = {
  E1: {
    town: 'es', since: 1844, date: 'seit 1840', title: 'Metall fürs Weben', kind: 'Amtsbeschreibung · 1845',
    quote: 'Die Fabrik von Weberblättern von J. Salzer u. Comp. (seit 1840) liefert gesuchte Fabrikate aus Messing und Stahl […]',
    text: 'Ein Weberblatt ist ein Kamm im Webstuhl. Zwischen seinen Zähnen laufen Fäden. Die Beschreibung erschien 1845 und blickt auf die Zeit vor der Bahn zurück.',
    image: {
      src: 'rail/esslingen-114.png', width: 2500, height: 4400, crop: '380 577 1985 406',
      alt: 'Seite 114, Frakturdruck. Der Absatz nennt Salzer, 1840, Messing und Stahl.',
      credit: 'Oberamtsbeschreibung Eßlingen, S. 114 · gemeinfrei · Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:OAE%C3%9Flingen_114.png',
    },
    citation: 'Königlich statistisch-topographisches Bureau (Hg.), Beschreibung des Oberamts Eßlingen, 1845, Kapitel B 1, S. 114. Transkription bei Wikisource.',
    url: 'https://de.wikisource.org/wiki/Beschreibung_des_Oberamts_E%C3%9Flingen/Kapitel_B_1',
    limit: 'Ein einzelner Betrieb verrät wenig über die Größe des gesamten Gewerbes oder die Löhne.',
    prompt: 'Was wurde in Esslingen schon vor dem ersten Zug hergestellt?',
    deepen: 'Wie verändert der Eintrag die These, erst die Bahn habe Industrie nach Esslingen gebracht?',
  },
  E2: {
    town: 'es', since: 1847, date: '1845–1847', title: 'Die ersten Lokomotiven', kind: 'Stadtgeschichte · Rückblick',
    text: '1845 fuhren Züge von Cannstatt nach Esslingen, ab Dezember 1846 auch bis Plochingen. Im März 1846 wurde die Maschinenfabrik Esslingen gegründet. Sie baute ihr Werk am Neckar nahe der Pliensaubrücke. Im Oktober 1847 lieferte sie die ersten Lokomotiven an die württembergische Staatsbahn.',
    workId: 'stadt-esslingen', citation: cityCitation + 'Zeittafel 1845 und 1846/1847.', url: cityEs,
    limit: 'Die zeitliche Reihenfolge erklärt für sich allein noch keine Standortwahl. Auch über die Verteilung der Gewinne sagt sie wenig.',
    prompt: 'Welche zwei verschiedenen Rollen spielte die Bahn für das Werk?',
    deepen: 'Trenne den Anschluss ans Schienennetz von der Nachfrage der Staatsbahn. Wie könntest du beide Einflüsse prüfen?',
  },
  E3: {
    town: 'es', since: 1847, date: '1845/46', title: 'Wer bezahlte das Werk?', kind: 'Biografie · 1977',
    text: 'Die Regierung schrieb 1845 den Bau einer Fabrik für Eisenbahnmaterial aus. Emil Kessler erhielt den Zuschlag. Er und 24 weitere Geldgeber gründeten das Unternehmen mit 300.000 Gulden. Der Staat lieh ihnen weitere 200.000 Gulden. Der Historiker Hans Jaeger nennt für den Betriebsbeginn 450 Arbeiter.',
    citation: 'Hans Jaeger, Kessler, Emil von, in Neue Deutsche Biographie, Bd. 11, 1977, Abschnitt „Leben“.', url: 'https://www.deutsche-biographie.de/sfz40687.html',
    limit: 'Die Biografie erzählt vom Unternehmer. Sie enthält hier keine Aussagen der Beschäftigten über ihre Arbeitsbedingungen.',
    prompt: 'Wer musste handeln, damit aus dem Plan eine Fabrik wurde?',
    deepen: 'Welches Gewicht würdest du dem Kredit gegenüber dem Bahnanschluss geben? Unterscheide Finanzierung und Auftrag.',
  },
  E4: {
    town: 'es', since: 1847, date: 'Mitte 19. Jh.', title: 'Der Blick auf die Fabrik', kind: 'Zeitgenössische Ansicht · undatiert',
    text: 'Suche die Brücke, die langen Werkhallen und die Wagen im Vordergrund. Achte darauf, was das Bild groß zeigt und was kaum zu sehen ist.',
    image: {
      src: 'rail/maschinenfabrik-esslingen.jpg', width: 1401, height: 768,
      alt: 'Ansicht der Maschinenfabrik im Neckartal. Links eine Brücke, in der Mitte langgestreckte Hallen, davor Wagen auf Gleisen und Rauch.',
      credit: 'Urheber unbekannt · gemeinfrei laut Wikimedia Commons · Reproduktion nach Bernd Beck, S. 78', url: 'https://commons.wikimedia.org/wiki/File:Maschinenfabrik_Esslingen_Mitte_19_Jhdt-2.jpg',
    },
    citation: 'Maschinenfabrik Esslingen, Mitte des 19. Jahrhunderts. Urheber unbekannt. Reproduktion aus Bernd Beck, Schwäbische Eisenbahn, S. 78, via Wikimedia Commons.',
    url: 'https://commons.wikimedia.org/wiki/File:Maschinenfabrik_Esslingen_Mitte_19_Jhdt-2.jpg',
    limit: 'Die Ansicht lässt sich keinem genauen Jahr zuordnen. Sie ist weder ein maßstäblicher Plan noch ein Bericht aus dem Arbeitsalltag.',
    prompt: 'Welche Nähe kannst du im Bild zeigen? Was vermutest du nur?',
    deepen: 'Welche Wirkung hat der gewählte Blick auf die Fabrik? Wo würde eine Karte deine Bilddeutung stützen?',
  },
  E5: {
    town: 'es', since: 1887, date: '1869', title: 'Hilfe für Familien', kind: 'Historische Forschung · 2014',
    text: 'Die Maschinenfabrik richtete 1869 einen Unterstützungsfonds ein. Aus diesem Geldtopf konnte Hilfe bewilligt werden, wenn Beschäftigte dauerhaft nicht mehr arbeiten konnten. Bei einem Todesfall sollte er die Angehörigen versorgen.',
    citation: 'Katja Lutz, Die evangelische Kirche in Württemberg während der Industrialisierung, Dissertation, Universität Stuttgart, 2014, S. 152.',
    url: 'https://elib.uni-stuttgart.de/server/api/core/bitstreams/360fca04-2c48-40eb-89fe-265f12eaed2d/content#page=152',
    limit: 'Wir kennen den Zweck des Fonds. Offen bleiben Höhe und Häufigkeit der Zahlungen sowie die Lage der abgewiesenen Familien.',
    prompt: 'Für wen könnte dieser Fonds wichtig gewesen sein? Was müsstest du noch wissen?',
    deepen: 'Welchen Unterschied macht es für dein Urteil, ob eine Leistung beantragt werden konnte oder garantiert war?',
  },
  E6: {
    town: 'es', since: 1913, date: 'um 1900–1913', title: 'Platz für ein neues Werk', kind: 'Stadtgeschichte · Rückblick',
    text: 'Um 1900 wurde es am alten Standort eng. 1913 befand sich die Maschinenfabrik auf den Kiesäckern in Mettingen. Die Stadtgeschichte beschreibt, wie der Bau dort die Nutzung des Talbodens veränderte. Industrie, Handwerk und Wohnhäuser beanspruchten zunehmend landwirtschaftliche Flächen.',
    workId: 'stadt-esslingen', citation: cityCitation + 'Zeittafel um 1900 und 1913 sowie Abschnitt zur Flächennutzung.', url: cityEs,
    limit: 'Die Darstellung nennt mehrere Nutzungen. Wie viel Ackerland allein für das Werk verloren ging, bleibt offen. E2 stammt aus derselben Darstellung.',
    prompt: 'Wie könnten eine Bauernfamilie und die Werksleitung dieselbe Fläche bewerten?',
    deepen: 'Nach welchen Maßstäben ließe sich der wirtschaftliche Nutzen eines Werks gegen Flächenverlust abwägen?',
  },
  B1: {
    town: 'eb', since: 1844, date: '1844', title: 'Arbeit an der Straße', kind: 'Amtsbeschreibung · 1844',
    quote: 'Fuhrleute und Weber sind zahlreich […]',
    text: 'Fuhrleute transportierten Waren mit Wagen und Zugtieren. Weber stellten Stoffe her. In der Beschreibung steht auch, dass viele Gewerbetreibende daneben Feldbau betrieben.',
    image: {
      src: 'burg/moser-179.png', width: 2600, height: 4495, crop: '193 805 2035 324',
      alt: 'Seite 179, Frakturdruck. Im Absatz zu den Gewerben werden Fuhrleute und Weber genannt.',
      credit: 'Oberamtsbeschreibung Göppingen, S. 179 · gemeinfrei · Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:OAG%C3%B6ppingen_179.png',
    },
    citation: 'Rudolph Friedrich von Moser, Beschreibung des Oberamts Göppingen, 1844, Kapitel B 10, S. 179. Transkription bei Wikisource.',
    url: 'https://de.wikisource.org/wiki/Beschreibung_des_Oberamts_G%C3%B6ppingen/Kapitel_B_10',
    limit: '„Zahlreich“ ist keine genaue Zahl. Moser sagt hier auch nichts über den Verdienst der Fuhrleute.',
    prompt: 'Für wen war der Verkehr auf der Straße besonders wichtig? Warum?',
    deepen: 'Wie könnte die Kombination von Feldbau und Gewerbe einen Wandel des Transports abfedern?',
  },
  B2: {
    town: 'eb', since: 1847, date: '11. Oktober 1847', title: 'Am neuen Bahnhof', kind: 'Geschichtspfad · Rückblick',
    text: 'Am 11. Oktober 1847 öffnete die Strecke Plochingen–Süßen. Damit nahm auch der Bahnhof Ebersbach den Betrieb auf. Zu Beginn fuhren jeden Tag drei Züge pro Richtung.',
    workId: 'geschichtspfad-ebersbach', citation: pathCitation + '42, Station 25.', url: cityEb + '#page=42',
    limit: 'Der Fahrplan sagt nichts über Fahrpreise oder darüber, wer sich die Reise leisten konnte.',
    prompt: 'Was wurde dadurch möglich? Welche Angaben brauchst du für eine Aussage über die Fahrgäste?',
    deepen: 'Woran ließe sich messen, ob ein Bahnanschluss die Mobilität verschiedener Gruppen tatsächlich vergrößerte?',
  },
  B3: {
    town: 'eb', since: 1847, date: '1846/47 und danach', title: 'Der Weg der Waren', kind: 'Geschichtspfad · Rückblick',
    text: 'Die Stadt beschreibt zwei Veränderungen. Beim Bau der Gleise 1846/47 wurde der Ort geteilt. Als Güter zunehmend mit dem Zug fuhren, fiel eine wichtige Verdienstmöglichkeit in Ebersbach weg.',
    workId: 'geschichtspfad-ebersbach', citation: pathCitation + '5.', url: cityEb + '#page=5',
    limit: 'Der Rückblick beziffert den Verlust nicht. Wann und wie stark er einzelne Familien traf, lässt er offen.',
    prompt: 'Lies auch B1. Welche Gruppe könnte Aufträge verloren haben? Warum ist das eine Vermutung?',
    deepen: 'Unterscheide die räumliche Trennung durch den Bau von einer wirtschaftlichen Folge der Verkehrsverlagerung.',
  },
  B4: {
    town: 'eb', since: 1887, date: '1885–1887', title: 'Die Weberei am Ortsrand', kind: 'Geschichtspfad · Rückblick',
    text: '1885 warb Bürgermeister Frank für die Ansiedlung von Industrie. 1887 nahm die Baumwollspinnerei und -weberei Martin & Söhne aus Chur in Ebersbach mit 250 Webstühlen den Betrieb auf.',
    workId: 'geschichtspfad-ebersbach', citation: pathCitation + '28, Station 15.', url: cityEb + '#page=28',
    limit: '250 Webstühle sind keine Zahl von Arbeitsplätzen. Was die Firma bei der Standortwahl entschied, erfahren wir hier nur zum Teil.',
    prompt: 'Wie viele Jahre lagen zwischen Bahnhof und Fabrik? Wer wurde vor der Eröffnung aktiv?',
    deepen: 'Vergleiche die Rolle lokaler Initiative mit der Rolle des Bahnanschlusses. Welche Entscheidung bleibt unbelegt?',
  },
  B5: {
    town: 'eb', since: 1887, date: 'Industriezeit', title: 'Rohstoffe kommen an', kind: 'Geschichtspfad · Rückblick',
    text: 'Die Tafel zum Bahnhof beschreibt auch den Güterverkehr. Einen großen Teil der Rohstoffe, die Ebersbacher Betriebe verarbeiteten, brachten Züge in den Ort.',
    workId: 'geschichtspfad-ebersbach', citation: pathCitation + '42, Station 25.', url: cityEb + '#page=42',
    limit: 'Der Text nennt weder ein Anfangsjahr noch einzelne Betriebe. Er belegt keinen bestimmten Transport zu Martin & Söhne im Jahr 1887.',
    prompt: 'Was konnte der Transport per Zug für eine Fabrik bedeuten? Was müsste ein Frachtbrief belegen?',
    deepen: 'Ist die Bahn hier Voraussetzung, Folge der Nachfrage oder beides? Entwirf eine Gegenprobe.',
  },
  B6: {
    town: 'eb', since: 1913, date: '1880–1910', title: 'Ein Ort wächst', kind: 'Zahlen aus dem Geschichtspfad',
    text: '1880 lebten in Ebersbach 1.501 Menschen, 1910 waren es 2.804. Die Stadt verbindet die Zeit ab 1887 mit einer besseren wirtschaftlichen Lage und dem Bau von Fabriken.',
    workId: 'geschichtspfad-ebersbach', citation: pathCitation + '5.', url: cityEb + '#page=5',
    limit: 'Die Zahl der Einwohner misst weder den Wohlstand einzelner Familien noch die Gründe für das Wachstum. Der letzte Wert stammt von 1910.',
    prompt: 'Welches Wort im Rückblick ist schon eine Bewertung? Welche zweite Zahl würdest du dir wünschen?',
    deepen: 'Prüfe, wie weit die Einwohnerzahlen die wirtschaftliche Deutung der Stadt stützen. Welche Daten könnten ihr widersprechen?',
  },
};

// The map layers are cumulative. Anchors reference a locality, not a historic parcel.
// Pixel coordinates share the SVG projection of public/rail (1000 × 520).
type Site = {
  id: string; label: string; layer: 'traffic' | 'work'; point: [number, number];
  caption: [number, number]; sources: SourceId[];
};
const sites: Record<Town, Site[]> = {
  es: [
    { id: 'trade', label: 'Gewerbe', layer: 'work', point: [808,248], caption: [745,111], sources: ['E1'] },
    { id: 'access', label: 'Bahnanschluss', layer: 'traffic', point: [584,309], caption: [387,240], sources: ['E2','E4'] },
    { id: 'works', label: 'Maschinenfabrik', layer: 'work', point: [685,350], caption: [677,429], sources: ['E2','E3','E4','E5'] },
    { id: 'mettingen', label: 'Mettingen', layer: 'work', point: [153,96], caption: [362,85], sources: ['E6'] },
  ],
  eb: [
    { id: 'market', label: 'Straßengewerbe', layer: 'work', point: [456,275], caption: [601,412], sources: ['B1','B3','B6'] },
    { id: 'station', label: 'Bahnhof', layer: 'traffic', point: [517,222], caption: [664,122], sources: ['B2','B3','B5'] },
    { id: 'mill', label: 'Weberei', layer: 'work', point: [345,274], caption: [225,135], sources: ['B4','B5'] },
  ],
};
export function stationsFor(town: Town, year: Year, selected: Layers) {
  return sites[town].filter(s => selected[s.layer])
    .map(s => ({
      ...s,
      label: s.id === 'works' && year === 1913 ? 'Erstes Werk' : s.label,
      sources: s.sources.filter(id => sourceBook[id].since <= year),
    }))
    .filter(s => s.sources.length);
}

export const stopNotes: Record<Town, Record<Year, [string, SourceId]>> = {
  es: {
    1844: ['Eine Fabrik verarbeitet Metall für Webstühle.', 'E1'],
    1847: ['Die Maschinenfabrik liefert Lokomotiven an die Staatsbahn.', 'E2'],
    1887: ['Seit 1869 gibt es im Werk einen Unterstützungsfonds.', 'E5'],
    1913: ['Die Maschinenfabrik hat einen neuen Standort in Mettingen.', 'E6'],
  },
  eb: {
    1844: ['Moser nennt Fuhrleute und Weber im Ort.', 'B1'],
    1847: ['In Ebersbach halten täglich drei Züge je Richtung.', 'B2'],
    1887: ['Martin & Söhne beginnen mit 250 Webstühlen.', 'B4'],
    1913: ['Die Stadt zählt 1910 mehr als 2.800 Einwohner.', 'B6'],
  },
};
export const relations = ['ermöglicht', 'erschwert', 'verstärkt', 'geht zeitlich voraus', 'steht im Zusammenhang mit'] as const;
export const strengths = ['Vermutung', 'am Material begründet', 'Zusammenhang offen'] as const;
export const signs = ['offen', 'Chance', 'Belastung', 'beides'] as const;
export interface Link {
  id: string;
  from: SourceId | '';
  to: SourceId | '';
  cause: string;
  effect: string;
  relation: typeof relations[number];
  strength: typeof strengths[number];
  perspective: string;
  sign: typeof signs[number];
  reason: string;
}
export const newLink = (id: string): Link => ({
  id, from: '', to: '', cause: '', effect: '', relation: 'ermöglicht', strength: 'Vermutung', perspective: '', sign: 'offen', reason: '',
});

// Compare the dates of the evidence, not the broad map windows (e.g. 1869 and 1887).
const periods: Partial<Record<SourceId, [number, number]>> = {
  E1: [1840,1844], E2: [1845,1847], E3: [1845,1846], E5: [1869,1869], E6: [1900,1913],
  B1: [1844,1844], B2: [1847,1847], B3: [1846,1847], B4: [1885,1887], B6: [1880,1910],
};

export function explainLink(link: Link, level: Level) {
  const { from, to } = link;
  if (!from || !to) return 'Wähle zwei Befunde. Erkläre dann, wie der erste zum zweiten beigetragen haben könnte.';
  if (from === to) return 'Wähle zwei verschiedene Befunde, damit du eine Verbindung prüfen kannst.';
  const pair = [from, to];
  if (pair.includes('E4')) return 'Die Ansicht ist nur grob datiert. Was erkennst du auf dem Bild und was deutest du hinein?';
  if (pair.includes('B5')) return 'Für die Rohstofflieferungen fehlt ein genaues Jahr. Welche Reihenfolge kannst du belegen?';
  const a = sourceBook[from], b = sourceBook[to];
  const first = periods[from], second = periods[to];
  if (first && second && first[0] > second[1] && to !== 'B3')
    return 'Prüfe die Reihenfolge. Der zweite Befund liegt früher. Tausche die Richtung oder erkläre, welche Zeit du meinst.';
  if (from === 'B2' && to === 'B4')
    return 'Zwischen Bahnhof und Weberei liegen 40 Jahre. Was könnte außer der Bahn noch eine Rolle gespielt haben?';
  if (pair.includes('B6'))
    return 'B6 vergleicht die Bevölkerung 1880 und 1910. Was lässt sich daraus über Wohlstand sagen und was bleibt offen?';
  if (from === 'E2' && to === 'E6')
    return 'Die beiden Angaben stammen aus derselben Stadtgeschichte. Was könnte eine unabhängige Quelle beitragen?';
  if (first && second && first[1] >= second[0] && a.town !== b.town)
    return 'Beide Orte erscheinen im gleichen Zeitfenster. Beweist das, dass die eine Entwicklung die andere auslöste?';
  if (a.town === 'eb' && b.town === 'eb')
    return pair.includes('B1') ? 'Wer könnte Aufträge verloren haben? Moser schreibt vor dem Bahnbau. Welche spätere Angabe brauchst du?' :
        'Beide Angaben stammen aus dem städtischen Geschichtspfad. Welcher unabhängige Beleg würde helfen?';
  if (a.town !== b.town) return 'Was verbindet die beiden Orte konkret? Prüfe, ob eher ein Vergleich als eine Ursache vorliegt.';
  return level === 'kurs'
    ? 'Formuliere eine alternative Erklärung. Welche weitere Quelle könnte zwischen beiden Erklärungen entscheiden?'
    : 'Welcher Satz oder Bildausschnitt stützt deinen Pfeil? Prüfe, ob es noch einen anderen Grund geben könnte.';
}

export const criteria = ['Einkommen', 'Mobilität', 'soziale Absicherung', 'Flächennutzung'] as const;
export interface Study {
  visited?: number;
  step: number;
  year: Year;
  peer: Year;
  view: View;
  layers: Layers;
  observations: Record<string, string>;
  hypothesis: string;
  active: SourceId;
  comparing: boolean;
  pair: Record<Town, SourceId>;
  compared: Record<string, string>;
  notes: Partial<Record<SourceId, string>>;
  pins: SourceId[];
  links: Link[];
  criteria: string[];
  standard: string;
  judgment: string;
  counter: string;
  revision: string;
}

export const studyState = (): Study => ({
  step: 0, year: 1847, peer: 1844, view: 'both',
  layers: { traffic: true, work: true, base: true }, observations: {}, hypothesis: '',
  active: 'E2', comparing: false, pair: { es:'E2', eb:'B2' }, compared: {},
  notes: {}, pins: [], links: [newLink('1')], criteria: [], standard: '',
  judgment: '', counter: '', revision: '',
});
