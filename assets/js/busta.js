(function () {
  'use strict';
  var stage = document.getElementById('stage');
  var busta = document.getElementById('busta');
  var lettera = stage.querySelector('.busta__lettera');
  var sito = document.getElementById('sito');
  var hint = document.getElementById('hint');
  var richiudiFisso = document.getElementById('richiudi');
  var carta = sito.querySelector('.invito-carta');            // il biglietto vero della home
  var ridotto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var k = ridotto ? 0 : 1;          // moltiplicatore dei tempi
  var VOLO = 1700;                  // durata del volo verso la pagina (ms)
  var occupato = false, aperta = false, pronta = false, inAttesa = false;
  var volo = null;

  // segnaposto invisibile: tiene il posto del biglietto in home mentre il biglietto è nella busta
  var posto = document.createElement('div');
  posto.className = 'invito-carta invito-carta--posto';
  posto.setAttribute('aria-hidden', 'true');

  function dopo(ms, fn) { setTimeout(fn, ms * k); }

  // La canzone: parte all'apertura con una dissolvenza; il pulsante ♪ la spegne (la scelta si ricorda)
  var musica = document.getElementById('musica'), btnMusica = document.getElementById('btn-musica');
  var VOLUME = .6, rampa = null, spenta = false;
  try { spenta = localStorage.getItem('musica') === 'spenta'; } catch (e) {}
  // iPhone/iPad: il volume non si può cambiare da codice (resta sempre 1), quindi niente dissolvenze, si ferma e basta
  var volumeRegolabile = (function () { try { var a = document.createElement('audio'); a.volume = .5; return a.volume === .5; } catch (e) { return false; } })();
  // dissolvenza a passi contati: finisce sempre, anche se il browser ignora il volume
  function dissolvi(fino, ms, poi) {
    clearInterval(rampa);
    if (!volumeRegolabile) { if (poi) poi(); return; }
    var da = musica.volume, passi = Math.max(1, Math.round(ms / 50)), n = 0;
    rampa = setInterval(function () {
      n++;
      musica.volume = Math.max(0, Math.min(1, da + (fino - da) * n / passi));
      if (n >= passi) { clearInterval(rampa); if (poi) poi(); }
    }, 50);
  }
  function suona() {
    if (!musica || spenta) return;
    if (musica.paused && volumeRegolabile) musica.volume = 0;
    var p = musica.play();
    if (p && p.then) p.then(function () {
      if (spenta) { musica.pause(); return; }   // spenta mentre stava partendo
      dissolvi(VOLUME, 2500);
    }).catch(function () {});
  }
  function abbassa(ms) { if (musica && !musica.paused) dissolvi(0, ms, function () { musica.pause(); }); }
  function aggiornaBtnMusica() {
    btnMusica.classList.toggle('is-spenta', spenta);
    btnMusica.setAttribute('aria-pressed', spenta);
    btnMusica.setAttribute('aria-label', spenta ? 'Accendi la musica' : 'Spegni la musica');
  }
  if (musica && btnMusica) {
    musica.addEventListener('error', function () { btnMusica.remove(); musica = null; });   // file mancante: niente pulsante
    btnMusica.addEventListener('click', function () {
      spenta = !spenta;
      try { localStorage.setItem('musica', spenta ? 'spenta' : 'accesa'); } catch (e) {}
      aggiornaBtnMusica();
      if (spenta) abbassa(400); else suona();
    });
    aggiornaBtnMusica();
  }

  // Il browser, ricaricando, riporta lo scroll dov'era (o all'ancora #… dell'URL): sotto la busta
  // non si vede, ma all'apertura si finirebbe a metà pagina. Si riparte sempre dalla partecipazione.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function inCima() {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }

  function mettiNellaBusta() {
    carta.parentNode.insertBefore(posto, carta);
    lettera.appendChild(carta);
    lettera.style.visibility = '';
  }

  // All'avvio, a font caricati (common.js ha già adattato le righe), il biglietto entra nella busta
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
    mettiNellaBusta();
    sito.classList.remove('nascosto'); sito.classList.add('trasparente');   // impaginato ora, invisibile sotto la busta
    pronta = true;
    if (inAttesa) apri();
  });

  // Il biglietto esce dalla busta e cresce fino al suo posto nella pagina: è lui la prima pagina
  function vola() {
    inCima();                                                 // il biglietto deve atterrare in cima alla pagina
    sito.style.willChange = 'opacity';                        // dissolvenza su un livello a parte: più fluida
    var r0 = carta.getBoundingClientRect();
    sito.inert = false;
    sito.classList.remove('trasparente');                     // il sito compare in dissolvenza
    var r1 = posto.getBoundingClientRect();
    volo = document.createElement('div');
    volo.className = 'volo';
    volo.style.left = r0.left + 'px'; volo.style.top = r0.top + 'px'; volo.style.width = r0.width + 'px';
    document.body.appendChild(volo);
    volo.appendChild(carta);                                 // stessa larghezza di prima: nessuno scatto
    lettera.style.visibility = 'hidden';
    void volo.offsetWidth;
    volo.style.transition = ridotto ? 'none' : ['left', 'top', 'width'].map(function (p) { return p + ' ' + VOLO + 'ms cubic-bezier(.45,.05,.2,1)'; }).join(', ');
    volo.style.left = r1.left + 'px'; volo.style.top = r1.top + 'px'; volo.style.width = r1.width + 'px';
    stage.classList.add('uscita');                           // busta e sfondo svaniscono, il sito compare sotto
  }

  // Arrivato: il biglietto prende il posto del segnaposto, nella stessa identica posizione
  function atterra() {
    posto.parentNode.replaceChild(carta, posto);
    if (volo) { volo.remove(); volo = null; }
    sito.style.willChange = '';
    stage.hidden = true; aperta = true; occupato = false;
    document.body.classList.remove('bloccato');
    richiudiFisso.hidden = false;
    var logo = sito.querySelector('.nav__logo'); if (logo) logo.focus({ preventScroll: true });
  }

  function apri() {
    if (!occupato && !aperta) {   // dentro il click: è il momento in cui il browser lascia partire l'audio
      suona();
      if (musica && btnMusica) btnMusica.hidden = false;
    }
    if (!pronta) { inAttesa = true; return; }
    inAttesa = false;
    if (occupato || aperta) return;
    occupato = true;
    inCima();
    hint.style.opacity = 0;
    stage.classList.add('s1');                                // il sigillo si stacca
    dopo(500, function () { stage.classList.add('s2'); });    // l'aletta si apre
    dopo(1250, function () { stage.classList.add('s3'); });   // il biglietto sale ed esce dalla busta
    dopo(2300, vola);                                         // tutto fuori: vola verso la pagina
    dopo(2300 + VOLO + 80, atterra);
  }

  function chiudi() {
    if (occupato || !aperta) return;
    occupato = true; aperta = false;
    abbassa(1500);
    inCima();
    richiudiFisso.hidden = true;
    document.body.classList.add('bloccato');
    sito.classList.add('trasparente'); sito.inert = true;
    mettiNellaBusta();                                        // il biglietto torna nella lettera, ancora fuori dalla busta
    stage.hidden = false;
    void stage.offsetWidth;                                   // forza il reflow prima di togliere "uscita"
    stage.classList.remove('uscita');
    dopo(700, function () { stage.classList.remove('s3'); });   // rientra nella busta
    dopo(1500, function () { stage.classList.remove('s2'); });  // l'aletta si richiude
    dopo(2200, function () { stage.classList.remove('s1'); });  // il sigillo si risigilla
    dopo(2900, function () { hint.style.opacity = 1; occupato = false; busta.focus({ preventScroll: true }); });
  }

  busta.addEventListener('click', apri);
  busta.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apri(); }
  });
  document.querySelectorAll('[data-richiudi]').forEach(function (b) { b.addEventListener('click', function () {
    var menu = document.querySelector('.nav__menu'); if (menu) menu.classList.remove('is-open');
    chiudi();
  }); });
})();
