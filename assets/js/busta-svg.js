/* BUSTA REALISTICA: disegnata in SVG sugli stessi livelli della busta di busta.js
   (dietro, tasca, ombra, aletta, interno dell'aletta, sigillo), così l'apertura resta la stessa.
   Busta blu con fodera crema e sigillo a medaglione avorio con il logo FV dorato e i fiori (assets/img/sigillo-fv.webp), ispirata alle foto di riferimento.
   Coordinate sul foglio 1600×1120: aletta alta 704. Per il realismo: grana di carta vera (assets/img/carta-vera.webp, CC0 rawpixel).
   Effetto d'apertura: lama di luce sulla busta e bagliore caldo quando esce il biglietto; la busta resta ferma. */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), busta = document.getElementById('busta');
  if (!stage || !busta) return;
  var L = {};
  ['dietro', 'davanti', 'ombra', 'aletta', 'dentro', 'spago', 'lavanda', 'sigillo'].forEach(function (n) { L[n] = busta.querySelector('.busta__' + n); });
  var NS = 'http://www.w3.org/2000/svg';

  function caso(seme) { return function () { seme |= 0; seme = seme + 0x6D2B79F5 | 0; var t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function f1(x) { return Math.round(x * 10) / 10; }
  function pt(p) { return f1(p[0]) + ',' + f1(p[1]); }
  function svg(vb, corpo) { return '<svg class="bp" xmlns="' + NS + '" viewBox="' + vb + '" preserveAspectRatio="none" aria-hidden="true">' + corpo + '</svg>'; }
  function somma(a, b, k) { k = k == null ? 1 : k; return [a[0] + b[0] * k, a[1] + b[1] * k]; }
  function dir(gradi) { var r = gradi * Math.PI / 180; return [Math.cos(r), Math.sin(r)]; }
  function norm(v) { var l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, t) { var x = hex(a), y = hex(b); return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(x[i] + (y[i] - x[i]) * t).toString(16)).slice(-2); }).join(''); }
  function curva(p0, c1, c2, p3, n) {
    var out = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, u = 1 - t;
      out.push([u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1]]);
    }
    return out;
  }
  function poligono(pts) { return 'M' + pts.map(pt).join(' L') + ' Z'; }
  function normali(pts) {
    return pts.map(function (p, i) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = norm([b[0] - a[0], b[1] - a[1]]); return [-t[1], t[0]]; });
  }

  // ---------- forme della busta ----------
  var TIP = 700, V = 640;
  var FORME = {
    punta: 'M0,0 H1600 L838,' + (TIP - 22) + ' Q800,' + (TIP + 6) + ' 762,' + (TIP - 22) + ' Z'
  };
  var TASCA = 'M0,0 L800,' + V + ' L1600,0 V1120 H0 Z';
  var FONDO = 'M0,1120 L800,' + (V + 4) + ' L1600,1120 Z';
  var SX = 'M0,0 L800,' + V + ' L0,1120 Z', DX = 'M1600,0 L800,' + V + ' L1600,1120 Z';
  function maschera(d) {
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="' + NS + '" viewBox="0 0 1600 704" preserveAspectRatio="none"><path d="' + d + '"/></svg>') + '")';
  }

  // ---------- carte ----------
  var CARTE = {
    polvere: { c1: '#5b7fbd', c2: '#4e70ad', macchie: .004, kM: .6, bM: -.26, fibre: .6, rilievo: .7, seme: 3, bordo: '#3b5277' },
    crema:   { c1: '#fbf5ea', c2: '#e6d8bd', macchie: .006, kM: 1.1, bM: -.5, fibre: .6, rilievo: 1.2, seme: 9, bordo: '#8a7a5c' },
  };
  function filtroCarta(id, c) {
    return '<filter id="' + id + '" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="' + c.macchie + '" numOctaves="4" seed="' + c.seme + '" result="n"/>' +
      '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ' + c.kM + ' 0 0 0 ' + c.bM + '" result="na"/>' +
      '<feFlood flood-color="' + c.c2 + '"/><feComposite in2="na" operator="in" result="pig"/>' +
      '<feComposite in="pig" in2="SourceGraphic" operator="atop" result="p1"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="' + c.fibre + '" numOctaves="3" seed="' + (c.seme + 7) + '" result="rn"/>' +
      '<feDiffuseLighting in="rn" surfaceScale="' + c.rilievo + '" diffuseConstant="1.18" lighting-color="#ffffff" result="luce"><feDistantLight azimuth="225" elevation="58"/></feDiffuseLighting>' +
      '<feBlend in="p1" in2="luce" mode="multiply" result="p2"/>' +
      '<feComposite in="p2" in2="SourceAlpha" operator="in"/>' +
      '</filter>';
  }

  // ---------- id univoci per filtri e ritagli ----------
  var uid = 0;
  function nuovoId(p) { uid++; return 'bx' + uid + p; }

  // ---------- sigillo: medaglione tondo di carta avorio con il logo FV in foglia d'oro e i fiori ad acquerello
  //            (assets/img/sigillo-fv.webp, dai due riferimenti forniti), appoggiato sulla punta con ombra e un filo di spessore ----------
  var SIG_IMG = 'assets/img/sigillo-fv.webp';
  function sigillo(s) {
    var id = nuovoId('s');
    return '<svg class="bp" xmlns="' + NS + '" viewBox="0 0 200 200" aria-hidden="true"><defs>' +
      '<filter id="' + id + 'o" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>' +
      '<filter id="' + id + 'p" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.3"/></filter>' +
      '<clipPath id="' + id + 'c"><circle cx="100" cy="100" r="96"/></clipPath>' +
      // luce morbida dall'alto a sinistra, come su un cartoncino appena bombato
      '<radialGradient id="' + id + 'v" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a1d0c" stop-opacity=".12"/></radialGradient>' +
      '</defs>' +
      // ombra sulla busta
      '<circle cx="102.5" cy="105" r="96" fill="#0e0a05" opacity=".38" filter="url(#' + id + 'o)"/>' +
      '<circle cx="100.8" cy="101.8" r="96" fill="#0e0a05" opacity=".3" filter="url(#' + id + 'p)"/>' +
      // spessore del cartoncino (bordo appena più scuro sotto)
      '<circle cx="100" cy="101.2" r="96" fill="' + s.spessore + '"/>' +
      '<g clip-path="url(#' + id + 'c)"><circle cx="100" cy="100" r="96" fill="' + s.carta + '"/>' +
        '<image href="' + SIG_IMG + '" x="4" y="4" width="192" height="192"/></g>' +
      '<circle cx="100" cy="100" r="96" fill="url(#' + id + 'v)"/>' +
      '</svg>';
  }

  // ---------- la busta: blu, fodera crema, medaglione avorio e oro con il logo FV sulla punta ----------
  var BUSTA = { carta: 'polvere', fodera: 'crema', sig: { x: 800, y: 668, w: 28, carta: '#fbf5ea', spessore: '#cdb98f' } };

  // grana della carta vera (foto), fusa in sovrimpressione dentro la forma
  function grana(d, w, h) {
    var id = nuovoId('g');
    return '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath><g clip-path="url(#' + id + ')" style="mix-blend-mode:overlay" opacity=".85"><image href="assets/img/carta-vera.webp" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid slice" filter="url(#bx-gr-carta)"/></g>';
  }

  // ---------- disegno ----------
  var defs = null;
  function disegna(p) {
    uid = 0;
    var CARTA = CARTE[p.carta], FODERA = CARTE[p.fodera], ALETTA = FORME.punta;
    if (defs) defs.remove();
    defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('class', 'bp-defs'); defs.setAttribute('aria-hidden', 'true'); defs.setAttribute('width', '0'); defs.setAttribute('height', '0');
    defs.innerHTML = '<defs>' + filtroCarta('bx-carta', CARTA) + filtroCarta('bx-fodera', FODERA) +
      '<filter id="bx-sfoca-3" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '<filter id="bx-sfoca-5" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>' +
      '<filter id="bx-sfoca-6" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6"/></filter>' +
      '<filter id="bx-sfoca-12" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="12"/></filter>' +
      '<filter id="bx-sfoca-18" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="18"/></filter>' +
      '<filter id="bx-gr-carta" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="2.6 0 0 0 -1.35  2.6 0 0 0 -1.35  2.6 0 0 0 -1.35  0 0 0 0 1"/></filter>' +
      '<linearGradient id="bx-luce-aletta" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".07"/></linearGradient>' +
      '<linearGradient id="bx-luce-fondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/></linearGradient>' +
      '<linearGradient id="bx-luce-generale" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>' +
      '<linearGradient id="bx-dentro-ombra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1408" stop-opacity=".3"/><stop offset=".6" stop-color="#1b1408" stop-opacity=".04"/></linearGradient>' +
      '<clipPath id="bx-clip-aletta"><path d="' + ALETTA + '"/></clipPath></defs>';
    stage.insertBefore(defs, stage.firstChild);
    stage.classList.add('bp-svg');
    Object.keys(L).forEach(function (k) { L[k].querySelectorAll(':scope > svg.bp').forEach(function (e) { e.remove(); }); });

    L.dietro.insertAdjacentHTML('afterbegin', svg('0 0 1600 1120',
      '<g><rect width="1600" height="1120" fill="' + FODERA.c1 + '" filter="url(#bx-fodera)"/>' + grana('M0,0 H1600 V1120 H0 Z', 1600, 1120) + '</g><rect width="1600" height="1120" fill="url(#bx-dentro-ombra)"/>'));
    L.davanti.insertAdjacentHTML('afterbegin', svg('0 0 1600 1120',
      '<g>' +
      '<path d="' + TASCA + '" fill="' + CARTA.c1 + '" filter="url(#bx-carta)"/>' + grana(TASCA, 1600, 1120) +
      '<path d="' + SX + '" fill="#fff" opacity=".05"/><path d="' + DX + '" fill="#000" opacity=".06"/>' +
      '<path d="' + FONDO + '" fill="#120c04" opacity=".34" filter="url(#bx-sfoca-6)" transform="translate(0,-5)"/>' +
      '<path d="' + FONDO + '" fill="#120c04" opacity=".14" filter="url(#bx-sfoca-18)" transform="translate(0,-14)"/>' +
      '<path d="' + FONDO + '" fill="' + CARTA.c1 + '" filter="url(#bx-carta)"/>' + grana(FONDO, 1600, 1120) +
      '<path d="' + FONDO + '" fill="url(#bx-luce-fondo)"/>' +
      '<path d="M0,1120 L800,' + (V + 4) + ' L1600,1120" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>' +
      '<path d="M0,0 L800,' + V + ' L1600,0" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>' +
      '<rect width="1600" height="1120" fill="url(#bx-luce-generale)"/>' +
      '<rect x="1" y="1" width="1598" height="1118" fill="none" stroke="' + CARTA.bordo + '" stroke-opacity=".28" stroke-width="2"/>' +
      '</g>'));
    L.ombra.insertAdjacentHTML('afterbegin', svg('0 0 1600 1120',
      '<path d="' + ALETTA + '" fill="#120c04" opacity=".38" filter="url(#bx-sfoca-6)" transform="translate(0,6)"/>' +
      '<path d="' + ALETTA + '" fill="#120c04" opacity=".16" filter="url(#bx-sfoca-18)" transform="translate(4,20)"/>'));
    L.aletta.insertAdjacentHTML('afterbegin', svg('0 0 1600 704',
      '<g>' +
      '<path d="' + ALETTA + '" fill="' + CARTA.c1 + '" filter="url(#bx-carta)"/>' + grana(ALETTA, 1600, 704) +
      '<path d="' + ALETTA + '" fill="url(#bx-luce-aletta)"/>' +
      '<path d="' + ALETTA + '" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="5" clip-path="url(#bx-clip-aletta)"/>' +
      '<path d="M0,1.5 H1600" stroke="' + CARTA.bordo + '" stroke-opacity=".25" stroke-width="3"/>' + '</g>'));
    L.dentro.insertAdjacentHTML('afterbegin', svg('0 0 1600 704',
      '<g><path d="' + ALETTA + '" fill="' + FODERA.c1 + '" filter="url(#bx-fodera)"/>' + grana(ALETTA, 1600, 704) + '</g>'));
    busta.style.setProperty('--sagoma-aletta', maschera(ALETTA));
    L.sigillo.innerHTML = sigillo(p.sig);
    busta.style.setProperty('--sig-w', p.sig.w + '%');
    busta.style.setProperty('--sig-x', f1(p.sig.x / 16) + '%');
    busta.style.setProperty('--sig-y', f1(p.sig.y / 11.2) + '%');
  }

  disegna(BUSTA);

  // ---------- effetto "wow" ----------
  // bagliore caldo dietro la busta quando il biglietto esce; lama di luce che passa sulla busta e sul sigillo mentre aspetta
  var bagliore = document.createElement('span'); bagliore.className = 'busta__bagliore'; bagliore.setAttribute('aria-hidden', 'true');
  busta.insertBefore(bagliore, busta.firstChild);
  var luce = document.createElement('span'); luce.className = 'busta__luce'; luce.setAttribute('aria-hidden', 'true');
  busta.appendChild(luce);
})();
