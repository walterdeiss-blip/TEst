/* Aufruf: node --test test/*.test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const B = require('../beissindex.js');
const { FISCHE, BEISSPROFIL } = require('../data/fische.js');

/** Künstliches Wetter: 7 Vortage + 3 Tage, konstant bzw. per Funktion. */
function wetter({ temp = 15, druck = () => 1015, wolken = 50, wind = 3, regen = 0 } = {}) {
  const zeit = [], t = [], d = [], w = [], wi = [], r = [];
  const start = new Date(2026, 5, 1);
  for (let i = 0; i < 240; i++) {
    const x = new Date(start.getTime() + i * 3600000);
    const iso = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}T${String(x.getHours()).padStart(2, '0')}:00`;
    zeit.push(iso); t.push(temp); d.push(druck(i)); w.push(wolken); wi.push(wind); r.push(regen);
  }
  const tage = [7, 8, 9].map(n => ({ datum: zeit[n * 24].slice(0, 10), sonnenauf: 5.25, sonnenunter: 21.25 }));
  return { zeit, temp: t, druck: d, wolken: w, wind: wi, regen: r, tage };
}

test('Mondphase: bekannter Vollmond (25.11.2023) und Neumond (13.11.2023)', () => {
  assert.ok(B.mondphase(new Date(Date.UTC(2023, 10, 27, 9))).beleuchtung > 0.97);
  assert.ok(B.mondphase(new Date(Date.UTC(2023, 10, 13, 9))).beleuchtung < 0.03);
});

test('Jede Art hat ein Beiß-Profil', () => {
  for (const f of FISCHE) assert.ok(BEISSPROFIL[f.id], f.id);
});

test('Wassertemperatur wird aus den Vortagen geschätzt und begrenzt', () => {
  assert.equal(B.wasserSchaetzen(wetter({ temp: 15 }), wetter().tage[0].datum), 15);
  assert.equal(B.wasserSchaetzen(wetter({ temp: -5 }), wetter().tage[0].datum), 3);
});

test('Werte liegen zwischen 0 und 100, 24 Stunden, sinnvolles Zeitfenster', () => {
  const w = wetter();
  for (const f of FISCHE) {
    const r = B.tag(BEISSPROFIL[f.id], w, 0, 15);
    assert.equal(r.stunden.length, 24);
    assert.ok(r.wert >= 0 && r.wert <= 100, f.id + ' ' + r.wert);
    assert.ok(r.beste.von <= r.beste.bis && r.beste.bis <= 24);
  }
});

test('Kaltes Wasser: Rutte beißt besser als Karpfen – warmes Wasser umgekehrt', () => {
  const w = wetter();
  assert.ok(B.tag(BEISSPROFIL.rutte, w, 0, 4).wert > B.tag(BEISSPROFIL.karpfen, w, 0, 4).wert);
  assert.ok(B.tag(BEISSPROFIL.karpfen, w, 0, 21).wert > B.tag(BEISSPROFIL.rutte, w, 0, 21).wert);
});

test('Zander (nachtaktiv) hat sein bestes Fenster nicht mittags', () => {
  const r = B.tag(BEISSPROFIL.zander, wetter(), 0, 17);
  assert.ok(r.beste.von < 7 || r.beste.von >= 20, JSON.stringify(r.beste));
});

test('Leicht fallender Luftdruck hilft Raubfischen', () => {
  const stabil = B.tag(BEISSPROFIL.hecht, wetter(), 0, 12).wert;
  const fallend = B.tag(BEISSPROFIL.hecht, wetter({ druck: i => 1025 - i * 0.15 }), 0, 12).wert;
  assert.ok(fallend > stabil, `${fallend} > ${stabil}`);
});

test('Open-Meteo-Antwort wird normalisiert', () => {
  const w = B.wetterAusOpenMeteo({
    hourly: { time: ['2026-12-21T00:00'], temperature_2m: [1], surface_pressure: [1010], cloud_cover: [80], wind_speed_10m: [2], precipitation: [0] },
    daily: { time: ['2026-12-21'], sunrise: ['2026-12-21T08:01'], sunset: ['2026-12-21T16:21'] },
  });
  assert.equal(w.tage[0].sonnenauf.toFixed(2), '8.02');
  assert.equal(w.druck[0], 1010);
});
