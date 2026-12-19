(function () {
  'use strict';

  // ---- Configurazione ---------------------------------------------------------
  // Google Form "Ci sarai?". Per precompilare nome e numero di giocatore servono gli id dei campi (entry.XXXX):
  // nel form → ⋮ → "Ottieni link precompilato", compila i due campi, copia il link e prendi i due "entry.…"
  var FORM = { url: 'https://docs.google.com/forms/d/1Jdj8ftyOJkd56ZJkbd_2I8ksS0ZXs066I9ru7IHeKyQ/viewform', campoNome: '', campoId: '' };

  // ---- Font della partecipazione: in prova (prima / ora / proposta), poi se ne tiene uno ----
  // (i colori sono definitivi: sabbia calda. Il selettore dei temi è diventato questo)
  var FONT = [['prima', '1 · Font di prima'], ['ora', '2 · Font di ora'], ['proposta', '3 · Font proposto']];
  var root = document.documentElement;
  function fontCorrente() { var f = root.getAttribute('data-font'); return f === 'prima' || f === 'proposta' ? f : 'ora'; }
  function applicaFont(f, primaVolta) {
    if (f === 'ora') root.removeAttribute('data-font'); else root.setAttribute('data-font', f);
    try { localStorage.setItem('font', f); } catch (e) {}
    document.querySelectorAll('.tema button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-font') === f); });
    if (primaVolta) return;
    adattaRighe(true);                                         // subito, e di nuovo quando il font nuovo è arrivato
    void document.body.offsetWidth;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { adattaRighe(true); });
  }
  var slots = document.querySelectorAll('[data-tema-slot]');
  slots.forEach(function (slot) {
    slot.classList.add('tema'); slot.setAttribute('role', 'group'); slot.setAttribute('aria-label', 'Font della partecipazione');
    var l = document.createElement('span'); l.className = 'tema__label'; l.textContent = 'Font'; slot.appendChild(l);
    FONT.forEach(function (x) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-font', x[0]); b.textContent = String(FONT.indexOf(x) + 1);
      b.setAttribute('aria-label', x[1]); b.title = x[1]; b.addEventListener('click', function () { applicaFont(x[0]); });
      slot.appendChild(b);
    });
  });
  if (slots.length) applicaFont(fontCorrente(), true);

  // ---- Partecipazione: ogni riga larga quanto nell'immagine originale --------
  // data-fit raggruppa le righe con lo stesso stile; data-larghezza (frazione della carta) sta sulla riga di riferimento
  var SCALA_TESTO = 1.08;   // testo un po' più grande dell'originale (8/12/2026): 1 = stessa larghezza dell'immagine
  function adattaRighe(forza) {   // forza: rifà il calcolo (quando arrivano i font veri, prima si misurava il font di riserva)
    document.querySelectorAll('.invito-carta').forEach(function (carta) {
      var W = carta.clientWidth; if (W < 200 || (carta.dataset.adattata && forza !== true)) return;
      carta.dataset.adattata = '1';
      var gruppi = {};
      carta.querySelectorAll('[data-fit]').forEach(function (el) { (gruppi[el.dataset.fit] = gruppi[el.dataset.fit] || []).push(el); });
      Object.keys(gruppi).forEach(function (k) {
        var els = gruppi[k], ref = els.filter(function (e) { return e.dataset.larghezza; })[0];
        if (!ref) return;
        els.forEach(function (e) { e.style.fontSize = ''; });
        var base = parseFloat(getComputedStyle(ref).fontSize), larga = ref.offsetWidth;
        if (!base || !larga) return;
        var cqw = base * (W * parseFloat(ref.dataset.larghezza) * SCALA_TESTO / larga) / W * 100;
        els.forEach(function (e) { e.style.fontSize = cqw.toFixed(3) + 'cqw'; });
      });
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { adattaRighe(true); });
  window.addEventListener('load', function () { adattaRighe(true); });
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function () { adattaRighe(); });   // serve solo se all'inizio il biglietto non aveva ancora una larghezza
    document.querySelectorAll('.invito-carta').forEach(function (c) { ro.observe(c); });
  }

  // ---- Invito personale: ?invito=ID (nomi cifrati in assets/js/inviti.js) ----
  // L'ID è la chiave: senza ID valido nessun nome è leggibile, nemmeno dal sorgente.
  var params = new URLSearchParams(location.search);
  var id = (params.get('invito') || '').replace(/\D/g, '');
  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function apriInvito() {
    var I = window.INVITI, c = window.crypto && window.crypto.subtle;
    if (!id || !I || !c) return Promise.resolve(null);
    var enc = new TextEncoder();
    return c.importKey('raw', enc.encode(id), 'PBKDF2', false, ['deriveBits'])
      .then(function (k) { return c.deriveBits({ name: 'PBKDF2', salt: enc.encode(I.sale), iterations: I.iterazioni, hash: 'SHA-256' }, k, 512); })
      .then(function (bits) {
        var voce = I.voci[hex(bits.slice(0, 32))];
        if (!voce) return null;
        var dati = b64(voce);
        return c.importKey('raw', bits.slice(32), 'AES-GCM', false, ['decrypt'])
          .then(function (key) { return c.decrypt({ name: 'AES-GCM', iv: dati.slice(0, 12) }, key, dati.slice(12)); })
          .then(function (chiaro) { return JSON.parse(new TextDecoder().decode(chiaro)); });
      })
      .catch(function () { return null; });
  }
  apriInvito().then(function (inv) {
    if (!inv) return;
    document.querySelectorAll('[data-ospite]').forEach(function (el) { el.textContent = inv.n; });
    document.querySelectorAll('[data-giocatore]').forEach(function (el) { el.textContent = 'n° ' + id; el.hidden = false; });   // numero di giocatore = ID
    document.querySelectorAll('[data-saluto]').forEach(function (el) {
      el.textContent = inv.n + (inv.p ? ', ci sarete?' : ', ci sarai?'); el.hidden = false;
    });
    if (FORM.campoNome) document.querySelectorAll('[data-form]').forEach(function (a) {
      var u = FORM.url + (FORM.url.indexOf('?') >= 0 ? '&' : '?') + 'usp=pp_url&' + FORM.campoNome + '=' + encodeURIComponent(inv.n);
      if (FORM.campoId) u += '&' + FORM.campoId + '=' + id;
      a.href = u;
    });
  });

  // ---- Menu mobile -----------------------------------------------------------
  var toggle = document.querySelector('.nav__toggle');
  var menu = document.querySelector('.nav__menu');
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open);
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) { menu.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  // ---- Scrollspy: evidenzia la sezione corrente ------------------------------
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav__link'));
  var sezioni = links.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
  function setActive(id) {
    links.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  function spy() {
    var y = window.scrollY + window.innerHeight * 0.35, cur = sezioni[0];
    sezioni.forEach(function (s) { if (s.offsetTop <= y) cur = s; });
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) cur = sezioni[sezioni.length - 1];
    if (cur) setActive(cur.id);
  }
  window.addEventListener('scroll', spy, { passive: true });
  window.addEventListener('resize', spy);
  spy();

  // ---- Comparsa allo scroll --------------------------------------------------
  var rev = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    rev.forEach(function (el) { io.observe(el); });
  } else rev.forEach(function (el) { el.classList.add('is-in'); });

  // ---- Copia IBAN ------------------------------------------------------------
  document.querySelectorAll('[data-copia]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var testo = document.querySelector(btn.getAttribute('data-copia')).textContent.replace(/\s+/g, '');
      var fatto = function () {
        var orig = btn.textContent; btn.textContent = 'Copiato!'; btn.classList.add('is-ok');
        setTimeout(function () { btn.textContent = orig; btn.classList.remove('is-ok'); }, 2000);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(testo).then(fatto);
      else { var t = document.createElement('textarea'); t.value = testo; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); fatto(); } catch (e) {} t.remove(); }
    });
  });

  // ---- Countdown -------------------------------------------------------------
  var cd = document.querySelector('[data-countdown]');
  if (cd) {
    var meta = new Date('2027-06-19T11:00:00+02:00').getTime();
    var tick = function () {
      var d = Math.max(0, meta - Date.now()), g = Math.floor(d / 864e5), o = Math.floor(d % 864e5 / 36e5), m = Math.floor(d % 36e5 / 6e4), s = Math.floor(d % 6e4 / 1e3);
      cd.innerHTML = [[g, g === 1 ? 'alba' : 'albe'], [o, 'ore'], [m, 'minuti'], [s, 'secondi']].map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
    };
    tick(); setInterval(tick, 1000);
  }
  // ---- Programma della giornata: la linea si riempie con il passare delle ore -----
  // Anteprima: ?ora=2027-06-19T14:30 simula un orario (ora italiana)
  var tlEl = document.querySelector('[data-timeline]');
  if (tlEl) {
    var tlVoci = Array.prototype.slice.call(tlEl.querySelectorAll('.timeline__voce'));
    var tlLinea = tlEl.querySelector('.timeline__linea');
    var tlOre = tlVoci.map(function (v) { return new Date(v.getAttribute('data-ora')).getTime(); });
    var tlFine = new Date('2027-06-20T00:00:00+02:00').getTime();      // a mezzanotte la giornata è conclusa
    var simulata = params.get('ora');
    var tlAdesso = function () {
      if (simulata) { var t = new Date(/[+-]\d\d:\d\d$|Z$/.test(simulata) ? simulata : simulata + '+02:00').getTime(); if (!isNaN(t)) return t; }
      return Date.now();
    };
    var aggiornaTimeline = function () {
      var now = tlAdesso();
      var centri = tlVoci.map(function (v) { var p = v.querySelector('.timeline__punto'); return v.offsetTop + p.offsetTop + p.offsetHeight / 2; });
      var primo = centri[0], ultimo = centri[centri.length - 1];
      tlLinea.style.setProperty('--da', primo + 'px');
      tlLinea.style.setProperty('--lunga', (ultimo - primo) + 'px');
      var y = primo;
      tlVoci.forEach(function (v, i) {
        var passata = now >= tlOre[i];
        var prossima = i + 1 < tlOre.length ? tlOre[i + 1] : tlFine;
        v.classList.toggle('is-passata', passata);
        var corrente = passata && now < prossima;
        v.classList.toggle('is-corrente', corrente);
        if (corrente) v.setAttribute('aria-current', 'time'); else v.removeAttribute('aria-current');
        if (passata) y = i + 1 < centri.length ? centri[i] + (centri[i + 1] - centri[i]) * Math.min(1, (now - tlOre[i]) / (tlOre[i + 1] - tlOre[i])) : ultimo;
      });
      tlLinea.style.setProperty('--pieno', Math.max(0, y - primo) + 'px');
    };
    aggiornaTimeline();
    setInterval(aggiornaTimeline, 60000);
    window.addEventListener('resize', aggiornaTimeline);
    window.addEventListener('load', aggiornaTimeline);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(aggiornaTimeline);
  }

  // ---- Tredici stagioni: il rullino delle nostre foto e la linea del tempo che scorre con lui ----
  // Facoltativo per chi visita: il rullino scorre di lato, la pagina continua a scorrere in verticale.
  var rullino = document.querySelector('[data-rullino]');
  if (rullino) {
    var scorri = rullino.querySelector('.rullino__scorri');
    var fotogrammi = Array.prototype.slice.call(rullino.querySelectorAll('.rullino__fotogramma'));
    var frecce = rullino.querySelectorAll('.rullino__freccia');
    var righello = rullino.querySelector('.tempo__righello'), anniTempo = Array.prototype.slice.call(rullino.querySelectorAll('.tempo__anno'));
    var posizioni = fotogrammi.map(function (li) { return parseFloat(li.getAttribute('data-pos')); });
    var foto = fotogrammi.filter(function (li) { return li.querySelector('.rullino__foto'); });   // l'ultimo fotogramma non ha foto
    var attuale = 0, inCoda = false;
    var usato = function () { rullino.classList.add('is-usato'); };
    var centroDi = function (el) { var r = el.getBoundingClientRect(), s = scorri.getBoundingClientRect(); return r.left - s.left + scorri.scrollLeft + r.width / 2; };
    var vaiA = function (i) { scorri.scrollTo({ left: centroDi(fotogrammi[Math.max(0, Math.min(fotogrammi.length - 1, i))]) - scorri.clientWidth / 2, behavior: 'smooth' }); };

    // dove siamo: il fotogramma al centro prende colore, il righello si sposta sull'anno (anche a metà tra due foto)
    var aggiorna = function () {
      inCoda = false;
      if (!scorri.clientWidth) return;
      var centri = fotogrammi.map(centroDi), x = scorri.scrollLeft + scorri.clientWidth / 2, best = 0;
      centri.forEach(function (c, i) { if (Math.abs(c - x) < Math.abs(centri[best] - x)) best = i; });
      attuale = best;
      fotogrammi.forEach(function (li, k) { li.classList.toggle('is-centro', k === best); });
      var pos = posizioni[0];
      if (x >= centri[centri.length - 1]) pos = posizioni[posizioni.length - 1];
      else for (var i = 0; i < centri.length - 1; i++) if (x >= centri[i] && x < centri[i + 1]) { pos = posizioni[i] + (posizioni[i + 1] - posizioni[i]) * (x - centri[i]) / (centri[i + 1] - centri[i]); break; }
      var passo = anniTempo[1].offsetLeft - anniTempo[0].offsetLeft;
      righello.style.transform = 'translateX(' + (-(pos - 2014) * passo).toFixed(1) + 'px)';
      var anno = Math.floor(pos);
      anniTempo.forEach(function (b) { b.classList.toggle('is-attivo', Number(b.getAttribute('data-anno')) === anno); });
      frecce[0].disabled = scorri.scrollLeft < 4;
      frecce[1].disabled = scorri.scrollLeft > scorri.scrollWidth - scorri.clientWidth - 4;
    };
    scorri.addEventListener('scroll', function () {
      if (scorri.scrollLeft > 30) usato();
      if (!inCoda) { inCoda = true; requestAnimationFrame(aggiorna); }
    }, { passive: true });
    frecce.forEach(function (fr, k) { fr.addEventListener('click', function () { vaiA(attuale + (k ? 1 : -1)); usato(); }); });
    // toccando un anno ci si va (se in quell'anno non ci sono foto, alla prima che viene dopo)
    anniTempo.forEach(function (b) {
      b.addEventListener('click', function () {
        var y = Number(b.getAttribute('data-anno')), i = posizioni.findIndex(function (p) { return p >= y; });
        vaiA(i < 0 ? fotogrammi.length - 1 : i); usato();
      });
    });

    // col mouse si può anche trascinare il rullino
    var trascina = null;
    scorri.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      trascina = { x: e.clientX, left: scorri.scrollLeft, mosso: false };
    });
    window.addEventListener('pointermove', function (e) {
      if (!trascina) return;
      var dx = e.clientX - trascina.x;
      if (!trascina.mosso && Math.abs(dx) > 5) { trascina.mosso = true; scorri.classList.add('is-trascinato'); usato(); }
      if (trascina.mosso) scorri.scrollLeft = trascina.left - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!trascina) return;
      var mosso = trascina.mosso; trascina = null;
      if (!mosso) return;
      scorri.classList.remove('is-trascinato');
      scorri.addEventListener('click', function (ev) { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true });   // il rilascio non apre la foto
      setTimeout(function () { vaiA(attuale); }, 0);
    });

    // foto ingrandita: tocco → si apre; frecce, swipe o tastiera per sfogliare; Esc o tocco fuori per chiudere
    var lb = rullino.parentNode.querySelector('.lb'), lbFoto = lb.querySelector('.lb__foto'), lbAnno = lb.querySelector('.lb__anno');
    var lbFrecce = lb.querySelectorAll('.lb__freccia'), lbI = 0;
    var lbConta = lb.querySelector('.lb__conta');
    var mostra = function (i) {
      lbI = Math.max(0, Math.min(foto.length - 1, i));
      var b = foto[lbI].querySelector('.rullino__foto');
      lbFoto.src = b.getAttribute('data-grande'); lbFoto.width = b.getAttribute('data-gw'); lbFoto.height = b.getAttribute('data-gh');
      lbFoto.alt = b.querySelector('img').alt;
      lbAnno.textContent = foto[lbI].getAttribute('data-anno');
      lbConta.textContent = (lbI + 1) + ' / ' + foto.length;
      lbFrecce[0].disabled = lbI === 0; lbFrecce[1].disabled = lbI === foto.length - 1;
    };
    foto.forEach(function (li, i) {
      li.querySelector('.rullino__foto').addEventListener('click', function () {
        usato(); mostra(i);
        if (lb.showModal) lb.showModal(); else window.open(li.querySelector('.rullino__foto').getAttribute('data-grande'), '_blank');
      });
    });
    var swipato = false;
    lb.addEventListener('click', function (e) {
      if (swipato) { swipato = false; return; }   // il click che segue uno swipe non chiude la foto
      var azione = e.target.closest('[data-lb]');
      if (azione) { var a = azione.getAttribute('data-lb'); if (a === 'chiudi') lb.close(); else mostra(lbI + Number(a)); return; }
      if (!e.target.closest('.lb__figura')) lb.close();
    });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') mostra(lbI - 1); if (e.key === 'ArrowRight') mostra(lbI + 1); });
    lb.addEventListener('close', function () { vaiA(fotogrammi.indexOf(foto[lbI])); });
    var tocco = null;
    lb.addEventListener('pointerdown', function (e) { tocco = [e.clientX, e.clientY]; });
    lb.addEventListener('pointerup', function (e) {
      if (!tocco) return;
      var dx = e.clientX - tocco[0], dy = e.clientY - tocco[1]; tocco = null;
      swipato = Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy);
      if (swipato) mostra(lbI + (dx < 0 ? 1 : -1));
    });

    window.addEventListener('resize', aggiorna);
    window.addEventListener('load', aggiorna);
    if ('ResizeObserver' in window) new ResizeObserver(aggiorna).observe(rullino);   // le foto caricate cambiano le misure
    aggiorna();
  }
})();
