/* Aufruf: node --test test/*.test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const FB = require('../fangbuch.js');
const L = require('../logic.js');
const { FISCHE } = require('../data/fische.js');
const { GEWAESSER } = require('../data/gewaesser.js');

const fischById = Object.fromEntries(FISCHE.map(f => [f.id, f]));
const gewById = Object.fromEntries(GEWAESSER.map(g => [g.id, g]));
const fang = (o = {}) => ({ id: FB.neueId(), zeit: '2026-06-10T18:30', art: 'hecht', laenge: 62, gewicht: 1800, gewaesser: 'chiemsee', entnommen: true, ...o });

test('Pflichtfelder und Plausibilität', () => {
  assert.equal(FB.pruefen(fang(), fischById, L.istGeschont).fehler.length, 0);
  assert.ok(FB.pruefen(fang({ art: '' }), fischById, L.istGeschont).fehler.length);
  assert.ok(FB.pruefen(fang({ art: 'andere', artText: ' ' }), fischById, L.istGeschont).fehler.length);
  assert.equal(FB.pruefen(fang({ art: 'andere', artText: 'Kaulbarsch' }), fischById, L.istGeschont).fehler.length, 0);
  assert.ok(FB.pruefen(fang({ laenge: -3 }), fischById, L.istGeschont).fehler.length);
  assert.ok(FB.pruefen(fang({ zeit: '' }), fischById, L.istGeschont).fehler.length);
});

test('Warnung bei Schonzeit und Schonmaß nur wenn entnommen', () => {
  assert.equal(FB.pruefen(fang({ zeit: '2026-03-10T10:00' }), fischById, L.istGeschont).warnungen.length, 1);
  assert.equal(FB.pruefen(fang({ laenge: 40 }), fischById, L.istGeschont).warnungen.length, 1);
  assert.equal(FB.pruefen(fang({ laenge: 40, zeit: '2026-03-10T10:00', entnommen: false }), fischById, L.istGeschont).warnungen.length, 0);
});

test('Gruppierung nach Monat, neueste zuerst', () => {
  const g = FB.nachMonat([fang({ zeit: '2026-05-01T08:00' }), fang({ zeit: '2026-06-20T08:00' }), fang({ zeit: '2026-06-02T08:00' })]);
  assert.deepEqual(g.map(x => x.titel), ['Juni 2026', 'Mai 2026']);
  assert.equal(g[0].faenge[0].zeit, '2026-06-20T08:00');
});

test('Statistik', () => {
  const s = FB.statistik([fang(), fang({ laenge: 80 }), fang({ art: 'barsch', laenge: 30, entnommen: false })], fischById);
  assert.equal(s.anzahl, 3);
  assert.equal(s.entnommen, 2);
  assert.equal(s.groesster.laenge, 80);
  assert.deepEqual(s.arten[0], ['Hecht', 2]);
});

test('Jahresauswertung zählt nur entnommene Fische des Jahres', () => {
  const a = FB.jahresauswertung([
    fang(), fang({ gewicht: 1200 }), fang({ entnommen: false }), fang({ zeit: '2025-06-10T10:00' }),
    fang({ art: 'zander', gewicht: null, gewaesser: '', gewaesserText: 'Vereinsweiher' }),
  ], 2026, fischById, gewById);
  const chiemsee = a.find(x => x.gewaesser === 'Chiemsee');
  assert.deepEqual(chiemsee.arten[0], { art: 'Hecht', stueck: 2, gewicht: 3000, ohneGewicht: 0 });
  assert.equal(a.find(x => x.gewaesser === 'Vereinsweiher').arten[0].ohneGewicht, 1);
});

test('CSV: Kopfzeile, Semikolon, Felder mit Semikolon werden maskiert', () => {
  const c = FB.csv([fang({ notiz: 'Biss; dann Drill "lang"', laenge: 62.5 })], fischById, gewById);
  const zeilen = c.replace('\ufeff', '').split('\r\n');
  assert.equal(zeilen.length, 2);
  assert.ok(zeilen[0].startsWith('Datum;Uhrzeit;Fischart'));
  assert.ok(zeilen[1].startsWith('10.06.2026;18:30;Hecht;62,5;1800;Chiemsee'));
  assert.ok(zeilen[1].includes('"Biss; dann Drill ""lang"""'));
});

test('Import übernimmt nur neue, gültige Einträge', () => {
  const a = fang();
  const r = FB.importieren([a], { faenge: [a, fang(), { kaputt: true }, null] });
  assert.equal(r.neu, 1);
  assert.equal(r.faenge.length, 2);
  assert.throws(() => FB.importieren([], { foo: 1 }));
});

test('Fangwetter: Adresse und Schnappschuss', () => {
  const jetzt = new Date('2026-12-21T12:00:00');
  const u = FB.wetterUrl(47.87, 12.43, '2026-12-20T18:30', jetzt);
  assert.match(u, /^https:\/\/api\.open-meteo\.com\/v1\/forecast\?/);
  assert.match(u, /start_date=2026-12-19&end_date=2026-12-20/);
  assert.match(FB.wetterUrl(47.87, 12.43, '2026-05-01T10:00', jetzt), /^https:\/\/archive-api\.open-meteo\.com\/v1\/archive\?/);
  const time = [], n = 48;
  for (let h = 0; h < n; h++) time.push((h < 24 ? '2026-12-19' : '2026-12-20') + 'T' + String(h % 24).padStart(2, '0') + ':00');
  const j = { hourly: { time, temperature_2m: time.map(() => 4.26), surface_pressure: time.map((_, k) => 1020 - k * 0.5), cloud_cover: time.map(() => 80), wind_speed_10m: time.map(() => 2.5), wind_direction_10m: time.map(() => 270), precipitation: time.map(() => 0.2), weather_code: time.map(() => 3) } };
  const w = FB.wetterSchnappschuss(j, '2026-12-20T18:30');
  assert.equal(w.temp, 4.3); assert.equal(w.druckTrend, -1.5); assert.equal(w.regen, 0.6); assert.equal(w.code, 3);
  assert.equal(FB.wetterSchnappschuss(j, '2026-12-22T10:00'), null);
  assert.equal(FB.wetterSchnappschuss({}, '2026-12-20T10:00'), null);
});

test('Was funktioniert bei mir?', () => {
  const mond = () => ({ anteil: 0.5 });
  const f = [
    fang({ koeder: 'Gummifisch', zeit: '2026-06-10T06:30', wetter: { druckTrend: -2, wolken: 90, wind: 2, temp: 18, wasser: 16 } }),
    fang({ koeder: 'Gummifisch', zeit: '2026-06-11T19:30', wetter: { druckTrend: -1.2, wolken: 50, wind: 4, temp: 22 } }),
    fang({ koeder: 'Wurm', zeit: '2026-10-11T19:00' }),
  ];
  const m = FB.muster(f, mond);
  assert.equal(m.anzahl, 3); assert.equal(m.mitWetter, 2);
  const g = t => m.gruppen.find(x => x.titel === t);
  assert.deepEqual(g('Köder').eintraege.map(e => [e.label, e.n]), [['Gummifisch', 2], ['Wurm', 1]]);
  assert.deepEqual(g('Tageszeit').eintraege.map(e => e.label), ['Morgen', 'Abend']);
  assert.equal(g('Luftdruck').basis, 2); assert.equal(g('Luftdruck').eintraege[0].label, 'fallend');
  assert.equal(g('Mond').eintraege[0].label, 'Vollmond');
  assert.equal(FB.tageszeit('2026-01-01T23:10'), 'Nacht');
});
