/* =========================================================
   GameCast — PRODUCTOS (catálogo de impresión 3D)
   Lo consume store.js vía `window.GAMECAST_PRODUCTS`. Debe
   cargarse ANTES que store.js (orden de <script defer> en index.html).

   PRECIOS: en MXN con IVA (16%), tomados de catalogo_productos_servicios.xlsx
   (hoja "Catálogo", nov 2026). `price` es la combinación MÁS BARATA (tamaño
   pequeño / sin pintar); cada opción de variante lleva `add` = MXN que se
   SUMAN a ese precio base. store.js calcula el precio final en vivo y la
   tarjeta muestra "desde $price". Graduado entre los dos anclajes del
   catálogo: figura pequeña $406 ↔ figura grande pintada a mano $1 276.

   Una opción puede escribirse como texto ("Negro") o como objeto
   {label:"...", add:200}. Sin `add` equivale a +$0. `category` debe ser una
   de: "Figura", "Llavero" o "Soporte" (define el icono y el filtro).
========================================================= */
(function(){
  'use strict';

  window.GAMECAST_PRODUCTS = [
    {
      id: "hollow-knight",
      name: "The Knight — Hollow Knight",
      franchise: "Hollow Knight",
      category: "Figura",
      image: "productos/hollow-knight-the-knight.jpg",
      short: "El Caballero de Hallownest, con capa y aguijón, sobre peana de roca.",
      description: "Figura impresa en 3D del icónico Caballero de Hollow Knight, con su capa ondeante y su aguijón, sobre una base de roca. Una pieza preciosa para tu estantería gamer.",
      price: 406,
      variants: [
        { label: "Tamaño", options: [
          { label: "10 cm", add: 0 },
          { label: "15 cm", add: 200 },
          { label: "20 cm", add: 450 }
        ] },
        { label: "Acabado", options: [
          { label: "Sin pintar (PLA)", add: 0 },
          { label: "Pintado a mano", add: 420 }
        ] }
      ]
    },
    {
      id: "aku-aku",
      name: "Máscara Aku Aku — Crash Bandicoot",
      franchise: "Crash Bandicoot",
      category: "Figura",
      image: "productos/aku-aku-crash.jpg",
      short: "La máscara protectora de Crash, llena de color y plumas.",
      description: "Réplica impresa en 3D de la máscara Aku Aku de Crash Bandicoot, con sus plumas de colores y su expresión inconfundible. Un clásico para los fans de PlayStation.",
      price: 406,
      variants: [
        { label: "Tamaño", options: [
          { label: "12 cm", add: 0 },
          { label: "18 cm", add: 350 }
        ] },
        { label: "Acabado", options: [
          { label: "Sin pintar (PLA)", add: 0 },
          { label: "Pintada a mano", add: 420 }
        ] }
      ]
    },
    {
      id: "playstation-simbolos",
      name: "Símbolos PlayStation — Set decorativo",
      franchise: "PlayStation",
      category: "Soporte",
      image: "productos/playstation-simbolos.jpg",
      short: "Los míticos △ ◯ ✕ ◻ para decorar el escritorio o apoyar tu mando.",
      description: "Set de los símbolos de PlayStation (triángulo, círculo, equis y cuadrado) impresos en 3D. Decoración de escritorio ideal que además hace de soporte para tu mando.",
      price: 406,
      variants: [
        { label: "Color", options: [
          { label: "Multicolor", add: 0 },
          { label: "Blanco", add: 0 },
          { label: "Negro", add: 0 }
        ] },
        { label: "Tamaño", options: [
          { label: "Estándar", add: 0 },
          { label: "Grande", add: 200 }
        ] }
      ]
    },
    {
      id: "pokemon-llavero",
      name: "Llavero Pokéball — Pokémon",
      franchise: "Pokémon",
      category: "Llavero",
      image: "productos/pokemon-llavero.webp",
      short: "Llavero de Pokéball con el logo de Pokémon en relieve.",
      description: "Llavero impreso en 3D con la Pokéball y el logo de Pokémon en relieve. Ligero, resistente y perfecto para llevar tu saga favorita a todas partes.",
      price: 174,
      variants: [
        { label: "Color", options: [
          { label: "Clásico (rojo/blanco)", add: 0 },
          { label: "Negro", add: 0 },
          { label: "Dorado", add: 30 }
        ] }
      ]
    },
    {
      id: "one-piece-fruta",
      name: "Fruta del Diablo Gomu Gomu — One Piece",
      franchise: "One Piece",
      category: "Figura",
      image: "productos/one-piece-fruta-del-diablo.webp",
      short: "La fruta Gomu Gomu de Luffy, morada con espirales, con peana.",
      description: "Réplica impresa en 3D de la Fruta del Diablo Gomu Gomu de One Piece, con su característico morado y sus espirales, sobre peana. Pieza de coleccionista para fans de Luffy.",
      price: 406,
      variants: [
        { label: "Tamaño", options: [
          { label: "8 cm", add: 0 },
          { label: "12 cm", add: 250 }
        ] },
        { label: "Acabado", options: [
          { label: "Sin pintar (PLA)", add: 0 },
          { label: "Pintada a mano", add: 400 }
        ] }
      ]
    }
  ];
})();
