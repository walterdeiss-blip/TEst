/* Pegel & Wassertemperatur – reine Logik (ohne DOM), testbar mit Node.
 * Daten: PEGELONLINE der Wasserstraßen- und Schifffahrtsverwaltung des Bundes
 * (https://www.pegelonline.wsv.de, frei nutzbar, ohne Schlüssel). Abgedeckt sind die
 * Bundeswasserstraßen – in Bayern vor allem Donau, Main und Main-Donau-Kanal.
 * Für alle anderen Gewässer verlinkt die App auf die bayerischen Dienste (HND/GKD). */
'use strict';

const PEGEL = (() => {
  const BASIS = 'https://www.pegelonline.wsv.de/webservices/rest-api/v2/';
  const LINKS = {
    hnd: 'https://www.hnd.bayern.de/pegel',
    gkdFluss: 'https://www.gkd.bayern.de/de/fluesse/wassertemperatur',
    gkdSee: 'https://www.gkd.bayern.de/de/seen/wassertemperatur',
  };
  // Abweichende Namen im Pegelnetz (die Regnitz bei Bamberg ist Teil des Main-Donau-Kanals)
  const ALIAS = { REGNITZ: ['REGNITZ', 'MAIN-DONAU-KANAL'] };

  const stationenUrl = (lat, lon, radiusKm) => BASIS + 'stations.json?latitude=' + lat.toFixed(4) + '&longitude=' + lon.toFixed(4) +
    '&radius=' + radiusKm + '&includeTimeseries=true&includeCurrentMeasurement=true';
  const messungenUrl = (uuid, reihe = 'W', tage = 3) => BASIS + 'stations/' + encodeURIComponent(uuid) + '/' + reihe + '/measurements.json?start=P' + tage + 'D';

  /** Entfernung in km (Haversine). */
  function entfernung(lat1, lon1, lat2, lon2) {
    const r = Math.PI / 180;
    const a = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(a));
  }

  const norm = s => String(s || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Ä/g, 'AE').trim();
  /** "Donau bei Regensburg" → "DONAU", "Altmühl bei Eichstätt" → "ALTMUHL". */
  const flussName = name => norm(String(name || '').split(/ bei | \(/)[0]);

  /** Passende Messstelle wählen: am selben Fluss bis 60 km, sonst die nächste Station bis 12 km. */
  function auswahl(stationen, ort, fluss) {
    const mit = (stationen || []).filter(s => typeof s.latitude === 'number' && typeof s.longitude === 'number')
      .map(s => ({ s, km: entfernung(ort.lat, ort.lon, s.latitude, s.longitude) }))
      .sort((a, b) => a.km - b.km);
    const hatWT = x => (x.s.timeseries || []).some(t => t.shortname === 'WT');
    const mitTemp = (r, kandidaten) => {
      if (hatWT({ s: r.station })) return r;
      const t = kandidaten.find(x => hatWT(x) && x.km <= 30);
      return t ? { ...r, tempStation: t.s, tempKm: t.km } : r;
    };
    if (fluss) {
      const namen = ALIAS[fluss] || [fluss];
      const gleich = mit.filter(x => x.km <= 60 && x.s.water && namen.some(n => norm(x.s.water.longname || x.s.water.shortname) === n || norm(x.s.water.shortname) === n));
      if (gleich.length) return mitTemp({ station: gleich[0].s, km: gleich[0].km, passend: true }, gleich);
    }
    const nah = mit.find(x => x.km <= 12);
    if (!nah) return null;
    const gleichesWasser = mit.filter(x => x.s.water && nah.s.water && x.s.water.shortname === nah.s.water.shortname);
    return mitTemp({ station: nah.s, km: nah.km, passend: false }, gleichesWasser);
  }

  /** Aktuelle Werte einer Station: Wasserstand, Wassertemperatur, Abfluss – mit Alter in Stunden. */
  function werte(station, jetzt = new Date()) {
    const out = {};
    for (const t of station.timeseries || []) {
      const k = { W: 'stand', WT: 'temp', Q: 'abfluss' }[t.shortname];
      const m = t.currentMeasurement;
      if (!k || !m || typeof m.value !== 'number') continue;
      const alter = (jetzt - new Date(m.timestamp)) / 3600000;
      if (!(alter < 48)) continue; // veraltete Werte nicht anzeigen
      out[k] = { wert: m.value, einheit: t.unit, zeit: m.timestamp, alter, zustand: m.stateMnwMhw || '' };
    }
    return out;
  }

  /** Veränderung des Wasserstands in den letzten 24 Stunden. */
  function trend(messungen) {
    if (!Array.isArray(messungen) || messungen.length < 2) return null;
    const letzte = messungen[messungen.length - 1];
    const ziel = new Date(letzte.timestamp).getTime() - 24 * 3600000;
    let vorher = messungen[0];
    for (const m of messungen) { if (new Date(m.timestamp).getTime() <= ziel) vorher = m; else break; }
    const stunden = (new Date(letzte.timestamp) - new Date(vorher.timestamp)) / 3600000;
    if (stunden < 6) return null;
    const aenderung = Math.round((letzte.value - vorher.value) * 24 / stunden);
    const text = aenderung >= 30 ? 'steigt stark' : aenderung >= 5 ? 'steigt' : aenderung <= -30 ? 'fällt stark' : aenderung <= -5 ? 'fällt' : 'gleichbleibend';
    const pfeil = aenderung >= 5 ? '↗' : aenderung <= -5 ? '↘' : '→';
    return { aenderung, text, pfeil };
  }

  const ZUSTAND = { low: 'Niedrigwasser', normal: 'Mittelwasser', high: 'Hochwasser' };
  const zustandText = z => ZUSTAND[z] || '';

  /** Hinweise fürs Angeln aus Pegel und Trend. */
  function hinweise(w, tr) {
    const h = [];
    if (w.stand && w.stand.zustand === 'high') h.push({ stufe: 'rot', text: 'Hochwasser: Uferbereiche können überflutet und unterspült sein – Abstand halten. Das Wasser ist meist trüb, Treibgut gefährdet Schnur und Montage.' });
    else if (tr && tr.aenderung >= 30) h.push({ stufe: 'gelb', text: `Pegel steigt stark (+${tr.aenderung} cm in 24 h): Das Wasser wird trüb, Fische ziehen in ruhige Randbereiche und Buchten.` });
    if (w.stand && w.stand.zustand === 'low') h.push({ stufe: 'blau', text: 'Niedrigwasser: Fische stehen eher in tieferen Rinnen und Gumpen. Bei Wärme wird Sauerstoff knapp – Fische schonend behandeln.' });
    if (tr && tr.aenderung <= -30) h.push({ stufe: 'gelb', text: `Pegel fällt stark (${tr.aenderung} cm in 24 h): Fische verlassen überflutete Bereiche – Rinnen und Außenkurven absuchen.` });
    if (w.temp && w.temp.wert >= 23) h.push({ stufe: 'gelb', text: `Wasser ${w.temp.wert.toLocaleString('de-DE')} °C: Für Salmoniden ist das Stress – Forellen und Äschen möglichst nicht befischen bzw. sofort schonend zurücksetzen.` });
    return h;
  }

  /** Wassertemperatur, die der Beißindex verwenden darf (nur frisch, höchstens 24 h alt). */
  function fuerBeissindex(w) {
    return w && w.temp && w.temp.alter <= 24 ? Math.round(w.temp.wert * 10) / 10 : null;
  }

  return { LINKS, stationenUrl, messungenUrl, entfernung, flussName, auswahl, werte, trend, zustandText, hinweise, fuerBeissindex };
})();

if (typeof module !== 'undefined') module.exports = PEGEL;
