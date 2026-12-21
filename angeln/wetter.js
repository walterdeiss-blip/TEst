/* Wetter für ein Gewässer – reine Logik (ohne DOM), testbar mit Node.
 * Daten: Open-Meteo (https://open-meteo.com), kostenlos und ohne Schlüssel. */
'use strict';

const WETTER = (() => {
  /** Adresse der Vorhersage (7 Tage, dazu 1 Vortag für die Luftdruck-Tendenz). */
  function url(lat, lon) {
    return 'https://api.open-meteo.com/v1/forecast?latitude=' + lat.toFixed(3) + '&longitude=' + lon.toFixed(3) +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,cloud_cover,surface_pressure,precipitation,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day' +
      '&hourly=temperature_2m,weather_code,precipitation,precipitation_probability,wind_speed_10m,wind_gusts_10m,wind_direction_10m,surface_pressure,is_day' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,sunrise,sunset' +
      '&past_days=1&forecast_days=7&timezone=Europe%2FBerlin&wind_speed_unit=ms';
  }

  /** WMO-Wettercode → Symbol und Text. */
  function code(c, nacht = false) {
    const T = {
      0: ['☀️', 'Klar'], 1: ['🌤️', 'Überwiegend klar'], 2: ['⛅', 'Teils bewölkt'], 3: ['☁️', 'Bedeckt'],
      45: ['🌫️', 'Nebel'], 48: ['🌫️', 'Reifnebel'],
      51: ['🌦️', 'Leichter Niesel'], 53: ['🌦️', 'Niesel'], 55: ['🌧️', 'Starker Niesel'], 56: ['🌧️', 'Gefrierender Niesel'], 57: ['🌧️', 'Gefrierender Niesel'],
      61: ['🌦️', 'Leichter Regen'], 63: ['🌧️', 'Regen'], 65: ['🌧️', 'Starker Regen'], 66: ['🌧️', 'Gefrierender Regen'], 67: ['🌧️', 'Gefrierender Regen'],
      71: ['🌨️', 'Leichter Schnee'], 73: ['🌨️', 'Schnee'], 75: ['❄️', 'Starker Schnee'], 77: ['🌨️', 'Schneegriesel'],
      80: ['🌦️', 'Regenschauer'], 81: ['🌧️', 'Kräftige Schauer'], 82: ['⛈️', 'Heftige Schauer'], 85: ['🌨️', 'Schneeschauer'], 86: ['❄️', 'Starke Schneeschauer'],
      95: ['⛈️', 'Gewitter'], 96: ['⛈️', 'Gewitter mit Hagel'], 99: ['⛈️', 'Schweres Gewitter mit Hagel'],
    };
    const [icon, text] = T[c] || ['🌡️', 'Unbekannt'];
    if (nacht && (c === 0 || c === 1)) return { icon: '🌙', text };
    if (nacht && c === 2) return { icon: '☁️', text };
    return { icon, text };
  }

  /** Windrichtung in Grad → Himmelsrichtung (woher der Wind kommt). */
  function richtung(grad) {
    if (grad === null || grad === undefined) return '';
    return ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'][Math.round(((grad % 360) + 360) % 360 / 45) % 8];
  }

  /** Windstärke m/s → Beaufort und Text. */
  function beaufort(ms) {
    const grenzen = [0.3, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7];
    const texte = ['Windstill', 'Leiser Zug', 'Leichte Brise', 'Schwache Brise', 'Mäßige Brise', 'Frische Brise', 'Starker Wind', 'Steifer Wind', 'Stürmischer Wind', 'Sturm', 'Schwerer Sturm', 'Orkanartiger Sturm', 'Orkan'];
    let bft = grenzen.findIndex(g => ms < g);
    if (bft < 0) bft = 12;
    return { bft, text: texte[bft] };
  }

  /** Index der aktuellen Stunde in der Stundenliste ("YYYY-MM-DDTHH:00"). */
  function stundenIndex(zeiten, jetztIso) {
    const s = jetztIso.slice(0, 13);
    const i = zeiten.findIndex(t => t.slice(0, 13) === s);
    return i < 0 ? 0 : i;
  }

  /** Luftdruck-Tendenz der letzten 3 Stunden (hPa). */
  function drucktendenz(druck, i) {
    if (i < 3 || druck[i] === null || druck[i - 3] === null) return { dp: 0, text: 'gleichbleibend', pfeil: '→' };
    const dp = druck[i] - druck[i - 3];
    if (dp <= -1.5) return { dp, text: 'stark fallend', pfeil: '⇘' };
    if (dp <= -0.4) return { dp, text: 'fallend', pfeil: '↘' };
    if (dp >= 1.5) return { dp, text: 'stark steigend', pfeil: '⇗' };
    if (dp >= 0.4) return { dp, text: 'steigend', pfeil: '↗' };
    return { dp, text: 'gleichbleibend', pfeil: '→' };
  }

  /** Hinweise speziell fürs Angeln für die nächsten Stunden. */
  function hinweise(j, i) {
    const h = j.hourly, r = [];
    const naechste = n => Array.from({ length: n }, (_, k) => i + k).filter(k => k < h.time.length);
    const in12 = naechste(12);
    const gewitter = in12.find(k => h.weather_code[k] >= 95);
    if (j.current.weather_code >= 95) r.push({ stufe: 'rot', text: 'Gewitter! Sofort Ruten ablegen und das Ufer verlassen – Carbonruten leiten Strom.' });
    else if (gewitter !== undefined) r.push({ stufe: 'rot', text: `Gewitter möglich ab ca. ${h.time[gewitter].slice(11, 16)} Uhr – rechtzeitig einpacken, Carbonruten leiten Strom.` });
    const boe = Math.max(...in12.map(k => h.wind_gusts_10m[k] || 0));
    if (boe >= 17) r.push({ stufe: 'rot', text: `Sturmböen bis ${Math.round(boe * 3.6)} km/h – nicht mit dem Boot rausfahren, Abstand zu Bäumen halten.` });
    else if (boe >= 12) r.push({ stufe: 'gelb', text: `Kräftige Böen bis ${Math.round(boe * 3.6)} km/h – auf dem Boot Vorsicht, Schwimmweste tragen.` });
    const tmin = Math.min(...in12.map(k => h.temperature_2m[k]));
    if (tmin <= 0) r.push({ stufe: 'blau', text: 'Frost – Rutenringe und Schnur können vereisen. Vorsicht auf glatten Stegen.' });
    if (j.current.temperature_2m >= 30) r.push({ stufe: 'gelb', text: 'Große Hitze – Fische stehen tief und sind träge. Früh morgens oder spät abends angeln, entnommene Fische sofort kühlen.' });
    const nebel = [45, 48].includes(j.current.weather_code);
    if (nebel) r.push({ stufe: 'gelb', text: 'Nebel – auf dem Wasser schlechte Sicht, Bootsfahrten vermeiden.' });
    const regen = in12.reduce((s, k) => s + (h.precipitation[k] || 0), 0);
    if (regen >= 15) r.push({ stufe: 'gelb', text: `Viel Regen (${Math.round(regen)} mm in 12 h) – Flüsse können steigen und trüb werden.` });
    return r;
  }

  const WOCHENTAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  /** "2026-12-21" → "Mo 21.12." bzw. "Heute"/"Morgen". */
  function tagName(datum, heuteIso) {
    const d = new Date(datum + 'T12:00:00'), h = new Date(heuteIso.slice(0, 10) + 'T12:00:00');
    const diff = Math.round((d - h) / 86400000);
    if (diff === 0) return 'Heute';
    if (diff === 1) return 'Morgen';
    return WOCHENTAG[d.getDay()] + ' ' + datum.slice(8, 10) + '.' + datum.slice(5, 7) + '.';
  }

  return { url, code, richtung, beaufort, stundenIndex, drucktendenz, hinweise, tagName };
})();

if (typeof module !== 'undefined') module.exports = WETTER;
