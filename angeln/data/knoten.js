/* Angelknoten – Schritt-für-Schritt.
 * schwierigkeit: 1 (leicht) bis 3 (schwer), tragkraft: ungefähre Knotenfestigkeit. */
'use strict';

const KNOTEN = [
  {
    id: 'clinch', name: 'Verbesserter Clinchknoten', zweck: 'Haken, Wirbel, Kunstköder an Monofil', schwierigkeit: 1, tragkraft: 'ca. 90 %',
    schnur: 'Monofil, Fluorocarbon (nicht für Geflochtene)',
    schritte: [
      'Schnur ca. 15 cm durch das Öhr des Hakens oder Wirbels führen.',
      'Das freie Ende 5- bis 7-mal um die Hauptschnur wickeln (dünne Schnur: mehr Windungen).',
      'Das Ende durch die kleine Schlaufe direkt vor dem Öhr stecken.',
      'Dann zurück durch die große Schlaufe, die eben entstanden ist („verbessert“).',
      'Knoten mit Spucke oder Wasser anfeuchten und langsam festziehen.',
      'Überstand auf 2–3 mm kürzen.',
    ],
    tipp: 'Der Standardknoten zum Lernen – kommt auch oft in der Praxis der Fischerprüfung vor.',
  },
  {
    id: 'palomar', name: 'Palomarknoten', zweck: 'Haken, Wirbel, Köder – auch an geflochtener Schnur', schwierigkeit: 1, tragkraft: 'ca. 95 %',
    schnur: 'Alle Schnurarten, besonders Geflochtene',
    schritte: [
      'Schnur doppelt legen (ca. 15 cm Schlaufe) und die Schlaufe durch das Öhr schieben.',
      'Mit der doppelten Schnur einen einfachen Überhandknoten binden – nicht festziehen.',
      'Die Schlaufe über den ganzen Haken bzw. Köder führen.',
      'Anfeuchten, an Haupt- und Restschnur gleichmäßig festziehen.',
      'Überstand abschneiden.',
    ],
    tipp: 'Sehr einfach und extrem fest. Bei großen Ködern braucht man eine lange Schlaufe.',
  },
  {
    id: 'uni', name: 'Uni-Knoten (Grinner)', zweck: 'Haken, Wirbel, Ösen – universell', schwierigkeit: 1, tragkraft: 'ca. 85–90 %',
    schnur: 'Monofil, Fluorocarbon, Geflochtene (mit mehr Windungen)',
    schritte: [
      'Schnur durch das Öhr führen und parallel zur Hauptschnur zurücklegen.',
      'Mit dem freien Ende eine Schlaufe neben den beiden Schnüren bilden.',
      'Das Ende 5- bis 6-mal durch die Schlaufe um beide Schnüre wickeln.',
      'Am freien Ende festziehen, sodass die Windungen sich zusammenlegen.',
      'Den Knoten durch Ziehen an der Hauptschnur zum Öhr schieben und festziehen.',
    ],
    tipp: 'Wer den Uni-Knoten kann, kann auch den doppelten Uni-Knoten zum Verbinden zweier Schnüre.',
  },
  {
    id: 'doppeluni', name: 'Doppelter Uni-Knoten', zweck: 'Zwei Schnüre verbinden (z. B. Geflochtene an Fluorocarbon-Vorfach)', schwierigkeit: 2, tragkraft: 'ca. 85 %',
    schnur: 'Verbindung gleich- oder unterschiedlich dicker Schnüre',
    schritte: [
      'Beide Schnurenden ca. 20 cm überlappend nebeneinander legen.',
      'Mit dem ersten Ende einen Uni-Knoten um die andere Schnur binden (Geflochtene: 8 Windungen, Mono: 4–5).',
      'Mit dem zweiten Ende ebenso einen Uni-Knoten um die erste Schnur binden.',
      'Beide Knoten einzeln vorziehen.',
      'Anfeuchten und an den Hauptschnüren die Knoten zusammenziehen, bis sie aneinanderliegen.',
      'Enden knapp abschneiden.',
    ],
    tipp: 'Läuft gut durch die Rutenringe, wenn die Enden kurz abgeschnitten sind.',
  },
  {
    id: 'albright', name: 'Albright-Knoten', zweck: 'Dünne an dicke Schnur bzw. Schnur an Stahlvorfach', schwierigkeit: 2, tragkraft: 'ca. 85 %',
    schnur: 'Stark unterschiedliche Durchmesser',
    schritte: [
      'Aus der dickeren Schnur eine ca. 5 cm lange Schlaufe legen.',
      'Die dünne Schnur ca. 15 cm durch die Schlaufe stecken.',
      'Die dünne Schnur 8- bis 10-mal straff um beide Schenkel der Schlaufe wickeln – Richtung Schlaufenende.',
      'Das Ende der dünnen Schnur von derselben Seite wieder durch die Schlaufe führen, durch die es hineinkam.',
      'Anfeuchten, Windungen zusammenschieben, dann an allen vier Enden festziehen.',
      'Enden kürzen.',
    ],
    tipp: 'Gut, um ein Fluorocarbon-Schlagschnur-Stück vor die Geflochtene zu setzen.',
  },
  {
    id: 'chirurgenschlaufe', name: 'Chirurgenschlaufe', zweck: 'Feste Endschlaufe (Schlaufe-in-Schlaufe-Verbindung)', schwierigkeit: 1, tragkraft: 'ca. 90 %',
    schnur: 'Monofil, Fluorocarbon',
    schritte: [
      'Schnurende doppelt legen.',
      'Mit der doppelten Schnur einen einfachen Knoten machen.',
      'Die Schlaufe ein zweites Mal durch denselben Knoten stecken (doppelter Überhandknoten).',
      'Anfeuchten und festziehen; Schlaufengröße vor dem Festziehen einstellen.',
      'Überstand abschneiden.',
    ],
    tipp: 'Ideal für Vorfächer mit Schlaufe, die man schnell am Wirbel einhängen will.',
  },
  {
    id: 'chirurgenknoten', name: 'Chirurgenknoten', zweck: 'Zwei Schnüre schnell verbinden', schwierigkeit: 1, tragkraft: 'ca. 80 %',
    schnur: 'Monofil, Fluorocarbon',
    schritte: [
      'Die beiden Schnurenden ca. 15 cm überlappen.',
      'Beide Schnüre zusammen wie eine einzelne nehmen und einen Überhandknoten binden.',
      'Die beiden Enden ein zweites (oder drittes) Mal durch die Schlaufe stecken.',
      'Anfeuchten und gleichmäßig an allen vier Enden festziehen.',
      'Enden kürzen.',
    ],
    tipp: 'Schnell auch mit kalten Fingern. Etwas dicker als der doppelte Uni-Knoten.',
  },
  {
    id: 'plaettchen', name: 'Plättchenknoten', zweck: 'Haken ohne Öhr (Plättchenhaken) anbinden', schwierigkeit: 2, tragkraft: 'ca. 90 %',
    schnur: 'Monofil 0,10–0,25 mm',
    schritte: [
      'Schnur ca. 15 cm entlang des Hakenschenkels anlegen, das Ende zeigt zum Hakenbogen.',
      'Mit dem Ende eine Schlaufe bilden, die über den Hakenbogen hinausragt.',
      'Das Ende 6- bis 8-mal von unten nach oben um Schenkel und Schnur wickeln.',
      'Das Ende durch die Schlaufe am Hakenbogen führen.',
      'An der Hauptschnur ziehen, bis die Windungen fest unter dem Plättchen sitzen.',
      'Schnur muss innen (Hakenspitzen-Seite) vom Schenkel abgehen.',
    ],
    tipp: 'Mit einem Hakenbinder geht es deutlich leichter – für Stippangler fast unverzichtbar.',
  },
  {
    id: 'snell', name: 'Snell-Knoten (No-Knot)', zweck: 'Öhrhaken in gerader Zuglinie, Haarmontage beim Karpfenangeln', schwierigkeit: 2, tragkraft: 'ca. 95 %',
    schnur: 'Monofil, geflochtenes Vorfach',
    schritte: [
      'Schnur von vorne (Spitzenseite) durch das Öhr schieben, ggf. vorher Haar mit Köderschlaufe einplanen.',
      'Schnur am Schenkel entlang nach unten legen.',
      'Das Ende 7- bis 10-mal straff von oben nach unten um Schenkel und Schnur wickeln.',
      'Das Ende von hinten zurück durch das Öhr führen.',
      'An der Hauptschnur festziehen.',
    ],
    tipp: 'Dreht die Hakenspitze beim Zug nach innen – dadurch greift der Haken besser.',
  },
  {
    id: 'spulen', name: 'Spulenknoten (Arbor Knot)', zweck: 'Schnur an der Rollenspule befestigen', schwierigkeit: 1, tragkraft: '— (nur zum Aufspulen)',
    schnur: 'Alle Schnurarten (Geflochtene vorher mit etwas Mono unterfüttern oder Klebeband)',
    schritte: [
      'Bügel der Rolle öffnen, Schnur um die Spule legen.',
      'Mit dem freien Ende einen einfachen Knoten um die Hauptschnur binden.',
      'In das freie Ende einen zweiten einfachen Knoten machen (Stopper).',
      'An der Hauptschnur ziehen, bis der Knoten auf die Spule rutscht.',
      'Überstand kürzen und Schnur unter leichter Spannung aufspulen.',
    ],
    tipp: 'Spule nur bis ca. 2 mm unter den Rand füllen – sonst gibt es Perücken.',
  },
  {
    id: 'stopper', name: 'Stopperknoten', zweck: 'Laufpose auf Tiefe einstellen', schwierigkeit: 1, tragkraft: '—',
    schnur: 'Stopperfaden oder Monofil um die Hauptschnur',
    schritte: [
      'Ein Stück Stopperfaden (ca. 15 cm) parallel an die Hauptschnur legen.',
      'Mit einem Ende eine Schlaufe bilden (wie beim Uni-Knoten).',
      'Das Ende 4- bis 5-mal durch die Schlaufe um Hauptschnur und Faden wickeln.',
      'Festziehen, Enden ca. 1 cm stehen lassen (laufen besser durch die Ringe).',
      'Per Schieben die gewünschte Angeltiefe einstellen. Perle zwischen Stopper und Pose!',
    ],
    tipp: 'Gegen Rutschen den Stopper vor dem Verschieben leicht anfeuchten.',
  },
];

if (typeof module !== 'undefined') module.exports = { KNOTEN };
