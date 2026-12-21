/* Bekannte Angelgewässer in Bayern (Auswahl).
 * Koordinaten ungefähr (Seemitte bzw. ein typischer Flussabschnitt).
 * Die Fischereirechte sind oft auf viele Vereine und Genossenschaften verteilt –
 * die App verlinkt deshalb auf Karten-Plattformen und eine Suche nach der
 * Tageskarte. Eigene Vereins-Links kann man in der App pro Gewässer speichern. */
'use strict';

const GEWAESSER = [
  // Seen – Oberbayern
  { id: 'chiemsee', name: 'Chiemsee', typ: 'See', bezirk: 'Oberbayern', lat: 47.875, lon: 12.43, fische: ['renke', 'seeforelle', 'hecht', 'zander', 'barsch', 'brachse', 'wels'], info: 'Größter See Bayerns („Bayerisches Meer“). Viel Bootsfischerei, Uferstrecken teilweise frei mit Karte.' },
  { id: 'starnberger', name: 'Starnberger See', typ: 'See', bezirk: 'Oberbayern', lat: 47.905, lon: 11.31, fische: ['renke', 'seeforelle', 'hecht', 'barsch', 'seesaibling', 'aal'], info: 'Tiefer, klarer Voralpensee südlich von München. Bekannt für Renken und Seeforellen.' },
  { id: 'ammersee', name: 'Ammersee', typ: 'See', bezirk: 'Oberbayern', lat: 48.0, lon: 11.125, fische: ['renke', 'hecht', 'zander', 'barsch', 'seeforelle', 'wels'], info: 'Drittgrößter See Bayerns, gute Hecht- und Renkenbestände.' },
  { id: 'tegernsee', name: 'Tegernsee', typ: 'See', bezirk: 'Oberbayern', lat: 47.715, lon: 11.76, fische: ['renke', 'seesaibling', 'seeforelle', 'hecht', 'barsch'], info: 'Bergsee mit klarem Wasser, Saiblinge und Renken.' },
  { id: 'schliersee', name: 'Schliersee', typ: 'See', bezirk: 'Oberbayern', lat: 47.725, lon: 11.865, fische: ['seesaibling', 'hecht', 'barsch', 'renke'], info: 'Kleiner, idyllischer Voralpensee.' },
  { id: 'kochelsee', name: 'Kochelsee', typ: 'See', bezirk: 'Oberbayern', lat: 47.645, lon: 11.355, fische: ['hecht', 'barsch', 'renke', 'brachse', 'aal'], info: 'Am Alpenrand, von der Loisach durchflossen.' },
  { id: 'walchensee', name: 'Walchensee', typ: 'See', bezirk: 'Oberbayern', lat: 47.59, lon: 11.33, fische: ['seesaibling', 'seeforelle', 'renke', 'hecht'], info: 'Einer der tiefsten und klarsten Alpenseen Deutschlands.' },
  { id: 'staffelsee', name: 'Staffelsee', typ: 'See', bezirk: 'Oberbayern', lat: 47.69, lon: 11.17, fische: ['hecht', 'zander', 'barsch', 'karpfen', 'schleie', 'aal'], info: 'Flacher, warmer See mit Inseln – gut für Hecht und Friedfisch.' },
  { id: 'koenigssee', name: 'Königssee', typ: 'See', bezirk: 'Oberbayern', lat: 47.555, lon: 12.98, fische: ['seesaibling', 'seeforelle'], info: 'Im Nationalpark Berchtesgaden – stark eingeschränkte Fischerei, vorher genau informieren.' },
  { id: 'waginger', name: 'Waginger See', typ: 'See', bezirk: 'Oberbayern', lat: 47.94, lon: 12.775, fische: ['hecht', 'zander', 'karpfen', 'wels', 'barsch', 'schleie'], info: 'Wärmster See Oberbayerns – Raub- und Friedfische.' },
  { id: 'simssee', name: 'Simssee', typ: 'See', bezirk: 'Oberbayern', lat: 47.87, lon: 12.21, fische: ['hecht', 'zander', 'barsch', 'brachse', 'renke'], info: 'Bei Rosenheim, abwechslungsreiche Uferbereiche.' },
  { id: 'woerthsee', name: 'Wörthsee', typ: 'See', bezirk: 'Oberbayern', lat: 48.07, lon: 11.205, fische: ['hecht', 'barsch', 'renke', 'karpfen'], info: 'Kleiner See im Fünfseenland.' },
  { id: 'pilsensee', name: 'Pilsensee', typ: 'See', bezirk: 'Oberbayern', lat: 48.03, lon: 11.19, fische: ['hecht', 'barsch', 'karpfen', 'schleie'], info: 'Fünfseenland zwischen Ammersee und Wörthsee.' },
  // Seen – Schwaben
  { id: 'forggensee', name: 'Forggensee', typ: 'See', bezirk: 'Schwaben', lat: 47.6, lon: 10.73, fische: ['hecht', 'zander', 'barsch', 'seeforelle', 'renke'], info: 'Stausee des Lechs bei Füssen; im Winter abgelassen.' },
  { id: 'alpsee', name: 'Großer Alpsee', typ: 'See', bezirk: 'Schwaben', lat: 47.565, lon: 10.17, fische: ['hecht', 'barsch', 'renke', 'seesaibling'], info: 'Bei Immenstadt im Allgäu.' },
  { id: 'hopfensee', name: 'Hopfensee', typ: 'See', bezirk: 'Schwaben', lat: 47.6, lon: 10.68, fische: ['hecht', 'karpfen', 'schleie', 'barsch'], info: 'Flacher, warmer See im Ostallgäu.' },
  { id: 'bodensee', name: 'Bodensee (bayerisches Ufer)', typ: 'See', bezirk: 'Schwaben', lat: 47.55, lon: 9.69, fische: ['renke', 'seeforelle', 'barsch', 'hecht', 'seesaibling'], info: 'Achtung: Hier gilt die Bodenseefischereiverordnung mit eigenen Schonzeiten und -maßen.' },
  // Seen – Franken & Oberpfalz
  { id: 'brombachsee', name: 'Großer Brombachsee', typ: 'See', bezirk: 'Mittelfranken', lat: 49.13, lon: 10.94, fische: ['zander', 'hecht', 'wels', 'karpfen', 'barsch', 'brachse'], info: 'Größter See im Fränkischen Seenland.' },
  { id: 'altmuehlsee', name: 'Altmühlsee', typ: 'See', bezirk: 'Mittelfranken', lat: 49.14, lon: 10.73, fische: ['wels', 'zander', 'hecht', 'karpfen', 'brachse'], info: 'Flacher Stausee, bekannt für Waller.' },
  { id: 'rothsee', name: 'Rothsee', typ: 'See', bezirk: 'Mittelfranken', lat: 49.22, lon: 11.19, fische: ['zander', 'hecht', 'barsch', 'karpfen'], info: 'Stausee bei Roth/Allersberg.' },
  { id: 'steinberger', name: 'Steinberger See', typ: 'See', bezirk: 'Oberpfalz', lat: 49.28, lon: 12.17, fische: ['hecht', 'zander', 'barsch', 'karpfen', 'wels'], info: 'Größter See im Oberpfälzer Seenland (ehemaliger Braunkohletagebau).' },
  { id: 'murner', name: 'Murner See', typ: 'See', bezirk: 'Oberpfalz', lat: 49.35, lon: 12.21, fische: ['hecht', 'barsch', 'karpfen', 'schleie'], info: 'Oberpfälzer Seenland bei Wackersdorf.' },
  { id: 'arbersee', name: 'Großer Arbersee', typ: 'See', bezirk: 'Niederbayern', lat: 49.11, lon: 13.155, fische: ['bachforelle', 'bachsaibling', 'barsch'], info: 'Kleiner Karsee im Bayerischen Wald – teilweise Naturschutz.' },
  // Flüsse
  { id: 'donau-regensburg', name: 'Donau bei Regensburg', typ: 'Fluss', bezirk: 'Oberpfalz', lat: 49.02, lon: 12.1, fische: ['zander', 'wels', 'rapfen', 'barbe', 'brachse', 'hecht', 'doebel'], info: 'Buhnenfelder und Steinpackungen – klassisches Zander- und Wallerrevier.' },
  { id: 'donau-passau', name: 'Donau bei Passau', typ: 'Fluss', bezirk: 'Niederbayern', lat: 48.575, lon: 13.46, fische: ['zander', 'wels', 'rapfen', 'barbe', 'nase', 'huchen'], info: 'Dreiflüssestadt: Donau, Inn und Ilz.' },
  { id: 'donau-ingolstadt', name: 'Donau bei Ingolstadt', typ: 'Fluss', bezirk: 'Oberbayern', lat: 48.755, lon: 11.43, fische: ['zander', 'wels', 'hecht', 'rapfen', 'barbe', 'brachse'], info: 'Staustufen und Altwasser.' },
  { id: 'main-wuerzburg', name: 'Main bei Würzburg', typ: 'Fluss', bezirk: 'Unterfranken', lat: 49.795, lon: 9.92, fische: ['zander', 'aal', 'wels', 'barbe', 'brachse', 'rapfen'], info: 'Schiffbarer Main mit Staustufen – Aal-Schonzeit (Rhein-Einzugsgebiet!) beachten.' },
  { id: 'main-schweinfurt', name: 'Main bei Schweinfurt', typ: 'Fluss', bezirk: 'Unterfranken', lat: 50.04, lon: 10.23, fische: ['zander', 'aal', 'barbe', 'wels', 'hecht'], info: 'Gute Zander- und Barbenstrecken.' },
  { id: 'regnitz', name: 'Regnitz bei Bamberg', typ: 'Fluss', bezirk: 'Oberfranken', lat: 49.89, lon: 10.89, fische: ['zander', 'hecht', 'aal', 'barbe', 'doebel'], info: 'Mündet bei Bamberg in den Main.' },
  { id: 'wiesent', name: 'Wiesent (Fränkische Schweiz)', typ: 'Fluss', bezirk: 'Oberfranken', lat: 49.79, lon: 11.255, fische: ['bachforelle', 'aesche', 'regenbogenforelle', 'doebel'], info: 'Berühmtes Fliegenfischer-Gewässer, oft nur Fliege erlaubt.' },
  { id: 'pegnitz', name: 'Pegnitz', typ: 'Fluss', bezirk: 'Mittelfranken', lat: 49.58, lon: 11.42, fische: ['bachforelle', 'aesche', 'doebel', 'hecht'], info: 'Fluss durch die Hersbrucker Alb nach Nürnberg.' },
  { id: 'altmuehl', name: 'Altmühl bei Eichstätt', typ: 'Fluss', bezirk: 'Oberbayern', lat: 48.89, lon: 11.185, fische: ['hecht', 'aal', 'doebel', 'karpfen', 'barsch', 'wels'], info: 'Langsam fließender Fluss im Naturpark Altmühltal.' },
  { id: 'naab', name: 'Naab', typ: 'Fluss', bezirk: 'Oberpfalz', lat: 49.22, lon: 12.03, fische: ['hecht', 'zander', 'barbe', 'doebel', 'aesche'], info: 'Nebenfluss der Donau, abwechslungsreich.' },
  { id: 'regen', name: 'Regen bei Cham', typ: 'Fluss', bezirk: 'Oberpfalz', lat: 49.22, lon: 12.665, fische: ['hecht', 'barbe', 'aesche', 'doebel', 'zander'], info: 'Fluss aus dem Bayerischen Wald.' },
  { id: 'ilz', name: 'Ilz', typ: 'Fluss', bezirk: 'Niederbayern', lat: 48.65, lon: 13.43, fische: ['bachforelle', 'aesche', 'huchen', 'doebel'], info: 'Schwarzwasserfluss im Bayerischen Wald.' },
  { id: 'isar-toelz', name: 'Isar bei Bad Tölz', typ: 'Fluss', bezirk: 'Oberbayern', lat: 47.76, lon: 11.56, fische: ['aesche', 'bachforelle', 'huchen', 'regenbogenforelle'], info: 'Wildfluss-Charakter, Salmonidenstrecke.' },
  { id: 'isar-landshut', name: 'Isar bei Landshut', typ: 'Fluss', bezirk: 'Niederbayern', lat: 48.54, lon: 12.15, fische: ['barbe', 'doebel', 'hecht', 'aesche', 'huchen'], info: 'Untere Isar mit Staustufen und Altwassern.' },
  { id: 'inn', name: 'Inn bei Wasserburg', typ: 'Fluss', bezirk: 'Oberbayern', lat: 48.06, lon: 12.23, fische: ['huchen', 'aesche', 'barbe', 'hecht', 'doebel'], info: 'Großer Alpenfluss mit Stauseen.' },
  { id: 'salzach', name: 'Salzach bei Burghausen', typ: 'Fluss', bezirk: 'Oberbayern', lat: 48.16, lon: 12.83, fische: ['huchen', 'aesche', 'barbe', 'bachforelle'], info: 'Grenzfluss zu Österreich – Grenzgewässer-Regeln beachten.' },
  { id: 'lech', name: 'Lech bei Augsburg', typ: 'Fluss', bezirk: 'Schwaben', lat: 48.37, lon: 10.905, fische: ['aesche', 'huchen', 'bachforelle', 'barbe', 'hecht'], info: 'Mit vielen Staustufen, Äschen und Huchen.' },
  { id: 'iller', name: 'Iller bei Kempten', typ: 'Fluss', bezirk: 'Schwaben', lat: 47.725, lon: 10.315, fische: ['aesche', 'bachforelle', 'huchen', 'regenbogenforelle'], info: 'Alpiner Fluss im Allgäu.' },
  { id: 'wertach', name: 'Wertach', typ: 'Fluss', bezirk: 'Schwaben', lat: 47.98, lon: 10.62, fische: ['bachforelle', 'aesche', 'regenbogenforelle'], info: 'Nebenfluss des Lechs.' },
  { id: 'loisach', name: 'Loisach', typ: 'Fluss', bezirk: 'Oberbayern', lat: 47.62, lon: 11.37, fische: ['bachforelle', 'aesche', 'regenbogenforelle', 'hecht'], info: 'Vom Wettersteingebirge über den Kochelsee zur Isar.' },
  { id: 'amper', name: 'Amper bei Fürstenfeldbruck', typ: 'Fluss', bezirk: 'Oberbayern', lat: 48.18, lon: 11.255, fische: ['aesche', 'bachforelle', 'hecht', 'doebel', 'barbe'], info: 'Abfluss des Ammersees.' },
  { id: 'saale', name: 'Fränkische Saale', typ: 'Fluss', bezirk: 'Unterfranken', lat: 50.2, lon: 10.07, fische: ['hecht', 'bachforelle', 'aesche', 'doebel', 'barbe'], info: 'Bei Bad Kissingen, abwechslungsreicher Mittelgebirgsfluss.' },
];

/* Online-Angelkarten-Plattformen und Verbände (allgemein). */
const PLATTFORMEN = [
  { name: 'hejfish – Online-Angelkarten', url: 'https://www.hejfish.com/' },
  { name: 'Landesfischereiverband Bayern', url: 'https://lfvbayern.de/' },
  { name: 'Institut für Fischerei der LfL (Fischerprüfung, Infos)', url: 'https://www.lfl.bayern.de/ifi/' },
];

if (typeof module !== 'undefined') module.exports = { GEWAESSER, PLATTFORMEN };
