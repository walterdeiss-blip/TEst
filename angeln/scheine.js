/* Fischereischein & Erlaubnisscheine – reine Logik (ohne DOM), testbar mit Node.
 * Ein Schein: { id, art: 'fischereischein'|'jugend'|'erlaubnisschein'|'tageskarte', name, nummer, ausgeber,
 *   von: 'YYYY-MM-DD'|'', bis: 'YYYY-MM-DD'|'' (leer = unbefristet),
 *   gewaesser: [Gewässer-IDs], gewaesserText: 'freie Namen, durch Komma getrennt',
 *   regeln: { nacht: ''|'erlaubt'|'verboten', tagesLimit: Zahl|null, ruten: Zahl|null,
 *             arten: [{ art: Fisch-ID, limit: Zahl|null, mass: Zahl|null }] },
 *   notiz, erinnerung: Tage vorher, foto: bool } */
'use strict';

const SCHEINE = (() => {
  const ARTEN = {
    fischereischein: { name: 'Fischereischein', icon: '🪪', ueberall: true },
    jugend: { name: 'Jugendfischereischein', icon: '🪪', ueberall: true },
    erlaubnisschein: { name: 'Erlaubnisschein', icon: '🎫', ueberall: false },
    tageskarte: { name: 'Tages-/Wochenkarte', icon: '🎟', ueberall: false },
  };
  const isoTag = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const tageBis = (iso, heute) => Math.round((new Date(iso + 'T12:00:00') - new Date(isoTag(heute) + 'T12:00:00')) / 86400000);
  const datumDe = iso => iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' + iso.slice(0, 4) : '';

  /** Gültigkeit an einem Tag. */
  function status(s, tag = new Date()) {
    const t = isoTag(tag);
    if (s.von && t < s.von) return { code: 'bald', text: 'gültig ab ' + datumDe(s.von), cls: 'gelb', gueltig: false };
    if (!s.bis) return { code: 'ok', text: 'unbefristet gültig', cls: 'gruen', gueltig: true };
    const rest = tageBis(s.bis, tag);
    if (rest < 0) return { code: 'abgelaufen', text: 'abgelaufen am ' + datumDe(s.bis), cls: 'rot', gueltig: false, tage: rest };
    const vorlauf = s.erinnerung ?? 14;
    if (rest <= vorlauf) return { code: 'endet', text: rest === 0 ? 'läuft heute ab' : rest === 1 ? 'läuft morgen ab' : `läuft in ${rest} Tagen ab`, cls: 'gelb', gueltig: true, tage: rest };
    return { code: 'ok', text: 'gültig bis ' + datumDe(s.bis), cls: 'gruen', gueltig: true, tage: rest };
  }

  /** Scheine, an die erinnert werden soll (läuft bald ab oder ist seit höchstens 30 Tagen abgelaufen). */
  function faellig(scheine, heute = new Date()) {
    return scheine.map(s => ({ s, st: status(s, heute) }))
      .filter(x => x.st.code === 'endet' || (x.st.code === 'abgelaufen' && x.st.tage >= -30))
      .sort((a, b) => a.st.tage - b.st.tage);
  }

  /** Gilt der Schein für dieses Gewässer? ort = { gewaesser: ID, gewaesserText: Name } */
  function giltFuer(s, ort) {
    if ((ARTEN[s.art] || {}).ueberall) return false;
    if (ort.gewaesser && (s.gewaesser || []).includes(ort.gewaesser)) return true;
    const name = (ort.gewaesserText || '').toLowerCase().trim();
    if (!name) return false;
    return String(s.gewaesserText || '').split(',').map(x => x.toLowerCase().trim()).filter(Boolean)
      .some(x => name.includes(x) || x.includes(name));
  }

  /** Sonnenauf- und -untergang (NOAA-Näherung, ±2 min). Gibt Date-Objekte zurück. */
  function sonne(lat, lon, tag) {
    const r = Math.PI / 180;
    const jd = Date.UTC(tag.getFullYear(), tag.getMonth(), tag.getDate(), 12) / 86400000 + 2440587.5;
    const n = Math.round(jd - 2451545.0);
    const J = 2451545.0 + 0.0009 - lon / 360 + n; // mittlerer Sonnenmittag
    const M = (357.5291 + 0.98560028 * (J - 2451545.0)) % 360;
    const C = 1.9148 * Math.sin(M * r) + 0.02 * Math.sin(2 * M * r) + 0.0003 * Math.sin(3 * M * r);
    const lambda = (M + C + 180 + 102.9372) % 360;
    const mittag = J + 0.0053 * Math.sin(M * r) - 0.0069 * Math.sin(2 * lambda * r);
    const dekl = Math.asin(Math.sin(lambda * r) * Math.sin(23.44 * r));
    const cosW = (Math.sin(-0.833 * r) - Math.sin(lat * r) * Math.sin(dekl)) / (Math.cos(lat * r) * Math.cos(dekl));
    if (cosW > 1 || cosW < -1) return null;
    const w = Math.acos(cosW) / r / 360;
    const zuDatum = j => new Date((j - 2440587.5) * 86400000);
    return { auf: zuDatum(mittag - w), unter: zuDatum(mittag + w) };
  }

  /** Nachtangeln im üblichen Sinn: 1 h nach Sonnenuntergang bis 1 h vor Sonnenaufgang. */
  function istNacht(zeit, lat, lon) {
    const d = new Date(zeit);
    const s = sonne(lat, lon, d);
    if (!s) return false;
    const h = 3600000;
    return d < new Date(s.auf.getTime() - h) || d > new Date(s.unter.getTime() + h);
  }

  /**
   * Fang gegen die eigenen Scheine prüfen.
   * ctx = { faenge: alle Fänge, lat, lon, fischName(id) }
   * → { warnungen: [...], infos: [...], scheine: passende Erlaubnisscheine }
   */
  function pruefeFang(fang, scheine, ctx) {
    const warnungen = [], infos = [];
    if (!scheine.length || !fang.zeit) return { warnungen, infos, scheine: [] };
    const tag = new Date(fang.zeit);
    const name = id => (ctx.fischName ? ctx.fischName(id) : id);

    const fs = scheine.filter(s => (ARTEN[s.art] || {}).ueberall);
    if (fs.length && !fs.some(s => status(s, tag).gueltig)) {
      const neuester = fs.slice().sort((a, b) => (b.bis || '9999').localeCompare(a.bis || '9999'))[0];
      warnungen.push(`Dein ${ARTEN[neuester.art].name} war an diesem Tag nicht gültig (${status(neuester, tag).text}).`);
    }

    const passend = scheine.filter(s => giltFuer(s, fang));
    const gueltig = passend.filter(s => status(s, tag).gueltig);
    if (passend.length && !gueltig.length) {
      warnungen.push(`Dein Schein „${passend[0].name}“ für dieses Gewässer war an diesem Tag nicht gültig (${status(passend[0], tag).text}).`);
    } else if (!passend.length && (fang.gewaesser || fang.gewaesserText) && scheine.some(s => !(ARTEN[s.art] || {}).ueberall)) {
      infos.push('Für dieses Gewässer ist kein Erlaubnisschein hinterlegt.');
    }

    for (const s of gueltig) {
      const rg = s.regeln || {};
      if (rg.nacht === 'verboten' && typeof ctx.lat === 'number' && istNacht(fang.zeit, ctx.lat, ctx.lon)) {
        warnungen.push(`Laut „${s.name}“ ist Nachtangeln verboten (gilt meist 1 h nach Sonnenuntergang bis 1 h vor Sonnenaufgang).`);
      }
      if (!fang.entnommen) continue;
      const tagIso = fang.zeit.slice(0, 10);
      const heuteEntnommen = (ctx.faenge || []).filter(f => f.id !== fang.id && f.entnommen && f.zeit && f.zeit.slice(0, 10) === tagIso && giltFuer(s, f));
      if (rg.tagesLimit && heuteEntnommen.length + 1 > rg.tagesLimit) {
        warnungen.push(`Tageslimit laut „${s.name}“: ${rg.tagesLimit} ${rg.tagesLimit === 1 ? 'Fisch' : 'Fische'} – das wäre der ${heuteEntnommen.length + 1}. entnommene Fisch an diesem Tag.`);
      }
      const regel = (rg.arten || []).find(a => a.art === fang.art);
      if (regel) {
        const gleicheArt = heuteEntnommen.filter(f => f.art === fang.art).length + 1;
        if (regel.limit && gleicheArt > regel.limit) warnungen.push(`Laut „${s.name}“ dürfen nur ${regel.limit} ${name(fang.art)} pro Tag entnommen werden – das wäre Nr. ${gleicheArt}.`);
        if (regel.mass && fang.laenge && fang.laenge < regel.mass) warnungen.push(`Laut „${s.name}“ gilt für ${name(fang.art)} ein Mindestmaß von ${regel.mass} cm.`);
        if (regel.mass && !fang.laenge) warnungen.push(`Laut „${s.name}“ gilt für ${name(fang.art)} ein Mindestmaß von ${regel.mass} cm – trag die Länge ein.`);
      }
    }
    return { warnungen, infos, scheine: gueltig };
  }

  /** Kalender-Datei (.ics) mit Erinnerung vor dem Ablauf – das Handy erinnert dann von selbst. */
  function ics(s, jetzt = new Date()) {
    if (!s.bis) return null;
    const tag = s.bis.replace(/-/g, '');
    const folgetag = isoTag(new Date(new Date(s.bis + 'T12:00:00').getTime() + 86400000)).replace(/-/g, '');
    const stempel = jetzt.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const text = t => String(t).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const titel = `${(ARTEN[s.art] || ARTEN.erlaubnisschein).name} „${s.name}“ läuft ab`;
    const vorlauf = Math.max(1, s.erinnerung ?? 14);
    return [
      'BEGIN:VCALENDAR', 'VERSION:2.0', "PRODID:-//Angel Bro's//DE", 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT', `UID:schein-${s.id}@angelbros`, `DTSTAMP:${stempel}`,
      `DTSTART;VALUE=DATE:${tag}`, `DTEND;VALUE=DATE:${folgetag}`,
      `SUMMARY:${text(titel)}`,
      `DESCRIPTION:${text('Rechtzeitig verlängern' + (s.ausgeber ? ' bei ' + s.ausgeber : '') + '. Erinnerung aus der App Angel Bro\'s.')}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(titel)}`, `TRIGGER:-P${vorlauf}D`, 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(titel)}`, 'TRIGGER:-P1D', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
  }

  /** Einträge (Scheine, Plätze) aus einer Sicherung übernehmen, ohne vorhandene doppelt anzulegen. */
  function zusammenfuehren(vorhanden, neu, pflicht = 'name') {
    if (!Array.isArray(neu)) return { liste: vorhanden, neu: 0 };
    const ids = new Set(vorhanden.map(x => x.id));
    const liste = [...vorhanden];
    let n = 0;
    for (const x of neu) {
      if (!x || typeof x !== 'object' || !x.id || ids.has(x.id) || typeof x[pflicht] !== 'string') continue;
      liste.push({ ...x, foto: false });
      ids.add(x.id); n++;
    }
    return { liste, neu: n };
  }

  return { ARTEN, isoTag, datumDe, status, faellig, giltFuer, sonne, istNacht, pruefeFang, ics, zusammenfuehren };
})();

if (typeof module !== 'undefined') module.exports = SCHEINE;
