/* Fangbuch – reine Logik (ohne DOM), testbar mit Node.
 * Ein Fang: { id, zeit: 'YYYY-MM-DDTHH:MM', art: Fisch-ID oder 'andere', artText, laenge (cm), gewicht (g),
 *            gewaesser: Gewässer-ID oder '', gewaesserText, lat, lon, koeder, methode, entnommen (bool), notiz, foto (bool) } */
'use strict';

const FANGBUCH = (() => {
  const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function artName(fang, fischById) {
    if (fang.art && fang.art !== 'andere' && fischById[fang.art]) return fischById[fang.art].name;
    return (fang.artText || '').trim() || 'Unbekannt';
  }
  function gewaesserName(fang, gewaesserById) {
    if (fang.gewaesser && gewaesserById[fang.gewaesser]) return gewaesserById[fang.gewaesser].name;
    return (fang.gewaesserText || '').trim();
  }

  /** Eingaben prüfen: Fehler verhindern das Speichern, Warnungen nicht. */
  function pruefen(fang, fischById, istGeschont) {
    const fehler = [], warnungen = [];
    if (!fang.zeit || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(fang.zeit)) fehler.push('Bitte Datum und Uhrzeit angeben.');
    if (!fang.art || (fang.art === 'andere' && !(fang.artText || '').trim())) fehler.push('Bitte die Fischart angeben.');
    if (fang.laenge !== null && fang.laenge !== undefined && !(fang.laenge > 0 && fang.laenge < 400)) fehler.push('Die Länge muss zwischen 1 und 400 cm liegen.');
    if (fang.gewicht !== null && fang.gewicht !== undefined && !(fang.gewicht > 0 && fang.gewicht < 200000)) fehler.push('Das Gewicht ist unplausibel.');
    const f = fischById[fang.art];
    if (f && fang.entnommen && !fehler.length) {
      const d = new Date(fang.zeit);
      if (istGeschont(f, d)) warnungen.push(`${f.name} war an diesem Tag geschont – geschonte Fische müssen sofort zurückgesetzt werden.`);
      if (f.mass && fang.laenge && fang.laenge < f.mass) warnungen.push(`${fang.laenge} cm liegt unter dem Schonmaß von ${f.mass} cm.`);
      if (f.mass && !fang.laenge) warnungen.push(`Für ${f.name} gilt ein Schonmaß von ${f.mass} cm – trag die Länge ein.`);
    }
    return { fehler, warnungen };
  }

  /** Neueste zuerst. */
  const sortieren = faenge => [...faenge].sort((a, b) => (b.zeit || '').localeCompare(a.zeit || ''));

  /** Nach Monat gruppieren: [{ schluessel: '2026-12', titel: 'Dezember 2026', faenge: [...] }] */
  function nachMonat(faenge) {
    const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
    const gruppen = new Map();
    for (const f of sortieren(faenge)) {
      const k = f.zeit.slice(0, 7);
      if (!gruppen.has(k)) gruppen.set(k, { schluessel: k, titel: MONATE[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4), faenge: [] });
      gruppen.get(k).faenge.push(f);
    }
    return [...gruppen.values()];
  }

  /** Statistik über alle (gefilterten) Fänge. */
  function statistik(faenge, fischById) {
    const proArt = {};
    let groesster = null;
    for (const f of faenge) {
      const name = artName(f, fischById);
      proArt[name] = (proArt[name] || 0) + 1;
      if (f.laenge && (!groesster || f.laenge > groesster.laenge)) groesster = f;
    }
    const arten = Object.entries(proArt).sort((a, b) => b[1] - a[1]);
    return {
      anzahl: faenge.length,
      entnommen: faenge.filter(f => f.entnommen).length,
      zurueckgesetzt: faenge.filter(f => !f.entnommen).length,
      arten, groesster,
    };
  }

  /** Jahresauswertung der entnommenen Fische: pro Gewässer und Art Stückzahl und Gewicht. */
  function jahresauswertung(faenge, jahr, fischById, gewaesserById) {
    const tabelle = new Map();
    for (const f of faenge) {
      if (!f.entnommen || !f.zeit.startsWith(String(jahr))) continue;
      const g = gewaesserName(f, gewaesserById) || 'ohne Gewässerangabe';
      const a = artName(f, fischById);
      if (!tabelle.has(g)) tabelle.set(g, new Map());
      const zeile = tabelle.get(g).get(a) || { art: a, stueck: 0, gewicht: 0, ohneGewicht: 0 };
      zeile.stueck++;
      if (f.gewicht) zeile.gewicht += f.gewicht; else zeile.ohneGewicht++;
      tabelle.get(g).set(a, zeile);
    }
    return [...tabelle.entries()].sort((a, b) => a[0].localeCompare(b[0], 'de'))
      .map(([gewaesser, arten]) => ({ gewaesser, arten: [...arten.values()].sort((a, b) => b.stueck - a.stueck) }));
  }

  const jahre = faenge => [...new Set(faenge.map(f => +f.zeit.slice(0, 4)))].sort((a, b) => b - a);

  /** CSV für Excel (Semikolon, deutsche Zahlen). */
  function csv(faenge, fischById, gewaesserById) {
    const feld = v => {
      const s = v === null || v === undefined ? '' : String(v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const kopf = ['Datum', 'Uhrzeit', 'Fischart', 'Länge (cm)', 'Gewicht (g)', 'Gewässer', 'Köder', 'Methode', 'Verbleib', 'Notiz', 'Breitengrad', 'Längengrad'];
    const zeilen = sortieren(faenge).reverse().map(f => [
      f.zeit.slice(8, 10) + '.' + f.zeit.slice(5, 7) + '.' + f.zeit.slice(0, 4), f.zeit.slice(11, 16), artName(f, fischById),
      f.laenge ? String(f.laenge).replace('.', ',') : '', f.gewicht || '', gewaesserName(f, gewaesserById), f.koeder || '', f.methode || '',
      f.entnommen ? 'entnommen' : 'zurückgesetzt', f.notiz || '', f.lat ? String(f.lat.toFixed(5)).replace('.', ',') : '', f.lon ? String(f.lon.toFixed(5)).replace('.', ',') : '',
    ].map(feld).join(';'));
    return '\ufeff' + [kopf.join(';'), ...zeilen].join('\r\n');
  }

  /** Sicherung einlesen: nur gültig aussehende Einträge übernehmen, vorhandene IDs nicht doppeln. */
  function importieren(vorhanden, daten) {
    const liste = Array.isArray(daten) ? daten : daten && Array.isArray(daten.faenge) ? daten.faenge : null;
    if (!liste) throw new Error('Keine Fänge in der Datei gefunden.');
    const ids = new Set(vorhanden.map(f => f.id));
    let neu = 0;
    const ergebnis = [...vorhanden];
    for (const f of liste) {
      if (!f || typeof f !== 'object' || typeof f.zeit !== 'string' || !f.art || ids.has(f.id)) continue;
      ergebnis.push({ ...f, id: f.id || neueId(), foto: false });
      ids.add(f.id);
      neu++;
    }
    return { faenge: ergebnis, neu };
  }

  return { neueId, artName, gewaesserName, pruefen, sortieren, nachMonat, statistik, jahresauswertung, jahre, csv, importieren };
})();

if (typeof module !== 'undefined') module.exports = FANGBUCH;
