/* Schematische Knoten-Zeichnungen als SVG (eigene Darstellung).
 * Blau = Hauptschnur, Orange = zweite Schnur/Vorfach bzw. freies Ende, Grau = Metall. */
'use strict';

const KNOTEN_BILD = (() => {
  const B = '#4aa3e0', O = '#f2a23a', M = '#9aa6b0', MD = '#5b6670';
  const W = 360, H = 120, Y = 60;

  const linie = (x1, x2, farbe, y = Y, w = 3.2) => `<path d="M${x1} ${y}H${x2}" stroke="${farbe}" stroke-width="${w}" stroke-linecap="round"/>`;
  const pfad = (d, farbe, w = 3.2) => `<path d="${d}" stroke="${farbe}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

  /** Wicklungen zwischen x0 und x1: schräge Striche mit dunkler Kontur – wirkt wie eine Spirale. */
  function wicklung(x0, x1, n, farbe, y = Y, h = 9, richtung = 1) {
    const d = (x1 - x0) / n;
    let s = `<rect x="${x0 - 1}" y="${y - h / 2 - 1}" width="${x1 - x0 + 2}" height="${h + 2}" rx="3" fill="rgba(0,0,0,.25)"/>`;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * d + d * 0.15;
      const a = richtung > 0 ? [x, y - h / 2, x + d * 0.7, y + h / 2] : [x + d * 0.7, y - h / 2, x, y + h / 2];
      s += `<path d="M${a[0]} ${a[1]}L${a[2]} ${a[3]}" stroke="${farbe}" stroke-width="${Math.min(3.4, d * 0.62)}" stroke-linecap="round"/>`;
    }
    return s;
  }

  /** Haken mit Öhr bei (ex, Y) nach rechts. */
  function haken(ex, mitOehr = true) {
    const sx = ex + 6;
    const k = `M${sx} ${Y}H${sx + 62}C${sx + 92} ${Y} ${sx + 96} ${Y + 44} ${sx + 68} ${Y + 46}C${sx + 48} ${Y + 47} ${sx + 42} ${Y + 30} ${sx + 46} ${Y + 18}`;
    let s = pfad(k, MD, 6.5) + pfad(k, M, 4);
    s += pfad(`M${sx + 46} ${Y + 18}l7 6`, M, 3);
    s += mitOehr ? `<circle cx="${ex}" cy="${Y}" r="6.5" fill="none" stroke="${MD}" stroke-width="5"/><circle cx="${ex}" cy="${Y}" r="6.5" fill="none" stroke="${M}" stroke-width="3"/>`
      : `<rect x="${ex - 4}" y="${Y - 8}" width="7" height="16" rx="2" fill="${M}" stroke="${MD}" stroke-width="1.5"/>`;
    return s;
  }

  /** Wirbel mit Ring bei x. */
  function wirbel(x) {
    return `<circle cx="${x}" cy="${Y}" r="7" fill="none" stroke="${MD}" stroke-width="5"/><circle cx="${x}" cy="${Y}" r="7" fill="none" stroke="${M}" stroke-width="3"/>
      <rect x="${x + 7}" y="${Y - 6}" width="22" height="12" rx="6" fill="${MD}"/><rect x="${x + 9}" y="${Y - 4}" width="18" height="4" rx="2" fill="${M}"/>
      <circle cx="${x + 36}" cy="${Y}" r="7" fill="none" stroke="${MD}" stroke-width="5"/><circle cx="${x + 36}" cy="${Y}" r="7" fill="none" stroke="${M}" stroke-width="3"/>`;
  }

  /** Kleiner Wobbler mit Öse bei x. */
  function koeder(x) {
    return `<circle cx="${x}" cy="${Y}" r="5" fill="none" stroke="${M}" stroke-width="3"/>
      <path d="M${x + 5} ${Y}c10-16 60-18 80-4 6 4 6 8 0 12-20 14-70 12-80-8z" fill="#3f8f6a" stroke="#2a5f47" stroke-width="2"/>
      <circle cx="${x + 20}" cy="${Y - 2}" r="3" fill="#fff"/><circle cx="${x + 20}" cy="${Y - 2}" r="1.5" fill="#111"/>
      <path d="M${x + 4} ${Y + 4}l-10 8 8 2z" fill="#cfd6db"/>`;
  }

  const ende = (x, y, dx, dy, farbe) => pfad(`M${x} ${y}q${dx * 0.6} ${dy * 0.2} ${dx} ${dy}`, farbe, 3);

  const ZEICHNUNG = {
    // --- Haken, Wirbel, Köder ---
    clinch: () => linie(14, 160, B) + wicklung(160, 232, 7, B) + pfad(`M232 ${Y}C244 ${Y} 246 ${Y - 4} 250 ${Y}`, B) + pfad(`M232 ${Y}C238 ${Y - 16} 222 ${Y - 18} 214 ${Y - 6}`, O) + ende(214, Y - 6, -14, -14, O) + wirbel(250) + linie(293, 346, O),
    trilene: () => linie(14, 156, B) + wicklung(156, 220, 6, B) + pfad(`M220 ${Y}C232 ${Y} 240 ${Y - 6} 254 ${Y - 3}M220 ${Y}C232 ${Y} 240 ${Y + 6} 254 ${Y + 3}`, B) + ende(156, Y, -12, -16, O) + haken(256),
    palomar: () => pfad(`M14 ${Y - 3}H190M14 ${Y + 3}H190`, B) + `<circle cx="200" cy="${Y}" r="11" fill="${B}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>` + pfad(`M200 ${Y}m-6-5l12 10m0-10l-12 10`, '#1f5f8a', 2.2) + pfad(`M211 ${Y - 3}H250M211 ${Y + 3}H250`, B) + ende(196, Y + 10, -10, 18, O) + haken(256),
    uni: () => linie(14, 150, B) + wicklung(150, 216, 6, B) + pfad(`M216 ${Y - 4}C232 ${Y - 4} 236 ${Y} 252 ${Y}M150 ${Y + 4}C140 ${Y + 18} 214 ${Y + 18} 216 ${Y + 4}`, B) + ende(150, Y - 4, -14, -16, O) + haken(256),
    snell: () => linie(14, 248, B) + haken(256) + wicklung(268, 318, 8, B, Y, 11) + ende(318, Y, 12, -16, O),
    plaettchen: () => linie(14, 252, B) + haken(256, false) + wicklung(266, 318, 8, B, Y, 11) + ende(318, Y, 12, -16, O),
    rapala: () => linie(14, 140, B) + `<circle cx="146" cy="${Y}" r="8" fill="${B}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>` + wicklung(154, 186, 3, B) + pfad(`M186 ${Y - 3}C210 ${Y - 22} 240 ${Y - 14} 246 ${Y}C240 ${Y + 14} 210 ${Y + 22} 186 ${Y + 3}`, B) + ende(150, Y + 6, -8, 18, O) + koeder(252),
    // --- Schnurverbindungen ---
    blut: () => linie(14, 150, B) + wicklung(150, 180, 5, O) + wicklung(180, 210, 5, B, Y, 9, -1) + linie(210, 346, O) + ende(180, Y - 4, -6, -20, O) + ende(180, Y + 4, 6, 20, B),
    doppeluni: () => linie(14, 130, B) + wicklung(130, 176, 5, O) + pfad(`M176 ${Y}l6 0`, O) + wicklung(182, 228, 5, B, Y, 9, -1) + linie(228, 346, O) + ende(130, Y + 4, -10, 18, O) + ende(228, Y - 4, 10, -18, B),
    albright: () => linie(14, 140, B) + pfad(`M346 ${Y - 4}H170C140 ${Y - 4} 140 ${Y + 6} 170 ${Y + 6}H230`, O, 4.6) + wicklung(160, 228, 9, B, Y + 1, 15) + ende(230, Y + 6, 10, 16, O) + ende(160, Y + 4, -10, 18, B),
    alberto: () => linie(14, 140, B) + pfad(`M346 ${Y - 4}H170C140 ${Y - 4} 140 ${Y + 6} 170 ${Y + 6}H236`, O, 4.6) + wicklung(160, 236, 10, B, Y + 1, 15) + wicklung(170, 226, 7, '#2f86c4', Y + 1, 9, -1) + ende(236, Y + 6, 10, 16, O) + ende(160, Y + 4, -10, 18, B),
    fg: () => linie(14, 346, B, Y, 2.4) + (() => { let s = ''; for (let i = 0; i < 12; i++) { const x = 140 + i * 9; s += pfad(`M${x} ${Y - 7}L${x + 9} ${Y + 7}`, O, 3) + pfad(`M${x + 9} ${Y - 7}L${x} ${Y + 7}`, 'rgba(242,162,58,.45)', 2.4); } return s; })() + linie(248, 346, O, Y, 4.2) + wicklung(244, 262, 3, B, Y, 10),
    chirurgenknoten: () => linie(14, 160, B) + `<ellipse cx="180" cy="${Y}" rx="20" ry="11" fill="none" stroke="${B}" stroke-width="3.2"/><ellipse cx="180" cy="${Y}" rx="14" ry="7" fill="none" stroke="${O}" stroke-width="3.2"/>` + linie(200, 346, O) + ende(170, Y + 9, -8, 20, O) + ende(190, Y - 9, 8, -20, B),
    // --- Schlaufen ---
    chirurgenschlaufe: () => linie(14, 170, B) + `<ellipse cx="186" cy="${Y}" rx="16" ry="10" fill="${B}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>` + pfad(`M178 ${Y}c4-6 12-6 16 0`, '#1f5f8a', 2) + pfad(`M200 ${Y - 4}C260 ${Y - 30} 330 ${Y - 22} 340 ${Y}C330 ${Y + 22} 260 ${Y + 30} 200 ${Y + 4}`, B) + ende(176, Y + 8, -8, 18, O),
    perfektion: () => linie(14, 176, B) + wicklung(176, 200, 3, B, Y, 12) + pfad(`M200 ${Y - 4}C260 ${Y - 30} 330 ${Y - 22} 340 ${Y}C330 ${Y + 22} 260 ${Y + 30} 200 ${Y + 4}`, B) + ende(188, Y - 6, 2, -22, O),
    dropper: () => linie(14, 150, B) + wicklung(150, 210, 8, B, Y, 11) + linie(210, 346, B) + pfad(`M174 ${Y + 6}C160 ${Y + 50} 196 ${Y + 54} 186 ${Y + 6}`, O),
    // --- Sonstiges ---
    spulen: () => `<rect x="30" y="${Y - 40}" width="80" height="80" rx="10" fill="${MD}"/><rect x="40" y="${Y - 30}" width="60" height="60" rx="6" fill="${M}"/>
      <path d="M48 ${Y - 22}C70 ${Y - 26} 90 ${Y - 18} 92 ${Y}C90 ${Y + 18} 70 ${Y + 26} 48 ${Y + 22}" stroke="${B}" stroke-width="3" fill="none"/>
      <circle cx="56" cy="${Y + 20}" r="6" fill="${B}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>` + pfad(`M92 ${Y}C150 ${Y} 200 ${Y} 346 ${Y}`, B) + ende(56, Y + 26, -10, 10, O),
    stopper: () => linie(14, 346, B, Y, 2.6) + wicklung(110, 132, 4, O, Y, 12) + ende(110, Y, -6, -16, O) + ende(132, Y, 6, 16, O) + `<circle cx="150" cy="${Y}" r="7" fill="#e45656" stroke="rgba(0,0,0,.3)" stroke-width="2"/>` +
      `<path d="M176 ${Y}c0-10 70-12 100 0-30 12-100 10-100 0z" fill="#f0f0f0" stroke="#999" stroke-width="2"/><path d="M276 ${Y}c-10-6-24-8-40-8v16c16 0 30-2 40-8z" fill="#e45656"/>`,
  };

  // Bildausschnitt je Knoten: auf den Knoten gezoomt, damit er auch in kleinen Kacheln gut erkennbar ist
  const HAKEN = '104 8 256 100', VERB = '70 16 220 88', SCHLAUFE = '110 10 245 100';
  const AUSSCHNITT = {
    clinch: '120 14 236 92', trilene: HAKEN, palomar: HAKEN, uni: HAKEN, snell: HAKEN, plaettchen: HAKEN, rapala: '104 14 256 92',
    blut: VERB, doppeluni: '80 16 200 88', albright: VERB, alberto: VERB, fg: '100 22 200 76', chirurgenknoten: VERB,
    chirurgenschlaufe: SCHLAUFE, perfektion: SCHLAUFE, dropper: '90 12 180 108', spulen: '16 12 330 96', stopper: '80 18 220 84',
  };

  return function knotenSvg(id, cls = 'knotpic') {
    const z = ZEICHNUNG[id];
    if (!z) return '';
    return `<svg class="${cls}" viewBox="${AUSSCHNITT[id] || `0 0 ${W} ${H}`}" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true">${z()}</svg>`;
  };
})();

if (typeof module !== 'undefined') module.exports = { KNOTEN_BILD };
