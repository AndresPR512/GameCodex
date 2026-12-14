/* ==========================================================================
   GameCodex — generos.js (HU-13)
   Dibuja las tarjetas de géneros y el filtro con chips.
   Usa la constante global "juegos" de js/juegos.js para ejemplos e imágenes.
   Cada juego nuevo que se agregue a juegos.js aparece solo. Si trae un
   género que no está en la lista de abajo, se crea una tarjeta automática.
   ========================================================================== */

/* ---------- 1. Datos de los géneros ----------
   "nombre" es el nombre que se muestra y el que se envía al catálogo.
   Los ejemplos salen SIEMPRE de juegos.js. */
const generosBase = [
  {
    id: "accion", nombre: "Acción",
    descripcion: "Juegos rápidos donde los reflejos y la coordinación son lo más importante.",
    caracteristicas: ["Combates en tiempo real", "Reacción rápida ante enemigos", "Jefes y desafíos de habilidad"]
  },
  {
    id: "aventura", nombre: "Aventura",
    descripcion: "Te invitan a explorar mundos, descubrir secretos y avanzar en una historia.",
    caracteristicas: ["Exploración de escenarios", "Resolución de acertijos", "Historia y personajes"]
  },
  {
    id: "rol", nombre: "Rol",
    descripcion: "Controlas a un personaje que crece y se vuelve más fuerte con tus decisiones.",
    caracteristicas: ["Subir de nivel y mejorar habilidades", "Misiones y decisiones", "Inventario y equipamiento"]
  },
  {
    id: "estrategia", nombre: "Estrategia",
    descripcion: "Gana quien mejor planifica: hay que pensar antes de actuar.",
    caracteristicas: ["Gestión de recursos", "Planificación a largo plazo", "Control de unidades o defensas"]
  },
  {
    id: "simulacion", nombre: "Simulación",
    descripcion: "Recrean actividades de la vida real o imaginarias, como cultivar o administrar.",
    caracteristicas: ["Rutinas y tareas diarias", "Construir y administrar", "Ritmo tranquilo y libre"]
  },
  {
    id: "deportes", nombre: "Deportes",
    descripcion: "Llevan deportes reales a la pantalla para jugar partidos y torneos.",
    caracteristicas: ["Reglas del deporte real", "Equipos y jugadores", "Modo competitivo y multijugador"]
  },
  {
    id: "terror", nombre: "Terror",
    descripcion: "Buscan asustarte con ambientes oscuros, sonidos inquietantes y tensión constante.",
    caracteristicas: ["Ambiente oscuro y sonoro", "Recursos limitados", "Huir o esconderse"]
  },
  {
    id: "plataformas", nombre: "Plataformas",
    descripcion: "Saltar con precisión entre plataformas y esquivar obstáculos es la clave.",
    caracteristicas: ["Saltos precisos", "Obstáculos y trampas", "Niveles por superar"]
  },
  {
    id: "metroidvania", nombre: "Metroidvania",
    descripcion: "Un gran mapa conectado que se abre a medida que consigues nuevas habilidades.",
    caracteristicas: ["Mapa interconectado", "Habilidades que abren caminos", "Regresar a zonas anteriores"]
  },
  {
    id: "sandbox", nombre: "Sandbox",
    descripcion: "Mundos abiertos donde tú decides qué hacer y qué construir.",
    caracteristicas: ["Libertad total", "Construcción y creatividad", "Sin un camino obligatorio"]
  },
  {
    id: "supervivencia", nombre: "Supervivencia",
    descripcion: "Debes conseguir comida, refugio y herramientas para mantenerte con vida.",
    caracteristicas: ["Recolectar y fabricar", "Hambre, salud y peligros", "Refugio y defensa"]
  },
  {
    id: "defensa-de-torres", nombre: "Defensa de torres",
    descripcion: "Colocas torres en el camino para detener oleadas de enemigos.",
    caracteristicas: ["Oleadas de enemigos", "Ubicar y mejorar torres", "Administrar el dinero"]
  }
];

/* Otras formas de escribir un mismo género en juegos.js (sin tildes, en minúscula) */
const aliasGeneros = {
  "rol": ["rpg", "jrpg", "juego de rol"],
  "accion": ["action"],
  "aventura": ["adventure"],
  "estrategia": ["strategy"],
  "simulacion": ["simulator"],
  "deportes": ["deporte", "sports"],
  "terror": ["horror"],
  "plataformas": ["plataforma", "platformer"]
};

