/* Beißindex – reine Logik (ohne DOM), testbar mit Node.
 * Bewertet nach Angler-Faustregeln, wie aktiv eine Fischart zu einer Stunde sein dürfte.
 * Wetterdaten: Open-Meteo (https://open-meteo.com), normalisiert durch wetterAusOpenMeteo(). */
'use strict';

const BEISS = (() => {
  const GEWICHT = { temp: 0.35, zeit: 0.25, druck: 0.15, licht: 0.1, wind: 0.08, regen: 0.04, mond: 0.03 };
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const glocke = (x, mitte, breite) => Math.exp(-((x - mitte) ** 2) / (2 * breite * breite));

  /** Mondphase: anteil 0 = Neumond, 0.5 = Vollmond; beleuchtung 0–1. */
  function mondphase(datum) {
    const SYNODISCH = 29.530588853;
    const neumond2000 = Date.UTC(2000, 0, 6, 18, 14);
    const tage = (datum.getTime() - neumond2000) / 86400000;
    const anteil = ((tage % SYNODISCH) + SYNODISCH) % SYNODISCH / SYNODISCH;
    const beleuchtung = (1 - Math.cos(2 * Math.PI * anteil)) / 2;
    const namen = ['Neumond', 'zunehmende Sichel', 'erstes Viertel', 'zunehmender Mond', 'Vollmond', 'abnehmender Mond', 'letztes Viertel', 'abnehmende Sichel'];
    const symbol = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
    const i = Math.round(anteil * 8) % 8;
    return { anteil, beleuchtung, name: namen[i], symbol: symbol[i] };
  }

  /** "2026-12-21T07:58" → Stunde als Kommazahl (7.97). */
  const stundeAus = iso => { const [h, m] = iso.slice(11, 16).split(':').map(Number); return h + m / 60; };

  /** Antwort von Open-Meteo in ein einfaches Format bringen. */
  function wetterAusOpenMeteo(j) {
    const h = j.hourly, d = j.daily;
    const leer = () => h.time.map(() => null); // fehlende Felder nicht abstürzen lassen
    return {
      zeit: h.time, temp: h.temperature_2m || leer(), druck: h.surface_pressure || leer(), wolken: h.cloud_cover || leer(),
      wind: h.wind_speed_10m || leer(), regen: h.precipitation || leer(),
      tage: d.time.map((datum, i) => ({ datum, sonnenauf: stundeAus(d.sunrise[i]), sonnenunter: stundeAus(d.sunset[i]) })),
    };
  }

  /** Wassertemperatur grob aus dem Mittel der Lufttemperatur der letzten 7 Tage schätzen. */
  function wasserSchaetzen(wetter, datum) {
    const ende = wetter.zeit.findIndex(t => t.startsWith(datum));
    const bis = ende < 0 ? wetter.zeit.length : ende;
    const werte = wetter.temp.slice(Math.max(0, bis - 168), bis).filter(v => v !== null && v !== undefined);
    if (!werte.length) return null;
    const mittel = werte.reduce((a, b) => a + b, 0) / werte.length;
    return Math.round(clamp(mittel, 3, 26) * 2) / 2; // tiefe Gewässer kühlen kaum unter ~3–4 °C ab
  }

  /* ---------- Einzelfaktoren 0–1 ---------- */
  function fTemp(p, wasser) {
    const [lo, hi] = p.temp;
    const abstand = wasser < lo ? lo - wasser : wasser > hi ? wasser - hi : 0;
    return clamp(1 - abstand / p.tol);
  }
  function fZeit(p, h, auf, unter) {
    const daem = Math.max(glocke(h, auf, 1.1), glocke(h, unter, 1.1));
    const nacht = h < auf - 0.8 || h > unter + 0.8 ? 1 : 0;
    const tag = h > auf + 1 && h < unter - 1 ? 1 : 0;
    switch (p.zeit) {
      case 'nacht': return clamp(0.2 + 0.8 * Math.max(nacht, daem * 0.85));
      case 'tag': return clamp(0.25 + 0.75 * Math.max(tag * 0.85, daem));
      case 'morgen': return clamp(0.25 + 0.75 * Math.max(glocke(h, auf + 0.7, 1.6), glocke(h, unter, 1.1) * 0.6));
      default: return clamp(0.3 + 0.7 * daem + 0.1 * nacht);
    }
  }
  function fDruck(p, dp) { // dp = Änderung in 12 h (hPa)
    if (dp === null || Number.isNaN(dp)) return 0.7;
    if (p.raub) {
      if (dp <= -0.5 && dp >= -4) return 1;
      if (dp < -4) return dp < -7 ? 0.45 : 0.7;
      if (dp <= 1) return 0.7;
      return dp > 3 ? 0.3 : 0.5;
    }
    if (Math.abs(dp) < 1.5) return 1;
    if (dp < 0 && dp >= -4) return 0.75;
    return Math.abs(dp) > 4 ? 0.35 : 0.55;
  }
  function fLicht(p, wolken, istNacht) {
    if (istNacht) return 0.85;
    const c = clamp(wolken / 100);
    if (p.licht === 'trueb') return 0.45 + 0.55 * c;
    if (p.licht === 'sonne') return 1 - 0.45 * c;
    return 0.85;
  }
  function fWind(w) {
    if (w < 1) return 0.65;
    if (w <= 6) return 1;
    if (w <= 10) return 0.7;
    return 0.35;
  }
  function fRegen(p, mm) {
    if (p.regen) return mm > 0.2 ? (mm > 6 ? 0.7 : 1) : 0.7;
    return mm > 4 ? 0.55 : mm > 0.2 ? 0.85 : 0.9;
  }
  const fMond = m => 0.7 + 0.3 * Math.abs(2 * m.beleuchtung - 1);

  /** Index einer Stunde (0–100) plus Faktoren. */
  function stunde(p, b) {
    const f = {
      temp: fTemp(p, b.wasser), zeit: fZeit(p, b.h, b.auf, b.unter), druck: fDruck(p, b.dp),
      licht: fLicht(p, b.wolken, b.h < b.auf || b.h > b.unter), wind: fWind(b.wind), regen: fRegen(p, b.regen), mond: fMond(b.mond),
    };
    let summe = 0;
    for (const k in GEWICHT) summe += GEWICHT[k] * f[k];
    // Passt die Temperatur gar nicht, hilft auch das beste Wetter wenig
    const wert = Math.round(100 * summe * (0.55 + 0.45 * f.temp));
    return { wert, f };
  }

  /** Index für einen Tag: 24 Stundenwerte, Tageswert (Mittel der 4 besten Stunden), bestes Zeitfenster. */
  function tag(p, wetter, tagNr, wasser) {
    const t = wetter.tage[tagNr];
    const start = wetter.zeit.findIndex(z => z.startsWith(t.datum));
    const mond = mondphase(new Date(t.datum + 'T12:00:00'));
    const stunden = [];
    for (let h = 0; h < 24; h++) {
      const i = start + h;
      if (start < 0 || i >= wetter.zeit.length) { stunden.push(null); continue; }
      const vorher = i - 12 >= 0 ? wetter.druck[i - 12] : null;
      const dp = vorher === null || vorher === undefined || wetter.druck[i] === null ? null : wetter.druck[i] - vorher;
      stunden.push(stunde(p, { h: h + 0.5, auf: t.sonnenauf, unter: t.sonnenunter, wasser, dp, wolken: wetter.wolken[i] ?? 50, wind: wetter.wind[i] ?? 3, regen: wetter.regen[i] ?? 0, mond }));
    }
    const werte = stunden.map(s => (s ? s.wert : 0));
    const top = [...werte].sort((a, b) => b - a).slice(0, 4);
    const wert = Math.round(top.reduce((a, b) => a + b, 0) / top.length);
    // Bestes Fenster: die 3 aufeinanderfolgenden Stunden mit der höchsten Summe
    let von = 0, summeBest = -1;
    for (let h = 0; h <= 21; h++) {
      const sum = werte[h] + werte[h + 1] + werte[h + 2];
      if (sum >= summeBest) { summeBest = sum; von = h; } // bei Gleichstand das spätere (Abend-)Fenster
    }
    const bis = von + 2;
    const max = Math.max(...werte.slice(von, von + 3)), iMax = von + werte.slice(von, von + 3).indexOf(max);
    return { wert, stunden: werte, beste: { von, bis: bis + 1, wert: max }, faktoren: stunden[iMax] ? stunden[iMax].f : null, mond };
  }

  /** Bewertungsstufe für die Anzeige. */
  function stufe(wert) {
    if (wert >= 75) return { text: 'Sehr gut', cls: 's4' };
    if (wert >= 58) return { text: 'Gut', cls: 's3' };
    if (wert >= 40) return { text: 'Mittel', cls: 's2' };
    if (wert >= 25) return { text: 'Mäßig', cls: 's1' };
    return { text: 'Schlecht', cls: 's0' };
  }

  /** Kurze Begründungen zu den Faktoren. */
  function gruende(p, f, wasser) {
    const r = [];
    if (f.temp >= 0.95) r.push(`Wasser ~${wasser} °C – im Wohlfühlbereich (${p.temp[0]}–${p.temp[1]} °C)`);
    else if (wasser < p.temp[0]) r.push(`Wasser ~${wasser} °C – eher zu kalt (ideal ${p.temp[0]}–${p.temp[1]} °C)`);
    else r.push(`Wasser ~${wasser} °C – eher zu warm (ideal ${p.temp[0]}–${p.temp[1]} °C)`);
    if (f.druck >= 1) r.push(p.raub ? 'leicht fallender Luftdruck – Raubfische werden aktiv' : 'stabiler Luftdruck');
    else if (f.druck <= 0.5) r.push('starker Luftdruckwechsel bremst die Beißlaune');
    if (p.licht === 'trueb' && f.licht >= 0.85) r.push('bedeckter Himmel – lichtscheue Fische trauen sich raus');
    if (p.licht === 'sonne' && f.licht >= 0.85) r.push('Sonne wärmt das Oberflächenwasser');
    if (f.wind >= 1) r.push('leichter Wind kräuselt die Oberfläche');
    else if (f.wind <= 0.35) r.push('sehr starker Wind');
    if (p.regen && f.regen >= 1) r.push('Regen spült Futter ins Wasser');
    return r;
  }

  const ZEITTEXT = { daemmerung: 'Dämmerung', nacht: 'Nacht & Dämmerung', tag: 'tagsüber', morgen: 'früher Morgen' };

  return { mondphase, wetterAusOpenMeteo, wasserSchaetzen, stunde, tag, stufe, gruende, ZEITTEXT, GEWICHT };
})();

if (typeof module !== 'undefined') module.exports = BEISS;
