/* Angel-Sets nach Methode, Checkliste und Grundwissen für Bayern. */
'use strict';

const SETS = [
  {
    id: 'stippe', name: 'Stippe & feine Pose', level: 'Einsteiger', zielfische: ['rotauge', 'rotfeder', 'brachse', 'barsch'],
    beschreibung: 'Die einfachste Art zu angeln: Rute, Schnur, Pose, Haken. Perfekt, um Bisse lesen zu lernen.',
    teile: ['Stipprute 4–6 m (ohne Rolle) oder Teleskoprute mit kleiner Rolle', 'Hauptschnur Mono 0,14 mm', 'Pose 1–2 g, ausgebleit mit Schrotbleien', 'Vorfach 0,10 mm mit Haken Gr. 14–16', 'Maden, Brotflocke, etwas Grundfutter'],
    kosten: 'ca. 40–80 €',
  },
  {
    id: 'pose', name: 'Posenangeln mit Rolle', level: 'Einsteiger', zielfische: ['schleie', 'karpfen', 'barsch', 'regenbogenforelle'],
    beschreibung: 'Vielseitige Grundmontage für Friedfische, Barsch und Forelle. Mit Laufpose auch für tieferes Wasser.',
    teile: ['Match- oder Allroundrute 3,30–3,90 m', 'Stationärrolle Größe 2500 mit Mono 0,20 mm', 'Pose 2–6 g (Laufpose mit Stopper für Tiefen > Rutenlänge)', 'Schrotbleie, Wirbel, Vorfach 0,16–0,18 mm', 'Haken Gr. 8–12, Würmer, Mais, Maden'],
    kosten: 'ca. 70–150 €',
  },
  {
    id: 'forellensee', name: 'Forellensee-Set', level: 'Einsteiger', zielfische: ['regenbogenforelle', 'bachsaibling'],
    beschreibung: 'Für Forellenteiche und -seen mit Tageskarte – hier ist die Fangchance am höchsten.',
    teile: ['Forellenrute 3,00–3,60 m, Wurfgewicht 3–20 g', 'Rolle Größe 2000, Mono 0,18–0,20 mm', 'Sbirolino (Wasserkugel) oder Forellenpose', 'Langes Vorfach 0,16 mm (1,5–3 m beim Sbirolino)', 'Forellenhaken Gr. 8–12, Forellenteig, Bienenmaden'],
    kosten: 'ca. 60–120 €',
  },
  {
    id: 'spinn-leicht', name: 'Leichtes Spinnfischen', level: 'Einsteiger / Fortgeschritten', zielfische: ['barsch', 'bachforelle', 'doebel', 'zander'],
    beschreibung: 'Aktives Angeln mit Kunstködern – man bleibt in Bewegung und lernt das Gewässer kennen.',
    teile: ['Spinnrute 2,10–2,40 m, Wurfgewicht 3–15 g', 'Rolle Größe 1000–2500', 'Geflochtene 0,08 mm + 1 m Fluorocarbon 0,22 mm', 'Kleine Gummifische 5–8 cm mit Jigköpfen 3–7 g', 'Spinner Gr. 1–3, kleine Wobbler'],
    kosten: 'ca. 80–180 €',
  },
  {
    id: 'spinn-hecht', name: 'Hecht- & Zander-Spinnset', level: 'Fortgeschritten', zielfische: ['hecht', 'zander', 'rapfen'],
    beschreibung: 'Kräftigeres Spinnset für Raubfische. Ein Stahlvorfach ist wegen der Hechtzähne Pflicht.',
    teile: ['Spinnrute 2,40–2,70 m, Wurfgewicht 20–60 g', 'Rolle Größe 3000–4000', 'Geflochtene 0,12–0,15 mm', 'Stahl-/Titanvorfach 7–10 kg, 30–50 cm', 'Gummifische 10–15 cm, Jigköpfe 10–25 g, Blinker, Wobbler', 'Großer Kescher, Lösezange, Maulsperre'],
    kosten: 'ca. 120–250 €',
  },
  {
    id: 'grund', name: 'Grund- & Feederangeln', level: 'Einsteiger / Fortgeschritten', zielfische: ['brachse', 'barbe', 'aal', 'schleie', 'karpfen'],
    beschreibung: 'Köder liegt am Gewässergrund; ein Futterkorb lockt Fische an den Haken. Bissanzeige über die Rutenspitze.',
    teile: ['Feederrute 3,30–3,90 m mit Wechselspitzen', 'Rolle Größe 3000–4000, Mono 0,22–0,25 mm', 'Futterkörbe 20–80 g, Antitangle-Boom oder Seitenarm', 'Vorfach 0,16–0,18 mm, 50–80 cm, Haken Gr. 8–14', 'Grundfutter, Maden, Mais, Würmer', 'Rutenhalter oder Feederauflage'],
    kosten: 'ca. 100–200 €',
  },
  {
    id: 'karpfen', name: 'Karpfen-Set (Haarmontage)', level: 'Fortgeschritten', zielfische: ['karpfen'],
    beschreibung: 'Selbsthakmontage mit Boilie am „Haar“ – der Karpfen hakt sich am Blei selbst.',
    teile: ['2 Karpfenruten 3,60 m, 2,75–3 lbs', 'Freilaufrollen Größe 5000+, Mono 0,30–0,35 mm', 'Safety-Clip-Montage mit Blei 80–120 g', 'Geflochtenes Vorfach mit Haarmontage, Haken Gr. 4–6', 'Boilies, Mais, Bissanzeiger, Rod Pod', 'Abhakmatte, großer Kescher (Bügel ≥ 1 m), Wunddesinfektion'],
    kosten: 'ca. 250–500 €',
  },
  {
    id: 'fliege', name: 'Fliegenfischen (Einstieg)', level: 'Fortgeschritten', zielfische: ['bachforelle', 'aesche', 'regenbogenforelle', 'doebel'],
    beschreibung: 'Klassisch für Forelle und Äsche in Bayerns Flüssen. Das Werfen lernt man am besten in einem Kurs.',
    teile: ['Fliegenrute 2,70 m, Klasse 5', 'Fliegenrolle mit Backing und schwimmender WF-5-Schnur', 'Konische Vorfächer 9 ft, Spitze 0,14–0,16 mm', 'Fliegendose mit Nymphen, Trocken- und Nassfliegen', 'Wathose, Polbrille, Watkescher'],
    kosten: 'ca. 150–350 €',
  },
  {
    id: 'waller', name: 'Waller-Set', level: 'Profi', zielfische: ['wels'],
    beschreibung: 'Schweres Gerät für die größten Süßwasserfische Bayerns (Donau, Main, Altmühlsee).',
    teile: ['Wallerrute 2,70–3,00 m, Wurfgewicht 100–300 g', 'Große Rolle 6000–8000, Geflochtene 0,40–0,60 mm', 'Unterwasserpose oder Grundmontage, Vorfach 1 mm', 'Haken 6/0–10/0', 'Wallerhandschuh, große Abhakmatte, starker Rutenhalter'],
    kosten: 'ca. 250–500 €',
  },
];

