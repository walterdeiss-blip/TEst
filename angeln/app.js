/* Angel Bro's – Oberfläche */
'use strict';

(() => {
  const L_ = LOGIK;
  const $view = document.getElementById('view');
  const $title = document.getElementById('title');
  const $back = document.getElementById('back');
  const fischById = Object.fromEntries(FISCHE.map(f => [f.id, f]));

  /* ---------- Hilfen ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('angeln.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('angeln.' + k, JSON.stringify(v)); } catch { /* voll/gesperrt */ } },
  };
  const heute = () => new Date();
  const datumLang = d => d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const suche = q => 'https://www.google.com/search?q=' + encodeURIComponent(q);
  const route = (lat, lon) => `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
  const extLink = (url, text, cls = 'btn') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
  const sichereUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : null; } catch { return null; } };

  /** Einfache Fisch-Grafik, Form abhängig von der Art. */
  function fischSvg(f, cls = 'fishpic') {
    const lang = ['hecht', 'zander', 'huchen', 'rapfen', 'barbe', 'seeforelle'].includes(f.id);
    const hoch = ['brachse', 'karpfen', 'barsch', 'rotfeder', 'rotauge', 'karausche'].includes(f.id);
    if (f.id === 'aal') {
      return `<svg class="${cls}" viewBox="0 0 120 50" aria-hidden="true"><path d="M12 25 C30 13, 46 37, 66 25 S 98 15, 110 26" stroke="${f.farbe}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M60 22 C76 14, 96 16, 112 26" stroke="${f.farbe}" stroke-width="3" fill="none" opacity=".6"/><circle cx="12" cy="24" r="1.6" fill="#fff"/></svg>`;
    }
    const ry = hoch ? 17 : lang ? 9.5 : 12.5;
    const rx = lang ? 44 : 38;
    const cx = 56;
    const fett = f.gruppe === 'Salmonide' ? `<path d="M${cx + rx * 0.55} ${25 - ry + 1} q3 -5 6 0z" fill="${f.farbe}"/>` : '';
    const barteln = ['wels', 'karpfen', 'barbe', 'rutte'].includes(f.id) ? `<path d="M${cx - rx + 4} 28 q-6 4 -10 10M${cx - rx + 5} 29 q-3 5 -4 10" stroke="${f.farbe}" stroke-width="1.4" fill="none"/>` : '';
    const punkte = f.gruppe === 'Salmonide' ? [0.1, 0.3, -0.1, 0.45, 0.2].map((p, i) => `<circle cx="${cx + rx * p}" cy="${25 - ry * 0.35 + (i % 2) * 5}" r="1.4" fill="rgba(0,0,0,.35)"/>`).join('') : '';
    const streifen = ['barsch', 'zander', 'hecht'].includes(f.id) ? [-0.3, -0.05, 0.2, 0.45].map(p => `<path d="M${cx + rx * p} ${25 - ry + 2} v${ry * 1.3}" stroke="rgba(0,0,0,.22)" stroke-width="3.2"/>`).join('') : '';
    return `<svg class="${cls}" viewBox="0 0 120 50" aria-hidden="true">
      <path d="M${cx + rx - 4} 25 L${cx + rx + 18} ${25 - ry} L${cx + rx + 13} 25 L${cx + rx + 18} ${25 + ry}z" fill="${f.farbe}" opacity=".85"/>
      <path d="M${cx - 8} ${25 - ry + 1} q10 -${ry * 0.7} 22 0z" fill="${f.farbe}" opacity=".85"/>
      <ellipse cx="${cx}" cy="25" rx="${rx}" ry="${ry}" fill="${f.farbe}"/>
      <ellipse cx="${cx + 4}" cy="${25 + ry * 0.35}" rx="${rx * 0.75}" ry="${ry * 0.45}" fill="rgba(255,255,255,.18)"/>
      ${streifen}${punkte}${fett}${barteln}
      <circle cx="${cx - rx + 9}" cy="${25 - ry * 0.25}" r="2.4" fill="#fff"/><circle cx="${cx - rx + 9}" cy="${25 - ry * 0.25}" r="1.2" fill="#111"/>
      <path d="M${cx - rx + 16} ${25 - ry * 0.6} q3 ${ry * 0.6} 0 ${ry * 1.2}" stroke="rgba(0,0,0,.25)" stroke-width="1.4" fill="none"/>
    </svg>`;
  }

  function statusBadge(f, d = heute()) {
    if (L_.istGeschont(f, d)) return '<span class="badge rot">geschont</span>';
    return '<span class="badge gruen">frei</span>';
  }

  function monatsLeiste(f) {
    const m = L_.schonMonate(f);
    const jetzt = heute().getMonth();
    return `<div class="months" aria-label="Schonzeit nach Monaten">${m.map((v, i) =>
      `<span class="m s${v}${i === jetzt ? ' now' : ''}" title="${L_.MONATE[i]}">${L_.MONATE[i][0]}</span>`).join('')}</div>`;
  }


  /* ---------- Echte Fotos (Wikipedia / Wikimedia Commons) ---------- */
  // Wikipedia-Titel je Art; zuerst der lateinische Name (leitet auf den Artikel um), dann der deutsche.
  const WIKI = {
    hecht: ['Esox lucius', 'Hecht'], zander: ['Sander lucioperca', 'Zander'], barsch: ['Perca fluviatilis', 'Flussbarsch'],
    wels: ['Silurus glanis', 'Wels (Fisch)'], rapfen: ['Leuciscus aspius', 'Rapfen'], huchen: ['Hucho hucho', 'Huchen'],
    bachforelle: ['Bachforelle', 'Salmo trutta fario'], regenbogenforelle: ['Oncorhynchus mykiss', 'Regenbogenforelle'],
    seeforelle: ['Seeforelle', 'Salmo trutta lacustris'], bachsaibling: ['Salvelinus fontinalis', 'Bachsaibling'],
    seesaibling: ['Seesaibling', 'Salvelinus umbla'], aesche: ['Thymallus thymallus', 'Äsche'], renke: ['Coregonus', 'Renke'],
    aal: ['Anguilla anguilla', 'Europäischer Aal'], rutte: ['Lota lota', 'Quappe'], karpfen: ['Cyprinus carpio', 'Karpfen'],
    schleie: ['Tinca tinca', 'Schleie'], brachse: ['Abramis brama', 'Brachse'], rotauge: ['Rutilus rutilus', 'Rotauge'],
    rotfeder: ['Scardinius erythrophthalmus', 'Rotfeder'], doebel: ['Squalius cephalus', 'Döbel'], barbe: ['Barbus barbus', 'Barbe (Fisch)'],
    nase: ['Chondrostoma nasus', 'Nase (Fisch)'],
  };
  const bilder = store.get('bilder', {});
  const bildAnfragen = {};
  const groesser = (url, px) => url.replace(/\/(\d+)px-([^/]+)$/, (m, w, rest) => (+w < px ? `/${px}px-${rest}` : m));

  function ladeBild(id) {
    if (bilder[id] !== undefined) return Promise.resolve(bilder[id]);
    if (bildAnfragen[id]) return bildAnfragen[id];
    const titel = WIKI[id] || [];
    bildAnfragen[id] = (async () => {
      for (const t of titel) {
        try {
          const res = await fetch('https://de.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(t.replace(/ /g, '_')));
          if (!res.ok) continue;
          const j = await res.json();
          if (j.type === 'disambiguation' || !j.thumbnail || !j.originalimage) continue;
          const datei = decodeURIComponent(j.originalimage.source.split('/').pop());
          const b = { thumb: j.thumbnail.source, datei, seite: j.content_urls && j.content_urls.desktop ? j.content_urls.desktop.page : null };
          bilder[id] = b;
          store.set('bilder', bilder);
          return b;
        } catch { return null; } // offline – später erneut versuchen
      }
      bilder[id] = null; // kein Bild vorhanden
      store.set('bilder', bilder);
      return null;
    })();
    bildAnfragen[id].finally(() => { delete bildAnfragen[id]; });
    return bildAnfragen[id];
  }

  /** Foto-Rahmen mit SVG als Platzhalter; das Foto wird nach dem Rendern eingesetzt. */
  function fischBild(f, art) {
    const px = { sm: 160, tile: 400, big: 960 }[art];
    const b = bilder[f.id];
    const img = b ? `<img src="${esc(groesser(b.thumb, px))}" data-fallback="${esc(b.thumb)}" alt="${esc(f.name)}" loading="lazy" decoding="async">` : '';
    return `<div class="foto ${art}${b ? ' hat' : ''}" data-fisch="${f.id}" data-px="${px}">${img}${fischSvg(f, 'fishpic')}</div>`;
  }

  function fotosEinsetzen(root = $view) {
    root.querySelectorAll('.foto[data-fisch]').forEach(el => {
      const verdrahte = img => {
        img.addEventListener('error', () => {
          if (img.dataset.fallback && img.src !== img.dataset.fallback) { img.src = img.dataset.fallback; img.dataset.fallback = ''; return; }
          img.remove(); el.classList.remove('hat');
        });
      };
      const vorhanden = el.querySelector('img');
      if (vorhanden) return verdrahte(vorhanden);
      ladeBild(el.dataset.fisch).then(b => {
        if (!b || !el.isConnected || el.querySelector('img')) return;
        const img = new Image();
        img.alt = ''; img.decoding = 'async';
        img.dataset.fallback = b.thumb;
        img.src = groesser(b.thumb, +el.dataset.px);
        verdrahte(img);
        img.addEventListener('load', () => el.classList.add('hat'), { once: true });
        el.prepend(img);
      });
    });
  }

  function bildNachweis(f) {
    const b = bilder[f.id];
    if (!b) return '';
    return `<p class="credit">Foto: ${extLink('https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(b.datei.replace(/ /g, '_')), 'Wikimedia Commons – Urheber & Lizenz', 'small')}${b.seite ? ' · ' + extLink(b.seite, 'Wikipedia-Artikel', 'small') : ''}</p>`;
  }

  const pruefHinweis = f => f.pruefen ? '<span class="warn" title="Quellen uneinheitlich – amtlich prüfen">⚠︎</span>' : '';

  /* ---------- Ansichten ---------- */
  const views = {};

  views.start = () => {
    const d = heute();
    const geschont = FISCHE.filter(f => L_.istGeschont(f, d));
    const bald = FISCHE.map(f => ({ f, w: L_.naechsterWechsel(f, d) }))
      .filter(x => x.w && x.w.tage <= 45).sort((a, b) => a.w.tage - b.w.tage);
    const best = store.get('quizBest', null);
    return `
      <section class="hero">
        <p class="date">${esc(datumLang(d))}</p>
        <h2>Petri Heil! 🎣</h2>
        <p>Dein Begleiter für den Einstieg ins Angeln in Bayern.</p>
        <a class="btn hero-btn" href="#fangbuch/neu">＋ Fang eintragen</a>
      </section>
      ${scheinErinnerung(d)}

      <section class="card">
        <h3>Heute geschont <small>(${geschont.length})</small></h3>
        ${geschont.length ? `<div class="chips">${geschont.map(f => `<a class="chip rot" href="#fische/${f.id}">${esc(f.name)}${pruefHinweis(f)}</a>`).join('')}</div>` : '<p class="muted">Heute ist keine der aufgeführten Arten landesweit geschont.</p>'}
        <p class="small muted">Zusätzlich ganzjährig geschont: ${GANZJAEHRIG.map(g => esc(g.name)).join(', ')}.</p>
      </section>

      <section class="card">
        <h3>🎣 Beißindex heute</h3>
        <div id="start-beiss"><p class="small muted">Wird geladen …</p></div>
      </section>

      ${bald.length ? `<section class="card">
        <h3>Demnächst</h3>
        <ul class="list">${bald.map(({ f, w }) => `<li><a href="#fische/${f.id}">${esc(f.name)}</a>
          <span>${w.art === 'beginn' ? '🔴 Schonzeit ab' : '🟢 frei ab'} ${w.tage === 0 ? 'heute' : w.tage === 1 ? 'morgen' : 'in ' + w.tage + ' Tagen'}
          <small class="muted">(${w.datum.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })})</small></span></li>`).join('')}</ul>
      </section>` : ''}

      <section class="card">
        <h3>Fangcheck: Darf ich ihn mitnehmen?</h3>
        <form id="fangcheck" class="row">
          <select id="fc-fisch" aria-label="Fischart">${FISCHE.map(f => `<option value="${f.id}">${esc(f.name)}</option>`).join('')}</select>
          <input id="fc-laenge" type="number" inputmode="numeric" min="1" max="300" placeholder="Länge cm" aria-label="Länge in cm" required>
          <button class="btn primary">Prüfen</button>
        </form>
        <div id="fc-ergebnis" aria-live="polite"></div>
        <p class="small muted">Gemessen wird von der Kopfspitze bis zum Ende der Schwanzflosse. Regeln auf deinem Erlaubnisschein gehen vor.</p>
      </section>

      <section class="card quizcard">
        <h3>Prüfungstraining</h3>
        <p>10 Fragen zu Schonzeiten, Schonmaßen und Fischarten.${best !== null ? ` Bestes Ergebnis: <b>${best}/10</b>` : ''}</p>
        <a class="btn primary" href="#quiz">Quiz starten</a>
      </section>

      <section class="card">
        <h3>Grundwissen Bayern</h3>
        ${GRUNDWISSEN.map(g => `<details><summary>${esc(g.titel)}</summary><p>${esc(g.text)}</p></details>`).join('')}
      </section>

      <p class="disclaimer">Alle Angaben ohne Gewähr. Stand: ${esc(RECHTSSTAND)}. Verbindlich ist die amtliche Fassung auf gesetze-bayern.de sowie die Bestimmungen deines Erlaubnisscheins.</p>`;
  };
  views.start.after = () => {
    beissVorschau(document.getElementById('start-beiss'));
    document.getElementById('fangcheck').addEventListener('submit', e => {
      e.preventDefault();
      const f = fischById[document.getElementById('fc-fisch').value];
      const l = parseFloat(document.getElementById('fc-laenge').value);
      if (!(l > 0)) return;
      const r = L_.fangCheck(f, l, heute());
      document.getElementById('fc-ergebnis').innerHTML = r.erlaubt
        ? `<div class="result ok">✅ ${esc(f.name)} mit ${l} cm darf nach Landesrecht heute entnommen werden.</div>`
        : `<div class="result no">❌ Zurücksetzen: ${r.gruende.map(esc).join(' und ')}.</div>`;
      document.getElementById('fc-ergebnis').insertAdjacentHTML('beforeend', '<button class="btn sm" id="fc-eintragen">＋ Als Fang eintragen</button>');
      document.getElementById('fc-eintragen').addEventListener('click', () => {
        fangVorlage = { art: f.id, laenge: l, entnommen: r.erlaubt };
        location.hash = 'fangbuch/neu';
      });
    });
  };

  views.schonzeiten = (param) => {
    const filter = param || 'alle';
    const d = heute();
    const liste = FISCHE.filter(f => filter === 'alle' || (filter === 'geschont' ? L_.istGeschont(f, d) : !L_.istGeschont(f, d)));
    return `
      <div class="seg" role="tablist">
        ${['alle', 'geschont', 'frei'].map(x => `<a href="#schonzeiten/${x}" class="${x === filter ? 'on' : ''}">${x[0].toUpperCase() + x.slice(1)}</a>`).join('')}
      </div>
      <p class="small muted center">Stand: ${esc(RECHTSSTAND)} · ⚠︎ = Quellen uneinheitlich, bitte amtlich prüfen</p>
      <div class="sz-list">
        ${liste.map(f => `
          <a class="sz" href="#fische/${f.id}">
            ${fischBild(f, 'sm')}
            <div class="sz-main">
              <div class="sz-head"><b>${esc(f.name)}</b>${pruefHinweis(f)} ${statusBadge(f, d)}</div>
              <div class="sz-facts"><span>📅 ${L_.schonzeitText(f)}</span><span>📏 ${L_.massText(f)}</span></div>
              ${monatsLeiste(f)}
            </div>
          </a>`).join('') || '<p class="muted center">Keine Treffer.</p>'}
      </div>
      <section class="card">
        <h3>Ganzjährig geschont (Auswahl)</h3>
        <ul class="list">${GANZJAEHRIG.map(g => `<li><b>${esc(g.name)}</b> <i class="muted">${esc(g.latein)}</i></li>`).join('')}</ul>
        <p class="small muted">Die vollständige Liste steht in der Anlage zur AVBayFiG. Für den Bodensee gilt die Bodenseefischereiverordnung.</p>
      </section>`;
  };

  views.fische = (id) => {
    if (id && fischById[id]) return fischDetail(fischById[id]);
    const gruppen = ['Raubfisch', 'Salmonide', 'Friedfisch'];
    const titel = { Raubfisch: 'Raubfische', Salmonide: 'Salmoniden (Forellenartige)', Friedfisch: 'Friedfische' };
    return `
      <input class="search" id="fsuche" type="search" placeholder="Fisch suchen …" aria-label="Fisch suchen">
      ${gruppen.map(g => `<h3 class="group">${titel[g]}</h3>
        <div class="grid">${FISCHE.filter(f => f.gruppe === g).map(f => `
          <a class="tile" href="#fische/${f.id}" data-name="${esc((f.name + ' ' + f.latein).toLowerCase())}">
            ${fischBild(f, 'tile')}<b>${esc(f.name)}</b><small>${statusBadge(f)}</small>
          </a>`).join('')}</div>`).join('')}`;
  };
  views.fische.after = (id) => {
    if (id && fischById[id]) beissVorschau(document.getElementById('fisch-beiss'), id);
    if (id && fischById[id] && !bilder[id]) ladeBild(id).then(() => { const c = document.getElementById('credit'); if (c) c.innerHTML = bildNachweis(fischById[id]); });
    const s = document.getElementById('fsuche');
    if (!s) return;
    s.addEventListener('input', () => {
      const q = s.value.trim().toLowerCase();
      document.querySelectorAll('.tile').forEach(t => { t.hidden = q && !t.dataset.name.includes(q); });
      document.querySelectorAll('h3.group').forEach(h => {
        h.hidden = ![...h.nextElementSibling.children].some(t => !t.hidden);
      });
    });
  };

  function fischDetail(f) {
    const w = L_.naechsterWechsel(f, heute());
    const sets = SETS.filter(s => s.zielfische.includes(f.id));
    const gewaesser = GEWAESSER.filter(g => g.fische.includes(f.id));
    return `
      <section class="detail-hero">${fischBild(f, 'big')}
        <h2>${esc(f.name)}</h2><p class="latin">${esc(f.latein)} · ${esc(f.gruppe)}</p>
        <div id="credit">${bildNachweis(f)}</div>
      </section>
      <section class="card facts">
        <div><span>Schonzeit</span><b>${L_.schonzeitText(f)}</b></div>
        <div><span>Schonmaß</span><b>${L_.massText(f)}</b></div>
        <div><span>Heute</span><b>${statusBadge(f)}</b></div>
        ${monatsLeiste(f)}
        ${w ? `<p class="small">${w.art === 'beginn' ? 'Schonzeit beginnt' : 'Wieder frei'} am ${w.datum.toLocaleDateString('de-DE')} (in ${w.tage} Tagen).</p>` : ''}
        ${f.hinweis ? `<p class="note">${pruefHinweis(f)} ${esc(f.hinweis)}</p>` : f.pruefen ? `<p class="note">⚠︎ Quellen uneinheitlich – bitte in der amtlichen Anlage prüfen.</p>` : ''}
      </section>
      <section class="card">
        <h3>Steckbrief</h3>
        <dl class="dl">
          <dt>Erkennen</dt><dd>${esc(f.merkmale)}</dd>
          <dt>Lebensraum</dt><dd>${esc(f.lebensraum)}</dd>
          <dt>Nahrung</dt><dd>${esc(f.nahrung)}</dd>
          <dt>Laichzeit</dt><dd>${esc(f.laichzeit)}</dd>
          <dt>Größe</dt><dd>${esc(f.groesse)}</dd>
        </dl>
      </section>
      <div id="fisch-beiss" class="card slim"></div>
      <section class="card set">
        <h3>🎣 Angel-Set für ${esc(f.name)}</h3>
        <p><b>${esc(f.set.methode)}</b></p>
        <dl class="dl">
          <dt>Rute</dt><dd>${esc(f.set.rute)}</dd>
          <dt>Rolle</dt><dd>${esc(f.set.rolle)}</dd>
          <dt>Schnur</dt><dd>${esc(f.set.schnur)}</dd>
          <dt>Vorfach</dt><dd>${esc(f.set.vorfach)}</dd>
          <dt>Haken</dt><dd>${esc(f.set.haken)}</dd>
          <dt>Köder</dt><dd>${esc(f.set.koeder)}</dd>
        </dl>
        <p class="tip">💡 ${esc(f.tipp)}</p>
        ${sets.length ? `<p class="small">Passende Sets: ${sets.map(s => `<a href="#ausruestung/${s.id}">${esc(s.name)}</a>`).join(', ')}</p>` : ''}
      </section>
      ${gewaesser.length ? `<section class="card"><h3>Typische Gewässer in Bayern</h3>
        <div class="chips">${gewaesser.map(g => `<a class="chip" href="#karte/${g.id}">${esc(g.name)}</a>`).join('')}</div></section>` : ''}`;
  }

  views.knoten = (id) => {
    const k = KNOTEN.find(x => x.id === id);
    if (k) {
      const gelernt = store.get('knotenGelernt', []);
      return `
        <section class="card">
          <div class="knotbild big">${KNOTEN_BILD(k.id, 'knotpic')}</div>
          <h2>${esc(k.name)}</h2>
          <p class="small muted">${esc(KNOTEN_KATEGORIE[k.id] || '')}</p>
          <p><b>Wofür:</b> ${esc(k.zweck)}</p>
          <div class="facts3"><div><span>Schwierigkeit</span><b>${'●'.repeat(k.schwierigkeit)}${'○'.repeat(3 - k.schwierigkeit)}</b></div>
          <div><span>Tragkraft</span><b>${esc(k.tragkraft)}</b></div></div>
          <p class="small muted">Schnur: ${esc(k.schnur)}</p>
        </section>
        <section class="card">
          <h3>Schritt für Schritt</h3>
          <ol class="steps">${k.schritte.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
          <p class="tip">💡 ${esc(k.tipp)}</p>
          <div class="row">
            ${extLink('https://www.youtube.com/results?search_query=' + encodeURIComponent(k.name + ' binden Angeln'), '▶ Video-Anleitung suchen')}
            <button class="btn ${gelernt.includes(k.id) ? 'primary' : ''}" id="gelernt">${gelernt.includes(k.id) ? '✓ Kann ich' : 'Als gelernt markieren'}</button>
          </div>
        </section>`;
    }
    const gelernt = store.get('knotenGelernt', []);
    return `
      <p class="center small muted">${gelernt.length} von ${KNOTEN.length} Knoten gelernt</p>
      <div class="progress"><i style="width:${Math.round(gelernt.length / KNOTEN.length * 100)}%"></i></div>
      ${[...new Set(KNOTEN.map(k => KNOTEN_KATEGORIE[k.id] || 'Sonstiges'))].map(kat => `
        <h3 class="group">${esc(kat)}</h3>
        <div class="grid knotgrid">${KNOTEN.filter(k => (KNOTEN_KATEGORIE[k.id] || 'Sonstiges') === kat).map(k => `
          <a class="tile knot" href="#knoten/${k.id}">
            <div class="knotbild">${KNOTEN_BILD(k.id, 'knotpic')}</div>
            <b>${esc(k.name)}</b>
            <small class="muted">${'●'.repeat(k.schwierigkeit)}${'○'.repeat(3 - k.schwierigkeit)}${gelernt.includes(k.id) ? ' <span class="badge gruen">✓</span>' : ''}</small>
          </a>`).join('')}</div>`).join('')}`;
  };
  views.knoten.after = (id) => {
    const b = document.getElementById('gelernt');
    if (!b) return;
    b.addEventListener('click', () => {
      const g = new Set(store.get('knotenGelernt', []));
      g.has(id) ? g.delete(id) : g.add(id);
      store.set('knotenGelernt', [...g]);
      render();
    });
  };

  views.ausruestung = (id) => {
    const s = SETS.find(x => x.id === id);
    if (s) {
      return `
        <section class="card">
          <h2>${esc(s.name)}</h2>
          <p><span class="badge">${esc(s.level)}</span> <span class="badge">${esc(s.kosten)}</span></p>
          <p>${esc(s.beschreibung)}</p>
          <h3>Das brauchst du</h3>
          <ul class="checks">${s.teile.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
          <h3>Zielfische</h3>
          <div class="chips">${s.zielfische.map(fid => fischById[fid]).filter(Boolean).map(f => `<a class="chip" href="#fische/${f.id}">${esc(f.name)}</a>`).join('')}</div>
        </section>`;
    }
    const haken = store.get('checkliste', {});
    return `
      <h3 class="group">Angel-Sets nach Methode</h3>
      <div class="cards">${SETS.map(s => `
        <a class="card link" href="#ausruestung/${s.id}">
          <div class="sz-head"><b>${esc(s.name)}</b><span class="badge">${esc(s.level)}</span></div>
          <p class="small">${esc(s.beschreibung)}</p>
          <p class="small muted">Für: ${s.zielfische.map(f => fischById[f] ? fischById[f].name : f).map(esc).join(', ')} · ${esc(s.kosten)}</p>
        </a>`).join('')}</div>
      <section class="card">
        <h3>Packliste fürs Wasser</h3>
        <p class="small muted">Mit „Muss mit“ markiert: vorgeschrieben bzw. für waidgerechtes, tierschutzgerechtes Angeln unverzichtbar. Was genau verlangt ist, steht auch auf deinem Erlaubnisschein.</p>
        <ul class="checklist">${CHECKLISTE.map(c => `<li><label class="${c.pflicht ? 'pflicht' : ''}">
          <input type="checkbox" data-id="${c.id}" ${haken[c.id] ? 'checked' : ''}> <span>${esc(c.text)}</span></label></li>`).join('')}</ul>
        <button class="btn" id="cl-reset">Liste zurücksetzen</button>
      </section>`;
  };
  views.ausruestung.after = () => {
    document.querySelectorAll('.checklist input').forEach(i => i.addEventListener('change', () => {
      const h = store.get('checkliste', {});
      h[i.dataset.id] = i.checked;
      store.set('checkliste', h);
    }));
    const r = document.getElementById('cl-reset');
    if (r) r.addEventListener('click', () => { store.set('checkliste', {}); render(); });
  };

  /* ---------- Quiz ---------- */
  let quiz = null;
  views.quiz = () => {
    if (!quiz) quiz = { fragen: L_.quizFragen(FISCHE, 10), i: 0, punkte: 0, antwort: null };
    if (quiz.i >= quiz.fragen.length) {
      const best = Math.max(store.get('quizBest', 0), quiz.punkte);
      store.set('quizBest', best);
      const p = quiz.punkte;
      return `<section class="card center">
        <h2>${p >= 9 ? '🏆' : p >= 6 ? '👍' : '📚'} ${p} von ${quiz.fragen.length}</h2>
        <p>${p >= 9 ? 'Super – du bist bereit für die Prüfung!' : p >= 6 ? 'Gut! Noch ein bisschen üben.' : 'Schau dir die Schonzeiten noch einmal an.'}</p>
        <p class="small muted">Bestes Ergebnis: ${best}/10</p>
        <button class="btn primary" id="q-neu">Neues Quiz</button>
      </section>`;
    }
    const q = quiz.fragen[quiz.i];
    return `<section class="card">
      <p class="small muted">Frage ${quiz.i + 1} von ${quiz.fragen.length} · ${quiz.punkte} richtig</p>
      <div class="progress"><i style="width:${quiz.i / quiz.fragen.length * 100}%"></i></div>
      <h3 class="q">${esc(q.frage)}</h3>
      <div class="answers">${q.antworten.map((a, n) => {
        let cls = '';
        if (quiz.antwort !== null) cls = a === q.richtig ? 'right' : n === quiz.antwort ? 'wrong' : '';
        return `<button class="answer ${cls}" data-n="${n}" ${quiz.antwort !== null ? 'disabled' : ''}>${esc(a)}</button>`;
      }).join('')}</div>
      ${quiz.antwort !== null ? `<div class="row"><a class="btn" href="#fische/${q.fisch}">Zum Steckbrief</a><button class="btn primary" id="q-weiter">Weiter</button></div>` : ''}
    </section>`;
  };
  views.quiz.after = () => {
    document.querySelectorAll('.answer').forEach(b => b.addEventListener('click', () => {
      const q = quiz.fragen[quiz.i];
      quiz.antwort = +b.dataset.n;
      if (q.antworten[quiz.antwort] === q.richtig) quiz.punkte++;
      render();
    }));
    const w = document.getElementById('q-weiter');
    if (w) w.addEventListener('click', () => { quiz.i++; quiz.antwort = null; render(); });
    const n = document.getElementById('q-neu');
    if (n) n.addEventListener('click', () => { quiz = null; render(); });
  };

  /* ---------- Karte ---------- */
  let map = null, osmLayer = null;
  const markers = {};
  const $mapWrap = document.createElement('div');
  $mapWrap.className = 'mapwrap';
  $mapWrap.innerHTML = `
    <div id="map" role="region" aria-label="Karte der Gewässer"></div>
    <div class="mapbar">
      <select id="m-filter" aria-label="Filter">
        <option value="">Alle Gewässer</option><option value="See">Nur Seen</option><option value="Fluss">Nur Flüsse</option>
        ${FISCHE.map(f => `<option value="f:${f.id}">mit ${esc(f.name)}</option>`).join('')}
      </select>
      <button class="btn icon" id="m-locate" title="Mein Standort" aria-label="Mein Standort"><svg><use href="#i-locate"/></svg></button>
      <button class="btn icon platz-btn" id="m-platz" title="Eigenen Angelplatz auf der Karte setzen" aria-label="Angelplatz setzen">★</button>
      <button class="btn" id="m-osm" title="Weitere Gewässer aus OpenStreetMap im sichtbaren Ausschnitt laden">+ Weitere Gewässer</button>
    </div>
    <div class="maphint" id="m-hint" hidden></div>`;

  function eigeneLinks(id) { return store.get('links', {})[id] || []; }

  function popupHtml(g) {
    const fische = (g.fische || []).map(fid => fischById[fid]).filter(Boolean);
    const links = eigeneLinks(g.id);
    return `<div class="pop">
      <b>${esc(g.name)}</b> <small>${esc(g.typ)}${g.bezirk ? ' · ' + esc(g.bezirk) : ''}</small>
      ${g.info ? `<p>${esc(g.info)}</p>` : ''}
      ${fische.length ? `<p class="pf">${fische.map(f => `<a href="#fische/${f.id}">${esc(f.name)}</a>`).join(' · ')}</p>` : ''}
      <div class="plinks">
        ${links.map(l => extLink(l.url, '★ ' + l.name, 'btn sm primary')).join('')}
        ${extLink(suche('Angelkarte Tageskarte ' + g.name), '🎫 Tageskarte suchen', 'btn sm')}
        ${extLink(suche('Angelverein ' + g.name), '👥 Angelverein suchen', 'btn sm')}
        ${g.bezirk ? extLink(suche('Fischereiverband ' + g.bezirk), '🏛 Fischereiverband ' + g.bezirk, 'btn sm') : ''}
        ${extLink(route(g.lat, g.lon), '🧭 Route', 'btn sm')}
        <a class="btn sm" href="#wetter/${g.id.startsWith('osm-') ? encodeURIComponent('@' + g.lat.toFixed(4) + ',' + g.lon.toFixed(4) + ',' + g.name) : g.id}">🌤 Wetter</a>
      </div>
      <button class="btn sm" data-addlink="${esc(g.id)}" data-name="${esc(g.name)}">+ Eigenen Vereins-Link speichern</button>
    </div>`;
  }

  function initMap() {
    if (map) return;
    map = L.map('map', { zoomControl: false }).setView([48.95, 11.4], 7);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende',
    }).addTo(map);
    for (const g of GEWAESSER) {
      const m = L.circleMarker([g.lat, g.lon], {
        radius: 9, weight: 2, color: '#fff', fillColor: g.typ === 'See' ? '#1f78c8' : '#12a37f', fillOpacity: 0.95,
      }).addTo(map);
      m.bindPopup(() => popupHtml(g), { maxWidth: 300, autoPanPaddingTopLeft: [10, 10] });
      m.bindTooltip(g.name, { direction: 'top', offset: [0, -8] });
      markers[g.id] = { m, g };
    }
    osmLayer = L.layerGroup().addTo(map);
    const legende = L.control({ position: 'bottomleft' });
    legende.onAdd = () => { const d = L.DomUtil.create('div', 'legend'); d.innerHTML = '<i style="background:#1f78c8"></i>See <i style="background:#12a37f"></i>Fluss <i style="background:#e08a1e"></i>OSM <i style="background:#8e44ad"></i>Platz'; return d; };
    legende.addTo(map);

    $mapWrap.querySelector('#m-filter').addEventListener('change', e => {
      const v = e.target.value;
      for (const { m, g } of Object.values(markers)) {
        const zeigen = !v || g.typ === v || (v.startsWith('f:') && g.fische.includes(v.slice(2)));
        zeigen ? m.addTo(map) : m.remove();
      }
    });
    $mapWrap.querySelector('#m-locate').addEventListener('click', () => {
      if (!navigator.geolocation) return hint('Standort wird von diesem Gerät nicht unterstützt.');
      navigator.geolocation.getCurrentPosition(p => {
        const ll = [p.coords.latitude, p.coords.longitude];
        L.circleMarker(ll, { radius: 7, color: '#fff', weight: 3, fillColor: '#d33', fillOpacity: 1 }).addTo(map).bindTooltip('Du bist hier');
        map.setView(ll, 11);
      }, () => hint('Standort konnte nicht ermittelt werden.'), { enableHighAccuracy: true, timeout: 10000 });
    });
    $mapWrap.querySelector('#m-osm').addEventListener('click', ladeOsm);
    $mapWrap.querySelector('#m-platz').addEventListener('click', platzWaehlen);
    map.on('popupopen', e => {
      const b = e.popup.getElement().querySelector('[data-addlink]');
      if (b) b.addEventListener('click', () => linkSpeichern(b.dataset.addlink, b.dataset.name, e.popup));
    });
  }

  function hint(text, ms = 4000) {
    const h = $mapWrap.querySelector('#m-hint');
    h.textContent = text; h.hidden = false;
    clearTimeout(hint.t);
    if (ms) hint.t = setTimeout(() => { h.hidden = true; }, ms);
  }

  function linkSpeichern(id, name, popup) {
    const url = sichereUrl((prompt(`Link zum Angelverein oder Tageskarten-Shop für „${name}“:`, 'https://') || '').trim());
    if (!url) return;
    const titel = (prompt('Name für den Link (z. B. Vereinsname):', 'Mein Verein') || 'Verein').trim().slice(0, 60);
    const all = store.get('links', {});
    (all[id] = all[id] || []).push({ name: titel, url });
    store.set('links', all);
    const g = markers[id] ? markers[id].g : osmGewaesser[id];
    if (g) popup.setContent(popupHtml(g));
  }

  const osmGewaesser = {};
  async function ladeOsm() {
    if (map.getZoom() < 10) return hint('Bitte näher heranzoomen (mindestens Landkreis-Ebene), dann erneut tippen.');
    const b = map.getBounds();
    const bbox = [b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].map(x => x.toFixed(4)).join(',');
    const q = `[out:json][timeout:20];(way["natural"="water"]["name"](${bbox});relation["natural"="water"]["name"](${bbox});way["landuse"="reservoir"]["name"](${bbox}););out center 150;`;
    hint('Lade Gewässer aus OpenStreetMap …', 0);
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      osmLayer.clearLayers();
      let n = 0;
      for (const el of data.elements) {
        const c = el.center || el;
        if (!c.lat || !el.tags || !el.tags.name) continue;
        const id = 'osm-' + el.type + el.id;
        const g = osmGewaesser[id] = { id, name: el.tags.name, typ: el.tags.water === 'river' ? 'Fluss' : el.tags.water === 'pond' ? 'Weiher' : 'Gewässer', lat: c.lat, lon: c.lon, fische: [], info: 'Aus OpenStreetMap – ob und mit welcher Karte hier geangelt werden darf, beim Fischereiberechtigten erfragen.' };
        L.circleMarker([c.lat, c.lon], { radius: 6, weight: 2, color: '#fff', fillColor: '#e08a1e', fillOpacity: 0.95 })
          .bindPopup(() => popupHtml(g), { maxWidth: 300, autoPanPaddingTopLeft: [10, 10] }).bindTooltip(g.name).addTo(osmLayer);
        n++;
      }
      hint(n ? `${n} Gewässer aus OpenStreetMap geladen.` : 'Keine benannten Gewässer in diesem Ausschnitt gefunden.');
    } catch (e) {
      hint('Laden fehlgeschlagen – besteht eine Internetverbindung?');
    }
  }

  views.karte = (id) => `
    <section class="card mapcard"><div id="mapslot"></div></section>
    <section class="card">
      <div class="row wrap"><a class="btn sm" href="#plaetze">★ Meine Angelplätze (${plaetzeLaden().length})</a><a class="btn sm" href="#scheine">🎫 Meine Scheine</a></div>
      <h3>Tageskarten & Vereine</h3>
      <p class="small">Tippe auf ein Gewässer: Dort findest du Links zur Tageskarten-Suche, zum Angelverein, zum Fischereiverband und zur Route. Den Link deines Vereins kannst du direkt am Gewässer speichern.</p>
      <div class="row wrap">${PLATTFORMEN.map(p => extLink(p.url, p.name, 'btn sm')).join('')}</div>
      <p class="small muted">Kartendaten © OpenStreetMap-Mitwirkende. Gewässerangaben ohne Gewähr – Fischereirechte und Zugang immer vor Ort klären.</p>
    </section>
    <section class="card"><h3>Gewässerliste</h3>
      <ul class="list">${GEWAESSER.map(g => `<li><a href="#karte/${g.id}">${esc(g.name)}</a> <span><small class="muted">${esc(g.typ)} · ${esc(g.bezirk)}</small> <a class="wlink" href="#wetter/${g.id}" aria-label="Wetter ${esc(g.name)}">🌤</a></span></li>`).join('')}</ul>
    </section>`;
  views.karte.after = (id) => {
    document.getElementById('mapslot').appendChild($mapWrap);
    initMap();
    plaetzeAufKarte();
    if (platzWaehlen.ende && map.getContainer().classList.contains('waehlen')) platzWaehlen.ende();
    if (platzWahlStarten) { platzWahlStarten = false; platzWaehlen(); }
    setTimeout(() => {
      map.invalidateSize();
      const pm = id && id.startsWith('p:') ? platzMarker[id.slice(2)] : null;
      if (id && markers[id]) {
        map.setView([markers[id].g.lat, markers[id].g.lon], 11, { animate: false });
        map.panBy([0, -Math.round(map.getSize().y * 0.3)], { animate: false });
        markers[id].m.addTo(map).openPopup();
        window.scrollTo({ top: 0 });
      } else if (pm) {
        map.setView(pm.getLatLng(), 14, { animate: false });
        map.panBy([0, -Math.round(map.getSize().y * 0.3)], { animate: false });
        pm.openPopup();
        window.scrollTo({ top: 0 });
      }
    }, 60);
  };

  /* ---------- Beißindex ---------- */
  const ORT_STANDARD = { name: 'München', lat: 48.137, lon: 11.575 };
  const beissState = { tag: 0 };
  let wetterAnfrage = null;

  const ortAktuell = () => store.get('beissOrt', ORT_STANDARD);
  const wetterSchluessel = o => o.lat.toFixed(2) + ',' + o.lon.toFixed(2);

  /** Wetter für den Ort: aus dem Speicher (max. 1 h alt), sonst von Open-Meteo. Offline: letzter Stand. */
  function wetterLaden(ort, erzwingen = false) {
    const cache = store.get('wetter', null);
    const passend = cache && cache.key === wetterSchluessel(ort);
    if (passend && !erzwingen && Date.now() - cache.zeit < 3600000) return Promise.resolve({ w: cache.daten, zeit: cache.zeit });
    if (wetterAnfrage) return wetterAnfrage;
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + ort.lat.toFixed(3) + '&longitude=' + ort.lon.toFixed(3) +
      '&hourly=temperature_2m,surface_pressure,cloud_cover,wind_speed_10m,precipitation&daily=sunrise,sunset' +
      '&past_days=7&forecast_days=3&timezone=Europe%2FBerlin&wind_speed_unit=ms';
    wetterAnfrage = fetch(url)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(j => {
        const daten = BEISS.wetterAusOpenMeteo(j);
        store.set('wetter', { key: wetterSchluessel(ort), zeit: Date.now(), daten });
        return { w: daten, zeit: Date.now() };
      })
      .catch(e => { if (passend) return { w: cache.daten, zeit: cache.zeit, alt: true }; throw e; })
      .finally(() => { wetterAnfrage = null; });
    return wetterAnfrage;
  }

  /** Tag-Index (0 = heute) im Wetter finden – auch wenn der Speicherstand von gestern ist. */
  function tagNrFuer(w, versatz) {
    const d = heute(); d.setDate(d.getDate() + versatz);
    const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return w.tage.findIndex(t => t.datum === iso);
  }

  function alleIndizes(w, nr, ort = ortAktuell()) {
    const wasserGeschaetzt = BEISS.wasserSchaetzen(w, w.tage[nr].datum);
    const manuell = store.get('wasserManuell', null);
    const gemessen = manuell === null ? gemesseneWassertemp(ort) : null;
    const wasser = manuell ?? (gemessen ? gemessen.wert : wasserGeschaetzt);
    const tagDatum = new Date(w.tage[nr].datum + 'T12:00:00');
    const liste = FISCHE.map(f => ({ f, p: BEISSPROFIL[f.id], r: BEISS.tag(BEISSPROFIL[f.id], w, nr, wasser), geschont: L_.istGeschont(f, tagDatum) }))
      .sort((a, b) => (a.geschont - b.geschont) || (b.r.wert - a.r.wert));
    return { liste, wasser, wasserGeschaetzt, gemessen };
  }

  const uhr = h => String(h % 24).padStart(2, '0');
  const fenster = b => `${uhr(b.von)}–${uhr(b.bis)} Uhr`;

  function stundenGrafik(werte, beste) {
    const bars = werte.map((v, h) => {
      const hh = Math.max(2, v * 0.5);
      const cls = BEISS.stufe(v).cls;
      return `<rect class="hb ${cls}${h >= beste.von && h < beste.bis ? ' best' : ''}" x="${h * 10 + 1}" y="${52 - hh}" width="8" height="${hh}" rx="2"/>`;
    }).join('');
    const ticks = [0, 6, 12, 18].map(h => `<text x="${h * 10 + 5}" y="64" text-anchor="middle">${h}</text>`).join('');
    return `<svg class="hours" viewBox="0 0 240 66" role="img" aria-label="Beißindex im Tagesverlauf">${bars}${ticks}<text x="235" y="64" text-anchor="end">Uhr</text></svg>`;
  }

  views.beissindex = (param) => {
    if (param) { store.set('beissOrt', ortAusParam(param)); history.replaceState(null, '', '#beissindex'); }
    const ort = ortAktuell();
    const optionen = ortOptionen(ort.platz ? 'p:' + ort.platz : ort.id);
    return `
      <section class="card">
        <div class="row">
          <select id="b-ort" aria-label="Ort">
            <option value="">📍 ${esc(ort.id || ort.platz ? 'Ort wählen' : ort.name)}</option>
            <option value="__gps">📍 Mein Standort</option>${optionen}
          </select>
        </div>
        <div class="seg" role="tablist">${['Heute', 'Morgen', 'Übermorgen'].map((t, i) => `<a href="#beissindex" data-tag="${i}" class="${beissState.tag === i ? 'on' : ''}">${t}</a>`).join('')}</div>
        <div id="b-wetter" aria-live="polite"><p class="muted center">Wetter wird geladen …</p></div>
      </section>
      <div id="b-liste"></div>
      <p class="disclaimer">Der Beißindex beruht auf Faustregeln aus der Anglerpraxis (Wassertemperatur, Tageszeit, Luftdruck, Licht, Wind, Regen, Mond) – eine Orientierung, keine Garantie. Wetter: Open-Meteo.com</p>`;
  };
  views.beissindex.after = () => {
    const sel = document.getElementById('b-ort');
    sel.addEventListener('change', () => {
      const v = sel.value;
      if (v === '__gps') {
        if (!navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition(p => {
          store.set('beissOrt', { name: 'Mein Standort', lat: p.coords.latitude, lon: p.coords.longitude });
          render();
        }, () => { alert('Standort konnte nicht ermittelt werden.'); render(); }, { timeout: 10000 });
        return;
      }
      if (v) { store.set('beissOrt', ortAusParam(v)); render(); }
    });
    document.querySelectorAll('[data-tag]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); beissState.tag = +a.dataset.tag; render(); }));
    beissFuellen(ortAktuell());
  };

  async function beissFuellen(ort) {
    const $w = document.getElementById('b-wetter'), $l = document.getElementById('b-liste');
    let res;
    try { res = await wetterLaden(ort); } catch {
      if ($w) $w.innerHTML = '<p class="result no">Wetter konnte nicht geladen werden – besteht eine Internetverbindung?</p>';
      return;
    }
    if (!$w || !$w.isConnected) return;
    const w = res.w, nr = tagNrFuer(w, beissState.tag);
    if (nr < 0) { $w.innerHTML = '<p class="muted">Für diesen Tag liegen keine Daten vor.</p>'; return; }
    const { liste, wasser, wasserGeschaetzt, gemessen } = alleIndizes(w, nr, ort);
    const t = w.tage[nr];
    const i12 = w.zeit.findIndex(z => z.startsWith(t.datum)) + 12;
    const dp = w.druck[i12] - w.druck[i12 - 12];
    const mond = BEISS.mondphase(new Date(t.datum + 'T12:00:00'));
    const hm = x => uhr(Math.floor(x)) + ':' + String(Math.round((x % 1) * 60)).padStart(2, '0');
    const manuell = store.get('wasserManuell', null) !== null;
    $w.innerHTML = `
      <div class="wx">
        <div><span>Luft</span><b>${Math.round(w.temp[i12])} °C</b></div>
        <div><span>Wasser${manuell ? '' : gemessen ? ' (gemessen)' : ' (geschätzt)'}</span><b>${gemessen ? '' : '~'}${String(wasser).replace('.', ',')} °C</b></div>
        <div><span>Luftdruck</span><b>${Math.round(w.druck[i12])} hPa ${dp < -0.5 ? '↘' : dp > 0.5 ? '↗' : '→'}</b></div>
        <div><span>Wind</span><b>${Math.round(w.wind[i12])} m/s</b></div>
        <div><span>Bewölkung</span><b>${Math.round(w.wolken[i12])} %</b></div>
        <div><span>Mond</span><b>${mond.symbol} ${esc(mond.name)}</b></div>
      </div>
      <p class="small muted">${esc(ort.name)} · ☀️ ${hm(t.sonnenauf)}–${hm(t.sonnenunter)} Uhr${res.alt ? ' · ⚠︎ offline, letzter Stand' : ''} · <a href="#wetter/${ortAdresse(ort)}">🌤 Wetter & Wasser ›</a></p>
      ${gemessen ? `<p class="small muted">💧 Wassertemperatur gemessen an der Messstelle ${esc(gemessen.station)} (PEGELONLINE).</p>` : ''}
      <details class="wasser"><summary>Wassertemperatur selbst gemessen?</summary>
        <div class="row"><input type="number" id="b-wasser" min="0" max="35" step="0.5" inputmode="decimal" placeholder="z. B. ${wasserGeschaetzt}" value="${manuell ? wasser : ''}" aria-label="Wassertemperatur °C">
        <button class="btn" id="b-wasser-ok">Übernehmen</button>${manuell ? '<button class="btn" id="b-wasser-weg">Schätzen</button>' : ''}</div>
        <p class="small muted">${gemessen ? 'Dein eigener Messwert geht vor – z. B. wenn dein Platz weit von der Messstelle entfernt ist.' : 'Die Schätzung aus der Lufttemperatur ist grob – ein Thermometer im Wasser macht den Index deutlich genauer. An Donau und Main wird die gemessene Temperatur automatisch übernommen, wenn eine Messstelle in der Nähe ist.'}</p>
      </details>`;
    const ok = document.getElementById('b-wasser-ok');
    ok.addEventListener('click', () => { const v = parseFloat(document.getElementById('b-wasser').value); if (v >= 0 && v <= 35) { store.set('wasserManuell', v); render(); } });
    const weg = document.getElementById('b-wasser-weg');
    if (weg) weg.addEventListener('click', () => { store.set('wasserManuell', null); render(); });

    $l.innerHTML = liste.map(({ f, p, r, geschont }) => {
      const st = BEISS.stufe(r.wert);
      const gr = r.faktoren ? BEISS.gruende(p, r.faktoren, wasser) : [];
      return `<details class="bi${geschont ? ' geschont' : ''}">
        <summary>
          ${fischBild(f, 'sm')}
          <div class="bi-main">
            <div class="sz-head"><b>${esc(f.name)}</b>${geschont ? '<span class="badge rot">Schonzeit</span>' : `<span class="badge ${st.cls}">${st.text}</span>`}</div>
            <div class="meter"><i class="${st.cls}" style="width:${r.wert}%"></i><span>${r.wert}</span></div>
            <div class="small muted">Beste Zeit: ${fenster(r.beste)}</div>
          </div>
        </summary>
        ${stundenGrafik(r.stunden, r.beste)}
        <ul class="gruende">${gr.map(g => `<li>${esc(g)}</li>`).join('')}<li>Typisch aktiv: ${esc(BEISS.ZEITTEXT[p.zeit])}</li></ul>
        ${geschont ? '<p class="note">Diese Art ist am gewählten Tag geschont – nicht gezielt befischen, Beifang sofort schonend zurücksetzen.</p>' : ''}
        <a class="btn sm" href="#fische/${f.id}">Steckbrief & Angel-Set</a>
      </details>`;
    }).join('');
    fotosEinsetzen($l);
    // Gemessene Wassertemperatur nachladen und den Index damit neu berechnen
    if (!manuell) wasserDaten(ort).then(d => {
      const neu = d ? PEGEL.fuerBeissindex(d.werte) : null;
      if (neu !== null && (!gemessen || gemessen.wert !== neu) && $l.isConnected) render();
    }).catch(() => {});
  }

  /** Kurzvorschau für Startseite und Steckbrief (nur aus dem Speicher bzw. nach dem Laden). */
  async function beissVorschau(el, fischId) {
    if (!el) return;
    try {
      const { w } = await wetterLaden(ortAktuell());
      const nr = tagNrFuer(w, 0);
      if (nr < 0 || !el.isConnected) return;
      const { liste } = alleIndizes(w, nr);
      if (fischId) {
        const e = liste.find(x => x.f.id === fischId);
        const st = BEISS.stufe(e.r.wert);
        el.innerHTML = `<a class="bi-kurz" href="#beissindex"><span class="badge ${st.cls}">${e.r.wert} · ${st.text}</span> Beißindex heute in ${esc(ortAktuell().name)}, beste Zeit ${fenster(e.r.beste)} ›</a>`;
      } else {
        const top = liste.filter(x => !x.geschont).slice(0, 3);
        el.innerHTML = `<div class="top3">${top.map(({ f, r }) => { const st = BEISS.stufe(r.wert); return `<a href="#beissindex" class="t3">${fischBild(f, 'sm')}<b>${esc(f.name)}</b><span class="badge ${st.cls}">${r.wert}</span><small class="muted">${fenster(r.beste)}</small></a>`; }).join('')}</div>
          <p class="small muted">${esc(ortAktuell().name)} · <a href="#beissindex">alle Fische ansehen ›</a></p>`;
        fotosEinsetzen(el);
      }
    } catch { el.innerHTML = '<p class="small muted">Beißindex braucht einmalig eine Internetverbindung für die Wetterdaten.</p>'; }
  }

  /* ---------- Fangbuch ---------- */
  const gewaesserById = Object.fromEntries(GEWAESSER.map(g => [g.id, g]));
  const faengeLaden = () => store.get('faenge', []);
  const faengeSpeichern = l => store.set('faenge', l);
  let fangVorlage = null;   // Vorbelegung, z. B. aus dem Fangcheck
  let fangFilter = '';
  let fotoNeu = null;       // { blob } eines frisch gewählten Fotos oder 'loeschen'

  /* Fotos in IndexedDB (zu groß für localStorage) */
  const fotoDb = (() => {
    let db = null;
    const oeffnen = () => db || (db = new Promise((ok, fail) => {
      const r = indexedDB.open('angelbros', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('fotos');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => fail(r.error);
    }));
    const tx = (modus, fn) => oeffnen().then(d => new Promise((ok, fail) => {
      const t = d.transaction('fotos', modus), st = t.objectStore('fotos');
      const req = fn(st);
      t.oncomplete = () => ok(req && req.result);
      t.onerror = () => fail(t.error);
    }));
    return {
      get: id => tx('readonly', s => s.get(id)),
      put: (id, blob) => tx('readwrite', s => s.put(blob, id)),
      del: id => tx('readwrite', s => s.delete(id)),
    };
  })();

  /** Foto verkleinern (max. 1280 px, JPEG), damit der Speicher nicht vollläuft. */
  function fotoVerkleinern(datei) {
    return new Promise((ok, fail) => {
      const img = new Image();
      const url = URL.createObjectURL(datei);
      img.onload = () => {
        const s = Math.min(1, 1280 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => (b ? ok(b) : fail(new Error('Foto konnte nicht verarbeitet werden'))), 'image/jpeg', 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('Foto konnte nicht gelesen werden')); };
      img.src = url;
    });
  }

  function fotosAnzeigen(root = $view) {
    root.querySelectorAll('[data-fangfoto]').forEach(el => {
      fotoDb.get(el.dataset.fangfoto).then(b => {
        if (!b || !el.isConnected) return;
        const img = new Image();
        img.src = URL.createObjectURL(b);
        img.alt = 'Fangfoto';
        img.onload = () => URL.revokeObjectURL(img.src);
        el.innerHTML = ''; el.appendChild(img); el.classList.add('hat');
      }).catch(() => {});
    });
  }

  const jetztLokal = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
  const datumKurz = z => z.slice(8, 10) + '.' + z.slice(5, 7) + '.' + z.slice(0, 4) + ', ' + z.slice(11, 16) + ' Uhr';
  const gewichtText = g => (g >= 1000 ? (g / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' kg' : g + ' g');
  const fangName = f => FANGBUCH.artName(f, fischById);

  function fangKarte(f) {
    const fisch = fischById[f.art];
    const ort = ortText(f);
    return `<a class="fang" href="#fangbuch/${encodeURIComponent(f.id)}">
      <div class="fangfoto"${f.foto ? ` data-fangfoto="${esc(f.id)}"` : ''}>${fisch ? fischBild(fisch, 'sm') : '<span>🐟</span>'}</div>
      <div class="fang-main">
        <div class="sz-head"><b>${esc(fangName(f))}</b><span class="badge ${f.entnommen ? '' : 'gruen'}">${f.entnommen ? 'entnommen' : 'zurückgesetzt'}</span></div>
        <div class="sz-facts">${f.laenge ? `<span>📏 ${String(f.laenge).replace('.', ',')} cm</span>` : ''}${f.gewicht ? `<span>⚖️ ${gewichtText(f.gewicht)}</span>` : ''}</div>
        <div class="small muted">${esc(datumKurz(f.zeit))}${ort ? ' · ' + esc(ort) : ''}</div>
        ${f.wetter ? `<div class="small muted">${esc(wetterKurz(f.wetter))}</div>` : ''}
      </div>
    </a>`;
  }

  function fangbuchListe() {
    const alle = faengeLaden();
    const liste = fangFilter ? alle.filter(f => fangName(f) === fangFilter) : alle;
    const st = FANGBUCH.statistik(liste, fischById);
    const artenAlle = FANGBUCH.statistik(alle, fischById).arten;
    return `
      <a class="btn primary wide" href="#fangbuch/neu">＋ Fang eintragen</a>
      ${alle.length ? `
      <section class="card stats">
        <div><span>Fänge</span><b>${st.anzahl}</b></div>
        <div><span>Arten</span><b>${st.arten.length}</b></div>
        <div><span>Entnommen</span><b>${st.entnommen}</b></div>
        <div><span>Größter</span><b>${st.groesster ? String(st.groesster.laenge).replace('.', ',') + ' cm' : '–'}</b></div>
        ${st.groesster ? `<p class="small muted">Größter Fisch: ${esc(fangName(st.groesster))} am ${esc(datumKurz(st.groesster.zeit).slice(0, 10))}</p>` : ''}
      </section>
      <div class="chips filter">
        <a class="chip ${fangFilter ? '' : 'on'}" href="#fangbuch" data-filter="">Alle</a>
        ${artenAlle.map(([name, n]) => `<a class="chip ${fangFilter === name ? 'on' : ''}" href="#fangbuch" data-filter="${esc(name)}">${esc(name)} <small>${n}</small></a>`).join('')}
      </div>
      ${FANGBUCH.nachMonat(liste).map(g => `<h3 class="group">${esc(g.titel)} <small>(${g.faenge.length})</small></h3>${g.faenge.map(fangKarte).join('')}`).join('')}
      <section class="card">
        <h3>Auswertung & Sicherung</h3>
        <div class="row wrap">
          <a class="btn sm" href="#fangbuch/muster">📈 Was funktioniert bei mir?</a>
          <a class="btn sm" href="#fangbuch/auswertung">📋 Jahresauswertung (Fangliste)</a>
          <button class="btn sm" id="fb-csv">⬇︎ Als Tabelle (CSV)</button>
          <button class="btn sm" id="fb-backup">💾 Sicherung speichern</button>
          <label class="btn sm">📂 Sicherung laden<input type="file" id="fb-import" accept="application/json,.json" hidden></label>
        </div>
        <p class="small muted">Dein Fangbuch ist nur auf diesem Gerät gespeichert. Speichere ab und zu eine Sicherung, z. B. in deiner Cloud.</p>
      </section>` : `
      <section class="card center empty">
        <p style="font-size:3rem;margin:0">🎣</p>
        <h3>Noch keine Fänge</h3>
        <p class="muted">Trag deinen ersten Fang ein – mit Foto, Länge, Gewässer und Köder. Daraus entsteht deine Statistik und die Fangliste fürs Jahresende.</p>
        <label class="btn sm">📂 Sicherung laden<input type="file" id="fb-import" accept="application/json,.json" hidden></label>
      </section>`}`;
  }

  function fangDetail(f) {
    const fisch = fischById[f.art];
    const pl = f.platz && platzById(f.platz);
    const gname = FANGBUCH.gewaesserName(f, gewaesserById);
    return `
      ${f.foto ? `<div class="fangfoto big" data-fangfoto="${esc(f.id)}"></div>` : fisch ? `<section class="detail-hero">${fischBild(fisch, 'big')}</section>` : ''}
      <section class="card">
        <h2>${esc(fangName(f))}</h2>
        <p class="muted">${esc(datumKurz(f.zeit))}</p>
        <div class="facts">
          <div><span>Länge</span><b>${f.laenge ? String(f.laenge).replace('.', ',') + ' cm' : '–'}</b></div>
          <div><span>Gewicht</span><b>${f.gewicht ? gewichtText(f.gewicht) : '–'}</b></div>
          <div><span>Verbleib</span><b>${f.entnommen ? 'entnommen' : 'zurückgesetzt'}</b></div>
        </div>
        <dl class="dl" style="margin-top:12px">
          ${pl ? `<dt>Platz</dt><dd><a href="#plaetze/${encodeURIComponent(pl.id)}">★ ${esc(pl.name)}</a></dd>` : ''}
          ${gname && (!pl || gname !== pl.name) ? `<dt>Gewässer</dt><dd>${esc(gname)}</dd>` : ''}
          ${f.koeder ? `<dt>Köder</dt><dd>${esc(f.koeder)}</dd>` : ''}
          ${f.methode ? `<dt>Methode</dt><dd>${esc(f.methode)}</dd>` : ''}
          ${f.notiz ? `<dt>Notiz</dt><dd>${esc(f.notiz)}</dd>` : ''}
          ${f.lat ? `<dt>Ort</dt><dd>${extLink(route(f.lat, f.lon), '🧭 auf der Karte öffnen', 'small')}</dd>` : ''}
        </dl>
        <div id="fb-wetter">${fangWetterHtml(f)}</div>
        <div class="row">
          <a class="btn" href="#fangbuch/${encodeURIComponent(f.id)}/bearbeiten">✏️ Bearbeiten</a>
          ${fisch ? `<a class="btn" href="#fische/${fisch.id}">Steckbrief</a>` : ''}
          <button class="btn danger" id="fb-loeschen">Löschen</button>
        </div>
      </section>`;
  }

  function fangFormular(f) {
    const neu = !f;
    f = f || { zeit: jetztLokal(), art: '', entnommen: false, ...(fangVorlage || {}) };
    const sel = (a, b) => (a === b ? 'selected' : '');
    const plaetze = plaetzeLaden();
    const gwWert = f.platz && platzById(f.platz) ? 'p:' + f.platz : (f.gewaesser || '');
    return `
      <form id="fb-form" class="card form" novalidate>
        <h2>${neu ? 'Neuer Fang' : 'Fang bearbeiten'}</h2>
        <label class="foto-wahl">
          <div class="fangfoto big"${f.foto && !neu ? ` data-fangfoto="${esc(f.id)}"` : ''}><span>📷 Foto aufnehmen oder auswählen</span></div>
          <input type="file" id="fb-foto" accept="image/*" capture="environment" hidden>
        </label>
        ${f.foto && !neu ? '<button type="button" class="btn sm" id="fb-foto-weg">Foto entfernen</button>' : ''}
        <label>Fischart *
          <select id="fb-art" required>
            <option value="">– bitte wählen –</option>
            ${FISCHE.map(x => `<option value="${x.id}" ${sel(x.id, f.art)}>${esc(x.name)}</option>`).join('')}
            <option value="andere" ${sel('andere', f.art)}>Andere Art …</option>
          </select>
        </label>
        <label id="fb-arttext-wrap" ${f.art === 'andere' ? '' : 'hidden'}>Welche Art?
          <input id="fb-arttext" type="text" maxlength="60" value="${esc(f.artText || '')}" placeholder="z. B. Kaulbarsch">
        </label>
        <div class="two">
          <label>Länge (cm)<input id="fb-laenge" type="number" inputmode="decimal" min="1" max="400" step="0.5" value="${f.laenge ?? ''}"></label>
          <label>Gewicht (g)<input id="fb-gewicht" type="number" inputmode="numeric" min="1" step="1" value="${f.gewicht ?? ''}" placeholder="z. B. 1800"></label>
        </div>
        <div id="fb-check" aria-live="polite"></div>
        <label>Datum & Uhrzeit *<input id="fb-zeit" type="datetime-local" value="${esc(f.zeit)}" required></label>
        <label>Gewässer
          <select id="fb-gewaesser">
            <option value="">– anderes / keins –</option>
            ${plaetze.length ? `<optgroup label="Meine Plätze">${plaetze.map(p => `<option value="p:${esc(p.id)}" ${sel('p:' + p.id, gwWert)}>★ ${esc(p.name)}</option>`).join('')}</optgroup><optgroup label="Gewässer">` : ''}
            ${GEWAESSER.map(g => `<option value="${g.id}" ${sel(g.id, gwWert)}>${esc(g.name)}</option>`).join('')}
            ${plaetze.length ? '</optgroup>' : ''}
          </select>
        </label>
        <label id="fb-gtext-wrap" ${gwWert ? 'hidden' : ''}>Gewässername<input id="fb-gtext" type="text" maxlength="80" value="${esc(f.gewaesserText || '')}" placeholder="z. B. Vereinsweiher Moosach"></label>
        <div class="row"><button type="button" class="btn sm" id="fb-gps">📍 Standort übernehmen</button><span class="small muted" id="fb-gps-info">${f.lat ? 'Standort gespeichert' : ''}</span></div>
        <div class="two">
          <label>Köder<input id="fb-koeder" type="text" maxlength="60" value="${esc(f.koeder || '')}" placeholder="z. B. Gummifisch 10 cm" list="fb-koeder-liste"></label>
          <label>Methode
            <select id="fb-methode">
              ${['', 'Spinnfischen', 'Posenangeln', 'Grundangeln', 'Feederangeln', 'Fliegenfischen', 'Stippe', 'Schleppangeln', 'Hegene', 'Sonstiges'].map(m => `<option value="${m}" ${sel(m, f.methode || '')}>${m || '–'}</option>`).join('')}
            </select>
          </label>
        </div>
        <datalist id="fb-koeder-liste">${[...new Set(faengeLaden().map(x => x.koeder).filter(Boolean))].map(k => `<option value="${esc(k)}">`).join('')}</datalist>
        <fieldset class="verbleib">
          <legend>Verbleib</legend>
          <label><input type="radio" name="fb-verbleib" value="0" ${f.entnommen ? '' : 'checked'}> zurückgesetzt</label>
          <label><input type="radio" name="fb-verbleib" value="1" ${f.entnommen ? 'checked' : ''}> entnommen</label>
        </fieldset>
        <label>Notiz<textarea id="fb-notiz" rows="3" maxlength="1000" placeholder="Wetter, Wassertiefe, Biss-Situation …">${esc(f.notiz || '')}</textarea></label>
        <div id="fb-fehler" aria-live="assertive"></div>
        <div class="row">
          <a class="btn" href="${neu ? '#fangbuch' : '#fangbuch/' + encodeURIComponent(f.id)}">Abbrechen</a>
          <button class="btn primary" type="submit">${neu ? 'Fang speichern' : 'Änderungen speichern'}</button>
        </div>
      </form>`;
  }

  function fangAuswertung() {
    const alle = faengeLaden();
    const jahre = FANGBUCH.jahre(alle);
    const jahr = +(store.get('fbJahr', null) || jahre[0] || heute().getFullYear());
    const tab = FANGBUCH.jahresauswertung(alle, jahr, fischById, gewaesserById);
    return `
      <section class="card">
        <h2>Jahresauswertung ${jahr}</h2>
        ${jahre.length > 1 ? `<div class="seg">${jahre.map(j => `<a href="#fangbuch/auswertung" data-jahr="${j}" class="${j === jahr ? 'on' : ''}">${j}</a>`).join('')}</div>` : ''}
        <p class="small muted">Entnommene Fische nach Gewässer und Art – so wie es viele Erlaubnisscheine für die Fangliste am Jahresende verlangen. Zurückgesetzte Fische zählen nicht.</p>
        ${tab.length ? tab.map(g => `
          <h3 class="group">${esc(g.gewaesser)}</h3>
          <table class="tbl"><thead><tr><th>Art</th><th>Stück</th><th>Gewicht</th></tr></thead><tbody>
          ${g.arten.map(a => `<tr><td>${esc(a.art)}</td><td>${a.stueck}</td><td>${a.gewicht ? gewichtText(a.gewicht) : '–'}${a.ohneGewicht && a.gewicht ? ` <small class="muted">(${a.ohneGewicht}× ohne)</small>` : ''}</td></tr>`).join('')}
          </tbody></table>`).join('') : '<p class="muted">In diesem Jahr wurden keine Fische entnommen.</p>'}
        <div class="row"><button class="btn sm" id="fb-drucken">🖨 Drucken / als PDF</button></div>
      </section>`;
  }

  views.fangbuch = (param) => {
    if (!param) return fangbuchListe();
    if (param === 'neu' || param.startsWith('neu/')) {
      const v = param.slice(4);
      if (v.startsWith('p:') && platzById(v.slice(2))) fangVorlage = { ...(fangVorlage || {}), platz: v.slice(2) };
      return fangFormular(null);
    }
    if (param === 'auswertung') return fangAuswertung();
    if (param === 'muster') return fangMuster();
    const [id, aktion] = param.split('/');
    const f = faengeLaden().find(x => x.id === id);
    if (!f) return '<p class="muted center">Dieser Fang existiert nicht mehr.</p><p class="center"><a class="btn" href="#fangbuch">Zum Fangbuch</a></p>';
    return aktion === 'bearbeiten' ? fangFormular(f) : fangDetail(f);
  };

  function herunterladen(name, inhalt, typ) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([inhalt], { type: typ }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const blobZuDataUrl = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
  const dataUrlZuBlob = u => fetch(u).then(r => r.blob());

  views.fangbuch.after = (param) => {
    fotosAnzeigen();
    const datum = new Date().toISOString().slice(0, 10);
    document.querySelectorAll('[data-filter]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); fangFilter = a.dataset.filter; render(); }));
    document.querySelectorAll('[data-jahr]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); store.set('fbJahr', +a.dataset.jahr); render(); }));
    const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };
    on('fb-drucken', 'click', () => window.print());
    on('fb-csv', 'click', () => herunterladen(`fangbuch-${datum}.csv`, FANGBUCH.csv(faengeLaden(), fischById, gewaesserById), 'text/csv;charset=utf-8'));
    on('fb-backup', 'click', sicherungSpeichern);
    on('fb-import', 'change', e => { if (e.target.files[0]) sicherungLaden(e.target.files[0]); });

    const [id] = (param || '').split('/');
    if (!param) fangWetterNachholen();
    const angezeigt = param && !param.includes('/') && faengeLaden().find(f => f.id === id);
    if (angezeigt && !angezeigt.wetter) fangWetterHolen(angezeigt).then(neu => { const el = document.getElementById('fb-wetter'); if (neu && el) el.innerHTML = fangWetterHtml(faengeLaden().find(f => f.id === id)); else if (el && !neu) el.innerHTML = fangWetterHtml(angezeigt, true); });
    on('fb-loeschen', 'click', () => {
      if (!confirm('Diesen Fang wirklich löschen?')) return;
      faengeSpeichern(faengeLaden().filter(f => f.id !== id));
      fotoDb.del(id).catch(() => {});
      location.hash = 'fangbuch';
    });

    const form = document.getElementById('fb-form');
    if (!form) return;
    fotoNeu = null;
    const bisher = faengeLaden().find(f => f.id === id) || null;
    let lat = bisher ? bisher.lat : (fangVorlage && fangVorlage.lat) || null, lon = bisher ? bisher.lon : (fangVorlage && fangVorlage.lon) || null;
    fangVorlage = null;
    const $ = i => document.getElementById(i);
    const zahl = v => (v === '' ? null : parseFloat(String(v).replace(',', '.')));
    const lesen = () => {
      const gv = $('fb-gewaesser').value;
      const pl = gv.startsWith('p:') ? platzById(gv.slice(2)) : null;
      return {
        art: $('fb-art').value, artText: $('fb-arttext').value.trim(), laenge: zahl($('fb-laenge').value), gewicht: zahl($('fb-gewicht').value),
        zeit: $('fb-zeit').value,
        gewaesser: pl ? (pl.gewaesserId || '') : gv,
        gewaesserText: pl ? (pl.gewaesserId ? '' : (pl.gewaesserText || pl.name)) : gv ? '' : $('fb-gtext').value.trim(),
        platz: pl ? pl.id : '',
        koeder: $('fb-koeder').value.trim(), methode: $('fb-methode').value, entnommen: form.querySelector('[name=fb-verbleib]:checked').value === '1',
        notiz: $('fb-notiz').value.trim(), lat, lon,
      };
    };
    const check = () => {
      const fang = { ...lesen(), id: bisher ? bisher.id : '' };
      const r = FANGBUCH.pruefen(fang, fischById, L_.istGeschont);
      const k = koordinaten(fang) || { lat: 48.9, lon: 11.4 };
      const sc = r.fehler.length ? { warnungen: [], infos: [] } : SCHEINE.pruefeFang(fang, scheineLaden(), { faenge: faengeLaden(), lat: k.lat, lon: k.lon, fischName: x => (fischById[x] ? fischById[x].name : x) });
      r.warnungen.push(...sc.warnungen);
      $('fb-check').innerHTML = r.warnungen.map(w => `<div class="result no small">⚠︎ ${esc(w)}</div>`).join('') +
        sc.infos.map(t => `<p class="small muted">ℹ️ ${esc(t)} <a href="#scheine">Scheine ›</a></p>`).join('');
      return r;
    };
    ['fb-art', 'fb-laenge', 'fb-zeit', 'fb-gtext'].forEach(i => $(i).addEventListener('input', check));
    $('fb-gewaesser').addEventListener('change', check);
    form.querySelectorAll('[name=fb-verbleib]').forEach(r => r.addEventListener('change', check));
    $('fb-art').addEventListener('change', () => { $('fb-arttext-wrap').hidden = $('fb-art').value !== 'andere'; });
    $('fb-gewaesser').addEventListener('change', () => { $('fb-gtext-wrap').hidden = !!$('fb-gewaesser').value; });
    $('fb-gps').addEventListener('click', () => {
      if (!navigator.geolocation) return;
      $('fb-gps-info').textContent = 'Suche Standort …';
      navigator.geolocation.getCurrentPosition(p => {
        lat = p.coords.latitude; lon = p.coords.longitude;
        // Nächstes bekanntes Gewässer (bis ca. 5 km) vorschlagen
        const km = g => Math.hypot((g.lat - lat) * 111, (g.lon - lon) * 111 * Math.cos(lat * Math.PI / 180));
        const nah = GEWAESSER.map(g => ({ g, d: km(g) })).sort((a, b) => a.d - b.d)[0];
        if (nah && nah.d < 5 && !$('fb-gewaesser').value && !$('fb-gtext').value) { $('fb-gewaesser').value = nah.g.id; $('fb-gtext-wrap').hidden = true; }
        $('fb-gps-info').textContent = 'Standort gespeichert' + (nah && nah.d < 5 ? ` (nahe ${nah.g.name})` : '');
      }, () => { $('fb-gps-info').textContent = 'Standort nicht verfügbar'; }, { enableHighAccuracy: true, timeout: 10000 });
    });
    $('fb-foto').addEventListener('change', async e => {
      const d = e.target.files[0];
      if (!d) return;
      try {
        const blob = await fotoVerkleinern(d);
        fotoNeu = { blob };
        const box = form.querySelector('.fangfoto');
        const img = new Image(); img.src = URL.createObjectURL(blob);
        box.innerHTML = ''; box.appendChild(img); box.classList.add('hat');
      } catch (err) { alert(err.message); }
    });
    on('fb-foto-weg', 'click', e => {
      fotoNeu = 'loeschen';
      const box = form.querySelector('.fangfoto');
      box.classList.remove('hat'); box.innerHTML = '<span>📷 Foto aufnehmen oder auswählen</span>';
      e.target.remove();
    });
    check();
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const daten = lesen();
      const r = check();
      if (r.fehler.length) { $('fb-fehler').innerHTML = r.fehler.map(x => `<div class="result no">${esc(x)}</div>`).join(''); return; }
      if (r.warnungen.length && !confirm(r.warnungen.join('\n') + '\n\nTrotzdem speichern?')) return;
      const fid = bisher ? bisher.id : FANGBUCH.neueId();
      let foto = bisher ? !!bisher.foto : false;
      try {
        if (fotoNeu && fotoNeu.blob) { await fotoDb.put(fid, fotoNeu.blob); foto = true; }
        if (fotoNeu === 'loeschen') { await fotoDb.del(fid); foto = false; }
      } catch { alert('Das Foto konnte nicht gespeichert werden – der Fang wird ohne Foto gespeichert.'); }
      const eintrag = { ...daten, id: fid, foto };
      const k = koordinaten(eintrag);
      if (bisher && bisher.wetter && k && bisher.wetterFuer === wetterKey(eintrag, k)) { eintrag.wetter = bisher.wetter; eintrag.wetterFuer = bisher.wetterFuer; }
      const liste = faengeLaden().filter(f => f.id !== fid);
      liste.push(eintrag);
      faengeSpeichern(liste);
      location.hash = 'fangbuch/' + encodeURIComponent(fid);
    });
  };

  /* ---------- Fangbuch: Ort, Wetter zum Fang, Auswertung, Sicherung ---------- */
  function ortText(f) {
    const p = f.platz && platzById(f.platz);
    const g = FANGBUCH.gewaesserName(f, gewaesserById);
    return p ? '★ ' + p.name + (g && g !== p.name ? ' (' + g + ')' : '') : g;
  }
  const trendWort = t => (t === null || t === undefined ? '' : t <= -1 ? 'fallend' : t >= 1 ? 'steigend' : 'gleichbleibend');
  const trendPfeil = t => (t === null || t === undefined ? '' : t <= -1 ? '↘' : t >= 1 ? '↗' : '→');
  const zahlDe = x => String(x).replace('.', ',');
  function wetterKurz(w) {
    const teile = [];
    if (w.temp !== null && w.temp !== undefined) teile.push(WETTER.code(w.code).icon + ' ' + Math.round(w.temp) + '°');
    if (w.druck) teile.push(w.druck + ' hPa ' + trendPfeil(w.druckTrend));
    if (w.wind !== null && w.wind !== undefined) teile.push('💨 ' + Math.round(w.wind * 3.6) + ' km/h');
    if (w.wasser !== null && w.wasser !== undefined) teile.push('💧 ' + zahlDe(w.wasser) + '°');
    return teile.join(' · ');
  }
  const wetterKey = (f, k) => f.zeit.slice(0, 13) + '|' + k.lat.toFixed(2) + ',' + k.lon.toFixed(2);

  function fangWetterHtml(f, fehlgeschlagen = false) {
    const w = f && f.wetter;
    if (!w) {
      if (!f || !koordinaten(f)) return '<p class="small muted">🌤 Wetter zum Fang: Wähle ein Gewässer oder einen Angelplatz (oder übernimm den Standort), dann wird es automatisch ergänzt.</p>';
      if (new Date(f.zeit) - Date.now() > 3600000) return '';
      return fehlgeschlagen ? '<p class="small muted">🌤 Wetter zum Fang konnte noch nicht geladen werden – es wird beim nächsten Öffnen mit Internet ergänzt.</p>'
        : '<p class="small muted">🌤 Wetter zum Fang wird ermittelt …</p>';
    }
    const c = WETTER.code(w.code);
    const mond = BEISS.mondphase(new Date(f.zeit));
    const dv = x => (x === null || x === undefined ? '–' : x);
    return `<h3 class="sub">Wetter beim Fang</h3>
      <div class="wx">
        <div><span>Wetter</span><b>${c.icon} ${w.temp === null ? '–' : Math.round(w.temp) + ' °C'}</b><small>${esc(c.text)}</small></div>
        <div><span>Luftdruck</span><b>${dv(w.druck)} hPa ${trendPfeil(w.druckTrend)}</b><small>${trendWort(w.druckTrend)}</small></div>
        <div><span>Wind</span><b>${w.wind === null ? '–' : Math.round(w.wind * 3.6) + ' km/h'}</b><small>${w.richtung === null || w.richtung === undefined ? '' : 'aus ' + WETTER.richtung(w.richtung)}</small></div>
        <div><span>Bewölkung</span><b>${dv(w.wolken)} %</b></div>
        <div><span>Regen (3 h)</span><b>${zahlDe(w.regen || 0)} mm</b></div>
        <div><span>Mond</span><b>${mond.symbol} ${Math.round(mond.beleuchtung * 100)} %</b><small>${esc(mond.name)}</small></div>
        ${w.wasser !== null && w.wasser !== undefined ? `<div><span>Wasser</span><b>${zahlDe(w.wasser)} °C</b><small>gemessen</small></div>` : ''}
        ${w.pegel !== null && w.pegel !== undefined ? `<div><span>Pegel</span><b>${w.pegel} cm</b></div>` : ''}
      </div>
      <p class="small muted">Wetterdaten zur Fangzeit: Open-Meteo.com</p>`;
  }

  const fangWetterVersucht = new Set();
  /** Wetter zur Fangzeit holen und am Fang speichern. true, wenn neu gespeichert. */
  async function fangWetterHolen(f) {
    const k = koordinaten(f);
    if (!k || !f.zeit) return false;
    const key = wetterKey(f, k);
    if (f.wetter && f.wetterFuer === key) return false;
    if (new Date(f.zeit) - Date.now() > 3600000) return false; // liegt in der Zukunft
    if (fangWetterVersucht.has(f.id + key)) return false;
    fangWetterVersucht.add(f.id + key);
    try {
      const j = await fetch(FANGBUCH.wetterUrl(k.lat, k.lon, f.zeit)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
      const w = FANGBUCH.wetterSchnappschuss(j, f.zeit);
      if (!w) return false;
      // Wasserwerte gibt es nur aktuell – deshalb nur für frische Fänge (bis 6 h)
      if (Math.abs(Date.now() - new Date(f.zeit)) < 6 * 3600000) {
        const d = await wasserDaten({ lat: k.lat, lon: k.lon, gewaesser: f.gewaesser }).catch(() => null);
        if (d && d.station.passend && d.werte.temp) w.wasser = d.werte.temp.wert;
        if (d && d.station.passend && d.werte.stand) w.pegel = d.werte.stand.wert;
      }
      const liste = faengeLaden();
      const e = liste.find(x => x.id === f.id);
      if (!e || e.zeit !== f.zeit) return false;
      e.wetter = w; e.wetterFuer = key;
      faengeSpeichern(liste);
      return true;
    } catch { return false; }
  }

  /** Fehlendes Wetter für ältere Fänge nachtragen (nacheinander, höchstens 5 je Aufruf). */
  async function fangWetterNachholen() {
    const offen = FANGBUCH.sortieren(faengeLaden()).filter(f => !f.wetter && koordinaten(f)).slice(0, 5);
    let neu = false;
    for (const f of offen) neu = (await fangWetterHolen(f)) || neu;
    const h = location.hash;
    if (neu && (h === '' || h === '#fangbuch' || h === '#fangbuch/muster')) render();
  }

  function fangMuster() {
    const alle = faengeLaden();
    const liste = fangFilter ? alle.filter(f => fangName(f) === fangFilter) : alle;
    const m = FANGBUCH.muster(liste, BEISS.mondphase);
    const arten = FANGBUCH.statistik(alle, fischById).arten;
    return `
      <section class="card">
        <h2>Was funktioniert bei mir?</h2>
        <div class="chips filter">
          <a class="chip ${fangFilter ? '' : 'on'}" href="#fangbuch/muster" data-filter="">Alle</a>
          ${arten.map(([name, n]) => `<a class="chip ${fangFilter === name ? 'on' : ''}" href="#fangbuch/muster" data-filter="${esc(name)}">${esc(name)} <small>${n}</small></a>`).join('')}
        </div>
        <p class="small muted">${m.anzahl} ${m.anzahl === 1 ? 'Fang' : 'Fänge'}${fangFilter ? ' (' + esc(fangFilter) + ')' : ''}, davon ${m.mitWetter} mit Wetterdaten.
        ${m.anzahl < 10 ? ' Richtig aussagekräftig wird das ab etwa 10 Fängen – trag fleißig ein!' : ''}</p>
      </section>
      ${m.gruppen.map(g => {
        const max = Math.max(...g.eintraege.map(e => e.n));
        const eindeutig = g.eintraege.length > 1 && g.eintraege.filter(e => e.n === max).length === 1;
        return `<section class="card"><h3>${esc(g.titel)} <small>(${g.basis})</small></h3>
          ${g.eintraege.map(e => `<div class="bar${eindeutig && e.n === max ? ' top' : ''}"><span>${esc(e.label)}</span><i><b style="width:${Math.round((e.n / max) * 100)}%"></b></i><em>${e.n}</em></div>`).join('')}
        </section>`;
      }).join('') || '<p class="muted center">Noch keine Fänge.</p>'}
      <p class="disclaimer">Gezählt werden deine Fänge je Merkmal (Wetter zur Fangzeit von Open-Meteo, Mond berechnet). Wer öfter bei einem Wetter angelt, fängt dort auch mehr – also eher als Anregung verstehen.</p>`;
  }

  async function sicherungSpeichern() {
    const datum = new Date().toISOString().slice(0, 10);
    const faenge = faengeLaden(), scheine = scheineLaden(), fotos = {}, scheinFotos = {};
    for (const f of faenge.filter(x => x.foto)) { const b = await fotoDb.get(f.id).catch(() => null); if (b) fotos[f.id] = await blobZuDataUrl(b); }
    for (const s of scheine.filter(x => x.foto)) { const b = await fotoDb.get(scheinFotoId(s.id)).catch(() => null); if (b) scheinFotos[s.id] = await blobZuDataUrl(b); }
    herunterladen(`angelbros-sicherung-${datum}.json`, JSON.stringify({ app: "Angel Bro's", version: 2, erstellt: new Date().toISOString(), faenge, fotos, plaetze: plaetzeLaden(), scheine, scheinFotos }), 'application/json');
  }

  async function sicherungLaden(datei) {
    try {
      const daten = JSON.parse(await datei.text());
      const istBild = u => typeof u === 'string' && u.startsWith('data:image/');
      const teile = [];
      let erkannt = false;
      if (Array.isArray(daten) || (daten && Array.isArray(daten.faenge))) {
        erkannt = true;
        const r = FANGBUCH.importieren(faengeLaden(), daten);
        const fotos = (daten && daten.fotos) || {};
        for (const f of r.faenge) if (!f.foto && istBild(fotos[f.id])) { await fotoDb.put(f.id, await dataUrlZuBlob(fotos[f.id])); f.foto = true; }
        faengeSpeichern(r.faenge);
        if (r.neu) teile.push(r.neu + ' Fänge');
      }
      if (daten && Array.isArray(daten.plaetze)) {
        erkannt = true;
        const r = SCHEINE.zusammenfuehren(plaetzeLaden(), daten.plaetze.filter(p => p && typeof p.lat === 'number' && typeof p.lon === 'number'));
        plaetzeSpeichern(r.liste.map(({ foto, ...p }) => p));
        if (r.neu) teile.push(r.neu + ' Angelplätze');
      }
      if (daten && Array.isArray(daten.scheine)) {
        erkannt = true;
        const r = SCHEINE.zusammenfuehren(scheineLaden(), daten.scheine);
        const fotos = daten.scheinFotos || {};
        for (const s of r.liste) if (!s.foto && istBild(fotos[s.id])) { await fotoDb.put(scheinFotoId(s.id), await dataUrlZuBlob(fotos[s.id])); s.foto = true; }
        scheineSpeichern(r.liste);
        if (r.neu) teile.push(r.neu + ' Scheine');
      }
      if (!erkannt) throw new Error("keine Daten von Angel Bro's gefunden");
      alert(teile.length ? 'Wiederhergestellt: ' + teile.join(', ') + '.' : 'Alles aus der Sicherung ist schon vorhanden.');
      render();
    } catch (err) { alert('Die Datei konnte nicht gelesen werden: ' + err.message); }
  }


  /* ---------- Wetter am Gewässer ---------- */
  let wetterDetailAnfrage = null;

  /** Ort aus der Adresse: Gewässer-ID, "@lat,lon,Name" (z. B. OSM-Gewässer) oder der zuletzt gewählte Ort. */
  function ortAusParam(param) {
    if (param && gewaesserById[param]) { const g = gewaesserById[param]; return { id: g.id, name: g.name, lat: g.lat, lon: g.lon }; }
    if (param && param.startsWith('p:')) {
      const p = platzById(param.slice(2));
      if (p) return { platz: p.id, gewaesser: p.gewaesserId || '', name: p.name, lat: p.lat, lon: p.lon };
    }
    if (param && param.startsWith('@')) {
      const [lat, lon, ...name] = param.slice(1).split(',');
      if (+lat && +lon) return { name: name.join(',') || 'Gewässer', lat: +lat, lon: +lon };
    }
    return ortAktuell();
  }

  function wetterDetailLaden(ort) {
    const key = wetterSchluessel(ort);
    const cache = store.get('wetterDetail', null);
    const passend = cache && cache.key === key;
    if (passend && Date.now() - cache.zeit < 20 * 60000) return Promise.resolve({ j: cache.daten, zeit: cache.zeit });
    if (wetterDetailAnfrage && wetterDetailAnfrage.key === key) return wetterDetailAnfrage.p;
    const p = fetch(WETTER.url(ort.lat, ort.lon))
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(j => { store.set('wetterDetail', { key, zeit: Date.now(), daten: j }); return { j, zeit: Date.now() }; })
      .catch(e => { if (passend) return { j: cache.daten, zeit: cache.zeit, alt: true }; throw e; })
      .finally(() => { wetterDetailAnfrage = null; });
    wetterDetailAnfrage = { key, p };
    return p;
  }

  function druckKurve(h, i) {
    const von = Math.max(0, i - 24), bis = Math.min(h.time.length - 1, i + 24);
    const werte = h.surface_pressure.slice(von, bis + 1);
    if (werte.length < 4 || werte.some(v => v === null)) return '';
    const min = Math.min(...werte) - 1, max = Math.max(...werte) + 1;
    const x = k => (k / (werte.length - 1)) * 300, y = v => 70 - ((v - min) / (max - min)) * 60;
    const punkte = werte.map((v, k) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const jetzt = x(i - von);
    return `<svg class="druck" viewBox="0 0 300 90" role="img" aria-label="Luftdruck der letzten und nächsten 24 Stunden">
      <rect x="${jetzt}" y="0" width="${300 - jetzt}" height="74" class="zukunft"/>
      <polyline points="${punkte}" fill="none" class="linie"/>
      <line x1="${jetzt}" x2="${jetzt}" y1="0" y2="74" class="jetzt"/>
      <text x="2" y="86">−24 h</text><text x="${jetzt}" y="86" text-anchor="middle">jetzt</text><text x="298" y="86" text-anchor="end">+24 h</text>
      <text x="298" y="10" text-anchor="end">${Math.round(max - 1)} hPa</text><text x="298" y="68" text-anchor="end">${Math.round(min + 1)} hPa</text>
    </svg>`;
  }

  views.wetter = (param) => {
    const ort = ortAusParam(param);
    return `
      <section class="card">
        <select id="w-ort" aria-label="Gewässer wählen">
          <option value="">📍 ${esc(ort.name)}</option>
          <option value="__gps">📍 Mein Standort</option>
          ${ortOptionen('')}
        </select>
        <div id="w-inhalt" aria-live="polite"><p class="muted center">Wetter wird geladen …</p></div>
      </section>
      <section class="card" id="w-wasser"><h3>💧 Wasser</h3><p class="small muted">Pegel und Wassertemperatur werden gesucht …</p></section>
      <div id="w-rest"></div>
      <p class="disclaimer">Wetterdaten: Open-Meteo.com · Angaben ohne Gewähr – bei Unwetterwarnungen gilt der Deutsche Wetterdienst.</p>`;
  };
  views.wetter.after = (param) => {
    const ort = ortAusParam(param);
    const sel = document.getElementById('w-ort');
    sel.addEventListener('change', () => {
      if (sel.value === '__gps') {
        if (!navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition(p => {
          const o = { name: 'Mein Standort', lat: p.coords.latitude, lon: p.coords.longitude };
          store.set('beissOrt', o);
          location.hash = 'wetter/' + encodeURIComponent('@' + o.lat.toFixed(4) + ',' + o.lon.toFixed(4) + ',Mein Standort');
        }, () => alert('Standort konnte nicht ermittelt werden.'), { timeout: 10000 });
      } else if (sel.value) location.hash = 'wetter/' + sel.value;
    });
    wetterFuellen(ort);
    wasserFuellen(ort);
  };

  async function wetterFuellen(ort) {
    const $i = document.getElementById('w-inhalt'), $r = document.getElementById('w-rest');
    let res;
    try { res = await wetterDetailLaden(ort); } catch {
      if ($i) $i.innerHTML = '<p class="result no">Wetter konnte nicht geladen werden – besteht eine Internetverbindung?</p>';
      return;
    }
    if (!$i || !$i.isConnected) return;
    const j = res.j, c = j.current, h = j.hourly, d = j.daily;
    const jetztIso = c.time || new Date().toISOString();
    const i = WETTER.stundenIndex(h.time, jetztIso);
    const cc = WETTER.code(c.weather_code, c.is_day === 0);
    const tend = WETTER.drucktendenz(h.surface_pressure, i);
    const bf = WETTER.beaufort(c.wind_speed_10m);
    const tagIdx = Math.max(0, d.time.indexOf(jetztIso.slice(0, 10)));
    const mond = BEISS.mondphase(new Date());
    const hinw = WETTER.hinweise(j, i);
    const kmh = ms => Math.round(ms * 3.6);
    const stand = new Date(res.zeit).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

    $i.innerHTML = `
      <div class="wnow">
        <div class="wicon">${cc.icon}</div>
        <div><div class="wtemp">${Math.round(c.temperature_2m)}°</div><div>${esc(cc.text)}</div>
          <div class="small muted">gefühlt ${Math.round(c.apparent_temperature)}° · heute ${Math.round(d.temperature_2m_min[tagIdx])}° / ${Math.round(d.temperature_2m_max[tagIdx])}°</div></div>
      </div>
      <div class="wx">
        <div><span>Wind</span><b>${kmh(c.wind_speed_10m)} km/h ${WETTER.richtung(c.wind_direction_10m)}</b><small>${bf.bft} Bft · ${esc(bf.text)}</small></div>
        <div><span>Böen</span><b>${kmh(c.wind_gusts_10m)} km/h</b></div>
        <div><span>Luftdruck</span><b>${Math.round(c.surface_pressure)} hPa ${tend.pfeil}</b><small>${tend.text}</small></div>
        <div><span>Luftfeuchte</span><b>${Math.round(c.relative_humidity_2m)} %</b></div>
        <div><span>Bewölkung</span><b>${Math.round(c.cloud_cover)} %</b></div>
        <div><span>Regen heute</span><b>${(d.precipitation_sum[tagIdx] || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 })} mm</b><small>${d.precipitation_probability_max[tagIdx] ?? 0} % Wahrsch.</small></div>
        <div><span>Sonne</span><b>${d.sunrise[tagIdx].slice(11, 16)} – ${d.sunset[tagIdx].slice(11, 16)}</b></div>
        <div><span>Mond</span><b>${mond.symbol} ${Math.round(mond.beleuchtung * 100)} %</b><small>${esc(mond.name)}</small></div>
        <div><span>Stand</span><b>${stand} Uhr</b><small>${res.alt ? '⚠︎ offline' : 'aktuell'}</small></div>
      </div>
      <div class="row wrap">
        <a class="btn sm primary" href="#beissindex" id="w-beiss">🎣 Beißindex hier</a>
        ${ort.id ? `<a class="btn sm" href="#karte/${ort.id}">🗺 Auf der Karte</a>` : ort.platz ? `<a class="btn sm" href="#karte/p:${encodeURIComponent(ort.platz)}">🗺 Auf der Karte</a>` : ''}
        ${extLink(route(ort.lat, ort.lon), '🧭 Route', 'btn sm')}
      </div>`;
    document.getElementById('w-beiss').addEventListener('click', () => store.set('beissOrt', ort));

    const stunden = [];
    for (let k = i; k < Math.min(i + 24, h.time.length); k++) {
      const s = WETTER.code(h.weather_code[k], h.is_day[k] === 0);
      stunden.push(`<div class="hcell${k === i ? ' now' : ''}">
        <span class="small">${k === i ? 'Jetzt' : h.time[k].slice(11, 13) + ' Uhr'}</span>
        <span class="hicon" title="${esc(s.text)}">${s.icon}</span>
        <b>${Math.round(h.temperature_2m[k])}°</b>
        <span class="small rain">${h.precipitation_probability[k] ? '💧' + h.precipitation_probability[k] + '%' : '&nbsp;'}</span>
        <span class="small muted">${kmh(h.wind_speed_10m[k])} ${WETTER.richtung(h.wind_direction_10m[k])}</span>
      </div>`);
    }
    const tmin = Math.min(...d.temperature_2m_min), tmax = Math.max(...d.temperature_2m_max), spanne = Math.max(1, tmax - tmin);
    const tage = d.time.map((t, k) => {
      if (t < jetztIso.slice(0, 10)) return '';
      const s = WETTER.code(d.weather_code[k]);
      const l = ((d.temperature_2m_min[k] - tmin) / spanne) * 100, r = ((d.temperature_2m_max[k] - tmin) / spanne) * 100;
      return `<div class="drow">
        <b class="dname">${esc(WETTER.tagName(t, jetztIso))}</b>
        <span class="dicon" title="${esc(s.text)}">${s.icon}</span>
        <span class="small rain">${d.precipitation_probability_max[k] ? '💧' + d.precipitation_probability_max[k] + '%' : ''}</span>
        <span class="tmin">${Math.round(d.temperature_2m_min[k])}°</span>
        <span class="tbar"><i style="left:${l}%;width:${Math.max(4, r - l)}%"></i></span>
        <span class="tmax">${Math.round(d.temperature_2m_max[k])}°</span>
        <span class="small muted dwind">💨 ${kmh(d.wind_speed_10m_max[k])}${d.wind_gusts_10m_max[k] >= 12 ? ` <b class="boe">(${kmh(d.wind_gusts_10m_max[k])})</b>` : ''}</span>
      </div>`;
    }).join('');

    $r.innerHTML = `
      ${hinw.length ? `<section class="card hinweise">${hinw.map(x => `<div class="hw ${x.stufe}">${x.stufe === 'rot' ? '⚠️' : x.stufe === 'blau' ? '❄️' : 'ℹ️'} ${esc(x.text)}</div>`).join('')}</section>` : ''}
      <section class="card"><h3>Nächste 24 Stunden</h3><div class="hscroll">${stunden.join('')}</div></section>
      <section class="card"><h3>7 Tage</h3>${tage}<p class="small muted">💨 Wind max. in km/h, in Klammern kräftige Böen</p></section>
      <section class="card"><h3>Luftdruck</h3>${druckKurve(h, i)}
        <p class="small muted">Anglerregel: Leicht fallender Luftdruck vor einem Wetterwechsel macht Raubfische oft aktiv, stark steigender Druck nach einer Front bremst die Beißlaune.</p></section>`;
  }

  /* ---------- Orte: Gewässer und eigene Plätze ---------- */
  /** Auswahl-Optionen: eigene Plätze und Gewässerliste. */
  function ortOptionen(gewaehlt) {
    const pl = plaetzeLaden();
    const gew = GEWAESSER.map(g => `<option value="${g.id}" ${g.id === gewaehlt ? 'selected' : ''}>${esc(g.name)}</option>`).join('');
    return pl.length
      ? `<optgroup label="Meine Plätze">${pl.map(p => `<option value="p:${esc(p.id)}" ${'p:' + p.id === gewaehlt ? 'selected' : ''}>★ ${esc(p.name)}</option>`).join('')}</optgroup><optgroup label="Gewässer">${gew}</optgroup>`
      : gew;
  }
  const ortAdresse = o => (o.platz ? 'p:' + encodeURIComponent(o.platz) : o.id ? o.id : encodeURIComponent('@' + o.lat.toFixed(4) + ',' + o.lon.toFixed(4) + ',' + o.name));

  /* ---------- Pegel & Wassertemperatur (PEGELONLINE) ---------- */
  const pegelLaufend = {};
  const gewaesserZuOrt = o => gewaesserById[o.gewaesser || o.id] || null;
  const flussFuerOrt = o => { const g = gewaesserZuOrt(o); return g && g.typ === 'Fluss' ? PEGEL.flussName(g.name) : null; };
  const istSee = o => { const g = gewaesserZuOrt(o); return !!g && g.typ === 'See'; };
  const pegelSchluessel = o => wetterSchluessel(o) + '|' + (flussFuerOrt(o) || '');
  const pegelCache = o => store.get('pegelCache', {})[pegelSchluessel(o)] || null;
  const titel = s => String(s || '').toLowerCase().replace(/(^|[\s\-(/])\S/g, m => m.toUpperCase());
  const stuendlich = m => {
    const out = [];
    let zuletzt = '';
    for (const x of m || []) {
      const h = String(x.timestamp).slice(0, 13);
      if (h !== zuletzt && typeof x.value === 'number') { out.push(x.value); zuletzt = h; }
    }
    return out.slice(-72);
  };

  /** Messstelle in der Nähe suchen und ihre Werte laden (30 min im Speicher). null = keine Messstelle. */
  function wasserDaten(ort, erzwingen = false) {
    const key = pegelSchluessel(ort);
    const c = pegelCache(ort);
    if (c && !erzwingen && Date.now() - c.zeit < 30 * 60000) return Promise.resolve(c.daten);
    if (pegelLaufend[key]) return pegelLaufend[key];
    const fluss = flussFuerOrt(ort);
    const p = fetch(PEGEL.stationenUrl(ort.lat, ort.lon, fluss ? 60 : 12))
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(async stationen => {
        const a = PEGEL.auswahl(stationen, ort, fluss);
        if (!a) return null;
        const s = a.station;
        const werte = PEGEL.werte(s);
        let tempQuelle = null;
        if (!werte.temp && a.tempStation) {
          const wt = PEGEL.werte(a.tempStation).temp;
          if (wt) { werte.temp = wt; tempQuelle = { name: a.tempStation.longname || a.tempStation.shortname || '', km: Math.round(a.tempKm * 10) / 10 }; }
        }
        let trend = null, verlauf = [];
        if (werte.stand) {
          try {
            const m = await fetch(PEGEL.messungenUrl(s.uuid, 'W', 3)).then(r => (r.ok ? r.json() : []));
            trend = PEGEL.trend(m);
            verlauf = stuendlich(m);
          } catch { /* dann ohne Verlauf */ }
        }
        return { station: { name: s.longname || s.shortname || '', gewaesser: s.water ? s.water.longname || s.water.shortname : '', km: Math.round(a.km * 10) / 10, passend: a.passend }, tempQuelle, werte, trend, verlauf };
      })
      .then(daten => {
        const alle = store.get('pegelCache', {});
        alle[key] = { zeit: Date.now(), daten };
        Object.keys(alle).sort((x, y) => alle[y].zeit - alle[x].zeit).slice(12).forEach(k => delete alle[k]);
        store.set('pegelCache', alle);
        return daten;
      })
      .catch(e => { if (c) return c.daten; throw e; })
      .finally(() => { delete pegelLaufend[key]; });
    pegelLaufend[key] = p;
    return p;
  }

  /** Gemessene Wassertemperatur für den Beißindex (nur aus dem Speicher, höchstens 24 h alt, am selben Gewässer). */
  function gemesseneWassertemp(ort) {
    const c = pegelCache(ort);
    const d = c && c.daten;
    if (!d || !d.werte.temp || !(d.station.passend || d.station.km <= 2)) return null;
    const alter = d.werte.temp.alter + (Date.now() - c.zeit) / 3600000;
    if (alter > 24) return null;
    return { wert: Math.round(d.werte.temp.wert * 10) / 10, station: titel(d.tempQuelle ? d.tempQuelle.name : d.station.name) + (d.station.gewaesser ? ' (' + titel(d.station.gewaesser) + ')' : '') };
  }

  function pegelKurve(v) {
    const min = Math.min(...v), max = Math.max(...v), sp = Math.max(4, max - min);
    const x = k => (k / (v.length - 1)) * 300, y = w => 64 - ((w - min) / sp) * 52;
    return `<svg class="druck" viewBox="0 0 300 84" role="img" aria-label="Wasserstand der letzten 3 Tage">
      <polyline points="${v.map((w, k) => x(k).toFixed(1) + ',' + y(w).toFixed(1)).join(' ')}" fill="none" class="linie wasserlinie"/>
      <text x="2" y="80">vor 3 Tagen</text><text x="298" y="80" text-anchor="end">jetzt</text>
      <text x="${v[0] > v[v.length - 1] ? 298 : 2}" y="10" text-anchor="${v[0] > v[v.length - 1] ? 'end' : 'start'}">${Math.round(max)} cm</text><text x="${v[0] > v[v.length - 1] ? 2 : 298}" y="70" text-anchor="${v[0] > v[v.length - 1] ? 'start' : 'end'}">${Math.round(min)} cm</text>
    </svg>`;
  }

  async function wasserFuellen(ort) {
    const $w = document.getElementById('w-wasser');
    if (!$w) return;
    const links = `<div class="row wrap">${extLink(PEGEL.LINKS.hnd, '🌊 Pegel Bayern (HND)', 'btn sm')}${extLink(istSee(ort) ? PEGEL.LINKS.gkdSee : PEGEL.LINKS.gkdFluss, '🌡 Wassertemperaturen (GKD)', 'btn sm')}</div>`;
    let d;
    try { d = await wasserDaten(ort); } catch {
      if ($w.isConnected) $w.innerHTML = `<h3>💧 Wasser</h3><p class="small muted">Pegeldaten konnten gerade nicht geladen werden – besteht eine Internetverbindung?</p>${links}`;
      return;
    }
    if (!$w.isConnected) return;
    const w = d ? d.werte : {};
    if (!d || (!w.stand && !w.temp && !w.abfluss)) {
      $w.innerHTML = `<h3>💧 Wasser</h3>
        <p class="small muted">${d ? 'Die nächste Messstelle meldet gerade keine aktuellen Werte.' : `Für ${istSee(ort) ? 'Seen' : 'dieses Gewässer'} gibt es im Pegelnetz des Bundes (PEGELONLINE) keine Messstelle in der Nähe – das deckt in Bayern vor allem Donau, Main und Main-Donau-Kanal ab.`}
        Pegel und Wassertemperaturen aller bayerischen Messstellen findest du hier:</p>${links}
        <p class="small muted">Tipp: Miss die Wassertemperatur selbst und trag sie im Beißindex ein.</p>`;
      return;
    }
    const t = d.trend;
    const erster = w.stand || w.temp || w.abfluss;
    const stand = new Date(erster.zeit).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const hinw = PEGEL.hinweise(w, t);
    $w.innerHTML = `<h3>💧 Wasser</h3>
      <div class="wx">
        ${w.stand ? `<div><span>Pegel</span><b>${Math.round(w.stand.wert)} cm ${t ? t.pfeil : ''}</b><small>${esc([PEGEL.zustandText(w.stand.zustand), t ? (t.aenderung > 0 ? '+' : '') + t.aenderung + ' cm in 24 h' : ''].filter(Boolean).join(' · '))}</small></div>` : ''}
        ${w.temp ? `<div><span>Wassertemp.</span><b>${zahlDe(w.temp.wert)} °C</b><small>${d.tempQuelle ? 'gemessen in ' + esc(titel(d.tempQuelle.name)) + ' (' + zahlDe(d.tempQuelle.km) + ' km)' : 'gemessen'}</small></div>` : ''}
        ${w.abfluss ? `<div><span>Abfluss</span><b>${Math.round(w.abfluss.wert)} m³/s</b></div>` : ''}
      </div>
      ${d.verlauf.length > 6 ? pegelKurve(d.verlauf) : ''}
      ${hinw.map(x => `<div class="hw ${x.stufe}">${x.stufe === 'rot' ? '⚠️' : x.stufe === 'blau' ? '💧' : 'ℹ️'} ${esc(x.text)}</div>`).join('')}
      <p class="small muted">Messstelle ${esc(titel(d.station.name))}${d.station.gewaesser ? ' (' + esc(titel(d.station.gewaesser)) + ')' : ''}, ${zahlDe(d.station.km)} km entfernt · Stand ${stand} Uhr · Quelle: PEGELONLINE (WSV)</p>
      ${d.station.passend ? '' : '<p class="note">Diese Messstelle liegt an einem anderen Gewässer in der Nähe – die Werte sind nur ein grober Anhalt.</p>'}
      ${w.temp ? '' : '<p class="small muted">An dieser Messstelle wird keine Wassertemperatur gemessen.</p>'}
      ${links}`;
  }

  /* ---------- Meine Angelplätze ---------- */
  const plaetzeLaden = () => store.get('plaetze', []);
  const plaetzeSpeichern = l => store.set('plaetze', l);
  const platzById = id => plaetzeLaden().find(p => p.id === id) || null;
  const platzGewaesser = p => (p.gewaesserId && gewaesserById[p.gewaesserId] ? gewaesserById[p.gewaesserId].name : (p.gewaesserText || ''));
  let platzWahlStarten = false;

  function naechstesGewaesser(lat, lon, maxKm = 8) {
    const x = GEWAESSER.map(g => ({ g, km: PEGEL.entfernung(lat, lon, g.lat, g.lon) })).sort((a, b) => a.km - b.km)[0];
    return x && x.km <= maxKm ? x : null;
  }
  /** Koordinaten eines Fangs: eigener GPS-Punkt, sonst Platz, sonst Gewässer. */
  function koordinaten(f) {
    if (typeof f.lat === 'number' && typeof f.lon === 'number') return { lat: f.lat, lon: f.lon };
    const p = f.platz && platzById(f.platz);
    if (p) return { lat: p.lat, lon: p.lon };
    const g = f.gewaesser && gewaesserById[f.gewaesser];
    return g ? { lat: g.lat, lon: g.lon } : null;
  }

  /* Karte */
  let platzLayer = null;
  const platzMarker = {};
  function platzPopup(p) {
    const pid = encodeURIComponent(p.id);
    return `<div class="pop">
      <b>★ ${esc(p.name)}</b> <small>${esc(platzGewaesser(p))}</small>
      ${p.notiz ? `<p>${esc(p.notiz.slice(0, 140))}${p.notiz.length > 140 ? ' …' : ''}</p>` : ''}
      <div class="plinks">
        <a class="btn sm primary" href="#plaetze/${pid}">Details</a>
        <a class="btn sm" href="#fangbuch/neu/p:${pid}">＋ Fang hier</a>
        <a class="btn sm" href="#wetter/p:${pid}">🌤 Wetter</a>
        ${extLink(route(p.lat, p.lon), '🧭 Route', 'btn sm')}
      </div>
    </div>`;
  }
  function plaetzeAufKarte() {
    if (!map) return;
    if (!platzLayer) platzLayer = L.layerGroup().addTo(map);
    platzLayer.clearLayers();
    Object.keys(platzMarker).forEach(k => delete platzMarker[k]);
    const icon = L.divIcon({ className: 'platz-pin', html: '★', iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -12] });
    for (const p of plaetzeLaden()) {
      platzMarker[p.id] = L.marker([p.lat, p.lon], { icon, title: p.name, keyboard: true })
        .bindPopup(() => platzPopup(p), { maxWidth: 300, autoPanPaddingTopLeft: [10, 10] }).addTo(platzLayer);
    }
  }
  function platzWaehlen() {
    const box = map.getContainer(), knopf = $mapWrap.querySelector('#m-platz'), $h = $mapWrap.querySelector('#m-hint');
    const ende = platzWaehlen.ende = () => { box.classList.remove('waehlen'); knopf.classList.remove('on'); map.off('click', platzWaehlen.klick); $h.hidden = true; };
    if (box.classList.contains('waehlen')) return ende();
    box.classList.add('waehlen'); knopf.classList.add('on');
    hint('★ Tippe auf die Karte, wo dein Platz liegt. Zum Abbrechen nochmal auf ★ tippen.', 0);
    map.closePopup();
    platzWaehlen.klick = e => { ende(); location.hash = 'plaetze/neu/@' + e.latlng.lat.toFixed(5) + ',' + e.latlng.lng.toFixed(5); };
    map.on('click', platzWaehlen.klick);
  }

  views.plaetze = (param) => {
    if (!param) return plaetzeListe();
    if (param === 'neu' || param.startsWith('neu/')) return platzFormular(null, param.slice(4));
    const [id, aktion] = param.split('/');
    const p = platzById(id);
    if (!p) return '<p class="muted center">Diesen Platz gibt es nicht mehr.</p><p class="center"><a class="btn" href="#plaetze">Zu meinen Plätzen</a></p>';
    return aktion === 'bearbeiten' ? platzFormular(p) : platzDetail(p);
  };

  function plaetzeListe() {
    const l = plaetzeLaden().slice().sort((a, b) => a.name.localeCompare(b.name, 'de'));
    const faenge = faengeLaden();
    return `
      <div class="row wrap">
        <button class="btn primary" id="pl-gps">📍 Platz hier speichern</button>
        <a class="btn" href="#karte" id="pl-karte">🗺 Auf der Karte setzen</a>
      </div>
      ${l.length ? l.map(p => {
        const n = faenge.filter(f => f.platz === p.id).length;
        return `<a class="fang" href="#plaetze/${encodeURIComponent(p.id)}">
          <div class="platz-icon" aria-hidden="true">★</div>
          <div class="fang-main">
            <div class="sz-head"><b>${esc(p.name)}</b>${n ? `<span class="badge gruen">${n} ${n === 1 ? 'Fang' : 'Fänge'}</span>` : ''}</div>
            <div class="small muted">${esc(platzGewaesser(p) || 'ohne Gewässer')}${p.tiefe ? ' · ' + esc(p.tiefe) : ''}</div>
            ${p.notiz ? `<div class="small clip">${esc(p.notiz)}</div>` : ''}
          </div>
        </a>`;
      }).join('') : `
      <section class="card center empty">
        <p style="font-size:3rem;margin:0">★</p>
        <h3>Noch keine Plätze</h3>
        <p class="muted">Merk dir deine Stellen – Steg, Buhne, Seerosenfeld – mit Notiz, Tiefe und Köder. Du findest sie auf der Karte wieder, kannst Fänge daran eintragen und siehst Wetter, Wasser und Beißindex genau dort.</p>
      </section>`}
      <p class="disclaimer">Deine Plätze bleiben auf diesem Gerät und sind in der Sicherung enthalten.</p>`;
  }

  function platzDetail(p) {
    const pid = encodeURIComponent(p.id);
    const faenge = FANGBUCH.sortieren(faengeLaden().filter(f => f.platz === p.id));
    const koeder = FANGBUCH.muster(faenge).gruppen.find(g => g.titel === 'Köder');
    const fische = (p.fische || []).map(id => fischById[id]).filter(Boolean);
    return `
      <section class="card">
        <h2>★ ${esc(p.name)}</h2>
        <p class="muted">${esc(platzGewaesser(p) || 'ohne Gewässer')}</p>
        <dl class="dl">
          ${p.tiefe ? `<dt>Tiefe</dt><dd>${esc(p.tiefe)}</dd>` : ''}
          ${p.koeder ? `<dt>Köder</dt><dd>${esc(p.koeder)}</dd>` : ''}
          ${fische.length ? `<dt>Zielfische</dt><dd>${fische.map(f => `<a href="#fische/${f.id}">${esc(f.name)}</a>`).join(', ')}</dd>` : ''}
          ${p.notiz ? `<dt>Notiz</dt><dd class="pre">${esc(p.notiz)}</dd>` : ''}
          <dt>Position</dt><dd class="small">${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}</dd>
        </dl>
        <div class="row wrap">
          <a class="btn sm primary" href="#fangbuch/neu/p:${pid}">＋ Fang hier</a>
          <a class="btn sm" href="#wetter/p:${pid}">🌤 Wetter & Wasser</a>
          <a class="btn sm" href="#beissindex/p:${pid}">🎣 Beißindex</a>
          <a class="btn sm" href="#karte/p:${pid}">🗺 Karte</a>
          ${extLink(route(p.lat, p.lon), '🧭 Route', 'btn sm')}
        </div>
        <div class="row">
          <a class="btn" href="#plaetze/${pid}/bearbeiten">✏️ Bearbeiten</a>
          <button class="btn danger" id="pl-loeschen">Löschen</button>
        </div>
      </section>
      ${faenge.length ? `<h3 class="group">Fänge an diesem Platz <small>(${faenge.length})</small></h3>
        ${koeder && koeder.eintraege.length ? `<p class="small muted">Erfolgreichster Köder hier: <b>${esc(koeder.eintraege[0].label)}</b> (${koeder.eintraege[0].n}×)</p>` : ''}
        ${faenge.map(fangKarte).join('')}` : '<p class="small muted center">Noch keine Fänge an diesem Platz.</p>'}`;
  }

  function platzFormular(p, start = '') {
    const neu = !p;
    let lat = p ? p.lat : null, lon = p ? p.lon : null;
    if (neu && start.startsWith('@')) {
      const [a, b] = start.slice(1).split(',').map(Number);
      if (Math.abs(a) <= 90 && Math.abs(b) <= 180 && a && b) { lat = a; lon = b; }
    }
    const nah = neu && lat !== null ? naechstesGewaesser(lat, lon) : null;
    p = p || { name: '', gewaesserId: nah ? nah.g.id : '', gewaesserText: '', tiefe: '', koeder: '', fische: [], notiz: '' };
    return `
      <form id="pl-form" class="card form" novalidate>
        <h2>${neu ? 'Neuer Angelplatz' : 'Platz bearbeiten'}</h2>
        <label>Name *<input id="pl-name" type="text" maxlength="60" value="${esc(p.name)}" placeholder="z. B. Steg am Schilfgürtel" required></label>
        <label>Gewässer
          <select id="pl-gew"><option value="">– anderes –</option>${GEWAESSER.map(g => `<option value="${g.id}" ${g.id === p.gewaesserId ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>
        </label>
        <label id="pl-gtext-wrap" ${p.gewaesserId ? 'hidden' : ''}>Gewässername<input id="pl-gtext" type="text" maxlength="80" value="${esc(p.gewaesserText || '')}" placeholder="z. B. Vereinsweiher Moosach"></label>
        <fieldset class="pos"><legend>Position *</legend>
          <div class="two">
            <label>Breite<input id="pl-lat" type="number" step="any" inputmode="decimal" value="${lat ?? ''}" placeholder="48.13700"></label>
            <label>Länge<input id="pl-lon" type="number" step="any" inputmode="decimal" value="${lon ?? ''}" placeholder="11.57500"></label>
          </div>
          <div class="row"><button type="button" class="btn sm" id="pl-gps2">📍 Aktuellen Standort übernehmen</button><span class="small muted" id="pl-gps-info"></span></div>
        </fieldset>
        <div class="two">
          <label>Tiefe<input id="pl-tiefe" type="text" maxlength="30" value="${esc(p.tiefe || '')}" placeholder="z. B. 3–4 m"></label>
          <label>Köder<input id="pl-koeder" type="text" maxlength="60" value="${esc(p.koeder || '')}" placeholder="z. B. Mais, Wurm"></label>
        </div>
        <label>Zielfische</label>
        <div class="chips pick">${FISCHE.map(f => `<label class="chip"><input type="checkbox" name="pl-fisch" value="${f.id}" ${(p.fische || []).includes(f.id) ? 'checked' : ''}>${esc(f.name)}</label>`).join('')}</div>
        <label>Notiz<textarea id="pl-notiz" rows="3" maxlength="1000" placeholder="Zufahrt, Parken, Hindernisse, beste Wurfrichtung …">${esc(p.notiz || '')}</textarea></label>
        <div id="pl-fehler" aria-live="assertive"></div>
        <div class="row">
          <a class="btn" href="${neu ? '#plaetze' : '#plaetze/' + encodeURIComponent(p.id)}">Abbrechen</a>
          <button class="btn primary" type="submit">Platz speichern</button>
        </div>
      </form>`;
  }

  function standortHolen(ok, fehler) {
    if (!navigator.geolocation) return fehler('Standort wird von diesem Gerät nicht unterstützt.');
    navigator.geolocation.getCurrentPosition(pos => ok(pos.coords.latitude, pos.coords.longitude),
      () => fehler('Standort konnte nicht ermittelt werden.'), { enableHighAccuracy: true, timeout: 10000 });
  }

  views.plaetze.after = (param) => {
    const $ = i => document.getElementById(i);
    const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
    on('pl-gps', 'click', e => {
      e.target.textContent = '📍 Suche Standort …';
      standortHolen((lat, lon) => { location.hash = 'plaetze/neu/@' + lat.toFixed(5) + ',' + lon.toFixed(5); },
        msg => { e.target.textContent = '📍 Platz hier speichern'; alert(msg); });
    });
    on('pl-karte', 'click', () => { platzWahlStarten = true; });
    const [id] = (param || '').split('/');
    on('pl-loeschen', 'click', () => {
      const p = platzById(id);
      if (!p || !confirm(`Platz „${p.name}“ löschen? Deine Fänge bleiben erhalten.`)) return;
      // Fänge behalten Ort und Gewässer, auch wenn der Platz weg ist
      faengeSpeichern(faengeLaden().map(f => (f.platz === id ? { ...f, platz: '', lat: typeof f.lat === 'number' ? f.lat : p.lat, lon: typeof f.lon === 'number' ? f.lon : p.lon, gewaesserText: f.gewaesser ? '' : (f.gewaesserText || p.name) } : f)));
      plaetzeSpeichern(plaetzeLaden().filter(x => x.id !== id));
      location.hash = 'plaetze';
    });

    const form = $('pl-form');
    if (!form) return;
    const bisher = param && !param.startsWith('neu') ? platzById(id) : null;
    $('pl-gew').addEventListener('change', () => { $('pl-gtext-wrap').hidden = !!$('pl-gew').value; });
    $('pl-gps2').addEventListener('click', () => {
      $('pl-gps-info').textContent = 'Suche …';
      standortHolen((lat, lon) => {
        $('pl-lat').value = lat.toFixed(5); $('pl-lon').value = lon.toFixed(5);
        const nah = naechstesGewaesser(lat, lon);
        if (nah && !$('pl-gew').value && !$('pl-gtext').value) { $('pl-gew').value = nah.g.id; $('pl-gtext-wrap').hidden = true; }
        $('pl-gps-info').textContent = 'übernommen' + (nah ? ` (nahe ${nah.g.name})` : '');
      }, msg => { $('pl-gps-info').textContent = msg; });
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const lat = parseFloat(String($('pl-lat').value).replace(',', '.')), lon = parseFloat(String($('pl-lon').value).replace(',', '.'));
      const fehler = [];
      const name = $('pl-name').value.trim();
      if (!name) fehler.push('Bitte gib dem Platz einen Namen.');
      if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180) || !lat || !lon) fehler.push('Bitte die Position angeben – über „Standort übernehmen“ oder auf der Karte.');
      if (fehler.length) { $('pl-fehler').innerHTML = fehler.map(x => `<div class="result no">${esc(x)}</div>`).join(''); return; }
      const p = {
        id: bisher ? bisher.id : FANGBUCH.neueId(), name, lat, lon,
        gewaesserId: $('pl-gew').value, gewaesserText: $('pl-gew').value ? '' : $('pl-gtext').value.trim(),
        tiefe: $('pl-tiefe').value.trim(), koeder: $('pl-koeder').value.trim(), notiz: $('pl-notiz').value.trim(),
        fische: [...form.querySelectorAll('[name=pl-fisch]:checked')].map(x => x.value),
        erstellt: bisher ? bisher.erstellt : new Date().toISOString(),
      };
      plaetzeSpeichern([...plaetzeLaden().filter(x => x.id !== p.id), p]);
      location.hash = 'plaetze/' + encodeURIComponent(p.id);
    });
  };

  /* ---------- Meine Scheine ---------- */
  const scheineLaden = () => store.get('scheine', []);
  const scheineSpeichern = l => store.set('scheine', l);
  const scheinFotoId = id => 'schein-' + id;
  const scheinArt = s => SCHEINE.ARTEN[s.art] || SCHEINE.ARTEN.erlaubnisschein;
  const scheinGewaesserText = s => [
    ...(s.gewaesser || []).map(id => (gewaesserById[id] ? gewaesserById[id].name : '')).filter(Boolean),
    ...String(s.gewaesserText || '').split(',').map(x => x.trim()).filter(Boolean),
  ].join(', ');

  function scheinErinnerung(d) {
    const f = SCHEINE.faellig(scheineLaden(), d);
    if (!f.length) return '';
    return `<section class="card erinnerung">${f.map(({ s, st }) => `<a class="hw ${st.code === 'abgelaufen' ? 'rot' : 'gelb'}" href="#scheine/${encodeURIComponent(s.id)}">${st.code === 'abgelaufen' ? '⚠️' : '⏰'} ${esc(s.name)}: ${esc(st.text)} ›</a>`).join('')}</section>`;
  }

  function scheinKarte(s) {
    const st = SCHEINE.status(s), a = scheinArt(s), gew = scheinGewaesserText(s);
    return `<a class="fang" href="#scheine/${encodeURIComponent(s.id)}">
      <div class="fangfoto"${s.foto ? ` data-fangfoto="${esc(scheinFotoId(s.id))}"` : ''}><span class="schein-icon">${a.icon}</span></div>
      <div class="fang-main">
        <div class="sz-head"><b>${esc(s.name)}</b><span class="badge ${st.cls}">${esc(st.text)}</span></div>
        <div class="small muted">${esc(a.name)}${s.nummer ? ' · Nr. ' + esc(s.nummer) : ''}</div>
        ${gew ? `<div class="small clip">${esc(gew)}</div>` : ''}
      </div>
    </a>`;
  }

  views.scheine = (param) => {
    if (!param) return scheineListe();
    if (param === 'neu' || param.startsWith('neu/')) return scheinFormular(null, param.slice(4));
    const [id, aktion] = param.split('/');
    const s = scheineLaden().find(x => x.id === id);
    if (!s) return '<p class="muted center">Diesen Schein gibt es nicht mehr.</p><p class="center"><a class="btn" href="#scheine">Zu meinen Scheinen</a></p>';
    return aktion === 'bearbeiten' ? scheinFormular(s) : scheinDetail(s);
  };

  function scheineListe() {
    const ueberall = s => (scheinArt(s).ueberall ? 0 : 1);
    const l = scheineLaden().slice().sort((a, b) => ueberall(a) - ueberall(b) || (a.bis || '9999').localeCompare(b.bis || '9999'));
    const hatFs = l.some(s => scheinArt(s).ueberall);
    return `
      <a class="btn primary wide" href="#scheine/neu">＋ Schein hinzufügen</a>
      ${hatFs ? '' : `<a class="card link mehr" href="#scheine/neu/fischereischein"><span>🪪</span><div><b>Fischereischein hinterlegen</b><p class="small muted">Nach bestandener Prüfung: Nummer, Gültigkeit und ein Foto – die App erinnert dich vor dem Ablauf.</p></div></a>`}
      ${l.map(scheinKarte).join('')}
      <section class="card">
        <h3>Gut zu wissen</h3>
        <ul class="tips">
          <li>Zum Angeln brauchst du in Bayern den <b>Fischereischein</b> und für das Gewässer einen <b>Erlaubnisschein</b> (Jahres-, Tages- oder Wochenkarte). Beide beim Angeln dabeihaben – das Foto in der App ersetzt das Original nicht.</li>
          <li>Trag die Regeln deines Erlaubnisscheins ein (Fanglimit, Mindestmaße, Nachtangeln): Das Fangbuch warnt dich dann schon beim Eintragen.</li>
          <li>Mit „📅 Erinnerung in Kalender“ legt dein Handy einen Termin an, der dich vor dem Ablauf erinnert.</li>
        </ul>
      </section>`;
  }

  function scheinDetail(s) {
    const st = SCHEINE.status(s), a = scheinArt(s), rg = s.regeln || {};
    const sid = encodeURIComponent(s.id);
    const entnommen = a.ueberall ? [] : faengeLaden().filter(f => f.entnommen && SCHEINE.giltFuer(s, f) && (!s.von || f.zeit.slice(0, 10) >= s.von) && (!s.bis || f.zeit.slice(0, 10) <= s.bis));
    const artRegel = r => esc((fischById[r.art] || {}).name || r.art) + ': ' + [r.mass ? 'ab ' + r.mass + ' cm' : '', r.limit ? 'max. ' + r.limit + ' pro Tag' : ''].filter(Boolean).join(', ');
    return `
      ${s.foto ? `<div class="fangfoto big" data-fangfoto="${esc(scheinFotoId(s.id))}"></div>` : ''}
      <section class="card">
        <h2>${a.icon} ${esc(s.name)}</h2>
        <p><span class="badge ${st.cls}">${esc(st.text)}</span></p>
        <dl class="dl">
          <dt>Art</dt><dd>${esc(a.name)}</dd>
          ${s.nummer ? `<dt>Nummer</dt><dd>${esc(s.nummer)}</dd>` : ''}
          ${s.ausgeber ? `<dt>Ausgeber</dt><dd>${esc(s.ausgeber)}</dd>` : ''}
          <dt>Gültig</dt><dd>${s.von ? 'ab ' + SCHEINE.datumDe(s.von) + ' ' : ''}${s.bis ? 'bis ' + SCHEINE.datumDe(s.bis) : 'unbefristet'}</dd>
          ${a.ueberall ? '' : `<dt>Gewässer</dt><dd>${esc(scheinGewaesserText(s) || '–')}</dd>`}
          ${rg.nacht ? `<dt>Nachtangeln</dt><dd>${rg.nacht === 'verboten' ? '🚫 verboten' : '✅ erlaubt'}</dd>` : ''}
          ${rg.tagesLimit ? `<dt>Fanglimit</dt><dd>${rg.tagesLimit} ${rg.tagesLimit === 1 ? 'Fisch' : 'Fische'} pro Tag</dd>` : ''}
          ${rg.ruten ? `<dt>Ruten</dt><dd>höchstens ${rg.ruten}</dd>` : ''}
          ${(rg.arten || []).length ? `<dt>Fischarten</dt><dd>${rg.arten.map(artRegel).join('<br>')}</dd>` : ''}
          ${s.notiz ? `<dt>Notiz</dt><dd class="pre">${esc(s.notiz)}</dd>` : ''}
        </dl>
        ${a.ueberall ? '' : `<p class="small muted">Im Gültigkeitszeitraum entnommen: <b>${entnommen.length}</b> ${entnommen.length === 1 ? 'Fisch' : 'Fische'} · <a href="#fangbuch/auswertung">Fangliste ›</a></p>`}
        <div class="row wrap">
          ${s.bis ? '<button class="btn sm primary" id="sc-ics">📅 Erinnerung in Kalender</button>' : ''}
          <a class="btn sm" href="#scheine/${sid}/bearbeiten">✏️ Bearbeiten</a>
          <button class="btn sm danger" id="sc-loeschen">Löschen</button>
        </div>
      </section>`;
  }

  const artRegelZeile = (r = {}) => `<div class="regel">
      <select class="r-art" aria-label="Fischart">${FISCHE.map(f => `<option value="${f.id}" ${f.id === r.art ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select>
      <input class="r-mass" type="number" min="1" max="200" inputmode="numeric" placeholder="ab cm" value="${r.mass ?? ''}" aria-label="Mindestmaß in cm">
      <input class="r-limit" type="number" min="1" max="99" inputmode="numeric" placeholder="Stück" value="${r.limit ?? ''}" aria-label="Stück pro Tag">
      <button type="button" class="btn sm r-weg" aria-label="Regel entfernen">✕</button>
    </div>`;

  function scheinFormular(s, artStart = '') {
    const neu = !s;
    s = s || { art: SCHEINE.ARTEN[artStart] ? artStart : 'erlaubnisschein', name: '', nummer: '', ausgeber: '', von: '', bis: '', gewaesser: [], gewaesserText: '', regeln: {}, notiz: '', erinnerung: 14 };
    const rg = s.regeln || {};
    const ueberall = scheinArt(s).ueberall;
    const opt = (v, t, aktiv) => `<option value="${v}" ${aktiv ? 'selected' : ''}>${t}</option>`;
    return `
      <form id="sc-form" class="card form" novalidate>
        <h2>${neu ? 'Neuer Schein' : 'Schein bearbeiten'}</h2>
        <label class="foto-wahl">
          <div class="fangfoto big"${s.foto && !neu ? ` data-fangfoto="${esc(scheinFotoId(s.id))}"` : ''}><span>📷 Foto vom Schein (optional)</span></div>
          <input type="file" id="sc-foto" accept="image/*" capture="environment" hidden>
        </label>
        ${s.foto && !neu ? '<button type="button" class="btn sm" id="sc-foto-weg">Foto entfernen</button>' : ''}
        <label>Art<select id="sc-art">${Object.entries(SCHEINE.ARTEN).map(([k, a]) => opt(k, a.icon + ' ' + esc(a.name), k === s.art)).join('')}</select></label>
        <label>Bezeichnung<input id="sc-name" type="text" maxlength="80" value="${esc(s.name)}" placeholder="${ueberall ? 'Fischereischein' : 'z. B. Jahreskarte FV Chiemsee'}"></label>
        <div class="two">
          <label>Nummer<input id="sc-nummer" type="text" maxlength="40" value="${esc(s.nummer || '')}"></label>
          <label>Ausgeber<input id="sc-ausgeber" type="text" maxlength="80" value="${esc(s.ausgeber || '')}" placeholder="${ueberall ? 'z. B. Landratsamt' : 'Verein / Gemeinde'}"></label>
        </div>
        <div class="two">
          <label>Gültig ab<input id="sc-von" type="date" value="${esc(s.von || '')}"></label>
          <label>Gültig bis<input id="sc-bis" type="date" value="${esc(s.bis || '')}" ${!neu && !s.bis ? 'disabled' : ''}></label>
        </div>
        <label class="check"><input type="checkbox" id="sc-unbefristet" ${!neu && !s.bis ? 'checked' : ''}> unbefristet (z. B. Fischereischein auf Lebenszeit)</label>
        <label>Erinnern<select id="sc-erinnerung">${[7, 14, 30, 60].map(t => opt(t, t + ' Tage vor Ablauf', t === (s.erinnerung ?? 14))).join('')}</select></label>
        <div id="sc-teil" ${ueberall ? 'hidden' : ''}>
          <h3 class="sub">Gewässer</h3>
          <details class="auswahl" ${(s.gewaesser || []).length ? '' : 'open'}>
            <summary>Aus der Liste wählen <span class="muted" id="sc-gew-n"></span></summary>
            <div class="chips pick">${GEWAESSER.map(g => `<label class="chip"><input type="checkbox" name="sc-gew" value="${g.id}" ${(s.gewaesser || []).includes(g.id) ? 'checked' : ''}>${esc(g.name)}</label>`).join('')}</div>
          </details>
          <label>Weitere Gewässer (mit Komma getrennt)<input id="sc-gtext" type="text" maxlength="200" value="${esc(s.gewaesserText || '')}" placeholder="z. B. Vereinsweiher Moosach, Kiesgrube Nord"></label>
          <h3 class="sub">Regeln laut Schein</h3>
          <div class="two">
            <label>Fanglimit pro Tag<input id="sc-limit" type="number" min="1" max="99" inputmode="numeric" value="${rg.tagesLimit ?? ''}" placeholder="z. B. 3"></label>
            <label>Max. Ruten<input id="sc-ruten" type="number" min="1" max="9" inputmode="numeric" value="${rg.ruten ?? ''}" placeholder="z. B. 2"></label>
          </div>
          <label>Nachtangeln<select id="sc-nacht">${opt('', 'keine Angabe', !rg.nacht)}${opt('erlaubt', 'erlaubt', rg.nacht === 'erlaubt')}${opt('verboten', 'verboten', rg.nacht === 'verboten')}</select></label>
          <label>Eigene Regeln je Fischart</label>
          <div id="sc-arten">${(rg.arten || []).map(artRegelZeile).join('')}</div>
          <button type="button" class="btn sm" id="sc-art-neu">＋ Regel für eine Fischart</button>
          <p class="small muted">Zum Beispiel ein strengeres Mindestmaß oder ein Limit pro Art. Leer lassen, was nicht auf dem Schein steht.</p>
        </div>
        <label>Notiz<textarea id="sc-notiz" rows="3" maxlength="1000" placeholder="Weitere Bestimmungen, Fangliste abgeben bis …">${esc(s.notiz || '')}</textarea></label>
        <div id="sc-fehler" aria-live="assertive"></div>
        <div class="row">
          <a class="btn" href="${neu ? '#scheine' : '#scheine/' + encodeURIComponent(s.id)}">Abbrechen</a>
          <button class="btn primary" type="submit">Schein speichern</button>
        </div>
      </form>`;
  }

  let scheinFotoNeu = null;
  views.scheine.after = (param) => {
    fotosAnzeigen();
    const $ = i => document.getElementById(i);
    const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
    const [id, aktion] = (param || '').split('/');
    const bisher = param && !param.startsWith('neu') ? scheineLaden().find(x => x.id === id) : null;
    on('sc-ics', 'click', () => {
      const s = scheineLaden().find(x => x.id === id);
      const inhalt = s && SCHEINE.ics(s);
      if (inhalt) herunterladen(`erinnerung-${(s.name || 'schein').toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-')}.ics`, inhalt, 'text/calendar;charset=utf-8');
    });
    on('sc-loeschen', 'click', () => {
      if (!bisher || !confirm(`„${bisher.name}“ wirklich löschen?`)) return;
      scheineSpeichern(scheineLaden().filter(x => x.id !== id));
      fotoDb.del(scheinFotoId(id)).catch(() => {});
      location.hash = 'scheine';
    });

    const form = $('sc-form');
    if (!form || (bisher && aktion !== 'bearbeiten')) return;
    scheinFotoNeu = null;
    const zaehlen = () => { const n = form.querySelectorAll('[name=sc-gew]:checked').length; $('sc-gew-n').textContent = n ? `(${n} gewählt)` : ''; };
    zaehlen();
    form.querySelectorAll('[name=sc-gew]').forEach(x => x.addEventListener('change', zaehlen));
    $('sc-art').addEventListener('change', () => {
      const u = SCHEINE.ARTEN[$('sc-art').value].ueberall;
      $('sc-teil').hidden = u;
      $('sc-name').placeholder = u ? SCHEINE.ARTEN[$('sc-art').value].name : 'z. B. Jahreskarte FV Chiemsee';
    });
    $('sc-unbefristet').addEventListener('change', () => { $('sc-bis').disabled = $('sc-unbefristet').checked; if ($('sc-unbefristet').checked) $('sc-bis').value = ''; });
    $('sc-art-neu').addEventListener('click', () => $('sc-arten').insertAdjacentHTML('beforeend', artRegelZeile()));
    $('sc-arten').addEventListener('click', e => { if (e.target.closest('.r-weg')) e.target.closest('.regel').remove(); });
    $('sc-foto').addEventListener('change', async e => {
      const d = e.target.files[0];
      if (!d) return;
      try {
        const blob = await fotoVerkleinern(d);
        scheinFotoNeu = { blob };
        const box = form.querySelector('.fangfoto');
        const img = new Image(); img.src = URL.createObjectURL(blob);
        box.innerHTML = ''; box.appendChild(img); box.classList.add('hat');
      } catch (err) { alert(err.message); }
    });
    on('sc-foto-weg', 'click', e => {
      scheinFotoNeu = 'loeschen';
      const box = form.querySelector('.fangfoto');
      box.classList.remove('hat'); box.innerHTML = '<span>📷 Foto vom Schein (optional)</span>';
      e.target.remove();
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const art = $('sc-art').value, a = SCHEINE.ARTEN[art];
      const zahl = v => { const x = parseInt(v, 10); return x > 0 ? x : null; };
      const von = $('sc-von').value, bis = $('sc-unbefristet').checked ? '' : $('sc-bis').value;
      const fehler = [];
      if (!$('sc-unbefristet').checked && !bis) fehler.push('Bitte „Gültig bis“ angeben oder „unbefristet“ ankreuzen.');
      if (von && bis && bis < von) fehler.push('„Gültig bis“ liegt vor „Gültig ab“.');
      const gewaesser = a.ueberall ? [] : [...form.querySelectorAll('[name=sc-gew]:checked')].map(x => x.value);
      const gewaesserText = a.ueberall ? '' : $('sc-gtext').value.trim();
      if (!a.ueberall && !gewaesser.length && !gewaesserText) fehler.push('Für welches Gewässer gilt der Schein? Wähle es aus der Liste oder trag den Namen ein.');
      if (fehler.length) { $('sc-fehler').innerHTML = fehler.map(x => `<div class="result no">${esc(x)}</div>`).join(''); return; }
      const sid = bisher ? bisher.id : FANGBUCH.neueId();
      let foto = bisher ? !!bisher.foto : false;
      try {
        if (scheinFotoNeu && scheinFotoNeu.blob) { await fotoDb.put(scheinFotoId(sid), scheinFotoNeu.blob); foto = true; }
        if (scheinFotoNeu === 'loeschen') { await fotoDb.del(scheinFotoId(sid)); foto = false; }
      } catch { alert('Das Foto konnte nicht gespeichert werden – der Schein wird ohne Foto gespeichert.'); }
      const s = {
        id: sid, art, name: $('sc-name').value.trim() || a.name, nummer: $('sc-nummer').value.trim(), ausgeber: $('sc-ausgeber').value.trim(),
        von, bis, erinnerung: +$('sc-erinnerung').value, gewaesser, gewaesserText, notiz: $('sc-notiz').value.trim(), foto,
        regeln: a.ueberall ? {} : {
          nacht: $('sc-nacht').value, tagesLimit: zahl($('sc-limit').value), ruten: zahl($('sc-ruten').value),
          arten: [...form.querySelectorAll('.regel')].map(z => ({ art: z.querySelector('.r-art').value, mass: zahl(z.querySelector('.r-mass').value), limit: zahl(z.querySelector('.r-limit').value) })).filter(r => r.mass || r.limit),
        },
      };
      scheineSpeichern([...scheineLaden().filter(x => x.id !== sid), s]);
      location.hash = 'scheine/' + encodeURIComponent(sid);
    });
  };


  /* ---------- Mehr ---------- */
  views.mehr = () => `
    <div class="cards">
      <a class="card link mehr" href="#scheine"><span>🎫</span><div><b>Meine Scheine</b><p class="small muted">Fischereischein & Erlaubnisscheine mit Regeln und Erinnerung</p></div></a>
      <a class="card link mehr" href="#plaetze"><span>★</span><div><b>Meine Angelplätze</b><p class="small muted">Eigene Stellen mit Notiz, auf der Karte und im Fangbuch</p></div></a>
      <a class="card link mehr" href="#knoten"><span>🪢</span><div><b>Angelknoten</b><p class="small muted">${KNOTEN.length} Knoten mit Zeichnung, Schritt für Schritt</p></div></a>
      <a class="card link mehr" href="#ausruestung"><span>🎒</span><div><b>Ausrüstung</b><p class="small muted">Angel-Sets nach Methode und Packliste</p></div></a>
      <a class="card link mehr" href="#quiz"><span>📝</span><div><b>Prüfungstraining</b><p class="small muted">Quiz zu Schonzeiten, Schonmaßen und Arten</p></div></a>
      <a class="card link mehr" href="#start"><span>📚</span><div><b>Grundwissen Bayern</b><p class="small muted">Fischereischein, Erlaubnisschein, waidgerechtes Töten – auf der Startseite</p></div></a>
    </div>
    <section class="card">
      <h3>🌓 Darstellung</h3>
      <div class="seg" role="radiogroup" aria-label="Darstellung">
        ${[['auto', 'Automatisch'], ['hell', '☀️ Hell'], ['dunkel', '🌙 Dunkel']].map(([w, t]) => `<a href="#mehr" role="radio" aria-checked="${designWahl() === w}" data-design="${w}" class="${designWahl() === w ? 'on' : ''}">${t}</a>`).join('')}
      </div>
      <p class="small muted">„Automatisch“ folgt der Einstellung deines Handys. Im Dunkelmodus wird auch die Karte abgedunkelt – angenehmer beim Nachtangeln.</p>
    </section>
    <section class="card">
      <h3>💾 Daten & Sicherung</h3>
      <p class="small muted">Fänge, Fotos, Angelplätze und Scheine liegen nur auf diesem Gerät. Speichere ab und zu eine Sicherung (z. B. in deiner Cloud) – damit kannst du alles auch auf ein neues Handy übertragen.</p>
      <div class="row wrap">
        <button class="btn sm" id="mb-backup">💾 Sicherung speichern</button>
        <label class="btn sm">📂 Sicherung laden<input type="file" id="mb-import" accept="application/json,.json" hidden></label>
      </div>
    </section>`;
  views.mehr.after = () => {
    document.querySelectorAll('[data-design]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); designSetzen(a.dataset.design); render(); }));
    document.getElementById('mb-backup').addEventListener('click', sicherungSpeichern);
    document.getElementById('mb-import').addEventListener('change', e => { if (e.target.files[0]) sicherungLaden(e.target.files[0]); });
  };

  /* ---------- Darstellung (Hell / Dunkel / Automatisch) ---------- */
  const dunkelAbfrage = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  const designWahl = () => store.get('design', 'auto');
  function designAnwenden() {
    const w = designWahl();
    const dunkel = w === 'dunkel' || (w === 'auto' && !!(dunkelAbfrage && dunkelAbfrage.matches));
    document.documentElement.dataset.theme = dunkel ? 'dunkel' : 'hell';
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = dunkel ? '#0a241b' : '#123b2e';
    const b = document.getElementById('theme-btn');
    if (b) { b.textContent = dunkel ? '☀️' : '🌙'; b.title = dunkel ? 'Hell schalten' : 'Dunkel schalten'; }
  }
  function designSetzen(w) { store.set('design', w); designAnwenden(); }
  if (dunkelAbfrage) {
    const neu = () => { if (designWahl() === 'auto') designAnwenden(); };
    dunkelAbfrage.addEventListener ? dunkelAbfrage.addEventListener('change', neu) : dunkelAbfrage.addListener(neu);
  }
  document.getElementById('theme-btn').addEventListener('click', () => {
    designSetzen(document.documentElement.dataset.theme === 'dunkel' ? 'hell' : 'dunkel');
    if ((location.hash.slice(1) || 'start').split('/')[0] === 'mehr') render();
  });
  designAnwenden();

  /* ---------- Router ---------- */
  const TITEL = { start: "Angel Bro's", schonzeiten: 'Schonzeiten Bayern', fische: 'Fischlexikon', knoten: 'Angelknoten', ausruestung: 'Ausrüstung', karte: 'Gewässerkarte', quiz: 'Prüfungstraining', beissindex: 'Beißindex', fangbuch: 'Fangbuch', mehr: 'Mehr', wetter: 'Wetter am Gewässer', plaetze: 'Meine Angelplätze', scheine: 'Meine Scheine' };
  const UNTER_MEHR = ['knoten', 'ausruestung', 'quiz', 'plaetze', 'scheine'];

  function render() {
    const [tab, ...rest] = (location.hash.slice(1) || 'start').split('/');
    const param = rest.length ? rest.map(decodeURIComponent).join('/') : undefined;
    const v = views[tab] || views.start;
    const name = views[tab] ? tab : 'start';
    if (name !== 'quiz' && quiz && quiz.i >= quiz.fragen.length) quiz = null;
    $view.innerHTML = v(param);
    $title.textContent = TITEL[name];
    $back.hidden = !(param && ['fische', 'knoten', 'ausruestung', 'fangbuch'].includes(name)) && !UNTER_MEHR.includes(name) && name !== 'wetter';
    document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === name || (UNTER_MEHR.includes(name) && a.dataset.tab === 'mehr') || (name === 'wetter' && a.dataset.tab === 'karte')));
    if (v.after) v.after(param);
    fotosEinsetzen();
  }
  let letzteSeite = '';
  window.addEventListener('hashchange', () => {
    const neu = location.hash;
    render();
    if (!neu.startsWith('#karte') && neu !== letzteSeite) window.scrollTo({ top: 0 });
    letzteSeite = neu;
  });
  $back.addEventListener('click', () => {
    const tab = (location.hash.slice(1) || 'start').split('/')[0];
    if (history.length > 1) history.back(); else location.hash = tab === 'wetter' ? 'karte' : tab;
  });
  render();

  /* ---------- Installieren & offline ---------- */
  let installEvent = null;
  const $install = document.getElementById('install');
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; $install.hidden = false; });
  $install.addEventListener('click', async () => { if (!installEvent) return; installEvent.prompt(); await installEvent.userChoice; installEvent = null; $install.hidden = true; });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
