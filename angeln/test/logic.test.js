/* Aufruf: node --test test/*.test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../logic.js');
const { FISCHE } = require('../data/fische.js');
const { GEWAESSER } = require('../data/gewaesser.js');
const { SETS } = require('../data/ausruestung.js');

const f = id => FISCHE.find(x => x.id === id);
const d = (t, m, j = 2026) => new Date(j, m - 1, t);

test('Schonzeit innerhalb eines Jahres (Hecht 15.02.–30.04.)', () => {
  assert.equal(L.istGeschont(f('hecht'), d(14, 2)), false);
  assert.equal(L.istGeschont(f('hecht'), d(15, 2)), true);
  assert.equal(L.istGeschont(f('hecht'), d(30, 4)), true);
  assert.equal(L.istGeschont(f('hecht'), d(1, 5)), false);
});

test('Schonzeit über den Jahreswechsel (Bachforelle 01.10.–15.03.)', () => {
  assert.equal(L.istGeschont(f('bachforelle'), d(21, 12)), true);
  assert.equal(L.istGeschont(f('bachforelle'), d(10, 1)), true);
  assert.equal(L.istGeschont(f('bachforelle'), d(16, 3)), false);
  assert.equal(L.istGeschont(f('bachforelle'), d(30, 9)), false);
});

test('Keine Schonzeit', () => {
  assert.equal(L.istGeschont(f('karpfen'), d(1, 6)), false);
  assert.equal(L.naechsterWechsel(f('karpfen'), d(1, 6)), null);
});

test('Nächster Wechsel', () => {
  const w = L.naechsterWechsel(f('hecht'), d(21, 12));
  assert.equal(w.art, 'beginn');
  assert.equal(w.datum.getTime(), d(15, 2, 2027).getTime());
  const e = L.naechsterWechsel(f('hecht'), d(20, 4));
  assert.equal(e.art, 'ende');
  assert.equal(e.tage, 11); // frei ab 01.05.
  const bf = L.naechsterWechsel(f('bachforelle'), d(21, 12));
  assert.equal(bf.datum.getTime(), d(16, 3, 2027).getTime());
});

test('Monatsleiste', () => {
  const m = L.schonMonate(f('hecht'));
  assert.deepEqual(m, [0, 1, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0]);
});

test('Fangcheck', () => {
  assert.equal(L.fangCheck(f('hecht'), 60, d(1, 6)).erlaubt, true);
  assert.equal(L.fangCheck(f('hecht'), 45, d(1, 6)).erlaubt, false);
  assert.equal(L.fangCheck(f('hecht'), 60, d(1, 3)).gruende.length, 1);
  assert.equal(L.fangCheck(f('hecht'), 40, d(1, 3)).gruende.length, 2);
});

test('Quiz liefert 10 eindeutige Fragen mit richtiger Antwort unter den Optionen', () => {
  const q = L.quizFragen(FISCHE, 10);
  assert.equal(q.length, 10);
  for (const x of q) {
    assert.ok(x.antworten.includes(x.richtig), x.frage);
    assert.equal(new Set(x.antworten).size, x.antworten.length, x.frage);
  }
});

test('Datenkonsistenz', () => {
  const ids = new Set(FISCHE.map(x => x.id));
  assert.equal(ids.size, FISCHE.length);
  for (const g of GEWAESSER) {
    for (const fid of g.fische) assert.ok(ids.has(fid), g.id + ': ' + fid);
    assert.ok(g.lat > 47.2 && g.lat < 50.6 && g.lon > 8.9 && g.lon < 13.9, g.id + ' liegt nicht in Bayern');
  }
  for (const s of SETS) for (const fid of s.zielfische) assert.ok(ids.has(fid), s.id + ': ' + fid);
  for (const x of FISCHE) {
    if (Array.isArray(x.schonzeit)) for (const [t, m] of x.schonzeit) assert.ok(m >= 1 && m <= 12 && t >= 1 && t <= 31, x.id);
    for (const k of ['rute', 'rolle', 'schnur', 'vorfach', 'haken', 'koeder', 'methode']) assert.ok(x.set[k], x.id + ' set.' + k);
  }
});