/* Cuántos juegos se muestran antes del botón "Ver todos" */
const MAX_EJEMPLOS = 8;

/* Cada cuántos milisegundos cambia la portada de cada género */
const INTERVALO_PORTADA = 5000;

/* Cuántos géneros (los de más juegos) se ven antes de "Mostrar más géneros" */
const MAX_FILTROS = 10;

/* ---------- 2. Referencias al HTML ---------- */
const contenedorFiltros = document.getElementById("generos-filtros");
const contenedorLista = document.getElementById("generos-lista");
const textoEstado = document.getElementById("generos-estado");

/* ¿El usuario prefiere menos movimiento? */
const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 3. Funciones de ayuda ---------- */

/* Crea un elemento con clase y texto en una sola línea */
function crear(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
}

/* Texto sin tildes, mayúsculas ni espacios sobrantes: "Acción " -> "accion" */
function normalizar(texto) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/* Convierte un nombre en un id válido para el HTML: "Defensa de torres" -> "defensa-de-torres" */
function crearId(texto) {
  return normalizar(texto).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/* Une cada juego de juegos.js con su género. Si el género no existe, lo crea. */
function armarGeneros() {
  const lista = generosBase.map(function (g) {
    return { id: g.id, nombre: g.nombre, descripcion: g.descripcion, caracteristicas: g.caracteristicas, juegos: [] };
  });

  // Si juegos.js no cargó, mostramos solo los géneros base
  if (typeof juegos === "undefined") return lista;

  function buscar(nombre) {
    const n = normalizar(nombre);
    return lista.find(function (g) {
      return normalizar(g.nombre) === n || (aliasGeneros[g.id] || []).includes(n);
    });
  }

  juegos.forEach(function (juego) {
    (juego.genero || []).forEach(function (nombreGenero) {
      let genero = buscar(nombreGenero);

      // Género nuevo en el catálogo: se crea su tarjeta automáticamente
      if (!genero) {
        genero = {
          id: crearId(nombreGenero),
          nombre: nombreGenero,
          descripcion: "Juegos del género " + nombreGenero + " que forman parte del catálogo de GameCodex.",
          caracteristicas: [], // sin texto propio: la tarjeta omite esa parte
          juegos: []
        };
        lista.push(genero);
      }
      if (!genero.juegos.includes(juego)) genero.juegos.push(juego);
    });
  });

  return lista;
}

/* ---------- 3b. Portada rotativa ----------
   Cada tarjeta muestra un juego al azar de su género y, cada INTERVALO_PORTADA,
   cambia a otro distinto. Si el género tiene un solo juego, la portada queda fija. */
const portadasRotativas = [];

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
  imagen.alt = "Portada de " + juego.nombre + ", ejemplo del género " + estado.genero.nombre;
  // Solo la primera imagen es "lazy"; las siguientes se piden cuando la tarjeta ya está a la vista
  if (!estado.juego) imagen.loading = "lazy";

  imagen.addEventListener("load", function () {
    const anterior = estado.portada.querySelector("img.activa");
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
    if (estado.candidatos.length === 0) {
      estado.portada.classList.add("sin-imagen");
    } else if (!estado.portada.querySelector("img.activa")) {
      mostrarPortada(estado, elegirJuego(estado.candidatos, null));
    }
  });

  // Miniatura de 640 px: la tarjeta nunca se muestra mucho más ancha
  imagen.src = juego.imagen.replace("img/juegos/", "img/juegos/mini/");
  estado.portada.appendChild(imagen);
}

