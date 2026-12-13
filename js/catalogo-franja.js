// Franja de portadas en movimiento del catálogo (efecto tipo cartelera de películas).
// Toma los juegos mejor valorados de js/juegos.js y los reparte en filas que se
// desplazan a distinta velocidad sobre un plano inclinado. Es solo decorativa.
//
// Uso: en catalogo.html, después de js/juegos.js, agregar una sola línea:
//   <script src="js/catalogo-franja.js" defer></script>
// No hace falta tocar nada más: este archivo crea la franja y carga su CSS.

(function () {
  "use strict";

  const principal = document.querySelector("main");
  if (!principal || typeof juegos === "undefined" || !Array.isArray(juegos)) return;
  if (document.getElementById("catalogo-franja")) return;

  // Carga su propia hoja de estilos (css/catalogo-franja.css): así catalogo.html
  // solo necesita la etiqueta <script> de este archivo.
  const propio = document.currentScript ? document.currentScript.getAttribute("src") : "js/catalogo-franja.js";
  const estilos = document.createElement("link");
  estilos.rel = "stylesheet";
  estilos.href = propio.replace(/js\/catalogo-franja\.js.*$/, "css/catalogo-franja.css");
  document.head.appendChild(estilos);

  // Crea la franja y la coloca al principio del <main>, encima del encabezado
  const franja = document.createElement("section");
  franja.id = "catalogo-franja";
  franja.className = "pp-franja";
  franja.setAttribute("aria-label", "Portadas del catálogo en movimiento");

  const inclinado = document.createElement("div");
  inclinado.className = "pp-inclinado";
  inclinado.setAttribute("aria-hidden", "true");

  const velo = document.createElement("div");
  velo.className = "pp-velo";
  velo.setAttribute("aria-hidden", "true");

  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "pp-boton";

  franja.appendChild(inclinado);
  franja.appendChild(velo);
  franja.appendChild(boton);
  const FILAS = 4;
  const PORTADAS = 32;

  // Los mejor valorados que tengan imagen
  const elegidos = juegos
    .filter(function (juego) { return juego.imagen; })
    .slice()
    .sort(function (a, b) { return b.valoracion - a.valoracion || a.id - b.id; })
    .slice(0, PORTADAS);
  if (elegidos.length === 0) return;

  function crearImagen(clase, src) {
    const img = document.createElement("img");
    img.className = clase;
    img.src = src;
    img.alt = "";
    img.width = 640;
    img.height = 360;
    return img;
  }

  for (let f = 0; f < FILAS; f++) {
    const fila = document.createElement("div");
    fila.className = "pp-fila";
    const propias = elegidos.filter(function (_, i) { return i % FILAS === f; });
    // Dos copias seguidas: al terminar el recorrido la fila vuelve al inicio sin salto
    propias.concat(propias).forEach(function (juego) {
      const portada = document.createElement("div");
      portada.className = "pp-portada";
      portada.appendChild(crearImagen("pp-brillo", juego.imagen));
      portada.appendChild(crearImagen("pp-imagen", juego.imagen));
      fila.appendChild(portada);
    });
    inclinado.appendChild(fila);
  }

  principal.prepend(franja);

  // ---------- Pausar / reanudar ----------
  function animar(activo) {
    franja.classList.toggle("animando", activo);
    if (boton) boton.textContent = activo ? "Pausar animación" : "Reanudar animación";
    if (!activo) {
      inclinado.style.removeProperty("--pp-giro-y");
      inclinado.style.removeProperty("--pp-giro-x");
    }
  }

  // No arranca sola para quien prefiere reducir el movimiento
  animar(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (boton) {
    boton.addEventListener("click", function () {
      animar(!franja.classList.contains("animando"));
    });
  }

  // ---------- Inclinación siguiendo al cursor ----------
  window.addEventListener("pointermove", function (evento) {
    if (evento.pointerType !== "mouse" || !franja.classList.contains("animando")) return;
    const x = evento.clientX / window.innerWidth - 0.5;
    const y = evento.clientY / window.innerHeight - 0.5;
    inclinado.style.setProperty("--pp-giro-y", (x * 5).toFixed(2) + "deg");
    inclinado.style.setProperty("--pp-giro-x", (y * -5).toFixed(2) + "deg");
  }, { passive: true });
})();
