/* ==========================================================================
   GameCodex | trivia.js (HU-19)
   Lógica de la trivia gamer. Los datos viven en js/trivia-preguntas.js.
   Orden de carga: trivia-preguntas.js primero, trivia.js después (ambos defer).

   Bloques: 1 configuración, 2 utilidades, 3 validación del banco,
            4 partida (sin DOM), 5 interfaz, 5b música, 5c efectos,
            5d cronómetro (cálculo en js/trivia-cronometro.js), 6 arranque.
   El fondo animado de la sección está aparte, en js/trivia-fondo.js.
   La pantalla de resultados (HU-20) se dibuja en js/trivia-resultados.js.
   Para ampliar (estadísticas, ranking) la partida avisa al terminar con el
   evento "gamecodex:trivia-finalizada" y no guarda nada.
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- 1. Configuración ---------- */
  const CONFIG = {
    preguntasPorPartida: 10,
    opcionesPorPregunta: 4,
    patronId: /^TR-\d{3,}$/,
    eventoFinal: "gamecodex:trivia-finalizada",
    dificultades: { facil: "Fácil", media: "Media", dificil: "Difícil" },
    // Preguntas de cada dificultad por partida (suman preguntasPorPartida).
    distribucion: { facil: 3, media: 4, dificil: 3 },
    // volumenAtenuado: el de la música mientras suena un efecto.
    musica: { ruta: "audio/kahoot.mp3", volumen: 0.10, volumenAtenuado: 0.04 },
    efectos: {
      correcto: { ruta: "audio/correct.wav", volumen: 0.25 },
      incorrecto: { ruta: "audio/incorrect.wav", volumen: 0.45 },
      resultado: { ruta: "audio/gong.wav", volumen: 0.45 } // Pantalla final.
    },
    // Único mensaje que ve el jugador si el banco falla; el detalle va a la consola.
    mensajeNoDisponible: "La trivia no está disponible en este momento. Inténtalo de nuevo más tarde."
  };

  /* ---------- 2. Utilidades ---------- */

  // Crea un elemento con clase y texto seguro (textContent, nunca innerHTML).
  function crear(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  // Pasa a minúsculas, quita tildes y signos para comparar textos.
  function normalizar(texto) {
    return String(texto)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9ñ ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Indica si el valor es un texto con contenido visible.
  function textoValido(valor) {
    return typeof valor === "string" && valor.trim().length > 0;
  }

  // Devuelve una copia mezclada con Fisher-Yates (sin repetir elementos).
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

  /* ---------- 3. Validación del banco ---------- */

  // Revisa un registro y devuelve la lista de problemas (vacía si es válido).
  function revisarRegistro(registro, idsVistos, enunciadosVistos) {
    const problemas = [];
    if (!registro || typeof registro !== "object" || Array.isArray(registro)) {
      return ["el registro no es un objeto"];
    }

    if (!textoValido(registro.id) || !CONFIG.patronId.test(registro.id)) {
      problemas.push("id inválido (formato esperado: TR-001)");
    } else if (idsVistos.has(registro.id)) {
      problemas.push("id duplicado");
    }

    if (!textoValido(registro.categoria)) problemas.push("categoría vacía");
    if (!Object.prototype.hasOwnProperty.call(CONFIG.dificultades, registro.dificultad)) {
      problemas.push("dificultad inválida (usa facil, media o dificil)");
    }

    if (!textoValido(registro.pregunta)) {
      problemas.push("pregunta vacía");
    } else if (enunciadosVistos.has(normalizar(registro.pregunta))) {
      problemas.push("pregunta repetida");
    }

    const opciones = registro.opciones;
    if (!Array.isArray(opciones) || opciones.length !== CONFIG.opcionesPorPregunta) {
      problemas.push("debe tener exactamente " + CONFIG.opcionesPorPregunta + " opciones");
    } else if (!opciones.every(textoValido)) {
      problemas.push("hay opciones vacías o que no son texto");
    } else if (new Set(opciones.map(normalizar)).size !== opciones.length) {
      problemas.push("hay opciones repetidas");
    }

    const correcta = registro.correcta;
    if (!Number.isInteger(correcta) || correcta < 0 || correcta >= CONFIG.opcionesPorPregunta) {
      problemas.push("correcta debe ser un número de 0 a " + (CONFIG.opcionesPorPregunta - 1));
    }

    if (registro.explicacion !== undefined && typeof registro.explicacion !== "string") {
      problemas.push("explicacion debe ser texto");
    }
    return problemas;
  }

  // Valida todo el banco. Devuelve { validas, avisos, error }.
  function validarBanco(banco) {
    const resultado = { validas: [], avisos: [], error: "" };

    if (banco === undefined) {
      resultado.error = "No se cargó el banco de preguntas. Revisa que js/trivia-preguntas.js exista y se cargue antes que js/trivia.js.";
      return resultado;
    }
    if (!Array.isArray(banco)) {
      resultado.error = "window.GameCodexTriviaPreguntas debe ser una lista (array) de preguntas.";
      return resultado;
    }

    const idsVistos = new Set();
    const enunciadosVistos = new Set();

    banco.forEach(function (registro, posicion) {
      let problemas;
      try {
        problemas = revisarRegistro(registro, idsVistos, enunciadosVistos);
      } catch (error) {
        problemas = ["no se pudo leer el registro"];
      }

      if (problemas.length) {
        const nombre = registro && textoValido(registro.id) ? registro.id : "posición " + (posicion + 1);
        resultado.avisos.push(nombre + ": " + problemas.join("; "));
        return;
      }
      idsVistos.add(registro.id);
      enunciadosVistos.add(normalizar(registro.pregunta));
      resultado.validas.push({
        id: registro.id,
        categoria: registro.categoria.trim(),
        dificultad: registro.dificultad,
        pregunta: registro.pregunta.trim(),
        opciones: registro.opciones.map(function (o) { return o.trim(); }),
        correcta: registro.correcta,
        explicacion: textoValido(registro.explicacion) ? registro.explicacion.trim() : ""
      });
    });
    return resultado;
  }

  /* ---------- 4. Partida (sin DOM) ---------- */

  // Elige las preguntas según CONFIG.distribucion (3 fáciles, 4 medias y
  // 3 difíciles), al azar y sin repetir. Si alguna dificultad no alcanza,
  // completa con preguntas sobrantes de las otras.
  function seleccionarPreguntas(validas) {
    const total = CONFIG.preguntasPorPartida;
    const elegidas = [];
    const sobrantes = [];

    Object.keys(CONFIG.dificultades).forEach(function (nivel) {
      const grupo = mezclar(validas.filter(function (p) { return p.dificultad === nivel; }));
      const cupo = CONFIG.distribucion[nivel] || 0;
      if (grupo.length < cupo) {
        console.info("[Trivia] Solo hay " + grupo.length + " preguntas de dificultad \"" + nivel +
          "\" (se piden " + cupo + "). Se completará con otras dificultades.");
      }
      elegidas.push.apply(elegidas, grupo.slice(0, cupo));
      sobrantes.push.apply(sobrantes, grupo.slice(cupo));
    });

    const faltan = Math.max(0, total - elegidas.length);
    const seleccion = elegidas.concat(mezclar(sobrantes).slice(0, faltan));
    // Orden final aleatorio para que la dificultad no sea predecible.
    return mezclar(seleccion).slice(0, total);
  }

  // Devuelve una copia de la pregunta con las opciones en orden aleatorio.
  // Se mezclan las POSICIONES y la correcta se recalcula a partir de su
  // posición original, así nunca se confunde con otra opción.
  function mezclarOpciones(pregunta) {
    const orden = mezclar(pregunta.opciones.map(function (_, i) { return i; }));
    const copia = Object.assign({}, pregunta, {
      opciones: orden.map(function (i) { return pregunta.opciones[i]; }),
      correcta: orden.indexOf(pregunta.correcta)
    });
    // Comprobación de seguridad: si algo no cuadra se usa el orden original.
    if (copia.opciones[copia.correcta] !== pregunta.opciones[pregunta.correcta]) {
      console.error("[Trivia] No se pudieron mezclar las opciones de " + pregunta.id + "; se usa el orden original.");
      return Object.assign({}, pregunta, { opciones: pregunta.opciones.slice() });
    }
    return copia;
  }

  // Crea una partida con preguntas equilibradas y opciones mezcladas.
  function crearPartida(validas) {
    return {
      preguntas: seleccionarPreguntas(validas).map(mezclarOpciones),
      indice: 0,
      respondida: false,
      aciertos: 0,
      respuestas: []
    };
  }

  // Pregunta que se está mostrando.
  function preguntaActual(partida) {
    return partida.preguntas[partida.indice];
  }

  // Registra la respuesta (solo una por pregunta). Devuelve true si se aceptó.
  function registrarRespuesta(partida, elegida) {
    if (partida.respondida) return false;
    const pregunta = preguntaActual(partida);
    const acierto = elegida === pregunta.correcta;
    partida.respondida = true;
    if (acierto) partida.aciertos++;
    partida.respuestas.push({
      numero: partida.indice + 1,            // Orden en que se mostró (HU-20).
      id: pregunta.id,
      categoria: pregunta.categoria,
      dificultad: pregunta.dificultad,
      pregunta: pregunta.pregunta,           // Texto tal como se vio (HU-20).
      explicacion: pregunta.explicacion,     // "" si la pregunta no tiene (HU-20).
      // Posiciones según el orden mostrado (las opciones se mezclan).
      elegida: elegida,
      correcta: pregunta.correcta,
      textoElegida: pregunta.opciones[elegida],
      textoCorrecta: pregunta.opciones[pregunta.correcta],
      acierto: acierto
    });
    return true;
  }

  // Avanza a la siguiente pregunta. Devuelve false si ya era la última.
  function avanzar(partida) {
    if (!partida.respondida) return false;
    if (partida.indice >= partida.preguntas.length - 1) return false;
    partida.indice++;
    partida.respondida = false;
    return true;
  }

  /* ---------- 5. Interfaz ---------- */

  const ui = {};
  let partida = null;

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

  // Escribe el número de preguntas por partida donde corresponda.
  function mostrarTotalConfigurado() {
    document.querySelectorAll("[data-trivia-total]").forEach(function (el) {
      el.textContent = String(CONFIG.preguntasPorPartida);
    });
  }

  // Al jugador solo se le muestra un mensaje amigable, y solo si no se puede
  // jugar. Los detalles técnicos se escriben únicamente en la consola.
  function mostrarAviso(insuficiente) {
    ui.aviso.textContent = insuficiente ? CONFIG.mensajeNoDisponible : "";
    ui.aviso.hidden = !insuficiente;
  }

  // Valida el banco, informa en la consola y actualiza el aviso. Devuelve el resultado.
  function prepararBanco() {
    const banco = validarBanco(window.GameCodexTriviaPreguntas);
    const insuficiente = banco.validas.length < CONFIG.preguntasPorPartida;
    if (banco.error) console.warn("[Trivia] " + banco.error);
    banco.avisos.forEach(function (aviso) { console.warn("[Trivia] Registro omitido. " + aviso); });
    if (!banco.error && insuficiente) {
      console.warn("[Trivia] Hay " + banco.validas.length + " preguntas válidas y se necesitan al menos " +
        CONFIG.preguntasPorPartida + " para iniciar una partida.");
    }
    mostrarAviso(insuficiente);
    ui.comenzar.disabled = insuficiente;
    return banco;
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

  // Dibuja la pregunta actual y reinicia el estado visual.
  function mostrarPregunta() {
    const pregunta = preguntaActual(partida);
    const numero = partida.indice + 1;
    const total = partida.preguntas.length;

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

  // Marca las opciones, muestra la explicación y habilita el avance.
  function responder(posicion) {
    if (!partida || !registrarRespuesta(partida, posicion)) return;
    pausarReloj(); // Lo primero: los efectos y la retroalimentación no cuentan.
    const pregunta = preguntaActual(partida);
    const acierto = posicion === pregunta.correcta;
    sonarEfecto(acierto ? "correcto" : "incorrecto");

    ui.opciones.querySelectorAll(".trivia-opcion").forEach(function (boton, i) {
      const estado = boton.querySelector(".trivia-opcion-estado");
      boton.setAttribute("aria-disabled", "true");
      // La elegida conserva el foco; las demás salen del orden de tabulación,
      // así con un solo Tab se llega a «Siguiente pregunta».
      if (i !== posicion) boton.disabled = true;
      if (i === pregunta.correcta) {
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
      acierto ? "¡Correcto!" : "Incorrecto. La respuesta correcta es: " + pregunta.opciones[pregunta.correcta]
    ));
    if (pregunta.explicacion) {
      ui.retro.appendChild(crear("p", "trivia-retro-texto", pregunta.explicacion));
    }

    // El foco no se mueve aquí: un cambio de foco puede tapar el anuncio de
    // la región aria-live (#trivia-retro) en los lectores de pantalla.
    ui.siguiente.disabled = false;
  }

  // Pasa a la siguiente pregunta o, si era la última, al resultado.
  function siguiente() {
    if (!partida || !partida.respondida) return;
    if (avanzar(partida)) {
      mostrarPregunta();
    } else {
      terminar();
    }
  }

  // Datos finales de la partida. Es lo que recibe la pantalla de resultados
  // (HU-20) y el detalle del evento final; el futuro leaderboard partirá de aquí.
  function resultadoPartida() {
    const total = partida.preguntas.length;
    return {
      version: 3,                                   // v1: aciertos, total, respuestas. v2: HU-20. v3: tiempoMs.
      aciertos: partida.aciertos,
      incorrectas: total - partida.aciertos,
      total: total,
      porcentaje: total ? Math.round((partida.aciertos / total) * 100) : 0,
      // Tiempo de respuesta en ms enteros (desempate del futuro ranking); null sin cronómetro.
      tiempoMs: tiempoPartidaMs(),
      fecha: new Date().toISOString(),
      respuestas: partida.respuestas.map(function (r) { return Object.assign({}, r); })
    };
  }

  // Resumen mínimo por si js/trivia-resultados.js no se cargó.
  function resumenBasico(datos) {
    const tiempo = datos.tiempoMs !== null && Cronometro ? " en " + Cronometro.formatear(datos.tiempoMs) : "";
    ui.resultados.replaceChildren(crear("p", "trivia-resumen",
      "Acertaste " + datos.aciertos + " de " + datos.total + " preguntas (" + datos.porcentaje + " %)" + tiempo + "."));
    ui.revision.replaceChildren();
  }

  // Muestra la pantalla de resultados (HU-20) y avisa con un evento.
  function terminar() {
    pausarReloj(); // Ya estaba pausado desde la décima respuesta; se asegura.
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

  // Valida el banco y empieza una partida nueva con otra selección.
  function iniciar() {
    const banco = prepararBanco();
    if (banco.validas.length < CONFIG.preguntasPorPartida) {
      mostrarPantalla("inicio");
      return;
    }
    partida = crearPartida(banco.validas);
    reiniciarReloj(); // 00:00; mostrarPregunta() lo pone en marcha.
    mostrarPantalla("partida");
    mostrarPregunta();
    // Dentro del clic de «Comenzar» o «Jugar otra vez»: empieza desde el inicio.
    detenerEfecto();
    pausarMusica(true);
    sonarMusica();
  }

  /* ---------- 6. Arranque ---------- */

  // Conecta los botones y prepara la pantalla inicial.
  function arrancar() {
    if (!buscarElementos()) {
      console.warn("[Trivia] Falta algún elemento en trivia.html. Revisa los ids que usa js/trivia.js.");
      return;
    }
    mostrarTotalConfigurado();
    prepararCronometro();
    ui.comenzar.addEventListener("click", iniciar);
    ui.siguiente.addEventListener("click", siguiente);
    ui.reiniciar.addEventListener("click", iniciar);
    ui.musica.addEventListener("click", alternarMusica);
    document.addEventListener("visibilitychange", cambiarVisibilidad);
    actualizarBotonMusica();
    mostrarPantalla("inicio");
    prepararBanco();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arrancar);
  } else {
    arrancar();
  }
})();