/* ---------- 4. Crear una tarjeta ---------- */
function crearTarjeta(genero) {
  const lista = genero.juegos;

  const tarjeta = crear("article", "tarjeta genero-card");
  tarjeta.id = genero.id;
  tarjeta.dataset.genero = genero.id;

  // Portada: un juego al azar del género (cambia cada 5 s, ver sección 3b)
  const portada = crear("div", "genero-portada");
  const nombrePortada = crear("span", "genero-portada-nombre", genero.nombre);
  nombrePortada.setAttribute("aria-hidden", "true");
  portada.appendChild(nombrePortada);

  // Nombre del videojuego que se está mostrando
  const nombreJuego = crear("span", "genero-juego");
  portada.appendChild(nombreJuego);

  const candidatos = lista.filter(function (juego) { return juego.imagen; });
  const estado = {
    tarjeta: tarjeta, portada: portada, nombreJuego: nombreJuego, genero: genero,
    candidatos: candidatos, juego: null, pausado: false, cambiando: false
  };

  if (candidatos.length > 0) {
    mostrarPortada(estado, elegirJuego(candidatos, null));
    // Solo rota si hay más de un juego; con uno la imagen queda fija
    if (candidatos.length > 1) portadasRotativas.push(estado);
  } else {
    portada.classList.add("sin-imagen");
  }

  // La portada se detiene mientras el usuario tiene el mouse o el foco en la tarjeta
  tarjeta.addEventListener("mouseenter", function () { estado.pausado = true; });
  tarjeta.addEventListener("mouseleave", function () { estado.pausado = false; });
  tarjeta.addEventListener("focusin", function () { estado.pausado = true; });
  tarjeta.addEventListener("focusout", function () { estado.pausado = false; });

  // Cantidad de juegos del género en el catálogo
  const textoCantidad = lista.length === 1 ? "1 juego" : lista.length + " juegos";
  portada.appendChild(crear("span", "genero-contador", textoCantidad));
  tarjeta.appendChild(portada);

  // Cuerpo de la tarjeta
  const cuerpo = crear("div", "tarjeta-cuerpo");
  cuerpo.appendChild(crear("h3", "", genero.nombre));
  cuerpo.appendChild(crear("p", "", genero.descripcion));

  // Características (solo los géneros que las tienen escritas)
  if (genero.caracteristicas.length > 0) {
    cuerpo.appendChild(crear("h4", "genero-subtitulo", "Características"));
    const ul = crear("ul", "genero-caracteristicas");
    genero.caracteristicas.forEach(function (texto) {
      ul.appendChild(crear("li", "", texto));
    });
    cuerpo.appendChild(ul);
  }

  // Ejemplos: todos los juegos de juegos.js con este género
  cuerpo.appendChild(crear("h4", "genero-subtitulo", "Ejemplos"));
  const ejemplos = crear("div", "etiquetas genero-ejemplos");
  if (lista.length > 0) {
    lista.forEach(function (juego, posicion) {
      const enlace = crear("a", "etiqueta", juego.nombre);
      enlace.href = "ficha.html?id=" + juego.id;
      // Los que pasan del límite quedan ocultos hasta pulsar "Ver todos"
      if (posicion >= MAX_EJEMPLOS) enlace.classList.add("oculto", "ejemplo-extra");
      ejemplos.appendChild(enlace);
    });
  } else {
    ejemplos.appendChild(crear("span", "etiqueta etiqueta-vacia", "Aún no hay juegos de este género en el catálogo"));
  }
  cuerpo.appendChild(ejemplos);

  // Botón para ver todos los juegos cuando son muchos
  if (lista.length > MAX_EJEMPLOS) {
    const textoVer = "Ver los " + lista.length + " juegos";
    const botonMas = crear("button", "genero-mas", textoVer);
    botonMas.type = "button";
    botonMas.setAttribute("aria-expanded", "false");
    botonMas.addEventListener("click", function () {
      const abierto = botonMas.getAttribute("aria-expanded") === "true";
      ejemplos.querySelectorAll(".ejemplo-extra").forEach(function (enlace) {
        enlace.classList.toggle("oculto", abierto);
      });
      botonMas.setAttribute("aria-expanded", abierto ? "false" : "true");
      botonMas.textContent = abierto ? textoVer : "Ver menos";
    });
    cuerpo.appendChild(botonMas);
  }

  // Botón hacia el catálogo filtrado
  const boton = crear("a", "btn btn-secundario", "Ver en el catálogo");
  boton.href = "catalogo.html?genero=" + encodeURIComponent(genero.nombre);
  boton.setAttribute("aria-label", "Ver juegos de " + genero.nombre + " en el catálogo");
  cuerpo.appendChild(boton);

  tarjeta.appendChild(cuerpo);
  return tarjeta;
}

