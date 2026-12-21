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
      </section>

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
    legende.onAdd = () => { const d = L.DomUtil.create('div', 'legend'); d.innerHTML = '<i style="background:#1f78c8"></i>See <i style="background:#12a37f"></i>Fluss <i style="background:#e08a1e"></i>OSM'; return d; };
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
      <h3>Tageskarten & Vereine</h3>
      <p class="small">Tippe auf ein Gewässer: Dort findest du Links zur Tageskarten-Suche, zum Angelverein, zum Fischereiverband und zur Route. Den Link deines Vereins kannst du direkt am Gewässer speichern.</p>
      <div class="row wrap">${PLATTFORMEN.map(p => extLink(p.url, p.name, 'btn sm')).join('')}</div>
      <p class="small muted">Kartendaten © OpenStreetMap-Mitwirkende. Gewässerangaben ohne Gewähr – Fischereirechte und Zugang immer vor Ort klären.</p>
    </section>
    <section class="card"><h3>Gewässerliste</h3>
      <ul class="list">${GEWAESSER.map(g => `<li><a href="#karte/${g.id}">${esc(g.name)}</a> <small class="muted">${esc(g.typ)} · ${esc(g.bezirk)}</small></li>`).join('')}</ul>
    </section>`;
  views.karte.after = (id) => {
    document.getElementById('mapslot').appendChild($mapWrap);
    initMap();
    setTimeout(() => {
      map.invalidateSize();
      if (id && markers[id]) {
        map.setView([markers[id].g.lat, markers[id].g.lon], 11, { animate: false });
        map.panBy([0, -Math.round(map.getSize().y * 0.3)], { animate: false });
        markers[id].m.addTo(map).openPopup();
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

  function alleIndizes(w, nr) {
    const wasserGeschaetzt = BEISS.wasserSchaetzen(w, w.tage[nr].datum);
    const wasser = store.get('wasserManuell', null) ?? wasserGeschaetzt;
    const tagDatum = new Date(w.tage[nr].datum + 'T12:00:00');
    const liste = FISCHE.map(f => ({ f, p: BEISSPROFIL[f.id], r: BEISS.tag(BEISSPROFIL[f.id], w, nr, wasser), geschont: L_.istGeschont(f, tagDatum) }))
      .sort((a, b) => (a.geschont - b.geschont) || (b.r.wert - a.r.wert));
    return { liste, wasser, wasserGeschaetzt };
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

  views.beissindex = () => {
    const ort = ortAktuell();
    const optionen = GEWAESSER.map(g => `<option value="${g.id}" ${ort.id === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('');
    return `
      <section class="card">
        <div class="row">
          <select id="b-ort" aria-label="Ort">
            <option value="">📍 ${esc(ort.id ? 'Gewässer wählen' : ort.name)}</option>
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
      const g = GEWAESSER.find(x => x.id === v);
      if (g) { store.set('beissOrt', { id: g.id, name: g.name, lat: g.lat, lon: g.lon }); render(); }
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
    const { liste, wasser, wasserGeschaetzt } = alleIndizes(w, nr);
    const t = w.tage[nr];
    const i12 = w.zeit.findIndex(z => z.startsWith(t.datum)) + 12;
    const dp = w.druck[i12] - w.druck[i12 - 12];
    const mond = BEISS.mondphase(new Date(t.datum + 'T12:00:00'));
    const hm = x => uhr(Math.floor(x)) + ':' + String(Math.round((x % 1) * 60)).padStart(2, '0');
    const manuell = store.get('wasserManuell', null) !== null;
    $w.innerHTML = `
      <div class="wx">
        <div><span>Luft</span><b>${Math.round(w.temp[i12])} °C</b></div>
        <div><span>Wasser${manuell ? '' : ' (geschätzt)'}</span><b>~${wasser} °C</b></div>
        <div><span>Luftdruck</span><b>${Math.round(w.druck[i12])} hPa ${dp < -0.5 ? '↘' : dp > 0.5 ? '↗' : '→'}</b></div>
        <div><span>Wind</span><b>${Math.round(w.wind[i12])} m/s</b></div>
        <div><span>Bewölkung</span><b>${Math.round(w.wolken[i12])} %</b></div>
        <div><span>Mond</span><b>${mond.symbol} ${esc(mond.name)}</b></div>
      </div>
      <p class="small muted">${esc(ort.name)} · ☀️ ${hm(t.sonnenauf)}–${hm(t.sonnenunter)} Uhr${res.alt ? ' · ⚠︎ offline, letzter Stand' : ''}</p>
      <details class="wasser"><summary>Wassertemperatur selbst gemessen?</summary>
        <div class="row"><input type="number" id="b-wasser" min="0" max="35" step="0.5" inputmode="decimal" placeholder="z. B. ${wasserGeschaetzt}" value="${manuell ? wasser : ''}" aria-label="Wassertemperatur °C">
        <button class="btn" id="b-wasser-ok">Übernehmen</button>${manuell ? '<button class="btn" id="b-wasser-weg">Schätzen</button>' : ''}</div>
        <p class="small muted">Die Schätzung aus der Lufttemperatur ist grob – ein Thermometer im Wasser macht den Index deutlich genauer.</p>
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

  /* ---------- Router ---------- */
  const TITEL = { start: "Angel Bro's", schonzeiten: 'Schonzeiten Bayern', fische: 'Fischlexikon', knoten: 'Angelknoten', ausruestung: 'Ausrüstung', karte: 'Gewässerkarte', quiz: 'Prüfungstraining', beissindex: 'Beißindex' };

  function render() {
    const [tab, param] = (location.hash.slice(1) || 'start').split('/');
    const v = views[tab] || views.start;
    const name = views[tab] ? tab : 'start';
    if (name !== 'quiz' && quiz && quiz.i >= quiz.fragen.length) quiz = null;
    $view.innerHTML = v(param ? decodeURIComponent(param) : undefined);
    $title.textContent = TITEL[name];
    $back.hidden = !(param && ['fische', 'knoten', 'ausruestung'].includes(name)) && name !== 'quiz';
    document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === name || (name === 'quiz' && a.dataset.tab === 'start')));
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
    if (history.length > 1) history.back(); else location.hash = tab === 'quiz' ? 'start' : tab;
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
