/* =========================================================
   Game Cast Estadio Digital — CATÁLOGO DE LA PORTADA
   Escaparate de la tienda 3D. NO hay pedido/pago en línea:
   el interés se canaliza al FORMULARIO DE CONTACTO (#contacto),
   que este script rellena con el producto elegido.

   · Lee los productos de window.GAMECAST_PRODUCTS
     (gamecast/products.js; debe cargarse ANTES que este script).
   · Renderiza las tarjetas en #catalogGrid.
   · "Me interesa" lleva al formulario de contacto con el producto
     ya escrito en el mensaje.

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
  // Una opción puede ser texto o {label, add}; solo necesitamos saber si
  // el producto tiene variantes que suben el precio (para mostrar "Desde").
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
        '<div class="showcase-media">' + img +
          '<span class="showcase-cat" data-cat="' + esc(p.category) + '">' + esc(p.category) + '</span>' +
        '</div>' +
        '<div class="showcase-body">' +
          '<p class="showcase-franchise">' + esc(p.franchise) + '</p>' +
          '<h3>' + esc(p.name) + '</h3>' +
          '<p class="showcase-desc">' + esc(p.short || p.description || '') + '</p>' +
          '<div class="showcase-foot">' +
            '<p class="showcase-price">' +
              '<span class="showcase-price-eyebrow">' + eyebrow + '</span>' +
              '<strong>' + esc(formatPrice(p.price)) + '</strong>' +
            '</p>' +
            '<a class="btn btn-primary showcase-order" href="#contacto" data-order-id="' + esc(p.id) + '" aria-label="Me interesa: ' + esc(p.name) + '">' +
              'Me interesa' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>' +
            '</a>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function renderGrid() {
    var grid = $('catalogGrid');
    if (!grid) return;
    grid.innerHTML = PRODUCTS.map(card).join('');
    revealCards(grid);
  }

  // Animación de aparición reutilizando las clases .reveal-ready/.revealed.
  function revealCards(grid) {
    var cards = grid.querySelectorAll('.showcase-card');
    if (!('IntersectionObserver' in window)) return; // visibles por defecto
    cards.forEach(function (el, i) {
      el.classList.add('reveal-ready');
      el.style.transitionDelay = (i % 3) * 90 + 'ms';
    });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('revealed'); obs.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    cards.forEach(function (el) { obs.observe(el); });
  }

  /* ---------- Puente al formulario de contacto ---------- */
  // Al pulsar "Me interesa" prellenamos el formulario de contacto con el
  // producto y el usuario salta a él (href="#contacto"). Sin pedido/pago.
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
      // Refresca el contador de caracteres del formulario de contacto, si existe.
      try { message.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {}
    }
  }

  function init() {
    var grid = $('catalogGrid');
    if (!grid) return; // esta página no tiene catálogo
    renderGrid();

    // "Me interesa" (delegación): prellena el contacto y, tras el salto, enfoca el nombre.
    grid.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.showcase-order') : null;
      if (!btn) return;
      prefillContact(byId[btn.getAttribute('data-order-id')]);
      var name = $('name');
      if (name && name.focus) window.setTimeout(function () { name.focus(); }, 420);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
