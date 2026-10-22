# CT03: fachliche Korrekturen und Burg-Pilot

Auftrag vom 22.10.2026; freigegebene Grundlage: Vault/70_Outputs/2026-10-22 - Chronotop Inhaltsanalyse und Vertiefungskonzept.md. Beide Stufen, klare Differenzierung. Basis 92d91c2, eigener Branch codex/ct03-content-pilot-20261022.

## Umsetzung
1. Originalmaterialien prüfen; Korrekturen in den drei Seed-Dateien. Historische Bezugszeit und Entstehungszeit trennen; NS-Sprache kennzeichnen; unbelegte Akteurszuordnung entfernen. Isolierte Prüfdatenbank verwenden.
2. Kuratiertes Materialpaket in client/src/content/burgPilot.ts: M1 Originalauszüge von 1844 und gekennzeichnete Lesehilfe, M2 eigene Zusammenfassung der Stadtbroschüre, M3 heutige Orientierung. Quellen, Fundstellen, Rechte und Grenzen offenlegen. Lehrerhinweise und Erwartungshorizont.
3. Fünf Schritte im BurgPilot-Panel: Vermutung, Materialprüfung/Belegnotizen, Abwägen, Kartentext, Rückmeldung/Revision/Transfer. Direkter Einstieg in der Lernansicht und bei Aufgabe 2. Stufenwechsel erhält getrennte Arbeitsstände; Material bleibt jederzeit zugänglich.
4. Persistenz in store/investigationProgress.ts: eigener Schlüssel pro Modus/Benutzer/Modul/Pilot/Stufe; sofortige lokale Sicherung, In-Memory-Erhalt und Warnung bei Speicherfehler. Kein automatisches historisches Richtig/Falsch. Export mit Originalentwurf, Revision, Belegen, Materialnachweisen.
5. Tests: vor Implementierung rote Regressionstests für Datierung und Pilotpersistenz; anschließend alle Unit-Tests, Builds und vollständige E2E beider Stufen. Reload, Modul-/Stufenwechsel, blockierter Speicher, Filterwechsel, Export, schmale Ansicht prüfen. Originalmaterial und tatsächliche Darstellung visuell prüfen.

## Grenzen und Entscheidungen
- Kleine spezifische Pilotfunktion, keine neue allgemeine Lernplattform/DB-Migration. Browserlokale Arbeitsstände auch im Servermodus; keine Abgabe an Lehrkraft behaupten.
- Bestandsaufgaben und CT02-Entwürfe bleiben erhalten; neue Speicherpräfixe.
- SVG-Orientierung aus vorhandenen Stationskoordinaten, ausdrücklich schematisch und heute; keine erfundene Burgfläche. Zusätzlich Sprung in die echte Karte mit zurückgesetzten Filtern.
- Fachliche Prosa wird redaktionell geprüft, keine bloßen Zeichenketten-Abnahmetests. Tests sichern beobachtbares Verhalten und Datenrelationen.
- Reale Lernerprobung bleibt ein eigener Schritt. Kein Push/Deployment in diesem Auftrag.

## Prüfledger
- Ausgangsstand sauber; fetch/pull erfolgreich. Quellenprüfung und Umsetzung abgeschlossen, siehe Prüfledger im Quellenbericht.

## Umsetzungsstand
- Quellenkern geprüft: Stadt-PDF (einschließlich Seitenbild), Moser-Transkription und Originalscans S.179/180; Quellenledger in docs/content/ct03-quellen-und-pilot.md.
- Drei Seeds korrigiert, isolierte CT03-Datenbank und statischer Export regeneriert. Burggarten-Ort ohne ungesicherte Gültigkeit ab 1160.
- Fünfstufiger Pilot, zwei Niveaus, Hilfen, Lehrkommentar, getrennte Persistenz und Ergebnisexport implementiert.
- Rote Datierungs-/Akteurstests und Persistenztests anschließend grün. E2E deckte fehlende Wiederaufnahme der Kursstufe auf; behoben und nachgeprüft.
- Unabhängiger Review: zwei P2 (älterer Tab überschreibt Texte; Toolbar überdeckt Stilwähler). Beide behoben; zusätzlicher Filterkopf-Fall ebenfalls geschlossen. Reviewer bestätigte drei eigene Nachprüfungen zur Persistenz.
- Abschluss: Unit-, Build-, Browser- und Sichtprüfungen; Ergebnisnachweis im Workspace-CT03-Prüfbericht. Keine reale Unterrichtswirkung behaupten.
