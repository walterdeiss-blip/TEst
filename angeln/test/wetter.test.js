/* Aufruf: node --test test/*.test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const W = require('../wetter.js');

function daten({ code = 2, boe = 5, temp = 12, regen = 0, aktCode = 2 } = {}) {
  const time = [], n = 48;
  for (let i = 0; i < n; i++) time.push(`2026-06-${String(10 + Math.floor(i / 24)).padStart(2, '0')}T${String(i % 24).padStart(2, '0')}:00`);
  const f = v => Array(n).fill(v);
  return {
    current: { temperature_2m: temp, weather_code: aktCode },
    hourly: { time, weather_code: f(code), wind_gusts_10m: f(boe), temperature_2m: f(temp), precipitation: f(regen), surface_pressure: time.map((_, i) => 1015 - i * 0.5) },
  };
}

test('Wettercodes und Nachtsymbol', () => {
  assert.deepEqual(W.code(0), { icon: '☀️', text: 'Klar' });
  assert.equal(W.code(0, true).icon, '🌙');
  assert.equal(W.code(95).text, 'Gewitter');
  assert.equal(W.code(1234).text, 'Unbekannt');
});

test('Windrichtung und Beaufort', () => {
  assert.equal(W.richtung(0), 'N');
  assert.equal(W.richtung(225), 'SW');
  assert.equal(W.richtung(350), 'N');
  assert.equal(W.richtung(-90), 'W');
  assert.equal(W.beaufort(0.1).bft, 0);
  assert.equal(W.beaufort(5).bft, 3);
  assert.equal(W.beaufort(40).bft, 12);
});

test('Luftdruck-Tendenz', () => {
  assert.equal(W.drucktendenz([1015, 1014.5, 1014, 1013], 3).text, 'stark fallend');
  assert.equal(W.drucktendenz([1015, 1015.1, 1015, 1015.2], 3).pfeil, '→');
  assert.equal(W.drucktendenz([1010, 1011, 1012, 1013], 3).text, 'stark steigend');
  assert.equal(W.drucktendenz([1015], 0).text, 'gleichbleibend');
});

test('Hinweise: ruhiges Wetter ohne Warnung, Gewitter und Sturm mit Warnung', () => {
  assert.equal(W.hinweise(daten(), 0).length, 0);
  assert.ok(W.hinweise(daten({ code: 95 }), 0).some(h => h.stufe === 'rot' && h.text.includes('Gewitter möglich')));
  assert.ok(W.hinweise(daten({ aktCode: 95 }), 0)[0].text.startsWith('Gewitter!'));
  assert.ok(W.hinweise(daten({ boe: 20 }), 0).some(h => h.text.includes('Sturmböen')));
  assert.ok(W.hinweise(daten({ temp: -2 }), 0).some(h => h.text.includes('Frost')));
  assert.ok(W.hinweise(daten({ regen: 2 }), 0).some(h => h.text.includes('Viel Regen')));
});

test('Stundenindex und Tagesnamen', () => {
  assert.equal(W.stundenIndex(['2026-06-10T00:00', '2026-06-10T01:00', '2026-06-10T02:00'], '2026-06-10T01:37'), 1);
  assert.equal(W.tagName('2026-12-21', '2026-12-21T10:00'), 'Heute');
  assert.equal(W.tagName('2026-12-22', '2026-12-21T10:00'), 'Morgen');
  assert.equal(W.tagName('2026-12-24', '2026-12-21T10:00'), 'Do 24.12.');
});

test('URL enthält Ort und alle benötigten Felder', () => {
  const u = W.url(47.875, 12.43);
  assert.ok(u.includes('latitude=47.875&longitude=12.430'));
  for (const f of ['current=', 'wind_gusts_10m', 'precipitation_probability', 'sunrise', 'past_days=1', 'forecast_days=7', 'wind_speed_unit=ms']) assert.ok(u.includes(f), f);
});
