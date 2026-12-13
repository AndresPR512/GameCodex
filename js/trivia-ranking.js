/* ==========================================================================
   GameCodex | trivia-ranking.js
   Clasificación global del modo competitivo: TOP 10, clasificación general
   paginada (20 por página) y búsqueda por apodo. Solo lectura, a través de
   js/trivia-api.js (rpc trivia_ranking). Los datos del servidor se escriben
   siempre con textContent.

   Orden de carga (defer): después de trivia-api.js y trivia-cronometro.js;
   antes de trivia.js, que la crea al abrirla por primera vez (nunca al
   cargar la página: una sesión solo de práctica no hace peticiones).
   API: window.GameCodexTriviaRanking = { crear(seccion, api) }
     → { abrir([{ vista, propio }]), marcarPropio(propio), ocultar() }
     vista: "top" | "general".
     propio: { nombre, posicion } devuelto al registrar. El servidor no da un
       identificador de fila, así que solo se resalta la fila si su puesto Y
       su apodo coinciden; si no, solo se muestra el puesto del registro.
   ========================================================================== */
(function (global) {
  "use strict";

  const PREDETERMINADOS = { top: 10, tamanoPagina: 20, esperaBusquedaMs: 300, maxBusqueda: 30 };

  function ajustes() {
    const c = global.GameCodexTriviaConfig;
    return Object.assign({}, PREDETERMINADOS, c && c.ranking);
  }

  function crearElemento(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  // Tiempo oficial con décimas (00:00.0).
  function formatearTiempo(ms) {
    const crono = global.GameCodexTriviaCronometro;
    return crono && crono.formatearDecimas ? crono.formatearDecimas(ms) : (Math.floor(ms / 100) / 10).toFixed(1) + " s";
  }

  function crear(seccion, api) {
    if (!seccion || !api || typeof api.ranking !== "function") return null;
    const $ = function (id) { return seccion.querySelector("#" + id); };
    const ui = {
      vistas: Array.prototype.slice.call(seccion.querySelectorAll("[data-vista]")),
      propio: $("trivia-ranking-propio"),
      buscador: $("trivia-ranking-buscador"),
      busqueda: $("trivia-ranking-busqueda"),
      estado: $("trivia-ranking-estado"),
      reintentar: $("trivia-ranking-reintentar"),
      leyenda: $("trivia-ranking-leyenda"),
      cuerpo: $("trivia-ranking-cuerpo"),
      paginas: $("trivia-ranking-paginas"),
      anterior: $("trivia-ranking-anterior"),
      pagina: $("trivia-ranking-pagina"),
      siguiente: $("trivia-ranking-siguiente")
    };
    if (Object.keys(ui).some(function (k) { return !ui[k]; })) {
      console.warn("[Trivia] Falta algún elemento de la clasificación en trivia.html.");
      return null;
    }

    const cfg = ajustes();
    const estado = { vista: "top", pagina: 1, busqueda: "", paginas: 1, propio: null };
    let controlador = null;   // Petición en curso (se cancela si llega otra).
    let temporizador = 0;     // Espera de la búsqueda.

    /* ---------- Pintado ---------- */

    function pintarPropio() {
      const p = estado.propio;
      ui.propio.hidden = !p;
      if (!p) return;
      ui.propio.textContent = Number.isInteger(p.posicion)
        ? "Tu puesto al registrarte: " + p.posicion + " (" + p.nombre + ")."
        : "Tu resultado (" + p.nombre + ") está registrado, pero su puesto no está disponible ahora.";
    }

    function pintarVista() {
      const general = estado.vista === "general";
      ui.vistas.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.vista === estado.vista)); });
      ui.buscador.hidden = !general;
      ui.leyenda.textContent = general ? "Clasificación global: general" : "Clasificación global: TOP " + cfg.top;
      if (!general) ui.paginas.hidden = true;
    }

    function cargando(activo) {
      seccion.classList.toggle("trivia-ranking--cargando", activo);
      if (activo) seccion.setAttribute("aria-busy", "true");
      else seccion.removeAttribute("aria-busy");
    }

    // Solo se resalta si exactamente una fila coincide en puesto y apodo.
    function filaPropia(filas) {
      const p = estado.propio;
      if (!p || !Number.isInteger(p.posicion)) return -1;
      const coinciden = [];
      filas.forEach(function (f, i) { if (f.posicion === p.posicion && f.nombre === p.nombre) coinciden.push(i); });
      return coinciden.length === 1 ? coinciden[0] : -1;
    }

    function pintarFilas(r) {
      const propia = filaPropia(r.filas);
      ui.cuerpo.replaceChildren.apply(ui.cuerpo, r.filas.map(function (f, i) {
        const tr = crearElemento("tr", "trivia-ranking-fila");
        if (f.posicion <= 3) tr.dataset.medalla = String(f.posicion);
        const pos = crearElemento("td", "trivia-ranking-col-pos");
        pos.appendChild(crearElemento("span", "trivia-ranking-puesto", String(f.posicion)));
        const nombre = crearElemento("td", "trivia-ranking-nombre", f.nombre);
        if (i === propia) {
          tr.classList.add("trivia-ranking-fila--propia");
          nombre.appendChild(crearElemento("span", "trivia-ranking-tu", "Tú"));
        }
        tr.append(pos, nombre,
          crearElemento("td", "trivia-ranking-col-num", String(f.aciertos)),
          crearElemento("td", "trivia-ranking-col-num trivia-ranking-tiempo", formatearTiempo(f.tiempo_ms)));
        return tr;
      }));
    }

    function pintarPaginas(r) {
      const general = estado.vista === "general";
      estado.paginas = Math.max(1, Math.ceil(r.total / r.tamano));
      ui.paginas.hidden = !general || estado.paginas <= 1;
      ui.pagina.textContent = "Página " + estado.pagina + " de " + estado.paginas;
      ui.anterior.disabled = estado.pagina <= 1;
      ui.siguiente.disabled = estado.pagina >= estado.paginas;
    }

    function textoEstado(r) {
      const buscando = estado.vista === "general" && estado.busqueda;
      if (r.filas.length === 0) {
        return buscando
          ? "Ningún apodo coincide con «" + estado.busqueda + "»."
          : "Aún no hay puntuaciones registradas. ¡Juega una partida competitiva y sé el primero!";
      }
      if (estado.vista === "top") {
        return r.filas.length === 1 ? "La mejor puntuación." : "Las " + r.filas.length + " mejores puntuaciones.";
      }
      const desde = (estado.pagina - 1) * r.tamano + 1;
      return "Puntuaciones " + desde + " a " + (desde + r.filas.length - 1) + " de " + r.total +
        (buscando ? " que coinciden con «" + estado.busqueda + "»." : ".");
    }

    /* ---------- Carga ---------- */

    function cargar() {
      clearTimeout(temporizador);
      if (controlador) controlador.abort(); // La respuesta anterior llegará como "cancelada".
      const propio = new AbortController();
      controlador = propio;
      const general = estado.vista === "general";
      cargando(true);
      ui.reintentar.hidden = true;
      ui.estado.textContent = "Cargando clasificación…";
      api.ranking({
        busqueda: general ? estado.busqueda : "",
        pagina: general ? estado.pagina : 1,
        tamano: general ? cfg.tamanoPagina : cfg.top
      }, { senal: propio.signal }).then(function (r) {
        if (controlador !== propio) return; // Llegó otra petición después.
        controlador = null;
        cargando(false);
        if (!r.ok) {
          if (r.error === "cancelada") return;
          console.warn("[Trivia] No se pudo cargar la clasificación (" + r.error + ").");
          ui.cuerpo.replaceChildren();
          ui.paginas.hidden = true;
          ui.estado.textContent = "No pudimos cargar la clasificación. Revisa tu conexión e inténtalo de nuevo.";
          ui.reintentar.hidden = false;
          return;
        }
        // Página fuera de rango (la clasificación cambió): se va a la última.
        const paginas = Math.max(1, Math.ceil(r.total / r.tamano));
        if (general && r.filas.length === 0 && r.total > 0 && estado.pagina > paginas) {
          estado.pagina = paginas;
          cargar();
          return;
        }
        pintarFilas(r);
        pintarPaginas(r);
        ui.estado.textContent = textoEstado(r);
      });
    }

    function irAPagina(pagina) {
      if (pagina < 1 || pagina > estado.paginas || pagina === estado.pagina) return;
      estado.pagina = pagina;
      cargar();
    }

    function cambiarVista(vista) {
      if (vista === estado.vista) return;
      estado.vista = vista;
      estado.pagina = 1;
      pintarVista();
      cargar();
    }

    // Búsqueda con espera: no se pide nada hasta que se deja de escribir.
    function buscar() {
      clearTimeout(temporizador);
      const texto = ui.busqueda.value.trim().replace(/\s+/g, " ").slice(0, cfg.maxBusqueda);
      temporizador = setTimeout(function () {
        if (texto === estado.busqueda) return;
        estado.busqueda = texto;
        estado.pagina = 1;
        cargar();
      }, cfg.esperaBusquedaMs);
    }

    ui.vistas.forEach(function (b) { b.addEventListener("click", function () { cambiarVista(b.dataset.vista); }); });
    ui.anterior.addEventListener("click", function () { irAPagina(estado.pagina - 1); });
    ui.siguiente.addEventListener("click", function () { irAPagina(estado.pagina + 1); });
    ui.reintentar.addEventListener("click", cargar);
    ui.busqueda.addEventListener("input", buscar);

    function marcarPropio(propio) {
      estado.propio = propio && typeof propio.nombre === "string" ? { nombre: propio.nombre, posicion: propio.posicion } : null;
      pintarPropio();
    }

    // Muestra la sección y carga los datos (siempre frescos). Con "propio",
    // va a la página donde estaba su puesto al registrarse.
    function abrir(opciones) {
      const o = opciones || {};
      if (o.propio) marcarPropio(o.propio);
      const pos = estado.propio && estado.propio.posicion;
      if (o.vista === "top" || o.vista === "general") {
        estado.vista = o.vista;
        estado.pagina = 1;
      } else if (o.propio && Number.isInteger(pos)) {
        estado.vista = pos <= cfg.top ? "top" : "general";
        estado.busqueda = "";
        ui.busqueda.value = "";
        estado.pagina = Math.ceil(pos / cfg.tamanoPagina);
      }
      seccion.hidden = false;
      pintarVista();
      cargar();
      const reducido = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (seccion.scrollIntoView) seccion.scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: "start" });
      seccion.focus({ preventScroll: true });
    }

    // Oculta la sección y cancela la petición en curso y la búsqueda programada.
    function ocultar() {
      clearTimeout(temporizador);
      if (controlador) controlador.abort(); // Su respuesta llegará como "cancelada" y se ignora.
      controlador = null;
      cargando(false);
      seccion.hidden = true;
    }

    return Object.freeze({ abrir: abrir, marcarPropio: marcarPropio, ocultar: ocultar });
  }

  global.GameCodexTriviaRanking = Object.freeze({ crear: crear });
})(typeof window !== "undefined" ? window : globalThis);
