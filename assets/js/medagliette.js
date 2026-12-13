// Le medagliette nel programma (alle 11:00): toccandone una si stacca dalla catenella, si avvicina e gira in orizzontale,
// così si legge la frase incisa. Un altro tocco (o Esc) la rimanda al suo posto.
(function () {
  var FRASE = 'Sei la ragione più profonda di ogni mio gesto. 19-06-14';
  var DURATA = 750;
  var ridotto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var aperta = null;   // { tasto, img, velo, copia }

  // dove e quanto grande sta la piastrina, girata in orizzontale al centro dello schermo
  function arrivo(img) {
    var r = img.getBoundingClientRect();
    var lunga = Math.min(window.innerWidth * .9, window.innerHeight * .9, 560);   // lato lungo, ora in orizzontale
    var largh = lunga * img.naturalWidth / img.naturalHeight || lunga * 60 / 106;
    return { r: r, largh: largh };
  }

  function apri(tasto) {
    if (aperta) return;
    var img = tasto.querySelector('img');
    var a = arrivo(img), r = a.r;
    var velo = document.createElement('div');
    velo.className = 'medaglia-vicina';
    velo.setAttribute('role', 'dialog');
    velo.setAttribute('aria-label', 'La medaglietta: ' + FRASE);
    var copia = document.createElement('img');
    copia.src = img.getAttribute('data-vicina') || img.src; copia.alt = FRASE;   // da vicino: la versione con la frase ben marcata
    copia.className = 'medaglia-vicina__foto';
    copia.style.width = a.largh + 'px';
    velo.appendChild(copia);
    var chiudi = document.createElement('button');
    chiudi.type = 'button'; chiudi.className = 'medaglia-vicina__chiudi'; chiudi.setAttribute('aria-label', 'Rimetti a posto la medaglietta'); chiudi.textContent = '×';
    velo.appendChild(chiudi);
    document.body.appendChild(velo);

    // parte da dov'è adesso: stessa posizione, stessa grandezza, stessa inclinazione
    var dx = r.left + r.width / 2 - window.innerWidth / 2, dy = r.top + r.height / 2 - window.innerHeight / 2;
    var s = img.offsetWidth / a.largh;
    var giro = parseFloat(getComputedStyle(tasto).getPropertyValue('--giro')) || 0;
    var m = /matrix\(([^,]+),([^,]+)/.exec(getComputedStyle(tasto).transform);   // nel programma sono anche aperte a ventaglio
    if (m) giro += Math.atan2(parseFloat(m[2]), parseFloat(m[1])) * 180 / Math.PI;
    copia.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ') rotate(' + giro + 'deg)';
    void copia.offsetWidth;
    tasto.classList.add('is-via');
    velo.classList.add('is-aperta');
    copia.style.transition = ridotto ? 'none' : 'transform ' + DURATA + 'ms cubic-bezier(.3,.9,.3,1.05)';
    copia.style.transform = 'translate(0,0) scale(1) rotate(-90deg)';
    aperta = { tasto: tasto, velo: velo, copia: copia, partenza: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ') rotate(' + giro + 'deg)' };
    velo.addEventListener('click', rimetti);
    chiudi.focus({ preventScroll: true });
  }

  function rimetti() {
    if (!aperta) return;
    var o = aperta; aperta = null;
    o.velo.classList.remove('is-aperta');
    o.copia.style.transition = ridotto ? 'none' : 'transform ' + (DURATA * .8) + 'ms cubic-bezier(.5,0,.4,1)';
    o.copia.style.transform = o.partenza;
    setTimeout(function () {
      o.tasto.classList.remove('is-via');
      o.velo.remove();
      o.tasto.focus({ preventScroll: true });
    }, ridotto ? 0 : DURATA * .8);
  }

  document.querySelectorAll('.medagliette--leggibili .medaglietta').forEach(function (tasto) {
    tasto.addEventListener('click', function (e) { e.stopPropagation(); apri(tasto); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') rimetti(); });
  window.addEventListener('resize', rimetti);
  window.addEventListener('scroll', rimetti, { passive: true });   // nel programma la pagina scorre: torna al suo posto
})();
