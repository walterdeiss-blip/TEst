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
