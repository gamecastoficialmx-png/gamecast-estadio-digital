/* =========================================================
   Game Cast Estadio Digital — CATÁLOGO DE LA PORTADA
   Muestra el catálogo COMPLETO de la tienda 3D y gestiona el
   pedido SIN salir de la página (sin abrir otra pestaña).

   · Lee los productos de `window.GAMECAST_PRODUCTS`
     (gamecast/products.js — ÚNICA fuente de precios; debe
     cargarse ANTES que este script).
   · Renderiza las tarjetas en #catalogGrid y el formulario de
     pedido (#cat-order-form) con variantes y precio en vivo.
   · El pedido se envía por FORMSPREE (mismo endpoint que el
     formulario de contacto). Honeypot anti-spam incluido.

   Nota: las imágenes de products.js son relativas a gamecast/
   (p. ej. "productos/x.jpg"), así que aquí se antepone "gamecast/".
========================================================= */
(function () {
  'use strict';

  var PRODUCTS = (window.GAMECAST_PRODUCTS || []).slice();
  if (!PRODUCTS.length) return; // sin datos: no hay nada que renderizar

  // Marcador del endpoint sin configurar (ver action del <form> en index.html).
  var FORMSPREE_PLACEHOLDER = 'TU_ID_DE_FORMSPREE';
  // Prefijo para resolver las imágenes del catálogo desde la raíz del sitio.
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

  // Variantes con precio: cada opción puede ser texto ("Negro") o {label, add}
  // (MXN que se suman al precio base). Estos helpers aceptan ambos formatos.
  function optLabel(o) { return (o && typeof o === 'object') ? o.label : o; }
  function optAdd(o) { return (o && typeof o === 'object' && isFinite(o.add)) ? Number(o.add) : 0; }
  function hasPricedVariants(p) {
    return (p.variants || []).some(function (v) {
      return (v.options || []).some(function (o) { return optAdd(o) > 0; });
    });
  }

  // Mapa id -> producto (para resolver selecciones y botones "Pedir").
  var byId = Object.create(null);
  PRODUCTS.forEach(function (p) { byId[p.id] = p; });

  /* ---------- Render de las tarjetas del catálogo ---------- */

  function card(p) {
    var img = p.image
      ? '<img src="' + esc(IMG_BASE + p.image) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" onerror="this.style.display=\'none\'" />'
      : '';
    return (
      '<div class="showcase-card" data-card-id="' + esc(p.id) + '">' +
        '<div class="showcase-media">' + img +
          '<span class="showcase-cat">' + esc(p.category) + '</span>' +
        '</div>' +
        '<div class="showcase-body">' +
          '<h3>' + esc(p.name) + '</h3>' +
          '<p class="showcase-franchise">' + esc(p.franchise) + '</p>' +
          '<p class="showcase-desc">' + esc(p.short || p.description || '') + '</p>' +
          '<div class="showcase-foot">' +
            '<p class="showcase-price">' + (hasPricedVariants(p) ? 'desde ' : '') +
              '<strong>' + esc(formatPrice(p.price)) + '</strong></p>' +
            '<button type="button" class="btn btn-primary showcase-order" data-order-id="' + esc(p.id) + '">Pedir</button>' +
          '</div>' +
        '</div>' +
      '</div>'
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

  /* ---------- Formulario de pedido ---------- */

  function buildProductSelect() {
    var sel = $('cat-ord-product');
    if (!sel) return;
    sel.innerHTML = PRODUCTS.map(function (p) {
      return '<option value="' + esc(p.name) + '" data-id="' + esc(p.id) + '">' + esc(p.name) + '</option>';
    }).join('');
  }

  function selectedProduct() {
    var sel = $('cat-ord-product');
    if (!sel) return PRODUCTS[0] || null;
    var opt = sel.options[sel.selectedIndex];
    var id = opt ? opt.getAttribute('data-id') : null;
    return (id && byId[id]) || PRODUCTS[0] || null;
  }

  // Dibuja los selectores de variante (tamaño, acabado, color…) del producto.
  function renderVariants(p) {
    var box = $('cat-ord-variants');
    if (!box) return;
    if (!p || !p.variants || !p.variants.length) { box.innerHTML = ''; return; }
    box.innerHTML = p.variants.map(function (v, i) {
      var id = 'cat-ord-var-' + i;
      var opts = (v.options || []).map(function (o) {
        var lbl = optLabel(o), add = optAdd(o);
        return '<option value="' + esc(lbl) + '" data-add="' + add + '">' +
               esc(lbl) + (add > 0 ? ' (+$' + add + ')' : '') + '</option>';
      }).join('');
      return (
        '<div class="cat-field">' +
          '<label for="' + id + '">' + esc(v.label) + '</label>' +
          '<select id="' + id + '" name="' + esc(v.label) + '" class="cat-select cat-variant">' + opts + '</select>' +
        '</div>'
      );
    }).join('');
  }

  // Preselecciona un producto (desde el botón "Pedir") y refresca variantes.
  function selectProductById(id) {
    var sel = $('cat-ord-product'), p = byId[id];
    if (!sel || !p) return;
    for (var i = 0; i < sel.options.length; i++) {
      if (sel.options[i].getAttribute('data-id') === id) { sel.selectedIndex = i; break; }
    }
    renderVariants(p);
    updateOrderTotal();
  }

  // Precio unitario = base del producto + sumas de las opciones elegidas.
  function currentUnitPrice(p) {
    var total = Number(p && p.price) || 0;
    var sels = document.querySelectorAll('#cat-ord-variants select.cat-variant');
    Array.prototype.forEach.call(sels, function (sel) {
      var opt = sel.options[sel.selectedIndex];
      if (opt) total += Number(opt.getAttribute('data-add')) || 0;
    });
    return total;
  }

  // Refresca el "Precio estimado" visible y el campo oculto que viaja a Formspree.
  function updateOrderTotal() {
    var p = selectedProduct();
    var out = $('cat-order-total'), hidden = $('cat-ord-price');
    if (!p) { if (out) out.textContent = '—'; if (hidden) hidden.value = ''; return; }
    var unit = currentUnitPrice(p);
    var qtyEl = $('cat-ord-qty');
    var qty = Math.max(1, parseInt(qtyEl && qtyEl.value, 10) || 1);
    var text = qty > 1
      ? (formatPrice(unit) + ' × ' + qty + ' = ' + formatPrice(unit * qty))
      : formatPrice(unit);
    if (out) out.textContent = text;
    if (hidden) hidden.value = text + ' (orientativo)';
  }

  function setStatus(kind, msg) {
    var el = $('cat-order-status');
    if (!el) return;
    el.className = 'cat-order-status' + (kind ? ' is-' + kind : '');
    el.textContent = msg || '';
    el.hidden = !msg;
  }

  function setSubmitting(on) {
    var btn = $('cat-order-submit'), label = $('cat-order-submit-label');
    if (btn) btn.disabled = on;
    if (label) label.textContent = on ? 'Enviando…' : 'Enviar pedido';
  }

  async function submitOrder(e) {
    e.preventDefault();
    var form = $('cat-order-form');
    if (!form) return;
    var action = form.getAttribute('action') || '';

    // Endpoint sin configurar: avisamos y NO enviamos (evita un 404).
    if (action.indexOf(FORMSPREE_PLACEHOLDER) !== -1 || !/^https?:\/\//.test(action)) {
      setStatus('warn', 'Formulario en modo demo: falta el endpoint de Formspree. El pedido no se ha enviado.');
      return;
    }

    if (!form.checkValidity()) { form.reportValidity(); return; }

    setSubmitting(true);
    setStatus('', '');
    try {
      var res = await fetch(action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      });
      if (res.ok) {
        form.reset();
        renderVariants(selectedProduct());
        updateOrderTotal();
        setStatus('ok', '¡Pedido enviado! Te contactaremos pronto para confirmar disponibilidad, precio final y envío. ¡Gracias! 🎮');
      } else {
        var data = null;
        try { data = await res.json(); } catch (_) {}
        var msg = (data && data.errors && data.errors.length)
          ? data.errors.map(function (x) { return x.message; }).join(' ')
          : 'No se pudo enviar el pedido (código ' + res.status + '). Inténtalo de nuevo en un momento.';
        setStatus('err', msg);
      }
    } catch (err) {
      setStatus('err', 'Error de red al enviar el pedido. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  }

  /* ---------- Inicialización / eventos ---------- */

  function init() {
    if (!$('catalogGrid')) return; // esta página no tiene catálogo

    renderGrid();

    // Botón "Pedir" de cada tarjeta (delegación): preselecciona y baja al form.
    var grid = $('catalogGrid');
    if (grid) grid.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.showcase-order') : null;
      if (!btn) return;
      selectProductById(btn.getAttribute('data-order-id'));
      setStatus('', '');
      var form = $('cat-order-form');
      if (form && form.scrollIntoView) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      var h = $('catalogOrderHeading');
      if (h && h.focus) window.setTimeout(function () { h.focus(); }, 320);
    });

    // Formulario de pedido
    buildProductSelect();
    renderVariants(selectedProduct());
    updateOrderTotal();

    var prodSel = $('cat-ord-product');
    if (prodSel) prodSel.addEventListener('change', function () { renderVariants(selectedProduct()); updateOrderTotal(); });
    var variantsBox = $('cat-ord-variants');
    if (variantsBox) variantsBox.addEventListener('change', updateOrderTotal);
    var qtyInput = $('cat-ord-qty');
    if (qtyInput) qtyInput.addEventListener('input', updateOrderTotal);
    var form = $('cat-order-form');
    if (form) form.addEventListener('submit', submitOrder);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
