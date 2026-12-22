'use strict';
const test = require('node:test');
const assert = require('node:assert');
const P = require('../pegel.js');

const jetzt = new Date('2026-12-21T12:00:00Z');
const station = (name, fluss, lat, lon, ts = []) => ({ uuid: name, longname: name, latitude: lat, longitude: lon, water: { shortname: fluss, longname: fluss }, timeseries: ts });
const reihe = (k, wert, zustand = 'normal', zeit = '2026-12-21T11:45:00+01:00', unit = 'cm') => ({ shortname: k, unit, currentMeasurement: { timestamp: zeit, value: wert, stateMnwMhw: zustand } });

test('Flussname aus dem Gewässernamen', () => {
  assert.equal(P.flussName('Donau bei Regensburg'), 'DONAU');
  assert.equal(P.flussName('Altmühl bei Eichstätt'), 'ALTMUHL');
  assert.equal(P.flussName('Wiesent (Fränkische Schweiz)'), 'WIESENT');
});

test('Station am selben Fluss bevorzugen, sonst nur ganz nah', () => {
  const ort = { lat: 49.02, lon: 12.1 };
  const st = [station('KANAL', 'MAIN-DONAU-KANAL', 49.03, 12.08), station('SCHWABELWEIS', 'DONAU', 49.02, 12.14), station('WEIT', 'DONAU', 50.5, 12.1)];
  const a = P.auswahl(st, ort, 'DONAU');
  assert.equal(a.station.uuid, 'SCHWABELWEIS'); assert.ok(a.passend);
  const b = P.auswahl(st, ort, null);
  assert.equal(b.station.uuid, 'KANAL'); assert.ok(!b.passend);
  assert.equal(P.auswahl(st, { lat: 47.9, lon: 12.4 }, null), null);
  // Regnitz liegt im Pegelnetz als Main-Donau-Kanal vor
  assert.equal(P.auswahl(st, ort, 'REGNITZ').station.uuid, 'KANAL');
});

test('Aktuelle Werte, veraltete werden verworfen', () => {
  const s = station('X', 'MAIN', 49.8, 9.9, [reihe('W', 210, 'high'), reihe('WT', 6.4, '', '2026-12-21T11:00:00+01:00', '°C'), reihe('Q', 300, '', '2026-12-10T10:00:00+01:00', 'm³/s')]);
  const w = P.werte(s, jetzt);
  assert.equal(w.stand.wert, 210); assert.equal(w.stand.zustand, 'high');
  assert.equal(w.temp.wert, 6.4); assert.equal(w.abfluss, undefined);
  assert.equal(P.fuerBeissindex(w), 6.4);
  assert.equal(P.fuerBeissindex({}), null);
  assert.ok(P.hinweise(w, null).some(h => h.stufe === 'rot'));
});

test('Pegel-Trend über 24 Stunden', () => {
  const m = [];
  for (let h = 0; h <= 48; h++) m.push({ timestamp: new Date(Date.UTC(2026, 11, 19, h)).toISOString(), value: 200 + (h > 24 ? (h - 24) * 2 : 0) });
  const t = P.trend(m);
  assert.equal(t.aenderung, 48); assert.equal(t.text, 'steigt stark');
  assert.ok(P.hinweise({ stand: { zustand: 'normal' } }, t).some(h => /steigt stark/.test(h.text)));
  assert.equal(P.trend([{ timestamp: '2026-12-21T10:00:00Z', value: 1 }]), null);
});

test('Adressen', () => {
  assert.match(P.stationenUrl(49, 12, 60), /latitude=49\.0000&longitude=12\.0000&radius=60&includeTimeseries=true&includeCurrentMeasurement=true/);
  assert.match(P.messungenUrl('a b', 'W', 3), /stations\/a%20b\/W\/measurements\.json\?start=P3D$/);
});

test('Wassertemperatur von Nachbarstation am selben Fluss', () => {
  const ort = { lat: 49.02, lon: 12.1 };
  const st = [station('EISERNE', 'DONAU', 49.021, 12.1, [reihe('W', 212)]), station('SCHWABELWEIS', 'DONAU', 49.023, 12.139, [reihe('W', 296), reihe('WT', 4.2, '', undefined, '°C')])];
  const a = P.auswahl(st, ort, 'DONAU');
  assert.equal(a.station.uuid, 'EISERNE'); assert.equal(a.tempStation.uuid, 'SCHWABELWEIS');
  assert.equal(P.auswahl([st[1]], ort, 'DONAU').tempStation, undefined);
});