const CHECKLISTE = [
  { id: 'schein', text: 'Fischereischein (Bayern: unbefristet oder Jahresschein) im Original bzw. mit Ausweis', pflicht: true },
  { id: 'erlaubnis', text: 'Erlaubnisschein / Tageskarte für das Gewässer', pflicht: true },
  { id: 'fangliste', text: 'Fangliste/Fangbuch, falls auf dem Erlaubnisschein vorgeschrieben', pflicht: true },
  { id: 'mass', text: 'Maßband oder Messbrett (Schonmaß prüfen!)', pflicht: true },
  { id: 'schlagholz', text: 'Schlagholz/Betäubungsinstrument (Fisch vor dem Töten betäuben – Tierschutz)', pflicht: true },
  { id: 'messer', text: 'Scharfes Messer (Herzstich bzw. Kiemenschnitt nach der Betäubung)', pflicht: true },
  { id: 'hakenloeser', text: 'Hakenlöser, Lösezange, ggf. Maulsperre', pflicht: true },
  { id: 'kescher', text: 'Kescher passend zur Zielfischgröße', pflicht: false },
  { id: 'abhakmatte', text: 'Abhakmatte (für Karpfen & Großfische, an vielen Gewässern vorgeschrieben)', pflicht: false },
  { id: 'koeder', text: 'Köder und Ersatzvorfächer, Haken, Bleie, Wirbel', pflicht: false },
  { id: 'zange', text: 'Seitenschneider/Schere für Schnur und Stahlvorfach', pflicht: false },
  { id: 'kuehl', text: 'Kühltasche für entnommene Fische', pflicht: false },
  { id: 'brille', text: 'Polbrille (Sonnenbrille mit Polfilter) – schützt Augen vor Haken', pflicht: false },
  { id: 'kleidung', text: 'Wetterfeste Kleidung, Mückenschutz, Sonnenschutz', pflicht: false },
  { id: 'handy', text: 'Geladenes Handy, Stirnlampe beim Nachtangeln', pflicht: false },
  { id: 'muell', text: 'Müllbeutel – Schnurreste und Verpackungen wieder mitnehmen', pflicht: false },
];

