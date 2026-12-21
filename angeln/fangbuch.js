/* Fangbuch – reine Logik (ohne DOM), testbar mit Node.
 * Ein Fang: { id, zeit: 'YYYY-MM-DDTHH:MM', art: Fisch-ID oder 'andere', artText, laenge (cm), gewicht (g),
 *            gewaesser: Gewässer-ID oder '', gewaesserText, platz: ID eines eigenen Angelplatzes, lat, lon,
 *            koeder, methode, entnommen (bool), notiz, foto (bool),
 *            wetter: { temp, druck, druckTrend, wind, richtung, wolken, regen, code, wasser?, pegel? }, wetterFuer } */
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
    const kopf = ['Datum', 'Uhrzeit', 'Fischart', 'Länge (cm)', 'Gewicht (g)', 'Gewässer', 'Köder', 'Methode', 'Verbleib', 'Notiz', 'Breitengrad', 'Längengrad', 'Luft (°C)', 'Luftdruck (hPa)', 'Wind (m/s)', 'Wasser (°C)'];
    const zeilen = sortieren(faenge).reverse().map(f => [
      f.zeit.slice(8, 10) + '.' + f.zeit.slice(5, 7) + '.' + f.zeit.slice(0, 4), f.zeit.slice(11, 16), artName(f, fischById),
      f.laenge ? String(f.laenge).replace('.', ',') : '', f.gewicht || '', gewaesserName(f, gewaesserById), f.koeder || '', f.methode || '',
      f.entnommen ? 'entnommen' : 'zurückgesetzt', f.notiz || '', f.lat ? String(f.lat.toFixed(5)).replace('.', ',') : '', f.lon ? String(f.lon.toFixed(5)).replace('.', ',') : '',
      ...['temp', 'druck', 'wind', 'wasser'].map(k => (f.wetter && f.wetter[k] !== null && f.wetter[k] !== undefined ? String(f.wetter[k]).replace('.', ',') : '')),
    ].map(feld).join(';'));
    return '\ufeff' + [kopf.join(';'), ...zeilen].join('\r\n');
  }


  /* ---------- Wetter zum Fang ---------- */
  const tagIso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  /** Open-Meteo-Adresse für das Wetter zur Fangzeit (Fangtag + Vortag für die Luftdruck-Tendenz).
   *  Bis ca. 3 Monate zurück aus der Vorhersage-API, ältere Fänge aus dem Archiv. */
  function wetterUrl(lat, lon, zeit, jetzt = new Date()) {
    const tag = new Date(zeit.slice(0, 10) + 'T12:00:00');
    const vortag = new Date(tag.getTime() - 86400000);
    const alt = (jetzt - tag) / 86400000 > 85;
    return (alt ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast') +
      '?latitude=' + lat.toFixed(3) + '&longitude=' + lon.toFixed(3) +
      '&hourly=temperature_2m,surface_pressure,cloud_cover,wind_speed_10m,wind_direction_10m,precipitation,weather_code' +
      '&start_date=' + tagIso(vortag) + '&end_date=' + tagIso(tag) + '&timezone=Europe%2FBerlin&wind_speed_unit=ms';
  }

  /** Wetter zur vollen Stunde des Fangs aus der Open-Meteo-Antwort. null, wenn keine Daten. */
  function wetterSchnappschuss(j, zeit) {
    const h = j && j.hourly;
    if (!h || !Array.isArray(h.time)) return null;
    const i = h.time.indexOf(zeit.slice(0, 13) + ':00');
    const v = (feld, k = i) => (h[feld] && typeof h[feld][k] === 'number' ? h[feld][k] : null);
    if (i < 0 || v('temperature_2m') === null) return null;
    const druck = v('surface_pressure'), druck3 = i >= 3 ? v('surface_pressure', i - 3) : null;
    let regen = 0;
    for (let k = Math.max(0, i - 2); k <= i; k++) regen += v('precipitation', k) || 0;
    const r1 = x => (x === null ? null : Math.round(x * 10) / 10);
    return {
      temp: r1(v('temperature_2m')), druck: druck === null ? null : Math.round(druck),
      druckTrend: druck !== null && druck3 !== null ? r1(druck - druck3) : null,
      wind: r1(v('wind_speed_10m')), richtung: v('wind_direction_10m'), wolken: v('cloud_cover'),
      regen: r1(regen), code: v('weather_code'),
    };
  }

  /* ---------- Was funktioniert bei mir? ---------- */
  const TAGESZEIT = [['Nacht', 0, 5], ['Morgen', 5, 9], ['Vormittag', 9, 12], ['Mittag', 12, 15], ['Nachmittag', 15, 18], ['Abend', 18, 22], ['Nacht', 22, 24]];
  const tageszeit = zeit => { const h = +zeit.slice(11, 13); return TAGESZEIT.find(([, a, b]) => h >= a && h < b)[0]; };
  const JAHRESZEIT = ['Winter', 'Winter', 'Frühling', 'Frühling', 'Frühling', 'Sommer', 'Sommer', 'Sommer', 'Herbst', 'Herbst', 'Herbst', 'Winter'];

  /** Häufigkeiten je Merkmal; mondphase(date) wird von außen gereicht (Beißindex-Modul). */
  function muster(faenge, mondphase) {
    const zaehle = (titel, reihenfolge, fn, max) => {
      const z = new Map();
      let basis = 0;
      for (const f of faenge) {
        const k = fn(f);
        if (k === null || k === undefined || k === '') continue;
        basis++;
        z.set(k, (z.get(k) || 0) + 1);
      }
      let eintraege = [...z.entries()].map(([label, n]) => ({ label, n, anteil: n / (basis || 1) }));
      if (reihenfolge) eintraege.sort((a, b) => reihenfolge.indexOf(a.label) - reihenfolge.indexOf(b.label));
      else eintraege.sort((a, b) => b.n - a.n || a.label.localeCompare(b.label, 'de'));
      if (max) eintraege = eintraege.slice(0, max);
      return { titel, basis, eintraege };
    };
    const w = f => f.wetter || null;
    const gruppen = [
      zaehle('Köder', null, f => (f.koeder || '').trim(), 6),
      zaehle('Methode', null, f => f.methode || '', 5),
      zaehle('Tageszeit', ['Morgen', 'Vormittag', 'Mittag', 'Nachmittag', 'Abend', 'Nacht'], f => f.zeit ? tageszeit(f.zeit) : null),
      zaehle('Jahreszeit', ['Frühling', 'Sommer', 'Herbst', 'Winter'], f => f.zeit ? JAHRESZEIT[+f.zeit.slice(5, 7) - 1] : null),
      zaehle('Luftdruck', ['fallend', 'gleichbleibend', 'steigend'], f => { const t = w(f) && w(f).druckTrend; return t === null || t === undefined ? null : t <= -1 ? 'fallend' : t >= 1 ? 'steigend' : 'gleichbleibend'; }),
      zaehle('Himmel', ['sonnig', 'wechselhaft', 'bedeckt'], f => { const c = w(f) && w(f).wolken; return c === null || c === undefined ? null : c < 30 ? 'sonnig' : c < 75 ? 'wechselhaft' : 'bedeckt'; }),
      zaehle('Wind', ['schwach', 'mäßig', 'stark'], f => { const v = w(f) && w(f).wind; return v === null || v === undefined ? null : v < 3 ? 'schwach' : v < 7 ? 'mäßig' : 'stark'; }),
      zaehle('Lufttemperatur', ['unter 5 °C', '5–15 °C', '15–25 °C', 'über 25 °C'], f => { const t = w(f) && w(f).temp; return t === null || t === undefined ? null : t < 5 ? 'unter 5 °C' : t < 15 ? '5–15 °C' : t < 25 ? '15–25 °C' : 'über 25 °C'; }),
      zaehle('Wassertemperatur', ['unter 8 °C', '8–14 °C', '14–20 °C', 'über 20 °C'], f => { const t = w(f) && w(f).wasser; return t === null || t === undefined ? null : t < 8 ? 'unter 8 °C' : t < 14 ? '8–14 °C' : t < 20 ? '14–20 °C' : 'über 20 °C'; }),
      zaehle('Mond', ['Neumond', 'zunehmend', 'Vollmond', 'abnehmend'], f => {
        if (!f.zeit || !mondphase) return null;
        const a = mondphase(new Date(f.zeit)).anteil;
        return a < 0.0625 || a >= 0.9375 ? 'Neumond' : a < 0.4375 ? 'zunehmend' : a < 0.5625 ? 'Vollmond' : 'abnehmend';
      }),
    ];
    return { anzahl: faenge.length, mitWetter: faenge.filter(f => f.wetter).length, gruppen: gruppen.filter(g => g.basis > 0) };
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

  return { neueId, artName, gewaesserName, pruefen, sortieren, nachMonat, statistik, jahresauswertung, jahre, csv, importieren, wetterUrl, wetterSchnappschuss, tageszeit, muster };
})();

if (typeof module !== 'undefined') module.exports = FANGBUCH;
