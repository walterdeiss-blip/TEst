'use strict';
const test = require('node:test');
const assert = require('node:assert');
const S = require('../scheine.js');

const heute = new Date('2026-12-21T10:00:00');
const fs = (o = {}) => ({ id: 'fs', art: 'fischereischein', name: 'Fischereischein', von: '', bis: '', ...o });
const es = (o = {}) => ({ id: 'es', art: 'erlaubnisschein', name: 'Chiemsee Jahreskarte', von: '2026-01-01', bis: '2026-12-31', gewaesser: ['chiemsee'], gewaesserText: '', regeln: {}, ...o });

test('Status und Erinnerung', () => {
  assert.equal(S.status(fs(), heute).code, 'ok');
  assert.equal(S.status(es(), heute).code, 'endet');
  assert.equal(S.status(es(), heute).tage, 10);
  assert.equal(S.status(es({ bis: '2026-12-01' }), heute).code, 'abgelaufen');
  assert.equal(S.status(es({ von: '2027-01-01', bis: '2027-12-31' }), heute).code, 'bald');
  assert.equal(S.status(es({ bis: '2027-06-30' }), heute).code, 'ok');
  const f = S.faellig([es(), es({ id: 'alt', bis: '2025-01-01' }), fs()], heute);
  assert.deepEqual(f.map(x => x.s.id), ['es']);
});

test('Gewässer-Zuordnung', () => {
  assert.ok(S.giltFuer(es(), { gewaesser: 'chiemsee' }));
  assert.ok(!S.giltFuer(es(), { gewaesser: 'ammersee' }));
  assert.ok(S.giltFuer(es({ gewaesser: [], gewaesserText: 'Vereinsweiher Moosach, Kiesgrube' }), { gewaesserText: 'Kiesgrube' }));
  assert.ok(!S.giltFuer(fs(), { gewaesser: 'chiemsee' }));
});

test('Sonnenzeiten München', () => {
  const s = S.sonne(48.137, 11.575, new Date('2026-12-21T12:00:00'));
  const hm = d => d.toLocaleTimeString('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });
  assert.ok(['08:01', '08:02', '08:03', '08:04'].includes(hm(s.auf)), hm(s.auf));
  assert.ok(['16:20', '16:21', '16:22', '16:23', '16:24'].includes(hm(s.unter)), hm(s.unter));
  assert.ok(S.istNacht('2026-12-21T23:00', 48.1, 11.6));
  assert.ok(!S.istNacht('2026-12-21T13:00', 48.1, 11.6));
});

test('Fang gegen Scheine prüfen', () => {
  const regeln = { nacht: 'verboten', tagesLimit: 2, arten: [{ art: 'hecht', limit: 1, mass: 60 }] };
  const scheine = [fs({ bis: '2026-06-30' }), es({ regeln })];
  const vorher = [{ id: 'a', zeit: '2026-12-20T09:00', art: 'hecht', gewaesser: 'chiemsee', entnommen: true }, { id: 'b', zeit: '2026-12-20T10:00', art: 'barsch', gewaesser: 'chiemsee', entnommen: true }];
  const fang = { id: 'neu', zeit: '2026-12-20T23:30', art: 'hecht', laenge: 55, gewaesser: 'chiemsee', entnommen: true };
  const r = S.pruefeFang(fang, scheine, { faenge: vorher, lat: 47.87, lon: 12.43, fischName: () => 'Hecht' });
  const t = r.warnungen.join(' | ');
  assert.match(t, /Fischereischein war an diesem Tag nicht gültig/);
  assert.match(t, /Nachtangeln/);
  assert.match(t, /Tageslimit/);
  assert.match(t, /nur 1 Hecht/);
  assert.match(t, /Mindestmaß von 60 cm/);
  // Zurückgesetzt: keine Limit-Warnungen, an anderem Gewässer: Hinweis
  const r2 = S.pruefeFang({ ...fang, zeit: '2026-12-20T12:00', entnommen: false, gewaesser: 'ammersee' }, [fs(), es({ regeln })], { faenge: vorher, lat: 48, lon: 11.1 });
  assert.equal(r2.warnungen.length, 0);
  assert.equal(r2.infos.length, 1);
  assert.equal(S.pruefeFang(fang, [], {}).warnungen.length, 0);
});

test('Kalender-Erinnerung und Sicherung', () => {
  const ics = S.ics(es({ ausgeber: 'FV Chiemsee; Prien', erinnerung: 7 }), new Date('2026-12-01T00:00:00Z'));
  assert.match(ics, /DTSTART;VALUE=DATE:20261231/);
  assert.match(ics, /DTEND;VALUE=DATE:20270101/);
  assert.match(ics, /TRIGGER:-P7D/);
  assert.match(ics, /FV Chiemsee\\; Prien/);
  assert.equal(S.ics(fs()), null);
  const z = S.zusammenfuehren([es()], [es(), es({ id: 'x' }), { id: 'kaputt' }, null]);
  assert.equal(z.neu, 1); assert.equal(z.liste.length, 2);
});
