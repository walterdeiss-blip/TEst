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
- Logik (Schonzeit-Berechnung, Quiz): `logic.js`; Beißindex: `beissindex.js`; Fangbuch: `fangbuch.js`; Wetter: `wetter.js`, Beiß-Profile in `data/fische.js`; Tests: `node --test test/*.test.js`
- Lokal testen: `python3 -m http.server` im Ordner `angeln/` und http://localhost:8000 öffnen.
