/* ==========================================================================
   GameCodex | trivia-fondo.js (HU-19)
   Fondo decorativo de la trivia: la franja de portadas en movimiento del
   catálogo (HU-04, js/catalogo-franja.js) colocada DETRÁS de la tarjeta.

   Reutiliza el diseño y la animación de css/catalogo-franja.css (clases pp-*)
   sin modificar los archivos del catálogo. Solo es decorativo: aria-hidden y
   sin eventos de puntero (ver trivia.css, bloque 11).
   Requiere js/juegos.js cargado antes (defer, en ese orden).
   ========================================================================== */
(function () {
  "use strict";

  const FILAS = 6;      // Más filas que en el catálogo para cubrir la tarjeta.
  const POR_FILA = 6;   // Portadas distintas por fila (luego se duplican).

  const seccion = document.querySelector(".trivia-seccion");
  if (!seccion || typeof juegos === "undefined" || !Array.isArray(juegos)) return;
  if (seccion.querySelector(".trivia-fondo")) return;

  // Mismo criterio que el catálogo: los mejor valorados que tengan imagen.
  const elegidos = juegos
    .filter(function (juego) { return juego.imagen; })
    .slice()
    .sort(function (a, b) { return b.valoracion - a.valoracion || a.id - b.id; })
    .slice(0, FILAS * POR_FILA);
  if (elegidos.length === 0) return;

  function crearImagen(clase, src) {
    const img = document.createElement("img");
    img.className = clase;
    img.src = src;
    img.alt = "";
    img.width = 640;
    img.height = 360;
    img.decoding = "async";
    return img;
  }

  const fondo = document.createElement("div");
  fondo.className = "pp-franja trivia-fondo";
  fondo.setAttribute("aria-hidden", "true");

  const inclinado = document.createElement("div");
  inclinado.className = "pp-inclinado";

  for (let f = 0; f < FILAS; f++) {
    const fila = document.createElement("div");
    fila.className = "pp-fila";
    // Recorre la lista de forma cíclica: si hay pocos juegos, se repiten.
    const propias = [];
    for (let k = 0; k < POR_FILA; k++) {
      propias.push(elegidos[(f * POR_FILA + k) % elegidos.length]);
    }
    // Dos copias seguidas: al terminar el recorrido la fila vuelve sin salto.
    propias.concat(propias).forEach(function (juego) {
      const portada = document.createElement("div");
      portada.className = "pp-portada";
      portada.appendChild(crearImagen("pp-brillo", juego.imagen));
      portada.appendChild(crearImagen("pp-imagen", juego.imagen));
      fila.appendChild(portada);
    });
    inclinado.appendChild(fila);
  }

  // Capa oscura con degradado morado/cian para asegurar el contraste.
  const velo = document.createElement("div");
  velo.className = "trivia-fondo-velo";

  fondo.appendChild(inclinado);
  fondo.appendChild(velo);
  seccion.prepend(fondo);

  // ---------- Pausar / reanudar (igual que en el catálogo) ----------
  const boton = document.getElementById("trivia-fondo-boton");
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");

  function animar(activo) {
    fondo.classList.toggle("animando", activo);
    if (boton) boton.textContent = activo ? "Pausar animación de fondo" : "Reanudar animación de fondo";
    if (!activo) {
      inclinado.style.removeProperty("--pp-giro-y");
      inclinado.style.removeProperty("--pp-giro-x");
    }
  }

  // No arranca sola para quien prefiere reducir el movimiento.
  animar(!reducir.matches);
  if (reducir.addEventListener) {
    reducir.addEventListener("change", function () { animar(!reducir.matches); });
  }
  if (boton) {
    boton.hidden = false;
    boton.addEventListener("click", function () {
      animar(!fondo.classList.contains("animando"));
    });
  }

  // ---------- Inclinación suave siguiendo al cursor (solo ratón) ----------
  let pendiente = false;
  window.addEventListener("pointermove", function (evento) {
    if (pendiente || evento.pointerType !== "mouse" || !fondo.classList.contains("animando")) return;
    pendiente = true;
    // Un cálculo por fotograma como máximo.
    window.requestAnimationFrame(function () {
      pendiente = false;
      const x = evento.clientX / window.innerWidth - 0.5;
      const y = evento.clientY / window.innerHeight - 0.5;
      inclinado.style.setProperty("--pp-giro-y", (x * 3).toFixed(2) + "deg");
      inclinado.style.setProperty("--pp-giro-x", (y * -3).toFixed(2) + "deg");
    });
  }, { passive: true });
})();
