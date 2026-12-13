/* ==========================================================================
   GameCodex | trivia.js (HU-19)
   Interfaz de la trivia gamer. Los datos viven en js/trivia-preguntas.js.
   Orden de carga (defer): trivia-config.js, trivia-preguntas.js,
   trivia-practica.js, trivia-api.js, trivia-competitivo.js,
   trivia-cronometro.js, trivia-resultados.js y trivia-ranking.js; trivia.js al final.

   Bloques: 1 configuración, 2 utilidades, 4 partida (estado de la interfaz),
            5 interfaz, 5a modo y cantidad, 5b música, 5c efectos,
            5d cronómetro (cálculo en js/trivia-cronometro.js),
            5e incidencias, 5f partida, 5g registro y clasificación, 6 arranque.
   La partida la dirige un "proveedor" con promesas (iniciar, pregunta,
   responder). Práctica (local, sin red): js/trivia-practica.js.
   Competitivo (servidor): js/trivia-competitivo.js sobre js/trivia-api.js;
   sin Supabase configurado queda deshabilitado y la página no usa la red.
   El fondo animado de la sección está aparte, en js/trivia-fondo.js.
   La pantalla de resultados (HU-20) se dibuja en js/trivia-resultados.js y
   la clasificación global en js/trivia-ranking.js (solo se carga al abrirla).
   Al terminar, la partida avisa con el evento "gamecodex:trivia-finalizada".
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- 1. Configuración ---------- */
  // Cantidades y distribuciones por dificultad: js/trivia-config.js (práctica).
  const CONFIG = {
    eventoFinal: "gamecodex:trivia-finalizada",
    dificultades: { facil: "Fácil", media: "Media", dificil: "Difícil" },
    // volumenAtenuado: el de la música mientras suena un efecto.
    musica: { ruta: "audio/kahoot.mp3", volumen: 0.10, volumenAtenuado: 0.04 },
    efectos: {
      correcto: { ruta: "audio/correct.wav", volumen: 0.25 },
      incorrecto: { ruta: "audio/incorrect.wav", volumen: 0.45 },
      resultado: { ruta: "audio/gong.wav", volumen: 0.45 } // Pantalla final.
    },
    // Único mensaje que ve el jugador si el banco falla; el detalle va a la consola.
    mensajeNoDisponible: "La trivia no está disponible en este momento. Inténtalo de nuevo más tarde.",
    // Mensajes del modo competitivo por tipo de fallo (js/trivia-competitivo.js → clasificar).
    // Nunca se muestran códigos ni detalles técnicos.
    mensajes: {
      reintentar: "No pudimos comunicarnos con el servidor. Revisa tu conexión y pulsa «Reintentar».",
      reintentarRespuesta: "No pudimos confirmar tu respuesta. Tu elección se mantiene: pulsa «Reintentar» para enviarla de nuevo.",
      caducada: "Esta partida competitiva caducó o ya no está disponible. Empieza una nueva cuando quieras.",
      limite: "Has empezado muchas partidas seguidas. Espera unos {minutos} minutos o juega en modo práctica mientras tanto.",
      no_disponible: "El modo competitivo no está disponible ahora. Puedes jugar en modo práctica mientras tanto.",
      irrecuperable: "Algo salió mal con esta partida competitiva. Empieza una nueva cuando quieras.",
      inicio: "No pudimos empezar la partida competitiva. Revisa tu conexión e inténtalo de nuevo."
    }
  };

  /* ---------- 2. Utilidades ---------- */

  // Crea un elemento con clase y texto seguro (textContent, nunca innerHTML).
  function crear(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  /* ---------- 4. Partida (estado de la interfaz) ---------- */

  // Validación del banco, selección y corrección locales: js/trivia-practica.js.
  const Practica = window.GameCodexTriviaPractica;
  const Competitivo = window.GameCodexTriviaCompetitivo;
  const Api = window.GameCodexTriviaApi;
  // Cliente del servidor (crearlo no usa la red). null si falta algún módulo;
  // api.disponible es false si Supabase no está configurado.
  let api = null;

  // Partida en curso (null antes de la primera). Se sustituye entera al
  // empezar otra; lo que responda el proveedor de una partida anterior se
  // descarta comparando con "partida".
  // { proveedor, modo, total, actual (pregunta mostrada), respondida, ocupado,
  //   iniciando, terminada, aciertos y tiempoOficial (del proveedor al terminar),
  //   pendiente (elección enviada sin confirmar), respuestas,
  //   registro (confirmado), registrando, salidaAvisada }
  let partida = null;

  // Cantidad de preguntas de la práctica. El selector escribe data-cantidad
  // en #trivia-app; sin él, o con un valor no admitido, se usa la
  // predeterminada (10).
  function cantidadElegida() {
    if (!Practica) return 10;
    const valor = Number(ui.app.dataset.cantidad);
    return Practica.distribucion(valor) ? valor : Practica.predeterminada;
  }

  // Ficha de una respuesta para la revisión (HU-20) y el evento final. Se
  // arma con la pregunta tal como se mostró y la corrección del proveedor,
  // así sirve igual para cualquier modo.
  function fichaRespuesta(pregunta, correccion) {
    return {
      numero: correccion.numero,                // Orden en que se mostró (HU-20).
      id: correccion.id,
      categoria: pregunta.categoria,
      dificultad: pregunta.dificultad,
      pregunta: pregunta.pregunta,              // Texto tal como se vio (HU-20).
      explicacion: correccion.explicacion,      // "" si la pregunta no tiene (HU-20).
      // Posiciones según el orden mostrado (las opciones se mezclan).
      elegida: correccion.elegida,
      correcta: correccion.correcta,
      textoElegida: pregunta.opciones[correccion.elegida],
      textoCorrecta: pregunta.opciones[correccion.correcta],
      acierto: correccion.acierto
    };
  }

  /* ---------- 5. Interfaz ---------- */

  const ui = {};

  // Busca los elementos de la página una sola vez.
  function buscarElementos() {
    const id = function (nombre) { return document.getElementById(nombre); };
    ui.app = id("trivia-app");
    ui.inicio = id("trivia-inicio");
    ui.juego = id("trivia-partida");
    ui.final = id("trivia-final");
    ui.aviso = id("trivia-aviso");
    ui.comenzar = id("trivia-comenzar");
    ui.progresoTexto = id("trivia-progreso-texto");
    ui.barra = id("trivia-barra");
    ui.categoria = id("trivia-categoria");
    ui.dificultad = id("trivia-dificultad");
    ui.pregunta = id("trivia-pregunta");
    ui.opciones = id("trivia-opciones");
    ui.retro = id("trivia-retro");
    ui.siguiente = id("trivia-siguiente");
    ui.finalTitulo = id("trivia-final-titulo");
    ui.resultados = id("trivia-resultados");
    ui.revision = id("trivia-revision");
    ui.reiniciar = id("trivia-reiniciar");
    ui.reloj = id("trivia-reloj");
    ui.relojTiempo = id("trivia-reloj-tiempo");
    ui.musica = id("trivia-musica");
    ui.musicaEstado = id("trivia-musica-estado");
    // Modo, cantidad y mensajes del inicio.
    ui.modoCompetitivo = id("trivia-modo-competitivo");
    ui.competitivoEstado = id("trivia-competitivo-estado");
    ui.cantidades = id("trivia-cantidades");
    ui.descripcion = id("trivia-descripcion");
    ui.descripcionCompetitiva = id("trivia-descripcion-competitiva");
    ui.inicioMensaje = id("trivia-inicio-mensaje");
    ui.verRanking = id("trivia-ver-ranking");
    // Partida competitiva.
    ui.modoChip = id("trivia-modo-chip");
    ui.incidencia = id("trivia-incidencia");
    ui.incidenciaTexto = id("trivia-incidencia-texto");
    ui.reintentar = id("trivia-reintentar");
    ui.abandonar = id("trivia-abandonar");
    // Final, registro y clasificación.
    ui.notaOficial = id("trivia-nota-oficial");
    ui.registro = id("trivia-registro");
    ui.registroForm = id("trivia-registro-form");
    ui.apodo = id("trivia-apodo");
    ui.registrar = id("trivia-registrar");
    ui.registroMensaje = id("trivia-registro-mensaje");
    ui.registroExito = id("trivia-registro-exito");
    ui.registroPosicion = id("trivia-registro-posicion");
    ui.registroDetalle = id("trivia-registro-detalle");
    ui.cambiarModo = id("trivia-cambiar-modo");
    ui.finalRanking = id("trivia-final-ranking");
    ui.ranking = id("trivia-ranking");
    return Object.keys(ui).every(function (clave) { return ui[clave]; });
  }

  // Reinicia una animación CSS quitando y volviendo a poner su clase.
  function reanimar(elemento, clase) {
    elemento.classList.remove(clase);
    void elemento.offsetWidth;
    elemento.classList.add(clase);
  }

  // Muestra una sola pantalla: "inicio", "partida" o "final".
  function mostrarPantalla(nombre) {
    ui.inicio.hidden = nombre !== "inicio";
    ui.juego.hidden = nombre !== "partida";
    ui.final.hidden = nombre !== "final";
    ui.app.dataset.estado = nombre;
  }

  // Escribe el número de preguntas de la práctica donde corresponda (el
  // competitivo tiene su propia descripción, siempre de 20).
  function mostrarTotalConfigurado() {
    const cantidad = String(cantidadElegida());
    document.querySelectorAll("[data-trivia-total]").forEach(function (el) {
      el.textContent = cantidad;
    });
  }

  // Al jugador solo se le muestra un mensaje amigable, y solo si no se puede
  // jugar. Los detalles técnicos se escriben únicamente en la consola.
  function mostrarAviso(insuficiente) {
    ui.aviso.textContent = insuficiente ? CONFIG.mensajeNoDisponible : "";
    ui.aviso.hidden = !insuficiente;
  }

  // Valida el banco, informa en la consola y actualiza el aviso. Devuelve el resultado.
  // "cantidad": preguntas de la partida que se quiere jugar.
  function prepararBanco(cantidad) {
    const banco = Practica
      ? Practica.validarBanco(window.GameCodexTriviaPreguntas)
      : { validas: [], avisos: [], error: "No se cargó js/trivia-practica.js; debe cargarse antes que js/trivia.js." };
    const insuficiente = banco.validas.length < cantidad;
    if (banco.error) console.warn("[Trivia] " + banco.error);
    banco.avisos.forEach(function (aviso) { console.warn("[Trivia] Registro omitido. " + aviso); });
    if (!banco.error && insuficiente) {
      console.warn("[Trivia] Hay " + banco.validas.length + " preguntas válidas y se necesitan al menos " +
        cantidad + " para iniciar una partida.");
    }
    mostrarAviso(insuficiente);
    ui.comenzar.disabled = insuficiente;
    return banco;
  }

  /* ---------- 5a. Modo y cantidad ---------- */

  function competitivoDisponible() {
    return Boolean(api && api.disponible && Competitivo);
  }

  // "competitivo" solo si está elegido y disponible; si no, "practica".
  function modoElegido() {
    return ui.app.dataset.modo === "competitivo" && competitivoDisponible() ? "competitivo" : "practica";
  }

  function mensajeInicio(texto) {
    ui.inicioMensaje.textContent = texto || "";
    ui.inicioMensaje.hidden = !texto;
  }

  // Ajusta la pantalla inicial al modo elegido.
  function actualizarModo() {
    const competitivo = modoElegido() === "competitivo";
    ui.app.dataset.modo = competitivo ? "competitivo" : "practica";
    ui.cantidades.hidden = competitivo;
    ui.descripcion.hidden = competitivo;
    ui.descripcionCompetitiva.hidden = !competitivo;
    // La clasificación solo se ofrece (y se ve) en el modo competitivo.
    ui.verRanking.hidden = !competitivo;
    if (!competitivo) ocultarRanking();
    mensajeInicio("");
    if (competitivo) {
      // El banco local no interviene: lo elige el servidor.
      mostrarAviso(false);
      ui.comenzar.disabled = false;
    } else {
      prepararBanco(cantidadElegida());
    }
  }

  // Lee los selectores de modo y cantidad (delegación en #trivia-inicio).
  function cambiarSeleccion(evento) {
    const campo = evento.target;
    if (campo.name === "trivia-modo") {
      ui.app.dataset.modo = campo.value;
      actualizarModo();
    } else if (campo.name === "trivia-cantidad") {
      ui.app.dataset.cantidad = campo.value;
      mostrarTotalConfigurado();
      actualizarModo();
    }
  }

  // Deja el selector competitivo deshabilitado, con su explicación, si no hay servidor.
  function prepararModos() {
    const disponible = competitivoDisponible();
    ui.modoCompetitivo.disabled = !disponible;
    ui.competitivoEstado.hidden = disponible;
    if (!disponible && api && api.motivo) console.info("[Trivia] Modo competitivo deshabilitado: " + api.motivo);
    const marcado = ui.inicio.querySelector('input[name="trivia-modo"][value="' + modoElegido() + '"]');
    if (marcado) marcado.checked = true;
    actualizarModo();
  }

  /* ---------- 5b. Música de fondo ---------- */

  // El audio se crea en el primer «Comenzar trivia» (nunca al abrir la página),
  // así la reproducción nace de un clic y respeta las reglas de autoplay.
  const musica = { audio: null, activa: true, disponible: true };

  function marcarMusicaNoDisponible(motivo) {
    console.warn("[Trivia] Música no disponible (" + CONFIG.musica.ruta + "). " + motivo);
    musica.disponible = false;
    actualizarBotonMusica();
  }

  function obtenerAudio() {
    if (musica.audio || !musica.disponible) return musica.audio;
    try {
      const audio = new Audio(CONFIG.musica.ruta);
      audio.loop = true;
      audio.volume = efectoActual ? CONFIG.musica.volumenAtenuado : CONFIG.musica.volumen;
      audio.preload = "auto";
      audio.addEventListener("error", function () { marcarMusicaNoDisponible("No se pudo cargar el archivo."); });
      musica.audio = audio;
    } catch (error) {
      marcarMusicaNoDisponible(error && error.message ? error.message : "");
    }
    return musica.audio;
  }

  function sonarMusica() {
    if (!musica.activa) return;
    const audio = obtenerAudio();
    if (!audio) return;
    const promesa = audio.play();
    if (promesa && typeof promesa.catch === "function") {
      promesa.catch(function (error) {
        // AbortError: se pausó antes de empezar (p. ej. al terminar rápido). No es un fallo.
        if (error && error.name === "AbortError") return;
        console.warn("[Trivia] El navegador no permitió reproducir la música: " + (error && error.message));
        // Queda silenciada; el jugador puede activarla con el botón (un clic sí está permitido).
        musica.activa = false;
        actualizarBotonMusica();
      });
    }
  }

  function pausarMusica(desdeElInicio) {
    if (!musica.audio) return;
    musica.audio.pause();
    if (desdeElInicio) musica.audio.currentTime = 0;
  }

  function partidaEnCurso() {
    return ui.app.dataset.estado === "partida";
  }

  function actualizarBotonMusica() {
    const suena = musica.activa && musica.disponible;
    ui.musica.setAttribute("aria-pressed", String(suena));
    ui.musica.disabled = !musica.disponible;
    ui.musicaEstado.textContent = !musica.disponible ? "No disponible" : suena ? "Activada" : "Silenciada";
  }

  function alternarMusica() {
    if (!musica.disponible) return;
    musica.activa = !musica.activa;
    if (musica.activa && partidaEnCurso()) {
      sonarMusica();
    } else {
      pausarMusica(false);
    }
    actualizarBotonMusica();
  }

  // Pausa si la pestaña queda oculta y reanuda al volver, solo durante la partida.
  // El cronómetro NO se pausa aquí: el tiempo sigue contando en segundo plano;
  // al volver solo se repinta (el navegador pudo frenar el intervalo).
  function cambiarVisibilidad() {
    if (document.hidden) {
      pausarMusica(false);
    } else {
      pintarReloj();
      if (partidaEnCurso()) sonarMusica();
    }
  }

  /* ---------- 5c. Efectos de sonido ---------- */

  // Son independientes del botón de música. Ningún fallo aquí detiene la trivia
  // y nunca se espera a que terminen para avanzar.
  const efectos = {};          // Un elemento de audio por efecto, reutilizado.
  let efectoActual = null;     // El que suena ahora (mientras, la música baja).

  function volumenMusica(valor) {
    if (musica.audio) musica.audio.volume = valor;
  }

  // Devuelve la música a su volumen normal si "audio" sigue siendo el efecto actual.
  function finEfecto(audio) {
    if (efectoActual !== audio) return;
    efectoActual = null;
    volumenMusica(CONFIG.musica.volumen);
  }

  function obtenerEfecto(nombre) {
    if (efectos[nombre]) return efectos[nombre];
    const audio = new Audio(CONFIG.efectos[nombre].ruta);
    audio.volume = CONFIG.efectos[nombre].volumen;
    audio.addEventListener("ended", function () { finEfecto(audio); });
    audio.addEventListener("error", function () {
      console.warn("[Trivia] No se pudo cargar " + CONFIG.efectos[nombre].ruta);
      finEfecto(audio);
    });
    efectos[nombre] = audio;
    return audio;
  }

  function detenerEfecto() {
    if (!efectoActual) return;
    const audio = efectoActual;
    audio.pause();
    finEfecto(audio);
  }

  function sonarEfecto(nombre) {
    try {
      const audio = obtenerEfecto(nombre);
      // Si aún suena el otro efecto (respuestas muy seguidas), se corta.
      if (efectoActual && efectoActual !== audio) efectoActual.pause();
      efectoActual = audio;
      volumenMusica(CONFIG.musica.volumenAtenuado);
      audio.currentTime = 0;
      const promesa = audio.play();
      if (promesa && typeof promesa.catch === "function") {
        promesa.catch(function (error) {
          if (error && error.name === "AbortError") return; // Lo cortó otro sonido.
          console.warn("[Trivia] No se pudo reproducir el efecto \"" + nombre + "\": " + (error && error.message));
          finEfecto(audio);
        });
      }
    } catch (error) {
      console.warn("[Trivia] Efecto de sonido no disponible: " + (error && error.message));
      efectoActual = null;
      volumenMusica(CONFIG.musica.volumen);
    }
  }

  /* ---------- 5d. Cronómetro de la partida ---------- */

  // Cuenta solo mientras hay una pregunta sin responder: se pausa al
  // responder (retroalimentación y paso a la siguiente no cuentan) y se
  // reanuda al mostrar la siguiente. El tiempo lo calcula
  // js/trivia-cronometro.js con performance.now(); el intervalo solo repinta
  // el texto, así que una pestaña en segundo plano no congela la medición.
  const Cronometro = window.GameCodexTriviaCronometro;
  let cronometro = null;   // Uno solo para toda la página; se reinicia por partida.
  let relojIntervalo = 0;  // Único intervalo de repintado (0 = ninguno).
  let relojTexto = "";

  function prepararCronometro() {
    if (Cronometro) {
      cronometro = Cronometro.crear();
    } else {
      console.warn("[Trivia] No se cargó js/trivia-cronometro.js; la partida se jugará sin cronómetro.");
      ui.reloj.hidden = true;
    }
  }

  function pintarReloj() {
    if (!cronometro) return;
    const ms = cronometro.tiempo();
    const texto = Cronometro.formatear(ms);
    if (texto === relojTexto) return; // Solo toca el DOM cuando cambia el segundo.
    relojTexto = texto;
    ui.relojTiempo.textContent = texto;
    ui.relojTiempo.setAttribute("datetime", "PT" + Math.floor(ms / 1000) + "S");
  }

  function detenerIntervaloReloj() {
    if (!relojIntervalo) return;
    clearInterval(relojIntervalo);
    relojIntervalo = 0;
  }

  function reanudarReloj() {
    if (!cronometro) return;
    cronometro.reanudar();
    ui.reloj.dataset.estado = "activo";
    pintarReloj();
    // 250 ms: el cambio de segundo se ve a tiempo (no hay desfase de hasta 1 s).
    if (!relojIntervalo) relojIntervalo = setInterval(pintarReloj, 250);
  }

  function pausarReloj() {
    if (!cronometro) return;
    cronometro.pausar();
    detenerIntervaloReloj();
    ui.reloj.dataset.estado = "pausado";
    pintarReloj();
  }

  function reiniciarReloj() {
    if (!cronometro) return;
    pausarReloj();
    cronometro.reiniciar();
    pintarReloj();
  }

  // Tiempo total en milisegundos enteros (null si no hay cronómetro).
  function tiempoPartidaMs() {
    return cronometro ? Math.round(cronometro.tiempo()) : null;
  }

  // Crea el botón de una opción de respuesta.
  function crearOpcion(texto, posicion) {
    const boton = crear("button", "trivia-opcion");
    boton.type = "button";
    boton.dataset.posicion = String(posicion);
    boton.style.setProperty("--trivia-orden", String(posicion)); // Retraso escalonado de entrada.
    boton.appendChild(crear("span", "trivia-opcion-letra", String.fromCharCode(65 + posicion)));
    boton.lastChild.setAttribute("aria-hidden", "true");
    boton.appendChild(crear("span", "trivia-opcion-texto", texto));
    boton.appendChild(crear("span", "trivia-opcion-estado"));
    boton.addEventListener("click", function () { responder(posicion); });
    return boton;
  }

  // Dibuja la pregunta recibida del proveedor y reinicia el estado visual.
  function mostrarPregunta(pregunta) {
    const numero = pregunta.numero;
    const total = partida.total;
    partida.actual = pregunta;
    partida.respondida = false;

    ui.progresoTexto.textContent = "Pregunta " + numero + " de " + total;
    ui.barra.setAttribute("aria-valuemax", String(total));
    ui.barra.setAttribute("aria-valuenow", String(numero));
    ui.barra.setAttribute("aria-valuetext", "Pregunta " + numero + " de " + total);
    ui.barra.style.setProperty("--trivia-avance", Math.round((numero / total) * 100) + "%");

    ui.categoria.textContent = pregunta.categoria;
    ui.dificultad.textContent = "Dificultad: " + CONFIG.dificultades[pregunta.dificultad];
    ui.dificultad.dataset.nivel = pregunta.dificultad;
    ui.pregunta.textContent = pregunta.pregunta;
    ui.opciones.replaceChildren.apply(ui.opciones, pregunta.opciones.map(crearOpcion));

    ui.retro.replaceChildren();
    ui.retro.removeAttribute("data-resultado");
    ui.siguiente.disabled = true;
    ui.siguiente.textContent = numero === total ? "Ver resultado" : "Siguiente pregunta";

    reanimar(ui.juego, "trivia-entrada");
    ui.pregunta.focus();
    // Pregunta visible y opciones habilitadas: el tiempo corre.
    reanudarReloj();
  }

  /* ---------- 5e. Incidencias (fallos del servidor durante la partida) ---------- */

  // Texto amigable para un fallo ya clasificado ("tipo" de js/trivia-competitivo.js).
  function textoFallo(r, alResponder) {
    const tipo = r.tipo || "irrecuperable";
    if (tipo === "reintentar" || tipo === "bloqueada") {
      return alResponder ? CONFIG.mensajes.reintentarRespuesta : CONFIG.mensajes.reintentar;
    }
    if (tipo === "limite") {
      const minutos = Math.max(1, Math.ceil((Number(r.reintentarEn) || 600) / 60));
      return CONFIG.mensajes.limite.replace("{minutos}", String(minutos));
    }
    return CONFIG.mensajes[tipo] || CONFIG.mensajes.irrecuperable;
  }

  function puedeReintentar(r) {
    return r.tipo === "reintentar" || r.tipo === "bloqueada";
  }

  // Muestra el panel con el mensaje. "reintento": qué hacer al pulsar
  // «Reintentar» (null si la partida no se puede continuar).
  function mostrarIncidencia(p, texto, reintento) {
    p.reintento = reintento;
    ui.incidenciaTexto.textContent = texto;
    ui.reintentar.hidden = !reintento;
    ui.abandonar.textContent = reintento ? "Abandonar partida" : "Volver al inicio";
    ui.incidencia.hidden = false;
    (reintento ? ui.reintentar : ui.abandonar).focus();
  }

  function ocultarIncidencia() {
    ui.incidencia.hidden = true;
    ui.incidenciaTexto.textContent = "";
  }

  function reintentar() {
    const p = partida;
    if (!p || p.ocupado || !p.reintento) return;
    const reintento = p.reintento;
    p.reintento = null;
    reintento();
  }

  // Deja la partida (fallo irrecuperable o decisión del jugador) y vuelve al inicio.
  function abandonar() {
    const p = partida;
    if (p) {
      p.abandonada = true;
      if (p.proveedor.abandonar) p.proveedor.abandonar(); // Las respuestas tardías se ignoran.
    }
    ocultarIncidencia();
    pausarReloj();
    pausarMusica(true);
    detenerEfecto();
    mostrarPantalla("inicio");
    ui.comenzar.focus();
  }

  // Fallo del proveedor durante la partida. Práctica: no debería ocurrir (es
  // local); se informa igual para no dejar la partida colgada.
  function falloEnPartida(p, r, alResponder, reintento) {
    if (r.tipo === "cancelada") return;
    console.warn("[Trivia] " + (alResponder ? "No se pudo registrar la respuesta" : "No se pudo cargar la pregunta") +
      " (" + r.error + ").");
    mostrarIncidencia(p, textoFallo(r, alResponder), puedeReintentar(r) ? reintento : null);
  }

  /* ---------- 5f. Partida ---------- */

  // Bloquea las opciones mientras se espera la corrección: la elegida queda
  // marcada («Comprobando…») y conserva el foco; las demás se deshabilitan.
  function marcarEnviando(posicion) {
    ui.opciones.querySelectorAll(".trivia-opcion").forEach(function (boton, i) {
      boton.setAttribute("aria-disabled", "true");
      if (i === posicion) {
        boton.classList.add("trivia-opcion--enviando");
        boton.dataset.elegida = "true";
        boton.querySelector(".trivia-opcion-estado").textContent = "Comprobando…";
      } else {
        boton.disabled = true;
      }
    });
  }

  // Envía la elección al proveedor. Una sola respuesta por pregunta: mientras
  // espera ("ocupado") o ya respondida, los demás clics no hacen nada. Si la
  // respuesta quedó sin confirmar ("pendiente"), solo se puede reenviar la
  // misma elección (el servidor pudo haberla registrado).
  function responder(posicion) {
    const p = partida;
    if (!p || !p.actual || p.respondida || p.ocupado) return;
    if (p.pendiente !== null && p.pendiente !== posicion) return;
    enviarRespuesta(p, posicion);
  }

  function enviarRespuesta(p, posicion) {
    const pregunta = p.actual;
    p.ocupado = true;
    p.pendiente = posicion;
    pausarReloj(); // Lo primero: la espera, los efectos y la retroalimentación no cuentan.
    ocultarIncidencia();
    marcarEnviando(posicion);
    p.proveedor.responder(pregunta.numero, posicion).then(function (r) {
      if (partida !== p || p.abandonada) return; // Partida reiniciada o abandonada: ya no cuenta.
      p.ocupado = false;
      if (!r.ok) {
        const elegida = r.tipo === "bloqueada" && Number.isInteger(r.elegida) ? r.elegida : posicion;
        falloEnPartida(p, r, true, function () { enviarRespuesta(p, elegida); });
        return;
      }
      p.pendiente = null;
      p.respondida = true;
      p.terminada = r.terminada;
      if (r.terminada) {
        p.aciertos = r.aciertos;
        p.tiempoOficial = Number.isFinite(r.tiempoMs) ? r.tiempoMs : null;
      }
      p.respuestas.push(fichaRespuesta(pregunta, r));
      mostrarCorreccion(pregunta, r);
    });
  }

  // Marca las opciones, muestra la explicación y habilita el avance.
  // "correccion" viene del proveedor: elegida y correcta son posiciones mostradas.
  function mostrarCorreccion(pregunta, correccion) {
    const posicion = correccion.elegida;
    const acierto = correccion.acierto;
    sonarEfecto(acierto ? "correcto" : "incorrecto");

    ui.opciones.querySelectorAll(".trivia-opcion").forEach(function (boton, i) {
      const estado = boton.querySelector(".trivia-opcion-estado");
      boton.classList.remove("trivia-opcion--enviando");
      estado.textContent = "";
      boton.setAttribute("aria-disabled", "true");
      // La elegida conserva el foco; las demás salen del orden de tabulación,
      // así con un solo Tab se llega a «Siguiente pregunta».
      if (i !== posicion) boton.disabled = true;
      if (i === correccion.correcta) {
        boton.classList.add("trivia-opcion--correcta");
        estado.textContent = "Correcta";
      } else if (i === posicion) {
        boton.classList.add("trivia-opcion--incorrecta");
        estado.textContent = "Incorrecta";
      } else {
        boton.classList.add("trivia-opcion--neutra");
      }
      if (i === posicion) boton.dataset.elegida = "true";
    });

    ui.retro.dataset.resultado = acierto ? "correcta" : "incorrecta";
    ui.retro.appendChild(crear(
      "strong", "trivia-retro-titulo",
      acierto ? "¡Correcto!" : "Incorrecto. La respuesta correcta es: " + pregunta.opciones[correccion.correcta]
    ));
    if (correccion.explicacion) {
      ui.retro.appendChild(crear("p", "trivia-retro-texto", correccion.explicacion));
    }

    // El foco no se mueve aquí: un cambio de foco puede tapar el anuncio de
    // la región aria-live (#trivia-retro) en los lectores de pantalla.
    // El servidor puede dar la partida por terminada (es su estado actual).
    if (correccion.terminada) ui.siguiente.textContent = "Ver resultado";
    ui.siguiente.disabled = false;
  }

  // Pasa a la siguiente pregunta o, si la partida terminó, al resultado.
  // La pregunta se pide al pulsar (sin precarga).
  function siguiente() {
    const p = partida;
    if (!p || !p.respondida || p.ocupado) return;
    p.ocupado = true; // También evita mostrar el resultado dos veces.
    if (p.terminada) {
      terminar();
      return;
    }
    pedirSiguiente(p);
  }

  function pedirSiguiente(p) {
    const textoBoton = ui.siguiente.textContent;
    p.ocupado = true;
    ocultarIncidencia();
    ui.siguiente.disabled = true;
    ui.siguiente.setAttribute("aria-busy", "true");
    if (p.modo === "competitivo") ui.siguiente.textContent = "Cargando…";
    p.proveedor.pregunta(p.actual.numero + 1).then(function (r) {
      if (partida !== p || p.abandonada) return;
      p.ocupado = false;
      ui.siguiente.removeAttribute("aria-busy");
      ui.siguiente.textContent = textoBoton;
      if (!r.ok) {
        falloEnPartida(p, r, false, function () { pedirSiguiente(p); });
        return;
      }
      mostrarPregunta(r.pregunta);
    });
  }

  // Datos finales de la partida. Es lo que recibe la pantalla de resultados
  // (HU-20) y el detalle del evento final.
  function resultadoPartida() {
    const total = partida.total;
    const contados = partida.respuestas.filter(function (r) { return r.acierto; }).length;
    // Los aciertos los da el proveedor al terminar (en competitivo, los
    // oficiales del servidor); en práctica coinciden con las respuestas.
    const aciertos = Number.isInteger(partida.aciertos) ? partida.aciertos : contados;
    const oficial = partida.proveedor.oficial === true;
    return {
      version: 4,                                   // v1: aciertos, total, respuestas. v2: HU-20. v3: tiempoMs. v4: modo, oficial.
      aciertos: aciertos,
      incorrectas: total - aciertos,
      total: total,
      porcentaje: total ? Math.round((aciertos / total) * 100) : 0,
      // Tiempo en ms enteros: el oficial del servidor en competitivo; en
      // práctica, el del cronómetro local (null sin cronómetro).
      tiempoMs: oficial ? partida.tiempoOficial : tiempoPartidaMs(),
      fecha: new Date().toISOString(),
      respuestas: partida.respuestas.map(function (r) { return Object.assign({}, r); }),
      modo: partida.proveedor.modo,                 // "practica" (o "competitivo").
      oficial: partida.proveedor.oficial            // true solo si el servidor calculó aciertos y tiempo.
    };
  }

  // Resumen mínimo por si js/trivia-resultados.js no se cargó.
  function resumenBasico(datos) {
    const tiempo = datos.tiempoMs !== null && Cronometro
      ? " en " + (datos.oficial ? Cronometro.formatearDecimas : Cronometro.formatear)(datos.tiempoMs) : "";
    ui.resultados.replaceChildren(crear("p", "trivia-resumen",
      "Acertaste " + datos.aciertos + " de " + datos.total + " preguntas (" + datos.porcentaje + " %)" + tiempo + "."));
    ui.revision.replaceChildren();
  }

  // Muestra la pantalla de resultados (HU-20) y avisa con un evento.
  function terminar() {
    pausarReloj(); // Ya estaba pausado desde la última respuesta; se asegura.
    const datos = resultadoPartida();
    pausarMusica(true);
    const resultados = window.GameCodexTriviaResultados;
    try {
      if (!resultados) throw new Error("No se cargó js/trivia-resultados.js.");
      resultados.mostrar({ resumen: ui.resultados, revision: ui.revision }, datos);
    } catch (error) {
      console.warn("[Trivia] Se muestra el resultado básico. " + (error && error.message));
      resumenBasico(datos);
    }
    prepararFinal(partida);
    mostrarPantalla("final");
    sonarEfecto("resultado");
    reanimar(ui.final, "trivia-final-entrada");
    ui.finalTitulo.focus();
    // Copia propia para que quien escuche no pueda alterar lo mostrado.
    document.dispatchEvent(new CustomEvent(CONFIG.eventoFinal, {
      detail: Object.assign({}, datos, {
        respuestas: datos.respuestas.map(function (r) { return Object.assign({}, r); })
      })
    }));
  }

  // Crea el proveedor del modo elegido (null si la práctica no tiene banco suficiente).
  function crearProveedor(modo) {
    if (modo === "competitivo") return Competitivo.crearProveedor(api);
    const cantidad = cantidadElegida();
    mostrarTotalConfigurado();
    const banco = prepararBanco(cantidad);
    if (banco.validas.length < cantidad) return null;
    return Practica.crearProveedor(banco.validas, { cantidad: cantidad });
  }

  // «Comenzar» y «Jugar otra vez» muestran que se está preparando la partida
  // (en competitivo hay que esperar al servidor).
  function marcarPreparando(activo) {
    [ui.comenzar, ui.reiniciar].forEach(function (boton) {
      if (activo) {
        boton.dataset.texto = boton.textContent;
        boton.textContent = "Preparando partida…";
        boton.setAttribute("aria-busy", "true");
      } else if (boton.dataset.texto) {
        boton.textContent = boton.dataset.texto;
        delete boton.dataset.texto;
        boton.removeAttribute("aria-busy");
      }
    });
  }

  // Empieza una partida nueva del modo elegido. Mientras otra se está
  // preparando, los clics no hacen nada (evita sesiones duplicadas).
  function iniciar() {
    if (partida && partida.iniciando) return;
    const modo = modoElegido();
    mensajeInicio("");
    const proveedor = crearProveedor(modo);
    if (!proveedor) {
      mostrarPantalla("inicio");
      return;
    }
    // La partida anterior se abandona: sus respuestas tardías se descartan.
    if (partida && partida.proveedor.abandonar) partida.proveedor.abandonar();
    ocultarRanking();
    const nueva = {
      proveedor: proveedor, modo: proveedor.modo, total: proveedor.total, actual: null, respondida: false,
      ocupado: true, iniciando: true, terminada: false, aciertos: null, tiempoOficial: null,
      pendiente: null, respuestas: [], registro: null, registrando: false, salidaAvisada: false
    };
    partida = nueva; // Desde aquí, lo pendiente de la partida anterior se ignora.
    ocultarIncidencia();
    reiniciarReloj(); // 00:00; mostrarPregunta() lo pone en marcha.
    // Dentro del clic de «Comenzar» o «Jugar otra vez»: empieza desde el inicio.
    detenerEfecto();
    pausarMusica(true);
    sonarMusica();
    if (modo === "competitivo") marcarPreparando(true);
    proveedor.iniciar().then(function (r) {
      if (partida !== nueva) return;
      nueva.ocupado = false;
      nueva.iniciando = false;
      marcarPreparando(false);
      if (!r.ok) {
        console.warn("[Trivia] No se pudo iniciar la partida (" + r.error + ").");
        nueva.abandonada = true;
        pausarMusica(true);
        if (modo === "competitivo") {
          mensajeInicio(r.tipo === "reintentar" ? CONFIG.mensajes.inicio : textoFallo(r, false));
        } else {
          mostrarAviso(true);
        }
        mostrarPantalla("inicio");
        ui.comenzar.focus();
        return;
      }
      nueva.total = r.total;
      ui.modoChip.hidden = nueva.modo !== "competitivo";
      mostrarPantalla("partida");
      mostrarPregunta(r.pregunta);
    });
  }

  // «Jugar otra vez» y «Cambiar modo» con un resultado competitivo sin
  // registrar: el primer clic avisa de que se perderá; el segundo continúa.
  function confirmarSalidaDelFinal() {
    const p = partida;
    if (!p || p.modo !== "competitivo" || p.registro || p.salidaAvisada || !Competitivo) return true;
    p.salidaAvisada = true;
    mensajeRegistro("aviso", "Aún no registraste este resultado y se perderá. Pulsa de nuevo para continuar sin registrarlo.");
    return false;
  }

  function jugarOtraVez() {
    if (confirmarSalidaDelFinal()) iniciar();
  }

  function cambiarModo() {
    if (partida && partida.iniciando) return;
    if (!confirmarSalidaDelFinal()) return;
    if (partida && partida.modo === "competitivo") partida.abandonada = true;
    mostrarPantalla("inicio");
    actualizarModo();
    const marcado = ui.inicio.querySelector('input[name="trivia-modo"]:checked');
    (marcado || ui.comenzar).focus();
  }

  // Aviso del navegador al salir de la página con una partida competitiva en
  // curso o con un resultado competitivo sin registrar.
  function hayAlgoQuePerder() {
    const p = partida;
    if (!p || p.modo !== "competitivo" || p.abandonada) return false;
    const estado = ui.app.dataset.estado;
    return estado === "partida" || (estado === "final" && !p.registro);
  }

  function avisarAlSalir(evento) {
    if (!hayAlgoQuePerder()) return;
    evento.preventDefault();
    evento.returnValue = ""; // Navegadores antiguos.
  }

  /* ---------- 5g. Registro y clasificación (solo competitivo) ---------- */

  const Ranking = window.GameCodexTriviaRanking;
  let ranking = null; // Se crea al abrir la clasificación por primera vez.

  function abrirRanking(opciones) {
    if (!competitivoDisponible() || !Ranking) return;
    if (!ranking) ranking = Ranking.crear(ui.ranking, api);
    if (!ranking) return;
    ranking.abrir(opciones || {});
  }

  // Oculta la clasificación y cancela lo pendiente (si nunca se abrió, no hay nada que cancelar).
  function ocultarRanking() {
    if (ranking) ranking.ocultar();
    else ui.ranking.hidden = true;
  }

  // tipo: "" (informativo), "error" o "aviso".
  function mensajeRegistro(tipo, texto) {
    ui.registroMensaje.textContent = texto || "";
    if (tipo) ui.registroMensaje.dataset.tipo = tipo;
    else ui.registroMensaje.removeAttribute("data-tipo");
  }

  // Ajusta la pantalla final al modo: nota oficial, registro y clasificación.
  function prepararFinal(p) {
    const competitivo = p.modo === "competitivo";
    ui.notaOficial.hidden = !competitivo;
    ui.registro.hidden = !competitivo;
    ui.finalRanking.hidden = !competitivo || !Ranking;
    if (!competitivo) return;
    ui.registroForm.hidden = false;
    ui.registroExito.hidden = true;
    ui.apodo.value = "";
    ui.apodo.readOnly = false;
    ui.apodo.removeAttribute("aria-invalid");
    ui.registrar.disabled = false;
    ui.registrar.textContent = "Registrar";
    mensajeRegistro("", "");
  }

  // Envía el apodo. Con un registro anterior sin confirmar, solo se puede
  // reintentar con el MISMO apodo (el servidor pudo haberlo guardado).
  function registrar(evento) {
    evento.preventDefault();
    const p = partida;
    if (!p || p.modo !== "competitivo" || !p.terminada || p.registrando || p.registro) return;
    const bloqueado = p.proveedor.apodoPendiente();
    const apodo = bloqueado || Api.normalizarApodo(ui.apodo.value);
    if (!bloqueado && Api.validarApodo(apodo)) {
      ui.apodo.setAttribute("aria-invalid", "true");
      mensajeRegistro("error", apodo.length < 3
        ? "Escribe un apodo de al menos 3 caracteres."
        : "Usa de 3 a 12 caracteres: letras, números, espacios, guion o guion bajo.");
      ui.apodo.focus();
      return;
    }
    ui.apodo.removeAttribute("aria-invalid");
    ui.apodo.value = apodo;
    ui.apodo.readOnly = true;
    ui.registrar.disabled = true;
    ui.registrar.textContent = "Registrando…";
    mensajeRegistro("", "Registrando tu resultado…");
    p.registrando = true;
    p.proveedor.registrar(apodo).then(function (r) {
      if (partida !== p) return;
      p.registrando = false;
      if (r.ok) {
        mostrarRegistro(p, r);
        return;
      }
      if (r.tipo !== "cancelada") console.warn("[Trivia] No se pudo registrar el resultado (" + r.error + ").");
      falloRegistro(p, r);
    });
  }

  function falloRegistro(p, r) {
    const tipo = r.tipo;
    // Registro imposible: ya no hay nada que perder al salir.
    const cerrar = function (texto) {
      p.abandonada = true;
      p.salidaAvisada = true;
      ui.registrar.disabled = true;
      ui.registrar.textContent = "Registrar";
      mensajeRegistro("error", texto);
    };
    const bloqueado = Boolean(p.proveedor.apodoPendiente());
    if (tipo === "reintentar" || tipo === "bloqueada" || (tipo === "apodo" && bloqueado)) {
      // Apodo bloqueado: el registro pudo haberse guardado con él.
      ui.registrar.disabled = false;
      ui.registrar.textContent = "Reintentar registro";
      mensajeRegistro("error", "No pudimos confirmar el registro. Pulsa «Reintentar registro»: se enviará el mismo apodo.");
      ui.registrar.focus();
    } else if (tipo === "apodo" && r.error !== "resultado_rechazado") {
      ui.apodo.readOnly = false;
      ui.apodo.setAttribute("aria-invalid", "true");
      ui.registrar.disabled = false;
      ui.registrar.textContent = "Registrar";
      mensajeRegistro("error", r.error === "nombre_no_permitido"
        ? "Ese apodo no está permitido. Prueba con otro."
        : "Usa de 3 a 12 caracteres: letras, números, espacios, guion o guion bajo.");
      ui.apodo.focus();
    } else if (tipo === "ya_registrada") {
      cerrar("Este resultado ya se registró en la clasificación.");
    } else if (tipo === "caducada") {
      cerrar("La partida caducó antes de registrarla. Juega otra para entrar en la clasificación.");
    } else if (tipo === "apodo") {
      cerrar("El servidor no aceptó este resultado, así que no se pudo registrar.");
    } else if (tipo === "cancelada") {
      return;
    } else {
      // Fallo definitivo de este intento: se puede volver a intentar.
      ui.apodo.readOnly = Boolean(p.proveedor.apodoPendiente());
      ui.registrar.disabled = false;
      ui.registrar.textContent = "Registrar";
      mensajeRegistro("error", tipo === "limite" ? textoFallo(r, false)
        : "No se pudo registrar ahora. Inténtalo de nuevo en un momento.");
    }
  }

  const TITULOS_REGISTRO = {
    nuevo: "¡Puntuación registrada!",
    mejorado: "¡Nuevo récord personal!",
    mantenido: "Tu récord anterior se mantiene"
  };

  function textoTiempo(ms) {
    return Cronometro ? Cronometro.formatearDecimas(ms) : (Math.floor(ms / 100) / 10).toFixed(1) + " s";
  }

  // La fila del apodo en la clasificación (el récord, que puede no ser esta partida).
  function filaPropia(r) {
    return { nombre: r.mejor ? r.mejor.nombre : r.nombre, posicion: r.posicion };
  }

  // Registro confirmado. La pantalla de resultados sigue mostrando esta
  // partida; aquí se dice qué pasó con el récord del apodo y su puesto.
  function mostrarRegistro(p, r) {
    p.registro = r;
    ui.registroForm.hidden = true;
    mensajeRegistro("", "");
    // Sin "resultado" (backend anterior al script 05) se trata como un registro.
    ui.registroPosicion.textContent = TITULOS_REGISTRO[r.resultado] || TITULOS_REGISTRO.nuevo;
    const puesto = Number.isInteger(r.posicion) ? " · Puesto " + r.posicion + " de la clasificación global" : "";
    if (r.resultado === "mantenido") {
      ui.registroDetalle.textContent = r.mejor
        ? "Tu mejor puntuación con «" + r.mejor.nombre + "»: " + r.mejor.aciertos + " de " + p.total +
          " aciertos en " + textoTiempo(r.mejor.tiempoMs) + puesto
        : "";
    } else {
      ui.registroDetalle.textContent = r.nombre + " · " + r.aciertos + " de " + p.total + " aciertos · " +
        textoTiempo(r.tiempoMs) + puesto;
    }
    ui.registroExito.hidden = false;
    ui.registroExito.focus();
    if (ranking) ranking.marcarPropio(filaPropia(r));
  }

  function verRankingDesdeFinal() {
    const r = partida && partida.registro;
    abrirRanking(r ? { propio: filaPropia(r) } : {});
  }

  /* ---------- 6. Arranque ---------- */

  // Conecta los botones y prepara la pantalla inicial.
  function arrancar() {
    if (!buscarElementos()) {
      console.warn("[Trivia] Falta algún elemento en trivia.html. Revisa los ids que usa js/trivia.js.");
      return;
    }
    // Crear el cliente no hace peticiones; sin configuración queda no disponible.
    api = Api && Competitivo ? Api.crear() : null;
    mostrarTotalConfigurado();
    prepararCronometro();
    ui.comenzar.addEventListener("click", iniciar);
    ui.siguiente.addEventListener("click", siguiente);
    ui.reiniciar.addEventListener("click", jugarOtraVez);
    ui.cambiarModo.addEventListener("click", cambiarModo);
    ui.musica.addEventListener("click", alternarMusica);
    ui.inicio.addEventListener("change", cambiarSeleccion);
    ui.reintentar.addEventListener("click", reintentar);
    ui.abandonar.addEventListener("click", abandonar);
    ui.registroForm.addEventListener("submit", registrar);
    ui.verRanking.addEventListener("click", function () { abrirRanking({}); });
    ui.finalRanking.addEventListener("click", verRankingDesdeFinal);
    document.addEventListener("visibilitychange", cambiarVisibilidad);
    window.addEventListener("beforeunload", avisarAlSalir);
    actualizarBotonMusica();
    mostrarPantalla("inicio");
    prepararModos(); // También valida el banco de la práctica.
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arrancar);
  } else {
    arrancar();
  }
})();
