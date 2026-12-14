/* ==========================================================================
   GameCodex — consolas.js (HU-14)
   Completa cada tarjeta de plataforma con los juegos de js/juegos.js:
   - portada rotativa (cada 5 s) con el nombre del juego que se muestra,
   - contador de juegos y lista "En el catálogo" con enlaces a cada ficha.
   Los juegos representativos del HTML se mantienen. Cada juego nuevo que se
   agregue a juegos.js aparece solo. Requiere cargar js/juegos.js antes.
   ========================================================================== */

/* ---------- 1. Configuración ---------- */

/* Otras formas de escribir cada plataforma en juegos.js (sin tildes, en minúscula).
   La clave es el valor de data-plataforma de cada tarjeta, normalizado. */
const aliasPlataformas = {
  "pc": ["windows", "steam", "computadora"],
  "playstation": ["ps", "ps4", "ps5", "playstation 4", "playstation 5"],
  "xbox": ["xbox one", "xbox series", "xbox series x", "xbox series s"],
  "switch": ["nintendo switch", "nintendo", "switch 2"],
  "movil": ["moviles", "mobile", "android", "ios", "celular", "iphone"]
};

/* Cuántos juegos se muestran antes del botón "Ver todos" */
const MAX_VISIBLES = 6;

/* Cada cuántos milisegundos cambia la portada de cada plataforma */
const INTERVALO_PORTADA = 5000;

/* ---------- 2. Referencias ---------- */
const tarjetasPlataforma = document.querySelectorAll(".plataforma-card");

/* ¿El usuario prefiere menos movimiento? */
const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Tarjetas con más de un juego: son las que cambian de portada */
const portadasRotativas = [];

/* ---------- 3. Funciones de ayuda ---------- */

/* Crea un elemento con clase y texto en una sola línea */
function crear(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
}

/* Texto sin tildes, mayúsculas ni espacios sobrantes: "Móvil " -> "movil" */
function normalizar(texto) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/* Juegos del catálogo disponibles en una plataforma */
function juegosDePlataforma(nombre) {
  // Si juegos.js no cargó, devolvemos una lista vacía
  if (typeof juegos === "undefined") return [];
  const clave = normalizar(nombre);
  const alias = aliasPlataformas[clave] || [];

  return juegos.filter(function (juego) {
    return (juego.plataformas || []).some(function (plataforma) {
      const p = normalizar(plataforma);
      return p === clave || alias.includes(p);
    });
  });
}

/* Copia de una lista en orden aleatorio */
function mezclar(lista) {
  const copia = lista.slice();
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temporal = copia[i];
    copia[i] = copia[j];
    copia[j] = temporal;
  }
  return copia;
}

/* ---------- 4. Portada rotativa ---------- */

/* Elige un juego al azar que no sea el que ya se está mostrando */
function elegirJuego(candidatos, actual) {
  if (candidatos.length === 1) return candidatos[0];
  let nuevo;
  do {
    nuevo = candidatos[Math.floor(Math.random() * candidatos.length)];
  } while (nuevo === actual);
  return nuevo;
}

/* Muestra la imagen de un juego con un fundido suave sobre la anterior */
function mostrarPortada(estado, juego) {
  estado.cambiando = true;

  const imagen = document.createElement("img");
  imagen.alt = "Portada de " + juego.nombre + ", disponible en " + estado.plataforma;
  // Solo la primera imagen es "lazy"; las siguientes se piden cuando la tarjeta ya está a la vista
  if (!estado.juego) imagen.loading = "lazy";

  imagen.addEventListener("load", function () {
    const anterior = estado.visual.querySelector("img.activa");
    estado.juego = juego;
    estado.nombreJuego.textContent = juego.nombre;

    // Reinicia la animación de entrada del nombre del juego
    estado.nombreJuego.classList.remove("entra");
    void estado.nombreJuego.offsetWidth;
    estado.nombreJuego.classList.add("entra");

    // Forzamos el estado inicial antes de activar, para que el fundido y el zoom se vean
    void imagen.offsetWidth;
    imagen.classList.add("activa");

    if (anterior) {
      anterior.classList.remove("activa");
      // Esperamos a que termine el fundido antes de quitarla
      setTimeout(function () { anterior.remove(); }, 800);
    }
    estado.cambiando = false;
  });

  // Si la imagen falla, se descarta ese juego y se prueba con otro
  imagen.addEventListener("error", function () {
    imagen.remove();
    estado.cambiando = false;
    estado.candidatos = estado.candidatos.filter(function (j) { return j !== juego; });
    if (estado.candidatos.length > 0 && !estado.visual.querySelector("img.activa")) {
      mostrarPortada(estado, elegirJuego(estado.candidatos, null));
    }
  });

  // Miniatura de 640 px: la tarjeta nunca se muestra mucho más ancha
  imagen.src = juego.imagen.replace("img/juegos/", "img/juegos/mini/");
  estado.visual.appendChild(imagen);
}

/* Cambia las portadas de todas las tarjetas que tienen más de un juego */
function rotarPortadas() {
  // No cambiar si la pestaña está en segundo plano
  if (document.hidden) return;

  portadasRotativas.forEach(function (estado, i) {
    if (estado.pausado || estado.cambiando || estado.candidatos.length < 2) return;

    // Solo cambian las tarjetas que están a la vista
    const caja = estado.tarjeta.getBoundingClientRect();
    if (caja.bottom < 0 || caja.top > window.innerHeight) return;

    // Pequeño desfase para que no cambien todas a la vez
    setTimeout(function () {
      mostrarPortada(estado, elegirJuego(estado.candidatos, estado.juego));
    }, (i % 5) * 250);
  });
}

