/* Reine Logik (ohne DOM) – testbar mit Node. */
'use strict';

const MONATE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

/** Tag im Jahr (1–366) für Tag/Monat; Schaltjahr-neutral (Feb hat 29 Tage). */
function tagImJahr(tag, monat) {
  const vor = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
  return vor[monat - 1] + tag;
}

function datumText([t, m]) {
  return String(t).padStart(2, '0') + '.' + String(m).padStart(2, '0') + '.';
}

function schonzeitText(fisch) {
  if (fisch.schonzeit === 'ganzjaehrig') return 'ganzjährig';
  if (!fisch.schonzeit) return 'keine';
  return datumText(fisch.schonzeit[0]) + ' – ' + datumText(fisch.schonzeit[1]);
}

function massText(fisch) {
  return fisch.mass ? fisch.mass + ' cm' : 'keins';
}

/** Ist der Fisch am Datum geschont? Berücksichtigt Zeiträume über den Jahreswechsel. */
function istGeschont(fisch, datum) {
  if (fisch.schonzeit === 'ganzjaehrig') return true;
  if (!fisch.schonzeit) return false;
  const heute = tagImJahr(datum.getDate(), datum.getMonth() + 1);
  const von = tagImJahr(...fisch.schonzeit[0]);
  const bis = tagImJahr(...fisch.schonzeit[1]);
  return von <= bis ? heute >= von && heute <= bis : heute >= von || heute <= bis;
}

/** Tage bis zum nächsten Wechsel (Beginn oder Ende der Schonzeit). */
function naechsterWechsel(fisch, datum) {
  if (!Array.isArray(fisch.schonzeit)) return null;
  const geschont = istGeschont(fisch, datum);
  const ziel = geschont ? fisch.schonzeit[1] : fisch.schonzeit[0];
  const d = new Date(datum.getFullYear(), datum.getMonth(), datum.getDate());
  let z = new Date(d.getFullYear(), ziel[1] - 1, ziel[0]);
  if (geschont) z.setDate(z.getDate() + 1); // erster Tag nach der Schonzeit
  if (z < d) {
    z = new Date(d.getFullYear() + 1, ziel[1] - 1, ziel[0]);
    if (geschont) z.setDate(z.getDate() + 1);
  }
  const tage = Math.round((z - d) / 86400000);
  return { tage, art: geschont ? 'ende' : 'beginn', datum: z };
}

/** Monate (0–11), in denen der Fisch zumindest teilweise geschont ist. */
function schonMonate(fisch) {
  const res = new Array(12).fill(0); // 0 frei, 1 teilweise, 2 ganz
  if (fisch.schonzeit === 'ganzjaehrig') return res.fill(2);
  if (!fisch.schonzeit) return res;
  const tageImMonat = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (let m = 0; m < 12; m++) {
    let n = 0;
    for (let t = 1; t <= tageImMonat[m]; t++) {
      if (istGeschont(fisch, new Date(2024, m, t))) n++;
    }
    res[m] = n === 0 ? 0 : n === tageImMonat[m] ? 2 : 1;
  }
  return res;
}

/** Fangcheck: darf ich den Fisch mit Länge X heute mitnehmen? */
function fangCheck(fisch, laengeCm, datum) {
  const gruende = [];
  if (istGeschont(fisch, datum)) gruende.push('Schonzeit (' + schonzeitText(fisch) + ')');
  if (fisch.mass && laengeCm < fisch.mass) gruende.push('unter Schonmaß (' + fisch.mass + ' cm)');
  return { erlaubt: gruende.length === 0, gruende };
}

/** Zufällige Reihenfolge (Fisher-Yates), mit optionalem Zufallsgenerator. */
function mischen(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Erzeugt Quizfragen aus den Fischdaten. */
function quizFragen(fische, anzahl = 10, rnd = Math.random) {
  const fragen = [];
  const mitMass = fische.filter(f => f.mass);
  const mitZeit = fische.filter(f => Array.isArray(f.schonzeit));
  const alleMasse = [...new Set(fische.map(f => f.mass).filter(Boolean))];
  const alleZeiten = [...new Set(mitZeit.map(schonzeitText))];

  for (const f of mitMass) {
    const falsch = mischen(alleMasse.filter(m => m !== f.mass), rnd).slice(0, 3);
    fragen.push({ frage: `Welches Schonmaß gilt in Bayern für ${f.name}?`, richtig: f.mass + ' cm', antworten: mischen([f.mass, ...falsch], rnd).map(m => m + ' cm'), fisch: f.id });
  }
  for (const f of mitZeit) {
    const richtig = schonzeitText(f);
    const falsch = mischen(alleZeiten.filter(z => z !== richtig), rnd).slice(0, 3);
    fragen.push({ frage: `Wann ist ${f.name} in Bayern geschont?`, richtig, antworten: mischen([richtig, ...falsch], rnd), fisch: f.id });
  }
  for (const f of fische) {
    const andere = mischen(fische.filter(x => x.gruppe !== f.gruppe), rnd).slice(0, 1).map(x => x.gruppe);
    const gruppen = [...new Set([f.gruppe, 'Raubfisch', 'Friedfisch', 'Salmonide'])];
    if (andere.length) fragen.push({ frage: `Zu welcher Gruppe zählt ${f.name}?`, richtig: f.gruppe, antworten: mischen(gruppen, rnd), fisch: f.id });
  }
  const latein = fische.filter(f => f.latein && !f.latein.includes('spp'));
  for (const f of latein) {
    const falsch = mischen(latein.filter(x => x.id !== f.id), rnd).slice(0, 3).map(x => x.name);
    fragen.push({ frage: `Welcher Fisch heißt wissenschaftlich „${f.latein}“?`, richtig: f.name, antworten: mischen([f.name, ...falsch], rnd), fisch: f.id });
  }
  return mischen(fragen, rnd).slice(0, anzahl);
}

const LOGIK = { MONATE, tagImJahr, datumText, schonzeitText, massText, istGeschont, naechsterWechsel, schonMonate, fangCheck, mischen, quizFragen };
if (typeof module !== 'undefined') module.exports = LOGIK;
