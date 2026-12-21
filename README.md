# Chronotop

> Ein offenes, modulares Framework zur Darstellung historischer Zusammenhänge in Schule und Selbststudium.

Chronotop verbindet **räumliche, zeitliche, begriffliche und quellenbezogene** Dimensionen historischen Wissens in einer gemeinsamen Arbeitsumgebung. Es ist nicht um eine Karte herum gebaut, sondern um ein **historisches Daten- und Beziehungsmodell**, auf dem mehrere gekoppelte Ansichten aufsetzen.

Primärer Einsatzkontext: **Geschichtsunterricht der Sekundarstufen I und II**, daneben Selbstarbeit interessierter Lernender und eigene Inhaltsmodule beliebiger Autorinnen und Autoren.

Der Name knüpft an Michail Bachtins Begriff der untrennbaren Verschränkung von Raum und Zeit in Erzählungen an.

---

## Public-Beta auf GitHub Pages

Die öffentliche Beta ist als **statische GitHub-Pages-Demo** gedacht:

- [Beta mit drei Untersuchungen](https://h4r7w16.github.io/chronotop/beta/)
- Bisheriger stabiler Stand: <https://h4r7w16.github.io/chronotop/>
- keine Server-Logins; Antwortentwürfe und Demo-Abgaben werden nur im lokalen Browserspeicher gesichert
- drei kuratierte Module: Ebersbach, Esslingen 1933-45, Industrialisierung an Neckar und Fils
- Ebersbach: vollständiger Burg-Pilot für Sek I und Kursstufe mit Quellenprüfung, Revision, lokaler Wiederaufnahme und Markdown-Export
- [Eine Eisenbahn, zwei Geschichten](https://h4r7w16.github.io/chronotop/beta/#/learn/00000000-0000-0000-0000-000000000004?fall=eisenbahn) verbindet die Module Industrialisierung und Ebersbach über einen gemeinsamen Arbeitsstand.
- [Strom für alle?](https://h4r7w16.github.io/chronotop/beta/#/learn/00000000-0000-0000-0000-000000000004?fall=strom) ist ein kurzer Ortsvergleich mit einer Fotografie von 1891 und einem eigenen Kartenblatt.
- Lernendenansicht, Autorendemo und Export sind testbar
- Bearbeitungen im Autorentool bleiben lokal im Browserzustand und können als JSON-Entwurf exportiert werden

Für das Deployment nutzt das Repo einen GitHub-Actions-Workflow unter `.github/workflows/pages.yml`. In den Repository-Einstellungen muss GitHub Pages als **GitHub Actions**-Quelle aktiviert sein.

```bash
npm install
npm run pages:prepare
npm run build:pages
```

Der Workflow erzeugt die Demo-Daten automatisch aus den Seeds und veröffentlicht `packages/client/dist` als Pages-Artefakt.


### Karten und Antwortspeicherung (CT02)

Ohne Konfiguration verwenden „Pergament“ und „Modern“ die schlüsselfreie OSM-Standardkarte. Optional kann in `packages/client/.env.local` ein für die Browsernutzung freigegebener CARTO-Schlüssel gesetzt werden:

```dotenv
VITE_CARTO_BASEMAP_API_KEY=...
```

Vite bettet diesen Wert in den öffentlichen Build ein; deshalb nur einen dafür vorgesehenen Schlüssel mit passenden Domain-Beschränkungen verwenden. Für Pages denselben Wert als Build-Umgebungsvariable setzen. Ohne Schlüssel werden keine CARTO-Kacheln angefordert. Bei Fehlern der gewählten Topografie-, CARTO- oder historischen Karte wird einmal auf OSM gewechselt. Ein Ausfall der Ersatzkarte bleibt sichtbar und kann manuell erneut versucht werden. Ereignisse und Aufgaben funktionieren weiter.

Die OSM-Standardserver sind ein externer Best-effort-Dienst, ohne Verfügbarkeitszusage. Für eine größere Auslieferung die [OSM-Nutzungsregeln](https://operations.osmfoundation.org/policies/tiles/) prüfen und eine passend dimensionierte Kartenversorgung wählen. Chronotop verwendet normale Browser-Caches und sichtbare Attribution; keine Offline-Downloads oder Kachel-Vorabrufe. CARTO-Konfiguration: [offizielle Dokumentation](https://docs.carto.com/faqs/carto-basemaps/).

Entwürfe werden bei jeder Eingabe je Betriebsart, Benutzer, Modul und Aufgabe im Browser gespeichert. In der Pages-Demo bleiben auch Abgaben und Rücknahmen nach Reload erhalten. Im Serverbetrieb sind lokale Entwürfe und tatsächliche Abgaben getrennt. Die Anzeige warnt bei nicht verfügbarem oder vollem Browserspeicher. Browserdaten löschen, private Sitzungen oder ein Gerätewechsel können lokale Antworten entfernen; es gibt keine Cloud-Synchronisation dieser Entwürfe.

Zeitgrenzen sind inklusiv: `to=1945` umfasst das ganze Jahr, `to=1945-05` den ganzen Mai. Jahresanzeigen verwenden das Kalenderjahr. Ebersbachs frühe Ereignisse referenzieren ausdrücklich heutige Orientierungspunkte; historische Flächen werden dadurch nicht rückdatiert.

### CT02 prüfen

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e:ct02
```

Die CT02-Browserprüfung baut die statische Beta unter `/chronotop/beta/` und prüft Panel-/Modulwechsel, Reload, Abgabe/Rücknahme, Speicherfehler, Zeitfilter, Karten-Fallback sowie Tablet-Hochformat. Externe Kacheln werden dabei kontrolliert simuliert. Der Test benötigt weder einen API-Schlüssel noch einen laufenden Backendserver. Er nutzt den versionierten Demo-Snapshot; Seed-Änderungen vorher mit `DB_PATH` auf eine isolierte lokale Testdatenbank und `npm run pages:prepare` exportieren.

### Größenwechsel und Wiederherstellung der Karte prüfen

```bash
npx playwright install chromium webkit firefox
npm run test:e2e:map
```

Der Test prüft nach Drehung, Vollbild und Änderungen der Zeitleiste die sichtbaren Kartenpixel mit lokalen Testkacheln. Bei einer kurzen WebGL-Unterbrechung kann man das Ereignis wechseln. Bleibt nach dem Größenwechsel ein neues Bild aus oder kehrt der Grafikkontext nicht zurück, baut Chronotop die sichtbare Karte nach zwei Sekunden automatisch neu auf. Ausschnitt, Notiz und Auswahl werden dabei geprüft. Eine ausgeblendete Karte wartet auf eine nutzbare Größe. Die normale CT03-Prüfung umfasst diese Fälle in Chromium.

Die Browser passend zum installierten Playwright aktualisieren. Ältere Windows-WebKit-Builds konnten trotz korrekter WebGL-Bilddaten nach einem Größenwechsel leere Bildschirmaufnahmen liefern. Die [Korrektur ab WebKit-Build 2371](https://github.com/microsoft/playwright/pull/43085) betrifft diese Testumgebung. Für den Gerätetest in Safari die Filsbahn öffnen, eine Notiz schreiben, das iPad drehen und zwischen „Mini“ und „Groß“ wechseln.

---

## Schnellstart lokal

Voraussetzungen: **Node.js ≥ 20**, **npm ≥ 9**. Nichts weiter — keine Datenbank-Installation, kein Docker.

```bash
# Repository auschecken
git clone <repo-url> chronotop
cd chronotop

# Abhängigkeiten installieren (npm workspaces)
npm install

# Kuratierte Beta-Module einseeden
npm run seed:local

# Entwicklungs-Server starten (Backend + Client parallel)
npm run dev
```

Anschließend:
- Backend-API: <http://localhost:3000/api/v1>
- Frontend: <http://localhost:5173>

---

## Architektur

```
chronotop/
├── packages/
│   ├── server/          Express + sql.js (SQLite via WebAssembly)
│   │   └── src/
│   │       ├── routes/         REST-API-Routen
│   │       ├── repositories/   Datenzugriff pro Entität
│   │       ├── services/       JSON-LD-Export, Wikidata-Proxy
│   │       ├── migrations/     SQL-Migrationen (versioniert)
│   │       └── seed/           Beispielmodule + externe Geo-Datenquellen
│   └── client/          Vite + React + TypeScript + MapLibre GL
│       └── src/
│           ├── components/
│           │   ├── map/        MapView + Overlay (Stil-Wechsler, Legende)
│           │   ├── timeline/   Zeitleiste mit Zeitcursor / Zeitfenster
│           │   ├── detail/     Detailpanel mit IIIF-Viewer
│           │   ├── author/     Autorenwerkzeug (Tabs: Ereignisse|Akteure|Begriffe)
│           │   ├── concept/    Begriffliche Ansicht (bipartiter Graph)
│           │   └── layout/     Header, Layout-Container
│           ├── lib/            Karten-Stile, Timeline-Helper
│           └── store/          Zustand-Store (Zustand)
└── shared/              TypeScript-Typen für Backend & Frontend
```

### Datenmodell (Kurzfassung)

| Entität | Zweck | Wichtige Felder |
|---|---|---|
| `content_module` | Inhaltsmodul (z. B. „Reformation in Europa") | title, description, author_name, version, license |
| `place` | Historischer/aktueller Ort | lat, lng, **geometry_geojson** (Polygon/Linie), wikidata_id |
| `time_object` | Zeitpunkt oder Zeitraum | type, date / start_date+end_date, **certainty** |
| `event` | Historisches Ereignis | title, description, place_id, time_object_id, follows_id, part_of_id |
| `source` | Quelle (Text, Bild, Karte …) | type, title, **iiif_image_url**, license |
| `actor` | Person, Gruppe, Institution | type, name, wikidata_id, birth_date, death_date |
| `concept` | Begriff in drei Typen | **kind** (analytical / source / narrative), label, description |

**Junction-Tabellen** `event_source`, `event_actor` (mit Rolle), `event_concept` realisieren die n:m-Beziehungen.

### Gekoppelte Ansichten

`selectedEventId` im Zustand-Store ist Single-Source-of-Truth für die Auswahl. Klick in Karte, Timeline oder Detailpanel propagiert in alle anderen Sichten:

- **MapView** fliegt zum Ort (oder Polygon-Bounds), hebt Marker hervor.
- **TimelineView** scrollt zur Bar, hebt sie hervor.
- **DetailPanel** zeigt Titel, Beschreibung, Ort, Zeit, Akteure, Begriffe, Quellen.
- **Begriffliche Ansicht** zeigt Verbindungen Begriff↔Ereignis.

---

## Externe Datenquellen

Chronotop ist ausdrücklich kein Insellösung — Inhalte verbinden sich an offene Identifikatoren:

| Quelle | Wofür | Status |
|---|---|---|
| **Wikidata** | QID für Orte, Akteure, Begriffe; Lookup von Geburts-/Sterbedatum, Koordinaten | aktiv |
| **OpenStreetMap (Overpass)** | Detaillierte Geometrien (Berliner Mauer, Bauwerke) | aktiv |
| **Historical Basemaps** ([aourednik/historical-basemaps](https://github.com/aourednik/historical-basemaps)) | Historische Welt-Grenzen für definierte Zeitschnitte | aktiv |
| **IIIF (Image API + Presentation API)** | Hochauflösende Bildquellen aus Bibliotheken/Archiven | Viewer eingebunden, Inhalte erweiterbar |

---

## Verfügbare Skripte

| Skript | Zweck |
|---|---|
| `npm run dev` | Backend + Client parallel mit Hot-Reload |
| `npm run dev:server` | Nur Express-Server |
| `npm run dev:client` | Nur Vite-Client |
| `npm run build` | Produktions-Build des Clients |
| `npm run pages:prepare` | Kuratierte Demo-Module seeden und statische Demo-Daten exportieren |
| `npm run build:pages` | Statischen GitHub-Pages-Build mit Demo-Daten erzeugen |
| `npm run db:migrate` | Datenbank-Migrationen ausführen |
| `npm run seed:local` | Public-Beta-Set einspielen: Ebersbach, Esslingen 1933-45, Neckar/Fils |
| `npm run export:static-demo` | Aktuellen Seed-Stand nach `packages/client/public/demo/demo-data.json` exportieren |
| `npm run seed:geometries` | Präzise historische Polygone (HRR, Reich 1938) |
| `npm run seed:berlin-wall` | Berliner Mauer aus OSM |
| `npm test` | Backend-Tests (Vitest) |
| `npm run test:e2e` | End-to-End-Tests (Playwright) |

---

## Daten-Speicherort

Die lokale SQLite-Datei liegt standardmäßig unter `packages/server/data/chronotop.db`. Der Pfad kann über `DB_PATH` überschrieben werden, etwa für den Pages-Build im CI.

---

## Standards & Anschlussfähigkeit

Chronotop ist auf das digitale Kulturerbe-Ökosystem ausgerichtet:

- **Wikidata-IDs** als bevorzugte externe Identifikatoren
- **GeoJSON** für Geometrien (kompatibel mit allen GIS-Werkzeugen)
- **JSON-LD-Export** mit Schema.org-Vokabular und `chronotop:`-Erweiterungen
- Geplant: Mapping nach **CIDOC CRM / Linked Art** (siehe Roadmap)

---

## Lizenz

- **Code**: [AGPL-3.0](LICENSE) — sichert, dass auch gehostete Forks die Offenheit erhalten.
- **Inhalte der Beispielmodule**: CC-BY-SA 4.0 (siehe Modul-Metadaten).
- **OSM-Daten**: ODbL — © OpenStreetMap-Mitwirkende
- **Historical Basemaps**: MIT — Andreas Ourednik
- **Wikidata**: CC0
- **Karten-Tiles**: © OpenStreetMap-Mitwirkende, CARTO, OpenTopoMap

---

## Status

Aktiver Entwicklungs-Stand. Siehe **[ROADMAP.md](ROADMAP.md)** für die geplanten nächsten Schritte (Versionierung, Authentifizierung, CIDOC-CRM-Mapping, Lernfunktionalität).

## Mitwirken

Pull Requests willkommen. Vorher bitte:

```bash
npm test          # Backend-Tests grün
npm run test:e2e  # E2E-Tests grün (lokal)
```

## Untersuchungen entwickeln und fortsetzen

Auf der Startseite führt **Fortsetzen** zum letzten Schritt der verwendeten Lernstufe. Im Fall führt **Arbeitsweg** zu allen Schritten. Unter **Meine Belege** lassen sich die zugeordneten Fundstellen zusammen lesen. Chronotop kennzeichnet mehrere Fundstellen aus demselben Werk und gibt Rückfragen zu offenen Einträgen. Die historische Beurteilung bleibt bei den Lernenden und der Lehrkraft.

Burg, Eisenbahn und der kurze Stromfall nutzen eine gemeinsame Navigation, Lernstufenauswahl, lokale Entwürfe und Ergebnisfunktionen. Neue Ortsvergleiche lassen sich mit einem Datensatz und einem Katalogeintrag anlegen. Für die Planung gibt es einen [Redaktionsbogen für Word](https://h4r7w16.github.io/chronotop/beta/redaktion/Chronotop-Redaktionsbogen.docx). Das [Modell und die Anleitung für die Redaktion](docs/content/untersuchungen.md) erklären die Schnittstellen, das [Unterrichtsbeispiel Strom](docs/content/strom.md) erläutert die Quellen und mögliche Auswertung.

`npm exec -- playwright test --config=playwright.ct03.config.ts inquiry.spec.ts` prüft alle drei Fälle in Chromium, WebKit und Firefox.

## Eine Eisenbahn, zwei Geschichten

Für wen bedeutete die Industrialisierung Fortschritt? **Eisenbahn untersuchen** öffnet die Untersuchung in den Modulen „Industrialisierung an Neckar und Fils“ und „Ebersbach“. Beide Einstiege führen zu denselben Entwürfen für Sek I und Kursstufe. Lernende vergleichen Karten und Originale, legen eigene Wirkungspfeile mit Belegen und schreiben ein Urteil. Das Ergebnisblatt lässt sich drucken, als PDF sichern oder als Markdown herunterladen.

Unter Windows startet nach `npm ci` die Datei `run-eisenbahn.bat` die lokale Demo. Bei bereits laufender Demo auf Port 4177 genügt [der lokale Direktlink](http://127.0.0.1:4177/#/learn/00000000-0000-0000-0000-000000000004?fall=eisenbahn). Für eine POSIX-Shell gilt der folgende Aufruf.

```sh
VITE_STATIC_DEMO=true VITE_BASE_PATH=/ npm run dev -w packages/client -- --host 127.0.0.1 --port 4177 --strictPort --open '/#/learn/00000000-0000-0000-0000-000000000004?fall=eisenbahn'
```

[Unterrichtsablauf, Karten und Quellen](docs/content/eisenbahn.md) · `npm run test:e2e:ct03 -- rail.spec.ts` prüft den neuen Fall im Pages-Build.

## CT03: Burg oder Burggarten?

Im Ebersbach-Modul startet **Burg-Pilot öffnen** den Untersuchungsgang für Sek I und Kursstufe. Die Vorlage behauptet mit einem Turm einen Burgstandort. Lernende entscheiden an Veitskirche und Burggarten selbst, wie viel sich aus den Materialien ableiten lässt. Sie verknüpfen die Kartenzeichen mit Fundstellen, begründen die Ortswahl und vergleichen ihren Entwurf mit der überarbeiteten Karte.

**Lokal ausprobieren** – Unter Windows nach der Installation der Abhängigkeiten `run-burg.bat` doppelklicken. Der Start verwendet die mitgelieferten Demodaten, öffnet den Fall auf Port 4177 und ändert keine Datenbank. Auf anderen Systemen mit einer POSIX-Shell geht dies im Repo so.

```sh
VITE_STATIC_DEMO=true VITE_BASE_PATH=/ npm run dev -w packages/client -- --host 127.0.0.1 --port 4177 --strictPort --open '/#/learn/00000000-0000-0000-0000-000000000005?fall=burg'
```

In einer statischen Installation öffnet `#/learn/00000000-0000-0000-0000-000000000005?fall=burg` den Fall direkt. Der Einstieg setzt die zuletzt bearbeitete Lernstufe fort. Die beiden Karten mit Kartentexten sind über **Kartenblatt** druckbar. Der Markdown-Export enthält zusätzlich Vermutung, Belegnotizen, Abwägung, Selbstprüfung und Transfer. Die Speicherung ist an Browserprofil und Webadresse gebunden.

Die Seed-Daten korrigieren außerdem Quellenstatus, Datierungen, NS-Begriffe und unbelegte Akteurszuordnungen. [Quellenprüfung und Bedienung](docs/content/ct03-quellen-und-pilot.md), [Umsetzungsplan](docs/superpowers/plans/2026-10-22-ct03-content-pilot.md).

`npm run test:e2e:ct03` baut die Pages-Fassung mit den vorhandenen Demodaten unter `/chronotop/beta/` auf Port 4176 und prüft beide Lernstufen einschließlich CT02. Für eine Neuerzeugung der Demodaten mit `npm run pages:prepare` eine separate Prüfdatenbank verwenden. Die Seeds ersetzen Demomodule. Arbeitsstände werden nicht an Lehrkräfte gesendet. Auf gemeinsam genutzten Geräten keine vertraulichen Angaben in die Demo schreiben. Reale Unterrichtserprobung steht aus.