/* ---------- 5. Completar una tarjeta ---------- */
function completarTarjeta(tarjeta) {
  const plataforma = tarjeta.dataset.plataforma;
  const lista = juegosDePlataforma(plataforma);
  const visual = tarjeta.querySelector(".plataforma-visual");
  const cuerpo = tarjeta.querySelector(".tarjeta-cuerpo");
  const botonCatalogo = cuerpo.querySelector(".btn");

  // Sin juegos en el catálogo: se avisa y se dejan los ejemplos del HTML
  if (lista.length === 0) {
    const nota = crear("p", "plataforma-nota", "Aún no hay juegos de esta plataforma en el catálogo.");
    cuerpo.insertBefore(nota, botonCatalogo);
    return;
  }

  // Contador sobre el visual
  const textoCantidad = lista.length === 1 ? "1 juego" : lista.length + " juegos";
  visual.appendChild(crear("span", "plataforma-contador", textoCantidad));

  // Nombre del videojuego que se está mostrando
  const nombreJuego = crear("span", "plataforma-juego");
  visual.appendChild(nombreJuego);

  // Portada: un juego al azar con imagen (cambia cada 5 s)
  const candidatos = lista.filter(function (juego) { return juego.imagen; });
  const estado = {
    tarjeta: tarjeta, visual: visual, nombreJuego: nombreJuego, plataforma: plataforma,
    candidatos: candidatos, juego: null, pausado: false, cambiando: false
  };
  if (candidatos.length > 0) {
    mostrarPortada(estado, elegirJuego(candidatos, null));
    // Solo rota si hay más de un juego; con uno la imagen queda fija
    if (candidatos.length > 1) portadasRotativas.push(estado);
  }

  // La portada se detiene mientras el usuario tiene el mouse o el foco en la tarjeta
  tarjeta.addEventListener("mouseenter", function () { estado.pausado = true; });
  tarjeta.addEventListener("mouseleave", function () { estado.pausado = false; });
  tarjeta.addEventListener("focusin", function () { estado.pausado = true; });
  tarjeta.addEventListener("focusout", function () { estado.pausado = false; });

  // Lista "En el catálogo": juegos en orden aleatorio, con enlace a su ficha
  const bloque = document.createDocumentFragment();
  bloque.appendChild(crear("h4", "plataforma-subtitulo", "En el catálogo"));

  const etiquetas = crear("ul", "etiquetas plataforma-catalogo");
  mezclar(lista).forEach(function (juego, posicion) {
    const item = crear("li", "etiqueta");
    // Los que pasan del límite quedan ocultos hasta pulsar "Ver todos"
    if (posicion >= MAX_VISIBLES) item.classList.add("oculto", "juego-extra");
    const enlace = crear("a", "", juego.nombre);
    enlace.href = "ficha.html?id=" + juego.id;
    item.appendChild(enlace);
    etiquetas.appendChild(item);
  });
  bloque.appendChild(etiquetas);

  // Botón para ver todos los juegos cuando son muchos
  if (lista.length > MAX_VISIBLES) {
    const textoVer = "Ver los " + lista.length + " juegos";
    const botonMas = crear("button", "plataforma-mas", textoVer);
    botonMas.type = "button";
    botonMas.setAttribute("aria-expanded", "false");
    botonMas.addEventListener("click", function () {
      const abierto = botonMas.getAttribute("aria-expanded") === "true";
      etiquetas.querySelectorAll(".juego-extra").forEach(function (item) {
        item.classList.toggle("oculto", abierto);
      });
      botonMas.setAttribute("aria-expanded", abierto ? "false" : "true");
      botonMas.textContent = abierto ? textoVer : "Ver menos";
    });
    bloque.appendChild(botonMas);
  }

  cuerpo.insertBefore(bloque, botonCatalogo);
}

/* ---------- 6. Iniciar la página ---------- */
/* Las tarjetas entran con una animación cuando llegan a la pantalla
   (antes se animaban al cargar, escondidas debajo de la introducción). */
function revelarTarjetas() {
  if (reducirMovimiento || !("IntersectionObserver" in window)) return;

  const observador = new IntersectionObserver(function (entradas) {
    // Las que aparecen a la vez entran una tras otra
    let orden = 0;
    entradas.forEach(function (entrada) {
      if (!entrada.isIntersecting) return;
      const tarjeta = entrada.target;
      tarjeta.style.setProperty("--orden", orden++);
      tarjeta.classList.remove("por-revelar");
      tarjeta.classList.add("revelada");
      observador.unobserve(tarjeta);
      // Al terminar se quita la clase, para que el hover y :target funcionen normal
      tarjeta.addEventListener("animationend", function fin(evento) {
        if (evento.animationName !== "consolas-entrada") return;
        tarjeta.classList.remove("revelada");
        tarjeta.removeEventListener("animationend", fin);
      });
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });

  tarjetasPlataforma.forEach(function (tarjeta) {
    tarjeta.classList.add("por-revelar");
    observador.observe(tarjeta);
  });
}

function iniciar() {
  tarjetasPlataforma.forEach(completarTarjeta);
  revelarTarjetas();

  // Con movimiento reducido las portadas no cambian solas: queda un juego al azar fijo
  if (!reducirMovimiento) setInterval(rotarPortadas, INTERVALO_PORTADA);
}

iniciar();
