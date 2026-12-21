# Untersuchungen in Chronotop

Eine Untersuchung führt von einer historischen Frage zu einer begründeten Darstellung auf einer Karte. Der Arbeitsweg zeigt, welche Einträge schon vorliegen. Ob die Fundstellen ein Urteil wirklich tragen, bleibt eine Frage für Lernende und Lehrkraft.

[Zur Beta](https://h4r7w16.github.io/chronotop/beta/) · [Burg](ct03-quellen-und-pilot.md) · [Eisenbahn](eisenbahn.md) · [Strom](strom.md)

## Vom Thema zur Untersuchung

Mit dem [ausfüllbaren Redaktionsbogen für Word](https://h4r7w16.github.io/chronotop/beta/redaktion/Chronotop-Redaktionsbogen.docx) lassen sich Leitfrage, Arbeitsaufträge für beide Lernstufen, Orte, Belege und Transfer vorab planen. [Vorlage im Projekt](../../packages/client/public/redaktion/Chronotop-Redaktionsbogen.docx). Der Bogen dient der Vorbereitung. Die Umsetzung in Chronotop erfolgt über den Datensatz und den Katalogeintrag.

Vor der Umsetzung braucht die Redaktion eine strittige oder offene Frage, eine räumliche Entscheidung und ein sichtbares Ergebnis. Diese vier Lernhandlungen können auf unterschiedlich viele Schritte verteilt werden.

| Lernhandlung | Burg oder Burggarten? | Eine Eisenbahn, zwei Geschichten | Strom für alle? |
| --- | --- | --- | --- |
| Vermuten | Ein Burgzeichen an der Kirche prüfen | Karten in zwei Orten oder zwei Jahren lesen | Die Inschrift eines Ausstellungstors lesen |
| Belegen | Fundstellen an zwei Orte heften | Quellen und Darstellungen vergleichen | Für jeden Ort Text und Fundstellen eintragen |
| Abwägen | Abstand zwischen Bericht und Ereignis untersuchen | Wirkungspfeile mit Perspektive und Gegenargument prüfen | Technische Reichweite und tatsächliche Nutzung auseinanderhalten |
| Darstellen und überarbeiten | Erste und zweite Karte begründen | Urteil an einem Kriterium und der ersten Vermutung messen | Einen Kartentext schreiben und die Änderung begründen |

### Prüffrage für die Redaktion

Könnten Lernende die Frage überzeugend beantworten, wenn man Karte oder Quellen entfernte? Falls ja, die Aufgabe enger an überprüfbare Orte, Zeitstände und Befunde binden.

### Hilfen und Auswertung

- **Sek I** erhält konkrete Suchaufträge. Zuerst eine sichtbare Beobachtung festhalten, danach eine mögliche Bedeutung formulieren.
- **Kursstufe** fragt zusätzlich nach Entstehungssituation, Interessen, alternativen Erklärungen und der Unabhängigkeit von Belegen.
- **Offen**, **Begonnen** und **Festgehalten** beschreiben Einträge. Weiterblättern erzeugt keinen fachlichen Erfolg. Eine begründete andere Deutung bleibt möglich. Alle Schritte und der Export sind jederzeit zugänglich.
- Die Ergebnisbesprechung beginnt mit einer Stelle auf der Karte. Eine andere Person prüft die zugeordnete Fundstelle, formuliert einen Einwand und lässt eine präzisere Beschriftung vorschlagen.
- Zur Erprobung nach Burg oder Eisenbahn zunächst das neue Foto ohne Hilfen erschließen lassen. Beobachten, ob Lernende eigenständig zwischen Bild, Rückblick und Schluss unterscheiden. Eine technische Funktionsprüfung belegt noch keinen Lernerfolg.

## Einen weiteren Ortsvergleich anlegen

Das vorhandene Format eignet sich für eine Bildquelle als Einstieg und mindestens zwei Orte bzw. Zeitstände. Dazu gehören die schematische Karte, die Zuordnung von Fundstellen, der Vergleich, die Begründung der Revision und das druckbare Kartenblatt. Für einen anderen Typ von Kartenarbeit sind die Abschnitte zu Spezialwerkzeugen weiter unten relevant.

1. Im Verzeichnis [investigations](../../packages/client/src/investigations) die Datei [current.ts](../../packages/client/src/investigations/current.ts) als Vorlage für einen neuen Datensatz verwenden. Eine eigene, dauerhafte Fall-ID und einen eigenen Exportnamen vergeben.
2. Unter `modules` das passende Modul zuerst angeben. `event` muss dort existieren. Der Link zur Hauptkarte führt zu diesem Ereignis. Ein Modul muss im jeweiligen Datenbestand vorhanden sein, damit Chronotop seine Fälle anbietet.
3. Das nutzbare Einstiegsbild mit geklärter Herkunft unter `packages/client/public/<fall>/` ablegen. `image` ist relativ zum öffentlichen Basisverzeichnis. Der erste Eintrag unter `sources` beschreibt dieses Bild. Alternativtext, Herkunft, Datierung, Rechte und öffentlich erreichbaren Nachweis prüfen.
4. Je Material eine eindeutige ID, den betrachteten Zeitraum, die Entstehungszeit, die Art des Materials, einen kurzen Text und die Fundstelle hinterlegen. Eigene Zusammenfassungen ausweisen. Mehrere Abschnitte aus demselben Werk erhalten **dieselbe `workId`**. Verschiedene Seitenzahlen oder Links belegen keine Unabhängigkeit.
5. Unter `places` je Ort eine stabile ID, Anzeigenamen, Zeit, `point`, zugelassene Beleg-IDs und Fragen beider Lernstufen angeben. Jedes Material muss mindestens einmal erreichbar sein. Eine optionale `origin` verbindet alle Ziele mit einem gemeinsamen Ausgangsort. Ohne diesen Eintrag erscheinen nur die Orte.
6. Koordinaten im Schema sind Prozentwerte von links und von oben. Norden liegt oben. Positionen und Abstände redaktionell prüfen. Das Schema bildet weder einen vermessenen Verlauf noch maßstäbliche Distanzen ab. Längere Beschriftungen, mehrere Fundstellen und kleine Displays gesondert testen.
7. Die Arbeitsaufträge für Einstieg, Vergleich und Kartentext sowie die strittige Behauptung und Lehrerhinweise formulieren. Erst im Vergleich wird die Behauptung zur Prüfung gestellt. Vor dem Lesen soll Raum für eine eigene Vermutung bleiben.
8. Das Ergebnis von `makeComparison(...)` in [catalog.ts](../../packages/client/src/investigations/catalog.ts) importieren und der Liste `investigations` hinzufügen. Startseite, Modulwerkzeuge, Aufgaben, Direktlink und Ergebnisfunktionen nutzen diesen Eintrag. Den Katalogtest um den zusätzlichen Einstieg erweitern.
9. Unter `#/learn/<modul-id>?fall=<fall-id>` beide Lernstufen ausprobieren. Nach einer Änderung der Bedeutung alter Felder ist eine Migration oder eine neue Fassung mit eigener Speicherkennung erforderlich. Eine veröffentlichte ID darf keine andere Aufgabe oder Quelle bezeichnen.

Die [Typen und die Prüfung der Inhaltsdaten](../../packages/client/src/investigations/comparison.ts) bilden den Vertrag für dieses Format. Der [Übertragungstest mit drei Orten](../../packages/client/src/investigations/comparison.test.ts) verwendet andere IDs und keine gemeinsame Ausgangsstation. Der Testfall erscheint bewusst nicht im Katalog.

## Gemeinsame Technik und Spezialwerkzeuge

| Baustein | Zuständigkeit |
| --- | --- |
| [model.ts](../../packages/client/src/investigations/model.ts) und [plans.ts](../../packages/client/src/investigations/plans.ts) | Einträge, Schritte, benötigte Einträge, Hinweise je Lernstufe und Wiederaufnahme |
| [catalog.ts](../../packages/client/src/investigations/catalog.ts) | Zugehörige Module und gültige Direktlinks |
| [StudyFrame.tsx](../../packages/client/src/components/investigations/StudyFrame.tsx) | Lernstufe, Arbeitsweg, Nachlesen, Fokus, Schrittwechsel, Rückkehr zur Karte, Export und Druck |
| [evidence.ts](../../packages/client/src/investigations/evidence.ts) | Zuordnung der Fundstellen zum ursprünglichen Werk |
| [storedWork.ts](../../packages/client/src/investigations/storedWork.ts) | Browserentwürfe, Zusammenführen einzelner Änderungen, Abgleich zwischen Tabs und Ausfall des Speichers |
| [ComparisonCase.tsx](../../packages/client/src/components/investigations/ComparisonCase.tsx) und [ComparisonMap.tsx](../../packages/client/src/components/investigations/ComparisonMap.tsx) | Wiederverwendbare Oberfläche für Ortsvergleiche |
| [BurgPilot.tsx](../../packages/client/src/components/tasks/BurgPilot.tsx) und [RailCase.tsx](../../packages/client/src/components/rail/RailCase.tsx) | Ortszeichen mit zwei Kartenfassungen bzw. synchronisierte Karten und Wirkungspfeile |

Wer ein neues Spezialwerkzeug braucht, definiert einen eigenen Arbeitsstand, einen Plan vom Typ `Inquiry<Arbeitsstand>` und eine Komponente im gemeinsamen `StudyFrame`. Die Komponente liefert Arbeitsbereich, Ergebnis, Nachweise, Textausgabe und Änderungen des Arbeitsstands. Die Zuordnung in [LearningLayout.tsx](../../packages/client/src/components/layout/LearningLayout.tsx) entscheidet, welche Spezialansicht geladen wird. Für normale Ortsvergleiche bleibt diese Datei unverändert.

### Was gespeichert wird

Die Beta speichert einen Arbeitsstand pro Untersuchung und Lernstufe im aktuellen Browserprofil. Beide Einstiege zur Eisenbahn benutzen denselben Entwurf. Die alten Speicherkennungen bleiben erhalten. Die Burg verwendet weiter ihre spezialisierte Zusammenführung einzelner Karten- und Textänderungen. Die Startseite zeigt den zuletzt verwendeten Schritt ohne Antworttexte. Bei blockiertem Speicher lässt sich während der Sitzung weiterarbeiten und eine Datei exportieren. Ein Browserwechsel übernimmt keine Entwürfe. Auf einem gemeinsam verwendeten Gerät kann dieselbe Personengruppe die lokalen Entwürfe erneut öffnen.

## Prüfung vor der Veröffentlichung

```sh
npm test
npm run build
npm exec -- playwright test --config=playwright.ct03.config.ts
```

Der Browserlauf erstellt die statische Pages-Fassung mit dem mitgelieferten Datenbestand. Das [Szenario für die Untersuchungen](../../e2e-ct03/inquiry.spec.ts) prüft in Chromium, WebKit und Firefox unter anderem die alten und neuen Einstiege, lokale Speicherung, Beleggruppen, Druckansicht, Rückkehr zur Karte und schmale Bildschirme. Die Druckausgabe als PDF wird mit Chromium erzeugt. Am iPad zusätzlich die reale Bildschirmtastatur, Hoch- und Querformat, das Sichern über das Teilen-Menü und die Rückkehr aus dem Hintergrund prüfen.
