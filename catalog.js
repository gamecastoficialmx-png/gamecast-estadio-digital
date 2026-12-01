/* =========================================================
   Game Cast Estadio Digital — CATÁLOGO DE LA PORTADA
   Escaparate de la tienda 3D. NO hay pedido/pago en línea:
   el interés se canaliza al FORMULARIO DE CONTACTO (#contacto),
   que este script rellena con el producto elegido.

   · Lee los productos de window.GAMECAST_PRODUCTS
     (gamecast/products.js; debe cargarse ANTES que este script).
   · Renderiza las tarjetas en #catalogGrid.
   · "Ver" abre un visor con el producto COMPLETO (imagen sin
     recortar, descripción entera, opciones y precio).
   · "Me interesa" lleva al formulario de contacto con el
     producto ya escrito en el mensaje.

   Nota: las imágenes de products.js son relativas a gamecast/
   (p. ej. "productos/x.jpg"), así que aquí se antepone "gamecast/".
========================================================= */
(function () {
  'use strict';

  var PRODUCTS = (window.GAMECAST_PRODUCTS || []).slice();
  if (!PRODUCTS.length) return; // sin datos: no hay nada que renderizar

  var IMG_BASE = 'gamecast/';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function formatPrice(n) {
    var v = Number(n);
    if (!isFinite(v)) return '';
    return '$' + v.toFixed(2) + ' MXN';
  }
  // Una opción puede ser texto ("Negro") o {label, add} (MXN sumados al base).
  function optLabel(o) { return (o && typeof o === 'object') ? o.label : o; }
  function optAdd(o) { return (o && typeof o === 'object' && isFinite(o.add)) ? Number(o.add) : 0; }
  function hasPricedVariants(p) {
    return (p.variants || []).some(function (v) {
      return (v.options || []).some(function (o) { return optAdd(o) > 0; });
    });
  }
  function imgSrc(p) { return (p && p.image) ? IMG_BASE + p.image : ''; }

  var byId = Object.create(null);
  PRODUCTS.forEach(function (p) { byId[p.id] = p; });

  /* ---------- Render de las tarjetas ---------- */

  function card(p) {
    var src = imgSrc(p);
    var img = src
      ? '<img src="' + esc(src) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" onerror="this.style.display=\'none\'" />'
      : '';
    var eyebrow = hasPricedVariants(p) ? 'Desde' : 'Precio';
    return (
      '<article class="showcase-card" data-card-id="' + esc(p.id) + '">' +
        '<button type="button" class="showcase-media showcase-view" data-view-id="' + esc(p.id) + '" aria-label="Ver ' + esc(p.name) + ' en detalle">' +
          img +
          '<span class="showcase-cat" data-cat="' + esc(p.category) + '">' + esc(p.category) + '</span>' +
          '<span class="showcase-view-hint" aria-hidden="true">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.3-4.3"></path></svg>' +
            'Ver' +
          '</span>' +
        '</button>' +
        '<div class="showcase-body">' +
          '<p class="showcase-franchise">' + esc(p.franchise) + '</p>' +
          '<h3>' + esc(p.name) + '</h3>' +
          '<p class="showcase-desc">' + esc(p.short || p.description || '') + '</p>' +
          '<div class="showcase-foot">' +
            '<p class="showcase-price">' +
              '<span class="showcase-price-eyebrow">' + eyebrow + '</span>' +
              '<strong>' + esc(formatPrice(p.price)) + '</strong>' +
            '</p>' +
            '<div class="showcase-actions">' +
              '<button type="button" class="btn btn-ghost showcase-view" data-view-id="' + esc(p.id) + '">Ver</button>' +
              '<a class="btn btn-primary showcase-order" href="#contacto" data-order-id="' + esc(p.id) + '" aria-label="Me interesa: ' + esc(p.name) + '">Me interesa</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function renderGrid() {
    var html = PRODUCTS.map(card).join('');
    var track = $('catalogGrid'); if (track) track.innerHTML = html;   // carrusel
    var full = $('catalogFullGrid'); if (full) full.innerHTML = html;  // cuadrícula completa
  }

  // Carrusel: desplaza la pista una tarjeta por clic y habilita/oculta las flechas
  // según la posición. El scroll nativo (deslizar/teclado) sigue funcionando.
  function initCarousel() {
    var track = $('catalogGrid');
    var prev = $('catPrev'), next = $('catNext');
    if (!track || !prev || !next) return;
    function stepSize() {
      var card = track.querySelector('.showcase-card');
      if (!card) return track.clientWidth;
      var cs = getComputedStyle(track);
      var gap = parseFloat(cs.columnGap || cs.gap) || 0;
      return card.offsetWidth + gap;
    }
    function update() {
      var max = track.scrollWidth - track.clientWidth - 1;
      prev.disabled = track.scrollLeft <= 0;
      next.disabled = track.scrollLeft >= max;
    }
    prev.addEventListener('click', function () { track.scrollBy({ left: -stepSize(), behavior: 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: stepSize(), behavior: 'smooth' }); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    update();

    // Autoavance: se pausa al interactuar o si la pestaña no está visible,
    // y respeta prefers-reduced-motion.
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      var timer = null;
      function advance() {
        var max = track.scrollWidth - track.clientWidth - 1;
        if (track.scrollLeft >= max) track.scrollTo({ left: 0, behavior: 'smooth' });
        else track.scrollBy({ left: stepSize(), behavior: 'smooth' });
      }
      function play() { if (!timer) timer = window.setInterval(advance, 3500); }
      function pause() { if (timer) { window.clearInterval(timer); timer = null; } }
      ['mouseenter', 'focusin', 'touchstart', 'pointerdown'].forEach(function (ev) {
        track.addEventListener(ev, pause, { passive: true });
      });
      ['mouseleave', 'focusout'].forEach(function (ev) { track.addEventListener(ev, play); });
      prev.addEventListener('click', pause);
      next.addEventListener('click', pause);
      document.addEventListener('visibilitychange', function () { if (document.hidden) { pause(); } else { play(); } });
      play();
    }
  }

  /* ---------- Visor del producto completo (modal accesible) ---------- */

  var modal = null, lastFocus = null;

  function variantsHTML(p) {
    if (!p.variants || !p.variants.length) return '';
    var groups = p.variants.map(function (v) {
      var opts = (v.options || []).map(function (o) {
        var add = optAdd(o);
        return '<li class="pm-opt">' + esc(optLabel(o)) +
               (add > 0 ? ' <span class="pm-add">+' + esc(formatPrice(add)) + '</span>' : '') +
               '</li>';
      }).join('');
      return '<div class="pm-variant"><span class="pm-variant-label">' + esc(v.label) + '</span>' +
             '<ul class="pm-variant-opts">' + opts + '</ul></div>';
    }).join('');
    return '<div class="pm-variants"><p class="pm-variants-head">Opciones disponibles</p>' + groups + '</div>';
  }

  function buildModal() {
    var el = document.createElement('div');
    el.className = 'pm-overlay';
    el.id = 'productModal';
    el.hidden = true;
    el.innerHTML =
      '<div class="pm-dialog" role="dialog" aria-modal="true" aria-labelledby="pm-title" tabindex="-1">' +
        '<button type="button" class="pm-close" data-pm-close aria-label="Cerrar">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"></path></svg>' +
        '</button>' +
        '<div class="pm-media"><img id="pm-img" alt="" /></div>' +
        '<div class="pm-body">' +
          '<span class="pm-cat" id="pm-cat"></span>' +
          '<p class="pm-franchise" id="pm-franchise"></p>' +
          '<h3 class="pm-title" id="pm-title" tabindex="-1"></h3>' +
          '<p class="pm-desc" id="pm-desc"></p>' +
          '<div id="pm-variants"></div>' +
          '<div class="pm-foot">' +
            '<p class="pm-price"><span class="pm-price-eyebrow" id="pm-price-eyebrow">Precio</span><strong id="pm-price"></strong></p>' +
            '<a class="btn btn-primary" id="pm-order" href="#contacto">Me interesa</a>' +
          '</div>' +
          '<p class="pm-note">Precios orientativos · confirmamos el precio final y el envío al contactarte.</p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);

    // Cerrar: botón, click en el fondo, o Escape.
    el.addEventListener('click', function (e) {
      if (e.target === el || (e.target.closest && e.target.closest('[data-pm-close]'))) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (el.hidden) return;
      if (e.key === 'Escape') { closeModal(); return; }
      if (e.key === 'Tab') trapFocus(el, e);
    });

    // "Me interesa" dentro del visor: prellena contacto, cierra y salta (href).
    el.querySelector('#pm-order').addEventListener('click', function () {
      var id = el.getAttribute('data-product-id');
      prefillContact(byId[id]);
      closeModal(true);
      var name = $('name');
      if (name && name.focus) window.setTimeout(function () { name.focus(); }, 420);
    });

    return el;
  }

  // Atrapa el foco dentro del diálogo mientras está abierto.
  function trapFocus(el, e) {
    var f = el.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
    f = Array.prototype.filter.call(f, function (n) { return n.offsetParent !== null || n === document.activeElement; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function openModal(p) {
    if (!p) return;
    if (!modal) modal = buildModal();
    modal.setAttribute('data-product-id', p.id);

    var src = imgSrc(p);
    var img = modal.querySelector('#pm-img');
    if (src) { img.src = src; img.alt = p.name; img.style.display = ''; }
    else { img.removeAttribute('src'); img.style.display = 'none'; }

    var cat = modal.querySelector('#pm-cat');
    cat.textContent = p.category;
    cat.setAttribute('data-cat', p.category);
    modal.querySelector('#pm-franchise').textContent = p.franchise;
    modal.querySelector('#pm-title').textContent = p.name;
    modal.querySelector('#pm-desc').textContent = p.description || p.short || '';
    modal.querySelector('#pm-variants').innerHTML = variantsHTML(p);
    modal.querySelector('#pm-price-eyebrow').textContent = hasPricedVariants(p) ? 'Desde' : 'Precio';
    modal.querySelector('#pm-price').textContent = formatPrice(p.price);
    modal.querySelector('#pm-order').setAttribute('aria-label', 'Me interesa: ' + p.name);

    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('pm-open');
    // Enfoca el diálogo tras pintar (evita saltos de scroll).
    window.requestAnimationFrame(function () {
      var dlg = modal.querySelector('.pm-dialog');
      if (dlg && dlg.focus) dlg.focus();
    });
  }

  function closeModal(keepFocus) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('pm-open');
    if (!keepFocus && lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
  }

  /* ---------- Puente al formulario de contacto ---------- */
  function prefillContact(p) {
    if (!p) return;
    var subject = $('subject');
    if (subject) {
      for (var i = 0; i < subject.options.length; i++) {
        if (subject.options[i].value === 'producto') { subject.selectedIndex = i; break; }
      }
    }
    var message = $('message');
    if (message && !message.value.trim()) {
      message.value = 'Hola, me interesa: ' + p.name + ' (' + p.franchise + '). ¿Me pueden dar precio, disponibilidad y envío? ¡Gracias!';
      try { message.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {}
    }
  }

  function init() {
    var grid = $('catalogGrid');
    if (!grid) return; // esta página no tiene catálogo
    renderGrid();
    initCarousel();

    // Delegación en toda la sección (cubre el carrusel y la cuadrícula completa).
    var root = document.getElementById('catalogo') || grid;
    root.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      var view = e.target.closest('.showcase-view');
      if (view) { e.preventDefault(); openModal(byId[view.getAttribute('data-view-id')]); return; }
      var order = e.target.closest('.showcase-order');
      if (order) {
        prefillContact(byId[order.getAttribute('data-order-id')]);
        var name = $('name');
        if (name && name.focus) window.setTimeout(function () { name.focus(); }, 420);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
