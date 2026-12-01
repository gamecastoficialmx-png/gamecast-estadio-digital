# Game Cast Estadio Digital

Sitio web estático de la comunidad gamer **Game Cast Estadio Digital**. Reúne dos
experiencias en un mismo despliegue:

1. **Portada (raíz del sitio).** Catálogo de productos de impresión 3D (figuras,
   llaveros y decoración gaming) y un formulario de contacto. No hay pago ni
   pedido en línea: el interés de cada producto se canaliza al formulario de
   contacto.
2. **Recomendador de videojuegos (`/gamecast/`).** Aplicación independiente que,
   a partir de un cuestionario breve, recomienda videojuegos. Incluye un
   asistente de IA que se ejecuta por completo en el navegador.

Ambas partes comparten la misma identidad visual (paleta, tipografía y
componentes).

## Descripción general

- Sitio 100% estático: HTML, CSS y JavaScript sin framework ni proceso de build.
- Funciona sin backend propio. El único servicio externo en tiempo de ejecución
  es el envío del formulario de contacto (Formspree) y la carga de fuentes.
- Idioma principal: español. La portada incluye un diccionario de interfaz
  español/inglés.
- Enfoque en accesibilidad (etiquetas ARIA, foco visible, regiones activas) y en
  funcionar bien sin conexión.

## Estructura del proyecto

```
.
├── index.html              Portada: catálogo 3D + formulario de contacto
├── style.css               Estilos de la portada (variables de diseño compartidas)
├── main.js                 Portada: navegación, formulario de contacto, i18n ES/EN, accesibilidad
├── catalog.js              Carrusel del catálogo: tarjetas, visor de producto y puente al contacto
├── netlify.toml            Configuración de Netlify (publicación, redirecciones, cabeceras, caché)
├── logo.png                Imágenes de marca
├── favicon-32.png
├── apple-touch-icon.png
├── Game.jpeg
├── README.md               Este archivo
└── gamecast/               Aplicación recomendadora de videojuegos (sitio independiente)
    ├── index.html          Recomendador: cuestionario, resultados y asistente de IA
    ├── styles.css          Estilos del recomendador (misma identidad visual que la portada)
    ├── data.js             Vocabulario, juegos curados y pasos del cuestionario
    ├── catalog.js          Catálogo extendido de juegos de Steam (conjunto de datos grande)
    ├── app.js              Estado, puntuación, render, favoritos, compartir y tema claro/oscuro
    ├── ai.js               Asistente de IA local (WebLLM sobre WebGPU)
    ├── products.js         Datos del catálogo de impresión 3D
    ├── privacy.js          Modal de política de privacidad
    ├── creators.js         Directorio de creadores (sección desactivada)
    ├── logo.svg            Logotipo del recomendador
    ├── productos/          Imágenes de los productos del catálogo
    └── creators/           Avatares de creadores (sección desactivada)
```

Notas sobre la estructura:

- `gamecast/products.js` es la única fuente de datos del catálogo de impresión
  3D. Lo consume tanto el recomendador como el escaparate de la portada
  (`catalog.js` de la raíz lo carga con la ruta `gamecast/products.js`).
- Existen dos archivos llamados `catalog.js` con propósitos distintos: el de la
  raíz es el escaparate de la tienda; el de `gamecast/` es el conjunto de datos
  de juegos de Steam del recomendador. Cada uno se referencia de forma relativa
  dentro de su propia carpeta, por lo que no hay conflicto.

## Tecnologías

| Área                  | Herramienta                                   |
|-----------------------|-----------------------------------------------|
| Estructura y lógica   | HTML5, CSS3 y JavaScript (vanilla, sin build) |
| Tipografía            | Space Grotesk e Inter (Google Fonts)          |
| Formulario de contacto| Formspree                                     |
| Asistente de IA       | WebLLM sobre WebGPU (modelo local)            |
| Hospedaje             | Netlify                                        |
| Control de versiones  | Git y GitHub                                   |

## Desarrollo local

Al ser un sitio estático, basta con servir la carpeta raíz con cualquier
servidor estático (recomendado para que funcionen las rutas relativas y las
peticiones `fetch`):

```bash
# Opción 1: Python
python -m http.server 8080

# Opción 2: Node (npx)
npx serve .
```

Después, abrir `http://localhost:8080`. La portada está en `/` y el recomendador
en `/gamecast/`. No se requiere ningún paso de compilación.

## Despliegue

- El sitio se despliega en Netlify desde la rama `main`. Cada envío a `main`
  vuelve a desplegar automáticamente.
- `netlify.toml` define:
  - `publish = "."` (se publica el directorio raíz).
  - Redirección de respaldo `/* -> /index.html` con estado `200`. Los archivos
    existentes (incluido `/gamecast/`) se sirven directamente; la redirección
    solo actúa para rutas sin archivo.
  - Cabeceras de seguridad y una política de caché de un año para `*.css` y
    `*.js`.

### Caché y versiones de recursos

Como los archivos `*.css` y `*.js` se sirven con `Cache-Control: immutable`
durante un año, al actualizar estilos o scripts se añade un parámetro de versión
a los enlaces en el HTML (por ejemplo `style.css?v=4`). Incrementar ese número
obliga al navegador a descargar la versión nueva sin necesidad de vaciar la
caché manualmente.

## Formulario de contacto

El formulario de la portada se envía a Formspree mediante `fetch` (POST) al
endpoint configurado en el atributo `action` del formulario en `index.html`.
Tras un envío correcto se muestra una pantalla de confirmación dentro de la
propia página. El botón "Me interesa" de cada producto del catálogo prepara ese
mismo formulario con el nombre del producto seleccionado.

## Convenciones

- La paleta y la tipografía se centralizan en variables CSS (`:root`). La portada
  y el recomendador usan la misma identidad visual.
- No se añaden dependencias externas más allá de las fuentes de Google y, en el
  recomendador, la descarga bajo demanda del modelo de IA.
- El contenido y la interfaz están en español; la portada ofrece además
  traducción de interfaz al inglés.