/* ---------- 5. Animación de entrada con IntersectionObserver ---------- */
let observador = null;

if ("IntersectionObserver" in window && !reducirMovimiento) {
  observador = new IntersectionObserver(function (entradas) {
    let orden = 0;
    entradas.forEach(function (entrada) {
      if (entrada.isIntersecting) {
        // Retraso progresivo: cada tarjeta entra un poco después
        entrada.target.style.transitionDelay = (orden * 0.08) + "s";
        entrada.target.classList.add("visible");
        orden++;
        observador.unobserve(entrada.target);
        // Quitamos el retraso para que el hover no se sienta lento
        setTimeout(function () { entrada.target.style.transitionDelay = ""; }, 600 + orden * 80);
      }
    });
  }, { threshold: 0.15 });
}

/* ---------- 5b. Cambio automático de portadas ---------- */
function rotarPortadas() {
  // No cambiar si la pestaña está en segundo plano
  if (document.hidden) return;

  portadasRotativas.forEach(function (estado, i) {
    const tarjeta = estado.tarjeta;
    // Solo cambian las tarjetas visibles (no filtradas ni fuera de pantalla) y sin interacción
    if (estado.pausado || estado.cambiando || estado.candidatos.length < 2) return;
    if (tarjeta.classList.contains("oculto") || !tarjeta.classList.contains("visible")) return;
    // "visible" solo marca que ya entró una vez: se mira dónde está ahora
    const caja = tarjeta.getBoundingClientRect();
    if (caja.bottom < 0 || caja.top > window.innerHeight) return;

    // Pequeño desfase para que no cambien todas a la vez
    setTimeout(function () {
      mostrarPortada(estado, elegirJuego(estado.candidatos, estado.juego));
    }, (i % 6) * 250);
  });
}

/* ---------- 6. Filtro con chips ---------- */
let filtrosAbiertos = false;
let generoEnlazado = ""; // género al que se llegó con generos.html#id

/* Plegado solo se ven los principales, más el elegido o el del enlace */
function actualizarFiltros() {
  contenedorFiltros.querySelectorAll(".chip-extra").forEach(function (chip) {
    const fijo = chip.classList.contains("activo") || chip.dataset.valor === generoEnlazado;
    chip.classList.toggle("oculto", !filtrosAbiertos && !fijo);
  });
}

/* Botón "Mostrar más géneros" / "Mostrar menos" */
function crearBotonFiltros() {
  const boton = crear("button", "generos-mas-filtros");
  boton.type = "button";
  boton.setAttribute("aria-expanded", "false");
  boton.setAttribute("aria-controls", contenedorFiltros.id);
  const texto = crear("span", "", "Mostrar más géneros");

  const ns = "http://www.w3.org/2000/svg";
  const icono = document.createElementNS(ns, "svg");
  icono.setAttribute("viewBox", "0 0 24 24");
  icono.setAttribute("aria-hidden", "true");
  icono.setAttribute("focusable", "false");
  const flecha = document.createElementNS(ns, "path");
  flecha.setAttribute("d", "M6 9l6 6 6-6");
  icono.appendChild(flecha);

  boton.append(texto, icono);
  boton.addEventListener("click", function () {
    const alturaAntes = contenedorFiltros.offsetHeight;
    filtrosAbiertos = !filtrosAbiertos;
    boton.setAttribute("aria-expanded", filtrosAbiertos ? "true" : "false");
    texto.textContent = filtrosAbiertos ? "Mostrar menos" : "Mostrar más géneros";
    actualizarFiltros();
    animarFiltros(boton, alturaAntes);
  });
  return boton;
}