/* Grundwissen zur Fischerei in Bayern – vereinfacht, ohne Gewähr. */
const GRUNDWISSEN = [
  {
    titel: 'Fischereischein', text: 'Wer in Bayern angeln will, braucht grundsätzlich einen Fischereischein. Voraussetzung ist die bestandene staatliche Fischerprüfung (mit Vorbereitungslehrgang). Ausgestellt wird er von der Gemeinde bzw. dem Landratsamt. Für Kinder und Jugendliche gibt es den Jugendfischereischein (Angeln nur in Begleitung).',
  },
  {
    titel: 'Erlaubnisschein', text: 'Zusätzlich zum Fischereischein brauchst du die Erlaubnis des Fischereiberechtigten (Verein, Genossenschaft, Privatperson, Staat) – z. B. als Tages-, Wochen- oder Jahreskarte. Auf dem Schein stehen oft eigene Regeln: erlaubte Köder, Fangbegrenzungen, strengere Schonzeiten und -maße.',
  },
  {
    titel: 'Schonzeit & Schonmaß', text: 'Fische, die während der Schonzeit oder unter dem Schonmaß gefangen werden, müssen sofort schonend zurückgesetzt werden. Gemessen wird von der Kopfspitze bis zum Ende der natürlich ausgebreiteten Schwanzflosse.',
  },
  {
    titel: 'Waidgerechtes Töten', text: 'Ein Fisch, der entnommen wird, wird sofort mit einem kräftigen Schlag auf den Hinterkopf betäubt und anschließend durch Herzstich oder Kiemenschnitt getötet. Fische dürfen nicht unnötig leiden (Tierschutzgesetz).',
  },
  {
    titel: 'Zurücksetzen', text: 'Fische mit nassen Händen anfassen, möglichst im Wasser abhaken, nicht auf trockenen Boden legen. Tief geschluckte Haken lieber abschneiden als herausreißen. Fisch vorsichtig mit dem Kopf gegen die Strömung halten, bis er selbst wegschwimmt.',
  },
  {
    titel: 'Verbote', text: 'Unter anderem verboten: lebende Wirbeltiere als Köder, Angeln mit mehr als der erlaubten Rutenzahl, Reißangeln (Fische absichtlich von außen haken) und Fischen in Schonbezirken. Details regelt das Bayerische Fischereigesetz (BayFiG) und die AVBayFiG.',
  },
];

if (typeof module !== 'undefined') module.exports = { SETS, CHECKLISTE, GRUNDWISSEN };
