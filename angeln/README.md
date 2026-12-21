# Angel Bro's – Einsteiger-Begleiter fürs Angeln in Bayern

Web-App (PWA) für alle, die gerade den Fischereischein in Bayern machen oder frisch angefangen haben.
Läuft im Browser, lässt sich aufs Handy installieren und funktioniert offline (nur die Karte braucht Internet).

**Adresse (GitHub Pages):** https://walterdeiss-blip.github.io/TEst/angeln/

## Funktionen

| Bereich | Inhalt |
|---|---|
| **Start** | Welche Fische heute geschont sind, was sich in den nächsten Wochen ändert, Fangcheck („Darf ich den 45-cm-Hecht mitnehmen?“), Prüfungsquiz, Grundwissen Bayern |
| **Schonzeit** | Alle Arten mit Schonzeit, Schonmaß, Monatsleiste und Filter *geschont/frei*, ganzjährig geschonte Arten |
| **Fische** | Fischlexikon mit echten Fotos (Wikipedia/Wikimedia Commons, offline gespeichert), Steckbrief (Erkennen, Lebensraum, Nahrung, Laichzeit) und passendem Angel-Set (Rute, Rolle, Schnur, Vorfach, Haken, Köder) |
| **Beißindex** | Für jede Art ein Wert von 0–100 für heute, morgen und übermorgen – aus der Wettervorhersage (Open-Meteo) für deinen Standort oder ein Gewässer: Wassertemperatur (geschätzt oder selbst gemessen), Tageszeit, Luftdruck-Tendenz, Bewölkung, Wind, Regen und Mondphase. Mit bester Uhrzeit, Stundenverlauf und Begründung. Faustregeln, keine Garantie. |
| **Wetter** | Wetter für jedes Gewässer (über Karten-Popup, Gewässerliste oder Beißindex): aktuell mit Wind/Böen/Richtung, Luftdruck-Tendenz, Luftfeuchte, Regen, Sonne und Mond; 24 Stunden, 7 Tage, Luftdruck-Kurve; Hinweise fürs Angeln bei Gewitter, Sturmböen, Frost, Hitze, Nebel und Starkregen. Daten: Open-Meteo. |
| **Fangbuch** | Fänge mit Foto, Art, Länge, Gewicht, Datum, Gewässer (Liste, freier Name oder GPS), Köder, Methode, Verbleib und Notiz. Prüft beim Speichern Schonzeit und Schonmaß. Statistik, Filter nach Art, Jahresauswertung der entnommenen Fische je Gewässer (Fangliste, druckbar), Export als CSV, Sicherung/Wiederherstellung als Datei (inkl. Fotos). Daten bleiben nur auf dem Gerät. |
| **Wasser** | Auf der Wetterseite: Pegelstand mit Trend und 3-Tage-Kurve, Wassertemperatur und Abfluss von der nächsten Messstelle (PEGELONLINE – Donau, Main, Main-Donau-Kanal), Hinweise bei Hoch- und Niedrigwasser. Gemessene Wassertemperatur fließt automatisch in den Beißindex. Für andere Gewässer Links zu HND und GKD Bayern. |
| **Fangwetter** | Zu jedem Fang wird das Wetter zur Fangzeit (Open-Meteo, auch rückwirkend) gespeichert. Auswertung „Was funktioniert bei mir?“: Köder, Methode, Tageszeit, Jahreszeit, Luftdruck, Himmel, Wind, Temperatur, Mond. |
| **Angelplätze** | Eigene Stellen mit Name, Gewässer, Position (GPS oder auf der Karte gesetzt), Tiefe, Köder, Zielfischen und Notiz. Auf der Karte als ★, im Fangbuch wählbar, mit Wetter, Wasser und Beißindex vor Ort. |
| **Scheine** | Fischereischein und Erlaubnisscheine mit Foto, Gültigkeit, Gewässern und Regeln (Fanglimit, Mindestmaße je Art, Nachtangeln). Erinnerung auf der Startseite und als Kalendertermin (.ics); das Fangbuch warnt bei Verstößen. |
| **Dunkelmodus** | Umschalten mit ☀️/🌙 oben rechts oder unter *Mehr → Darstellung*: Automatisch (folgt dem Handy), Hell oder Dunkel. Die Karte wird im Dunkelmodus abgedunkelt. |
| **Knoten** | 18 Angelknoten mit Zeichnung, Schritt für Schritt mit Lernfortschritt und Link zur Videosuche |
| **Ausrüstung** | Angel-Sets nach Methode (Stippe bis Waller) mit Kostenrahmen, abhakbare Packliste |
| **Karte** | 45 bekannte Seen und Flüsse in Bayern (OpenStreetMap), Filter nach Typ und Fischart, je Gewässer Links zu Tageskarten-Suche, Angelverein, Fischereiverband und Route. Eigene Vereins-Links lassen sich pro Gewässer speichern. Mit **„+ Weitere Gewässer“** werden alle benannten Gewässer im Ausschnitt aus OpenStreetMap nachgeladen. |

## Rechtsstand

Schonzeiten und Schonmaße folgen der Anlage zu § 11 AVBayFiG in der Fassung ab 01.01.2023.
Arten, bei denen sich die Quellen widersprechen oder bei denen es regionale Ausnahmen gibt, sind in der App mit ⚠︎ markiert.
**Alle Angaben ohne Gewähr.** Verbindlich sind die amtliche Fassung auf gesetze-bayern.de und der eigene Erlaubnisschein.
Die Daten stehen in `data/fische.js` und lassen sich leicht anpassen.

## Entwicklung

- Reines HTML/CSS/JavaScript ohne Build-Schritt; Karte mit [Leaflet](https://leafletjs.com/) (in `vendor/`).
- Daten: `data/fische.js`, `data/knoten.js`, `data/ausruestung.js`, `data/gewaesser.js`
- Logik (Schonzeit-Berechnung, Quiz): `logic.js`; Beißindex: `beissindex.js`; Fangbuch: `fangbuch.js`; Wetter: `wetter.js`; Pegel: `pegel.js`; Scheine: `scheine.js`, Beiß-Profile in `data/fische.js`; Tests: `node --test test/*.test.js`
- Lokal testen: `python3 -m http.server` im Ordner `angeln/` und http://localhost:8000 öffnen.