/* La altura cambia con suavidad y los géneros nuevos entran uno tras otro */
function animarFiltros(boton, alturaAntes) {
  // Al plegar en celular el botón podría quedar fuera de la pantalla: se vuelve a él
  function noPerderBoton() {
    const caja = boton.getBoundingClientRect();
    if (!filtrosAbiertos && (caja.top < 80 || caja.bottom > window.innerHeight)) {
      boton.scrollIntoView({ block: "center" });
    }
  }

  if (reducirMovimiento || !contenedorFiltros.animate) {
    noPerderBoton();
    return;
  }

  contenedorFiltros.getAnimations().forEach(function (animacion) { animacion.cancel(); });
  contenedorFiltros.classList.add("animando");
  const cambio = contenedorFiltros.animate(
    [{ height: alturaAntes + "px" }, { height: contenedorFiltros.offsetHeight + "px" }],
    { duration: 350, easing: "ease" }
  );
  cambio.onfinish = function () {
    contenedorFiltros.classList.remove("animando");
    noPerderBoton();
  };

  if (!filtrosAbiertos) return;
  contenedorFiltros.querySelectorAll(".chip-extra").forEach(function (chip, i) {
    chip.animate(
      [{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }],
      { duration: 250, delay: Math.min(i * 10, 250), fill: "backwards" }
    );
  });
}

function crearChip(texto, valor) {
  const chip = crear("button", "chip", texto);
  chip.type = "button";
  chip.dataset.valor = valor;
  chip.setAttribute("aria-pressed", "false");
  chip.addEventListener("click", function () {
    generoEnlazado = ""; // el visitante ya eligió: deja de fijarse el del enlace
    filtrar(valor, true);
  });
  return chip;
}

/* "animar" es false solo al cargar la página: así la entrada escalonada
   la controla el IntersectionObserver y no se pisa con el filtro. */
function filtrar(valor, animar) {
  let nombreActivo = "";

  // Actualizar chips
  contenedorFiltros.querySelectorAll(".chip").forEach(function (chip) {
    const activo = chip.dataset.valor === valor;
    chip.classList.toggle("activo", activo);
    chip.setAttribute("aria-pressed", activo ? "true" : "false");
    if (activo) nombreActivo = chip.textContent;
  });
  actualizarFiltros();

  // Mostrar u ocultar tarjetas con una aparición suave
  let visibles = 0;
  contenedorLista.querySelectorAll(".genero-card").forEach(function (tarjeta) {
    const mostrar = valor === "todos" || tarjeta.dataset.genero === valor;
    tarjeta.classList.toggle("oculto", !mostrar);
    tarjeta.classList.remove("aparecer");
    if (mostrar) {
      visibles++;
      if (animar) {
        tarjeta.classList.add("visible");
        if (!reducirMovimiento) {
          void tarjeta.offsetWidth; // reinicia la animación
          tarjeta.classList.add("aparecer");
        }
      }
    }
  });

  if (animar) {
    textoEstado.textContent = valor === "todos"
      ? "Mostrando todos los géneros (" + visibles + ")."
      : "Mostrando el género " + nombreActivo + ".";
  }
}

/* ---------- 7. Iniciar la página ---------- */
function iniciar() {
  const generos = armarGeneros();

  contenedorFiltros.appendChild(crearChip("Todos", "todos"));

  // Filtros: de más a menos juegos. Las tarjetas conservan su orden de siempre.
  generos.slice()
    .sort(function (a, b) { return b.juegos.length - a.juegos.length || a.nombre.localeCompare(b.nombre, "es"); })
    .forEach(function (genero, posicion) {
      const chip = crearChip(genero.nombre, genero.id);
      if (posicion >= MAX_FILTROS) chip.classList.add("chip-extra");
      contenedorFiltros.appendChild(chip);
    });
  if (generos.length > MAX_FILTROS) contenedorFiltros.after(crearBotonFiltros());

  generos.forEach(function (genero) {
    const tarjeta = crearTarjeta(genero);
    contenedorLista.appendChild(tarjeta);
    if (observador) observador.observe(tarjeta);
    else tarjeta.classList.add("visible");
  });

  filtrar("todos", false);

  // Con movimiento reducido las portadas no cambian solas: queda un juego al azar fijo
  if (!reducirMovimiento) setInterval(rotarPortadas, INTERVALO_PORTADA);

  // Soporte para generos.html#rol: ir directo a ese género
  const ancla = decodeURIComponent(window.location.hash.slice(1));
  const destino = ancla ? document.getElementById(ancla) : null;
  if (destino && destino.classList.contains("genero-card")) {
    destino.classList.add("visible", "destacada");
    generoEnlazado = destino.id; // su filtro queda a la vista aunque no sea de los principales
    actualizarFiltros();
    destino.scrollIntoView({ behavior: reducirMovimiento ? "auto" : "smooth", block: "start" });
  }
}

iniciar();
