import { regionIds } from '../content/railRegion.js';
import { makeComparison } from './comparison.js';

const book = {
  workId: 'stadtgeschichte-heilbronn',
  kind: 'Stadtgeschichte', created: '1998', subject: 'Heilbronn · 1892',
  url: 'https://stadtarchiv.heilbronn.de/fileadmin/daten/stadtarchiv/online-publikationen/28-gr36-helibrunna-heilbronn.pdf#page=149',
  citation: 'Christhard Schrenk, Hubert Weckbach und Susanne Schlösser, Von Helibrunna nach Heilbronn. Eine Stadtgeschichte, 1998, S. 147. Stadtarchiv Heilbronn, CC BY-SA 3.0 DE. Inhalt zusammengefasst.',
};

export const current = makeComparison({
  id: 'strom', title: 'Strom für alle?', region: 'Neckar und Main · 1891–1892',
  question: 'Wen erreichte der Strom aus Lauffen 1891 und 1892?',
  modules: [regionIds.es], event: 'nf-e08', icon: 'bolt', button: 'Strom', duration: '20–30 Min.',
  image: 'strom/Lauffen-Frankfurt_1891c.jpg',
  imageAlt: 'Tor mit Fahnen und Schildern der Maschinenfabrik Oerlikon und der Allgemeinen Elektricitäts-Gesellschaft. Auf dem Bogen steht „Kraftübertragung Lauffen–Frankfurt“, darunter „175 Km“.',
  opening: {
    sek1: 'Schau auf die Schilder am Tor. Welche Strecke nennen sie? Was vermutest du über die Menschen, die diesen Strom nutzen konnten?',
    kurs: 'Unterscheide die sichtbaren Angaben von der Wirkung, die die ausstellenden Firmen erzielen wollten. Welche Vermutung über die Reichweite legt das Bild nahe?',
  },
  origin: { name: 'Lauffen am Neckar', point: [55, 84] },
  places: [
    { id: 'frankfurt', name: 'Frankfurt am Main', year: '1891', point: [19, 20], sources: ['S1','S2'],
      prompt: {
        sek1: 'Was wurde in Frankfurt mit Strom aus Lauffen betrieben? Nenne den genauen Ort.',
        kurs: 'Wie weit reicht die Aussage des Fotos? Prüfe am Rückblick, welche Nutzung sich für welchen Teil Frankfurts nachweisen lässt.',
      } },
    { id: 'heilbronn', name: 'Heilbronn', year: '1892', point: [68, 51], sources: ['S3','S4'],
      prompt: {
        sek1: 'Wo begegneten Menschen dem elektrischen Licht? Was bedeutete der Preis für eine Familie?',
        kurs: 'Trenne den Zugang zur Straßenbeleuchtung vom privaten Verbrauch. Wie weit trägt der Lohnvergleich?',
      } },
  ],
  sources: [
    { id: 'S1', title: 'Am Ausstellungstor', kind: 'Fotografie', subject: 'Frankfurt · 1891', created: '1891',
      text: 'Am Eingang der Internationalen Elektrotechnischen Ausstellung stehen die Namen zweier Firmen. Der Bogen nennt Lauffen und Frankfurt. Die Tafel darunter nennt eine Entfernung.',
      help: { sek1: 'Welche Information verrät das Schild „175 Km“? Suche im Bild eine Angabe zur Zahl der versorgten Wohnungen.',
        kurs: 'Unterscheide die Inschrift einer Werbeinszenierung von einem Messprotokoll. Wer spricht auf dem Tor?' },
      citation: 'Eingang zur Internationalen Elektrotechnischen Ausstellung in Frankfurt am Main, 1891. Fotografie, Urheber unbekannt. Wikimedia Commons, dort als gemeinfrei ausgewiesen. Der genaue Aufnahmetag ist unklar.',
      url: 'https://commons.wikimedia.org/wiki/File:Lauffen-Frankfurt_1891c.jpg' },
    { id: 'S2', title: 'Licht und Wasser', kind: 'Technikgeschichte', subject: 'Frankfurt · 1891', created: '2020',
      text: 'Im Spätsommer 1891 gelangte Strom aus Lauffen über eine rund 175 Kilometer lange Leitung auf das Frankfurter Ausstellungsgelände. Dort versorgte er 1.000 Glühlampen am Eingang und eine Pumpe für einen künstlichen Wasserfall.',
      help: { sek1: 'Unterstreiche gedanklich die Ortsangabe. Wo genau standen die Lampen?',
        kurs: 'Trenne die im Rückblick beschriebenen Verbraucher von weiteren denkbaren Abnehmern. Wie würdest du die Zahl der privaten Anschlüsse ermitteln?' },
      citation: 'VDE, Geschichte der Elektrotechnik, Drehstromübertragung Lauffen-Frankfurt, 5. Juni 2020, Einleitung und Beschreibung. Inhalt zusammengefasst.',
      url: 'https://www.vde.com/de/geschichte/karte/baden-wuerttemberg/drehstromuebertragung-lauffen-frankfurt' },
    { id: 'S3', title: 'Licht an der Bahnhofstraße', ...book,
      text: 'Am 16. Januar 1892 brannten in der Heilbronner Bahnhofstraße elektrische Bogenlampen. Der Strom kam aus Lauffen. Am Stadtrand endete die Freileitung. Von dort aus verteilten Kabel den Strom in der Stadt.',
      help: { sek1: 'Denke an jemanden, der abends vom Bahnhof nach Hause geht. An welcher Stelle weißt du etwas über das Licht?',
        kurs: 'Welche verschiedenen Aussagen lassen sich über die Verteilung im Stadtraum und einzelne Anschlüsse treffen?' } },
    { id: 'S4', title: 'Was kostete Licht?', ...book,
      text: 'Die Stadtgeschichte vergleicht den Preis einer Kilowattstunde Strom mit dem Lohn eines Facharbeiters für drei Stunden. Für eine Glühbirne hätte er zwei Tageslöhne aufbringen müssen.',
      help: { sek1: 'Eine Kilowattstunde ist eine Menge Energie. Wofür müsste eine Familie bezahlen, wenn sie zu Hause Licht wollte?',
        kurs: 'Was erfährst du über die Erschwinglichkeit? Welche Daten über Löhne, Haushalte und tatsächlichen Verbrauch fehlen?' } },
  ],
  contrast: {
    sek1: 'Vergleiche, wer das Licht am Ausstellungstor und wer das Licht in der Bahnhofstraße nutzen konnte.',
    kurs: 'Vergleiche die Reichweite der Vorführung mit dem Zugang zu öffentlicher Beleuchtung und privatem Strom. Berücksichtige die Interessen hinter dem Foto.',
  },
  challenge: 'Ein Museum plant die Überschrift „175 Kilometer weit – jetzt hat jeder Strom“. Was würdest du daran ändern?',
  explain: {
    sek1: 'Schreibe einen kurzen Text für die Museumskarte. Nenne beide Orte, die Jahre und eine Frage, die offenbleibt.',
    kurs: 'Formuliere einen Kartentext, der technische Entfernung und gesellschaftliche Reichweite unterscheidet. Begrenze deine Aussage mit Blick auf die Herkunft der Belege.',
  },
  teacher: [
    'Zeige zunächst nur das Foto. Lass eine Person die Inschrift vorlesen und eine andere die vermutete Botschaft erläutern. Plant für den Kurzfall etwa 20–30 Minuten ein.',
    'Vergleicht zwei Kartenbeschriftungen. Nennt das jeweilige Jahr, den konkreten Verbraucher und die Fundstelle. S3 und S4 stammen aus demselben Buch. Der Lohnvergleich liefert keine Anschlussquote.',
    'Transferfrage für das Gespräch. Eine neue Bahnstrecke erreicht einen Ort. Welche zusätzliche Quelle braucht ihr, um Aussagen über die Mobilität seiner Bewohnerinnen und Bewohner zu treffen?',
  ],
});
