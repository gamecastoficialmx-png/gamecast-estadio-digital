/* =========================================================
   GameCast — TIENDA (CATÁLOGO + PEDIDOS)
   Catálogo de productos de impresión 3D y formulario de pedido.
   · Lee los productos de `window.GAMECAST_PRODUCTS` (products.js,
     que debe cargarse ANTES que este script).
   · Renderiza el catálogo, filtra/busca y gestiona las pestañas
     Recomendador ↔ Tienda (el recomendador y la IA no se tocan).
   · El pedido se envía por FORMSPREE: edita el atributo `action`
     del <form id="orderForm"> en index.html con tu endpoint real
     (https://formspree.io/f/XXXXXXXX). Mientras siga el placeholder
     "TU_ID_DE_FORMSPREE", el formulario avisa y no envía nada.
   Sin dependencias ni red salvo el POST a Formspree al enviar.
========================================================= */
(function(){
  'use strict';

  var PRODUCTS = (window.GAMECAST_PRODUCTS || []).slice();

  // Marcador del endpoint sin configurar (ver action del <form> en index.html).
  var FORMSPREE_PLACEHOLDER = "TU_ID_DE_FORMSPREE";

  // Icono por categoría para la "portada" generativa (si la imagen no carga).
  var CAT_ICON = { "Figura":"🗿", "Llavero":"🔑", "Soporte":"🎮" };

  function $(id){ return document.getElementById(id); }
  function esc(s){
    return String(s).replace(/[&<>"']/g, function(c){
      return { "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c];
    });
  }
  function norm(s){ return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function formatPrice(n){
    var v = Number(n);
    if(!isFinite(v)) return "";
    return "$" + v.toFixed(2) + " MXN";
  }

  // Variantes con precio: cada opción puede ser texto ("Negro") o {label, add}
  // (MXN que se suman al precio base). Estos helpers aceptan ambos formatos.
  function optLabel(o){ return (o && typeof o === "object") ? o.label : o; }
  function optAdd(o){ return (o && typeof o === "object" && isFinite(o.add)) ? Number(o.add) : 0; }
  function hasPricedVariants(p){
    return (p.variants || []).some(function(v){
      return (v.options || []).some(function(o){ return optAdd(o) > 0; });
    });
  }

  // Mapa id -> producto (para resolver selecciones y botones "Pedir").
  var byId = Object.create(null);
  PRODUCTS.forEach(function(p){ byId[p.id] = p; });

  /* ---------- Estado de la vista de catálogo ---------- */
  var filter = { query:"", category:"" };

  /* ---------- Render del catálogo ---------- */

  function productCard(p){
    var icon = CAT_ICON[p.category] || "🎮";
    var img = p.image
      ? '<img class="poster-img" src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" onerror="this.remove()">'
      : "";
    return (
      '<article class="card product-card">' +
        '<div class="card-poster product-poster" style="--hue:' + (hueOf(p.id)) + '">' +
          '<span class="poster-icon" aria-hidden="true">' + icon + "</span>" +
          img +
          '<span class="product-cat-badge">' + esc(p.category) + "</span>" +
        "</div>" +
        '<div class="card-body">' +
          '<h3 class="card-title">' + esc(p.name) + "</h3>" +
          '<ul class="tag-list" aria-label="Saga de ' + esc(p.name) + '"><li class="tag tag-genre">' + esc(p.franchise) + "</li></ul>" +
          '<p class="card-desc">' + esc(p.description || p.short || "") + "</p>" +
          '<div class="product-foot">' +
            '<span class="product-price">' + (hasPricedVariants(p) ? "desde " : "") + formatPrice(p.price) + ' <span class="product-price-note">aprox.</span></span>' +
            '<button type="button" class="btn btn-primary product-order-btn" data-order-id="' + esc(p.id) + '">Pedir</button>' +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  // Tono determinista para el degradado de la portada generativa.
  function hueOf(id){
    var h = 0, s = String(id);
    for(var i=0;i<s.length;i++){ h = (h + s.charCodeAt(i) * 13) % 360; }
    return h;
  }

  function visibleProducts(){
    var q = filter.query ? norm(filter.query.trim()) : "";
    return PRODUCTS.filter(function(p){
      if(filter.category && p.category !== filter.category) return false;
      if(q){
        var hay = norm([p.name, p.franchise, p.category, p.short, p.description].join(" "));
        if(hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderGrid(){
    var grid = $("productsGrid"), empty = $("productsEmpty");
    if(!grid) return;
    var list = visibleProducts();
    grid.innerHTML = list.map(productCard).join("");
    if(empty){
      empty.hidden = list.length !== 0;
      if(list.length === 0){
        empty.textContent = filter.query
          ? "Ningún producto coincide con «" + filter.query + "». Prueba con otro término o quita el filtro de categoría."
          : "No hay productos en esta categoría.";
      }
    }
  }

  function buildCategoryFilter(){
    var sel = $("categoryFilter");
    if(!sel) return;
    var cats = [];
    PRODUCTS.forEach(function(p){ if(p.category && cats.indexOf(p.category) === -1) cats.push(p.category); });
    sel.innerHTML = '<option value="">Todas</option>' + cats.map(function(c){
      return '<option value="' + esc(c) + '">' + esc(c) + "</option>";
    }).join("");
  }

  /* ---------- Formulario de pedido ---------- */

  function buildProductSelect(){
    var sel = $("ord-product");
    if(!sel) return;
    sel.innerHTML = PRODUCTS.map(function(p){
      return '<option value="' + esc(p.name) + '" data-id="' + esc(p.id) + '">' + esc(p.name) + "</option>";
    }).join("");
  }

  function selectedProduct(){
    var sel = $("ord-product");
    if(!sel) return PRODUCTS[0] || null;
    var opt = sel.options[sel.selectedIndex];
    var id = opt ? opt.getAttribute("data-id") : null;
    return (id && byId[id]) || PRODUCTS[0] || null;
  }

  // Dibuja los selectores de variante (tamaño, acabado, color…) del producto.
  function renderVariants(p){
    var box = $("ord-variants");
    if(!box) return;
    if(!p || !p.variants || !p.variants.length){ box.innerHTML = ""; return; }
    box.innerHTML = p.variants.map(function(v, i){
      var id = "ord-var-" + i;
      var opts = (v.options || []).map(function(o){
        var lbl = optLabel(o), add = optAdd(o);
        return '<option value="' + esc(lbl) + '" data-add="' + add + '">' +
               esc(lbl) + (add > 0 ? " (+$" + add + ")" : "") + "</option>";
      }).join("");
      return (
        '<div class="field">' +
          '<label for="' + id + '">' + esc(v.label) + "</label>" +
          '<select id="' + id + '" name="' + esc(v.label) + '" class="select ord-variant">' + opts + "</select>" +
        "</div>"
      );
    }).join("");
  }

  // Preselecciona un producto (desde el botón "Pedir") y refresca variantes.
  function selectProductById(id){
    var sel = $("ord-product"), p = byId[id];
    if(!sel || !p) return;
    for(var i=0;i<sel.options.length;i++){
      if(sel.options[i].getAttribute("data-id") === id){ sel.selectedIndex = i; break; }
    }
    renderVariants(p);
    updateOrderTotal();
  }

  // Precio unitario = base del producto + sumas de las opciones elegidas.
  function currentUnitPrice(p){
    var total = Number(p && p.price) || 0;
    var sels = document.querySelectorAll("#ord-variants select.ord-variant");
    Array.prototype.forEach.call(sels, function(sel){
      var opt = sel.options[sel.selectedIndex];
      if(opt) total += Number(opt.getAttribute("data-add")) || 0;
    });
    return total;
  }

  // Refresca el "Precio estimado" visible y el campo oculto que viaja a Formspree.
  function updateOrderTotal(){
    var p = selectedProduct();
    var out = $("orderTotal"), hidden = $("ord-price");
    if(!p){ if(out) out.textContent = "—"; if(hidden) hidden.value = ""; return; }
    var unit = currentUnitPrice(p);
    var qtyEl = $("ord-qty");
    var qty = Math.max(1, parseInt(qtyEl && qtyEl.value, 10) || 1);
    var text = qty > 1
      ? (formatPrice(unit) + " × " + qty + " = " + formatPrice(unit * qty))
      : formatPrice(unit);
    if(out) out.textContent = text;
    if(hidden) hidden.value = text + " (orientativo)";
  }

  function setStatus(kind, msg){
    var el = $("orderStatus");
    if(!el) return;
    el.className = "order-status" + (kind ? " is-" + kind : "");
    el.textContent = msg || "";
    el.hidden = !msg;
  }

  function setSubmitting(on){
    var btn = $("orderSubmit"), label = $("orderSubmitLabel");
    if(btn) btn.disabled = on;
    if(label) label.textContent = on ? "Enviando…" : "Enviar pedido";
  }

  async function submitOrder(e){
    e.preventDefault();
    var form = $("orderForm");
    if(!form) return;
    var action = form.getAttribute("action") || "";

    // Endpoint sin configurar: avisamos claramente y NO enviamos (evita un 404).
    if(action.indexOf(FORMSPREE_PLACEHOLDER) !== -1 || !/^https?:\/\//.test(action)){
      setStatus("warn", "Formulario en modo demo: falta tu endpoint de Formspree. Edita el atributo «action» del formulario en index.html (https://formspree.io/f/XXXXXXXX). El pedido no se ha enviado.");
      return;
    }

    if(!form.checkValidity()){ form.reportValidity(); return; }

    setSubmitting(true);
    setStatus("", "");
    try{
      var res = await fetch(action, {
        method: "POST",
        body: new FormData(form),
        headers: { "Accept": "application/json" }
      });
      if(res.ok){
        form.reset();
        renderVariants(selectedProduct());
        updateOrderTotal();
        setStatus("ok", "¡Pedido enviado! Te contactaremos pronto para confirmar disponibilidad, precio final y envío. ¡Gracias! 🎮");
      }else{
        var data = null;
        try{ data = await res.json(); }catch(_){}
        var msg = (data && data.errors && data.errors.length)
          ? data.errors.map(function(x){ return x.message; }).join(" ")
          : "No se pudo enviar el pedido (código " + res.status + "). Inténtalo de nuevo en un momento.";
        setStatus("err", msg);
      }
    }catch(err){
      setStatus("err", "Error de red al enviar el pedido. Revisa tu conexión e inténtalo de nuevo.");
    }finally{
      setSubmitting(false);
    }
  }

  /* ---------- Pestañas Recomendador / Tienda ---------- */

  function setView(view){
    var rec = $("recommenderView"), store = $("storeView");
    var isStore = view === "store";
    if(rec) rec.hidden = isStore;
    if(store) store.hidden = !isStore;
    var tabs = document.querySelectorAll(".view-tab");
    Array.prototype.forEach.call(tabs, function(t){
      var on = t.getAttribute("data-view") === view;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if(isStore){
      var h = $("storeHeading");
      if(h && h.focus) h.focus();
    }
  }

  /* ---------- Inicialización / eventos ---------- */

  function init(){
    if(!$("storeView")) return; // la tienda no está en esta página

    // Catálogo
    renderGrid();
    buildCategoryFilter();

    var search = $("productSearch");
    if(search) search.addEventListener("input", function(){ filter.query = search.value; renderGrid(); });
    var catSel = $("categoryFilter");
    if(catSel) catSel.addEventListener("change", function(){ filter.category = catSel.value; renderGrid(); });

    // Botón "Pedir" de cada tarjeta (delegación).
    var grid = $("productsGrid");
    if(grid) grid.addEventListener("click", function(e){
      var btn = e.target.closest(".product-order-btn");
      if(!btn) return;
      var id = btn.getAttribute("data-order-id");
      selectProductById(id);
      setStatus("", "");
      var os = $("orderSection");
      if(os && os.scrollIntoView) os.scrollIntoView({ behavior:"smooth", block:"start" });
      var oh = $("orderHeading");
      if(oh && oh.focus) window.setTimeout(function(){ oh.focus(); }, 320);
    });

    // Formulario de pedido
    buildProductSelect();
    renderVariants(selectedProduct());
    updateOrderTotal();
    var prodSel = $("ord-product");
    if(prodSel) prodSel.addEventListener("change", function(){ renderVariants(selectedProduct()); updateOrderTotal(); });
    var variantsBox = $("ord-variants");
    if(variantsBox) variantsBox.addEventListener("change", updateOrderTotal);
    var qtyInput = $("ord-qty");
    if(qtyInput) qtyInput.addEventListener("input", updateOrderTotal);
    var form = $("orderForm");
    if(form) form.addEventListener("submit", submitOrder);

    // Pestañas
    var tabs = document.querySelectorAll(".view-tab");
    Array.prototype.forEach.call(tabs, function(t){
      t.addEventListener("click", function(){ setView(t.getAttribute("data-view")); });
    });

    // Deep-link desde la portada: abrir directamente la Tienda con #tienda
    if(location.hash === "#tienda") setView("store");
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
