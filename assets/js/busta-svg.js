/* BUSTA REALISTICA: disegnata in SVG sugli stessi livelli della busta di busta.js
   (dietro, tasca, ombra, aletta, interno dell'aletta, sigillo), così l'apertura resta la stessa.
   Busta blu con fodera crema e sigillo tondo avorio con il logo FV (assets/img/logo.webp), ispirata alle foto di riferimento.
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

  // ---------- sigillo di ceralacca: bordo colato irregolare, campo pressato con anello sottile e,
  //            in rilievo, il solo monogramma FV del logo (assets/img/monogramma-fv.webp, estratto da logo.webp) ----------
  var MONO = 'assets/img/monogramma-fv.webp';
  // contorno della cera: cerchio con qualche ondulazione morbida (sempre uguale grazie al seme)
  function bordoCera(seme, r) {
    var rnd = caso(seme), arm = [], pts = [], n = 96, i;
    for (var k = 2; k <= 7; k++) arm.push([k, (rnd() - .5) * (k < 4 ? 5 : 2.4), rnd() * 6.28]);
    for (i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2, rr = r;
      arm.forEach(function (q) { rr += q[1] * Math.sin(q[0] * a + q[2]); });
      pts.push([100 + rr * Math.cos(a), 100 + rr * Math.sin(a)]);
    }
    var d = 'M' + pt(pts[0]);
    for (i = 0; i < n; i++) {  // Catmull-Rom -> Bézier
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += ' C' + pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]) + ' ' + pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]) + ' ' + pt(p2);
    }
    return d + ' Z';
  }
  function sigillo(s) {
    var id = nuovoId('s'), B = bordoCera(s.seme, 88), M = s.mono, xy = 'x="' + (100 - M / 2) + '" y="' + (100 - M / 2) + '" width="' + M + '" height="' + M + '"';
    var luce = '<feDistantLight azimuth="225" elevation="48"/>', amb = (1 - s.ombra) * .75;
    var fn = ['R', 'G', 'B'].map(function (c) { return '<feFunc' + c + ' type="linear" slope="' + s.ombra + '" intercept="' + amb + '"/>'; }).join('');
    return '<svg class="bp" xmlns="' + NS + '" viewBox="0 0 200 200" aria-hidden="true"><defs>' +
      // mappa delle altezze (grigi) -> cera illuminata: colore, ombre morbide, riflesso
      '<filter id="' + id + 'r" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">' +
        '<feColorMatrix in="SourceGraphic" type="luminanceToAlpha" result="h0"/><feGaussianBlur in="h0" stdDeviation="1.1" result="h"/>' +
        '<feDiffuseLighting in="h" surfaceScale="4" diffuseConstant="1.25" lighting-color="#fff" result="d0">' + luce + '</feDiffuseLighting>' +
        '<feComponentTransfer in="d0" result="dif">' + fn + '</feComponentTransfer>' +
        '<feSpecularLighting in="h" surfaceScale="4" specularConstant="' + s.spec + '" specularExponent="18" lighting-color="' + s.riflesso + '" result="spe">' + luce + '</feSpecularLighting>' +
        '<feFlood flood-color="' + s.col + '"/><feBlend in2="dif" mode="multiply" result="cd"/>' +
        '<feComposite in="spe" in2="cd" operator="arithmetic" k2="' + s.k2 + '" k3="1" result="cds"/>' +
        '<feComposite in="cds" in2="SourceAlpha" operator="in"/></filter>' +
      // monogramma un po' ingrossato, come inciso su un timbro
      '<filter id="' + id + 'm" x="-5%" y="-5%" width="110%" height="110%"><feMorphology operator="dilate" radius=".7"/></filter>' +
      // colore delle lettere (foglia d'oro sulla cera)
      '<filter id="' + id + 'L" x="-5%" y="-5%" width="110%" height="110%"><feMorphology in="SourceAlpha" operator="dilate" radius=".7" result="a"/><feGaussianBlur in="a" stdDeviation=".35" result="b"/>' +
        '<feFlood flood-color="' + (s.lettere || '#fff') + '"/><feComposite in2="b" operator="in"/></filter>' +
      '<filter id="' + id + 'o" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>' +
      '<filter id="' + id + 'p" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.4"/></filter>' +
      '<radialGradient id="' + id + 'v" cx=".38" cy=".34" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient>' +
      '</defs>' +
      // ombra sulla busta
      '<path d="' + B + '" fill="#0e0a05" opacity=".4" filter="url(#' + id + 'o)" transform="translate(2.5,5)"/>' +
      '<path d="' + B + '" fill="#0e0a05" opacity=".3" filter="url(#' + id + 'p)" transform="translate(.8,1.8)"/>' +
      // rilievo: bordo colato alto, campo pressato basso, anello sottile, monogramma in rilievo
      '<g filter="url(#' + id + 'r)">' +
        '<path d="' + B + '" fill="#8a8a8a"/>' +
        '<circle cx="100" cy="100" r="80" fill="#b0b0b0" opacity=".5" filter="url(#' + id + 'p)"/>' +
        '<circle cx="100" cy="100" r="68" fill="#404040"/>' +
        '<circle cx="100" cy="100" r="63" fill="none" stroke="#9a9a9a" stroke-width="1.2"/>' +
        '<image href="' + MONO + '" ' + xy + ' filter="url(#' + id + 'm)" opacity=".7"/>' +
      '</g>' +
      (s.lettere ? '<image href="' + MONO + '" ' + xy + ' filter="url(#' + id + 'L)" style="mix-blend-mode:multiply"/>' : '') +
      '<path d="' + B + '" fill="url(#' + id + 'v)"/>' +
      '</svg>';
  }

  // ---------- la busta: blu, fodera crema, sigillo di ceralacca avorio con il monogramma FV dorato sulla punta ----------
  // (per una ceralacca tutta d'oro come nella busta di riferimento: col '#c9a45c', lettere null, riflesso '#fff6d8', spec .8, k2 .8)
  var BUSTA = { carta: 'polvere', fodera: 'crema', sig: { x: 800, y: 668, w: 26, seme: 7, mono: 118, col: '#efe6d4', lettere: '#c9a868', ombra: .6, riflesso: '#fff', spec: .6, k2: .7 } };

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
