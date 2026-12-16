export const BURG_MODULE = '00000000-0000-0000-0000-000000000005';
export const BURG_VERSION = '2.0';
export const moserScan = (page: number) => 'https://commons.wikimedia.org/wiki/File:OAG%C3%B6ppingen_' + page + '.png';
export type PilotLevel = 'sek1' | 'kurs';
export const levelLabels: Record<PilotLevel,string> = { sek1: 'Sek I (Klassen 8–10)', kurs: 'Kursstufe' };
export const steps = ['Vermutung', 'Belege', 'Abwägen', 'Kartentext', 'Überarbeiten'];
export const materials = [
  {
    id: 'M1', title: 'Eine Ortsbeschreibung von 1844',
    citation: 'Rudolph Friedrich von Moser: Beschreibung des Oberamts Göppingen. Stuttgart/Tübingen: Cotta, 1844, Kapitel B 10, S. 179–180. Transkription: Wikisource.',
    url: 'https://de.wikisource.org/wiki/Beschreibung_des_Oberamts_G%C3%B6ppingen/Kapitel_B_10',
    status: 'Historische Darstellung von 1844 über ältere Zeiten. Für die Frage, wie man 1844 Ortsgeschichte schrieb, ist derselbe Text eine Quelle. Kein mittelalterlicher Augenzeugenbericht.',
    rights: 'Originaltext gemeinfrei. Auswahl und Lesehilfe: Chronotop-Redaktion, CC BY-SA 4.0. Zwei getrennte Auszüge; A und B folgen im Original nicht unmittelbar aufeinander.',
    sections: [
      { label: 'A · S. 179', text: 'Über die Geschichte des Ortes sagt der mehrerwähnte Bericht von 1535: Ebersbach haben vor langen Jahren die Herren von Ebersbach besessen, welche im Orte selbst ihren Sitz gehabt; denn da, wo die Kirche stehe, habe einst eine Burg gestanden, wie sich solches bei dem Graben des Fundamentes zum Chor ergeben.' },
      { label: 'B · S. 180', text: 'Sie mögen, wenigstens seit 1200, auf jener bei der Kirche gestandenen Burg, wovon noch Spuren sichtbar sind (des „Burggartens“ im Dorf gedenken die Lagerbücher von 1477 und 1700), ihren Sitz gehabt haben.' },
    ],
    context: '„Sie“ in B bezieht sich auf die zuvor genannten Adeligen/Ministerialen. Im ausgelassenen Abschnitt diskutiert Moser außerdem eine Burg Ebersberg bei Adelberg und unsichere Namensbezüge. Die Passage B ist seine Verknüpfung von Personen, Überlieferung und Flurnamen. Die von ihm behaupteten sichtbaren Spuren wurden im Pilot nicht archäologisch überprüft.',
    reading: 'Lesehilfe der Redaktion, kein Originalzitat: A – Moser gibt 1844 einen Bericht von 1535 wieder. Nach diesem Bericht soll am Platz der Kirche eine Burg gestanden haben; beim Graben für den Kirchenchor habe man Hinweise gefunden. B – Moser vermutet, dass die genannten Adeligen dort seit etwa 1200 lebten. Er nennt sichtbare Spuren und ältere Verzeichnisse von 1477 und 1700, in denen „Burggarten“ vorkomme. Wir haben hier Mosers Text, nicht diese älteren Dokumente selbst.',
  },
  {
    id: 'M2', title: 'Die Stadt erläutert den Geschichtspfad',
    citation: 'Stadt Ebersbach an der Fils: Geschichtspfad Ebersbach an der Fils, PDF-Fassung 2024; Texte/Bildauswahl: Uwe Geiger, Stadtarchiv. S. 4 (Überblick), S. 12 (Station 3), S. 13 (Station 4); Impressum S. 56.',
    url: 'https://www.ebersbach.de/resources/02%20Datenobjekte/PDF-Dateien/Stadtarchiv/Geschichtspfad%20Ebersbach%20an%20der%20Fils_web.pdf#page=12',
    status: 'Heutige lokalgeschichtliche Darstellung für Besucherinnen und Besucher. Im Folgenden eine eigene Zusammenfassung der Redaktion, kein Originalauszug.',
    rights: 'Originaltexte und Bilder: Rechte beim Herausgeber. Hier keine Fotos oder PDF-Seiten übernommen. Eigene Zusammenfassung: CC BY-SA 4.0.',
    sections: [
      { label: 'A · Zusammenfassung zu S. 4 und 13', text: 'Die Stadt nennt eine Mitteilung von 1535, der zufolge eine Burg bei der Veitskirche gestanden haben soll. Nach dem Stand der Broschüre von 2024 fehlt für beide möglichen Standorte ein archäologischer Nachweis.' },
      { label: 'B · Zusammenfassung zu S. 4 und 12', text: 'Der Name Burggarten könnte an eine Niederungsburg erinnern. Ein Rest der Fläche liegt hinter dem heutigen EmK-Zentrum an der Fritz-Kauffmann-Straße. Auch dieser mögliche Burgstandort ist der Broschüre zufolge archäologisch nicht belegt.' },
    ],
    context: 'Die Broschüre ist keine Dokumentation einer Ausgrabung. Ob sie unmittelbar Moser benutzt hat, ist in diesen Passagen nicht nachgewiesen. Zwei Texte mit ähnlicher Aussage sind deshalb nicht automatisch zwei unabhängige Bestätigungen.',
    reading: 'Niederungsburg: eine Burg im tiefer liegenden Gelände. Archäologischer Nachweis: fachlich untersuchte materielle Spuren, etwa Baureste. Flurname: überlieferter Name eines Geländeabschnitts.',
  },
  {
    id: 'M3', title: 'Orientierung im heutigen Ebersbach',
    citation: 'Chronotop, Ortsbezüge im heutigen Ebersbach, Fassung vom 16.12.2026. Station 3 (Burggarten) und Station 6 (Veitskirche) des Geschichtspfads. Grundkarte © OpenStreetMap-Mitwirkende, ODbL.',
    url: 'https://www.ebersbach.de/resources/02%20Datenobjekte/PDF-Dateien/Stadtarchiv/Geschichtspfad%20Ebersbach%20an%20der%20Fils_web.pdf#page=2',
    status: 'Heutige Orientierung mit zwei Stationspunkten. Keine historische Karte, keine Grabungskarte, keine Umrisse einer Burg.',
    rights: 'Heutige Grundkarte aus OpenStreetMap. Auswahl und Gestaltung durch Chronotop. Die historischen Zeichen gehören zum jeweiligen Entwurf.',
    sections: [ { label: 'Kartenauftrag', text: 'Finde die Veitskirche und den Burggarten. Beschreibe ihre Lage zueinander. Prüfe dann: Welche Aussage über eine mittelalterliche Burg lässt sich aus diesen heutigen Punkten allein nicht ableiten?' } ],
    context: 'Die Punkte helfen dir, Ortsbezüge zu vergleichen. Eine Markierung beweist weder Bauzeit noch Ausdehnung noch Existenz eines historischen Gebäudes. Auch eine genaue heutige Koordinate macht eine historische Vermutung nicht sicherer.',
    reading: '',
  },
];
export const criteria = [
  'Ich beantworte die Burgfrage mit einer begründeten Aussage.',
  'Ich nenne mindestens zwei konkrete Fundstellen (z. B. M1 A/S. 179 und M2 B/S. 12).',
  'Ich unterscheide den Text von 1844, ältere darin erwähnte Berichte und die heutige Orientierung.',
  'Ich kennzeichne Vermutungen und erkläre, was nicht nachgewiesen ist.',
];
export const courseCriterion = 'Ich prüfe die Unabhängigkeit der Darstellungen und verwechsle fehlenden Nachweis nicht mit Widerlegung.';
export const reviewCriteria = (level: PilotLevel) => level === 'kurs' ? [...criteria, courseCriterion] : criteria;
export const feedback = {
  sek1: 'Vergleichsvorschlag: Eine Burg bei der Veitskirche ist überliefert. Moser berichtet 1844 von einer Mitteilung von 1535 (M1 A, S. 179). Den Sitz der Adeligen formuliert er als Vermutung und nennt den Flurnamen Burggarten (M1 B, S. 180). Die heutige Broschüre erwägt auch einen Standort im Burggarten; sie nennt für beide Orte keinen archäologischen Nachweis (M2 A/B). Daher darf unsere Karte mögliche Ortsbezüge zeigen, aber keine gesicherte Burgfläche. Die heutigen Stationspunkte (M3) helfen bei der Orientierung. Sie beweisen keine Burg. Ungeklärt bleibt, welche älteren Befunde die Überlieferung tatsächlich tragen.',
  kurs: 'Vergleichsvorschlag: Die Materialien rechtfertigen die Darstellung einer Burgüberlieferung, nicht die Einzeichnung gesicherter Burgumrisse. Moser referiert 1844 einen Bericht von 1535 und verbindet ihn mit älteren Personen- und Flurnamenbelegen (M1 A/B, S. 179–180). Seine Formulierung „Sie mögen“ markiert eine Schlussfolgerung. Die Originalberichte und Lagerbücher liegen hier nicht vor; ihre Datierung ist keine unmittelbare Datierung eines Burgbaus. M2 unterscheidet einen überlieferten Standort bei der Kirche von einem denkbaren Niederungsstandort. Eine direkte Abhängigkeit von Moser ist damit weder bewiesen noch ausgeschlossen; die Übereinstimmung darf nicht als unabhängige Bestätigung gezählt werden. Das Fehlen eines archäologischen Nachweises in M2 widerlegt die Burgannahme nicht. Die heutigen Koordinaten in M3 tragen keine Aussage zur mittelalterlichen Baugestalt. Vertiefend wären der Bericht von 1535, die genannten Lagerbücher und archäologische Befunddokumentationen zu prüfen.',
};
export const teacherNotes = [
  'Die Vorlage setzt zur Diskussion ein bewusst bestimmtes Burgzeichen an die heutige Veitskirche. Lass zunächst beschreiben, was ein Kartenleser darin erkennen würde. Anschließend wählen die Lernenden an beiden Orten ein Zeichen oder lassen es begründet weg.',
  'Die Rückfragen reagieren auf Zeichen, ausgewählte Textstellen und Lernstufe. Die freie Begründung bleibt Gegenstand des Gesprächs. Vergleicht in Partnerarbeit, wie dieselbe Fundstelle zwei verschiedene Kartenentscheidungen tragen kann.',
  'Die Schritte 1 bis 4 bearbeiten die erste Karte. In Schritt 5 beginnt die Überarbeitung mit einer Kopie, sobald ein Zeichen, eine Fundstelle oder eine Ortsbegründung geändert wird. Auch die bewusste Übernahme ist möglich. Auf dem Kartenblatt lassen sich beide Fassungen ausdrucken.',
  'Ziel: Eine räumliche historische Aussage aus überprüfbaren Fundstellen entwickeln, ihren Geltungsbereich begrenzen und nach Rückmeldung verbessern. Die Leitfrage ist keine Entweder-oder-Abstimmung: Ein Flurname und eine frühere Burg schließen sich nicht aus.',
  'Voraussetzungen: Grundverständnis von Quelle und Darstellung sowie von Vermutung und Beleg. Einstieg ohne Vorwissen zur Ortsgeschichte möglich. Begriffe Chor (Altarraum), Lagerbuch (Verzeichnis von Besitz/Rechten), Ministeriale (herrschaftlicher Dienstmann) vorentlasten.',
  'Sek I, Planungsansatz 45–60 Minuten: 5 Minuten Vermutung, 15 Material und drei Belegnotizen, 10 Abgleich, 10 Kartentext, 5–20 Rückmeldung und Revision. Partnerlesen und Lesehilfe anbieten. Textumfang etwa 80–120 Wörter, kein starres Bestehenskriterium.',
  'Kursstufe, Planungsansatz 60–90 Minuten: Originalwortlaut zuerst; 20–25 Minuten Materialkritik, Überlieferungskette und Abhängigkeitsfrage; danach argumentierender Kartentext etwa 150–200 Wörter mit Gegenargument und Forschungsbedarf. Mehr Zeit für begründete Revision einplanen.',
  'Erwartungshorizont: M1 belegt das Vorliegen einer Aussage bei Moser; 1535/1477/1700 sind darin erwähnte ältere Bezugspunkte. M2 berichtet zwei mögliche Ortsbezüge und fehlende archäologische Nachweise. M3 zeigt heutige Lage. Weder „Burg sicher bewiesen“ noch „Burg widerlegt“ folgt daraus. Unterschiedliche vorsichtige Urteile sind möglich.',
  'Rückmeldung: Aussage (klar/begrenzt), Beleg (präzise/passend), Zeitebenen (getrennt), Unsicherheit (begründet), Revision (inhaltlich erklärt). Kursstufe zusätzlich Überlieferungsabhängigkeit. Die Oberfläche prüft nur Vollständigkeit; sie bewertet keine historische Richtigkeit.',
  'Diagnostische Rückfragen: Wer hat welche Spur selbst gesehen? Wo steht das im Material? Was ändert eine zweite Darstellung, wenn sie dieselbe ältere Überlieferung nutzt? Welcher zusätzliche Fund könnte die Aussage verändern?',
  'Sicherung: Zwei bis drei Kartentexte vergleichen. Eine problematische Gewissheitsformulierung gemeinsam ersetzen und die Änderung mit einer Fundstelle begründen. Transfer am Ende schriftlich beantworten; in der nächsten Stunde kurz erneut begründen lassen.',
  'Erprobung protokollieren: Finden Lernende die Fundstellen selbst? Trennen sie Herstellungszeit und behauptete Zeit? Verbessert die Revision den Belegbezug? Bearbeitungszeiten und beobachtete Stolperstellen notieren; ein technischer Test beantwortet diese Fragen nicht.',
];
