/* ==========================================================================
   GameCodex | trivia.js (HU-19)
   Interfaz de la trivia gamer. Los datos viven en js/trivia-preguntas.js.
   Orden de carga (defer): trivia-config.js, trivia-preguntas.js,
   trivia-practica.js, trivia-cronometro.js y trivia-resultados.js; trivia.js al final.

   Bloques: 1 configuración, 2 utilidades, 4 partida (estado de la interfaz),
            5 interfaz, 5b música, 5c efectos,
            5d cronómetro (cálculo en js/trivia-cronometro.js), 6 arranque.
   La partida la dirige un "proveedor" con promesas (iniciar, pregunta,
   responder). El de práctica (local, sin red) está en js/trivia-practica.js,
   junto con la validación del banco y la selección de preguntas (los
   antiguos bloques 3 y 4 sin DOM).
   El fondo animado de la sección está aparte, en js/trivia-fondo.js.
   La pantalla de resultados (HU-20) se dibuja en js/trivia-resultados.js.
   Para ampliar (estadísticas, ranking) la partida avisa al terminar con el
   evento "gamecodex:trivia-finalizada" y no guarda nada.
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

  /* ---------- 4. Partida (estado de la interfaz) ---------- */

  // Validación del banco, selección y corrección locales: js/trivia-practica.js.
  const Practica = window.GameCodexTriviaPractica;

  // Partida en curso (null antes de la primera). Se sustituye entera al
  // empezar otra; lo que responda el proveedor de una partida anterior se
  // descarta comparando con "partida".
  // { proveedor, total, actual (pregunta mostrada), respondida, ocupado,
  //   terminada, aciertos (los del proveedor al terminar), respuestas }
  let partida = null;

  // Cantidad de preguntas de la práctica. El selector (etapa siguiente)
  // escribirá data-cantidad en #trivia-app; sin él, o con un valor no
  // admitido, se usa la predeterminada (10).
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

  // Envía la elección al proveedor. Una sola respuesta por pregunta: mientras
  // espera ("ocupado") o ya respondida, los demás clics no hacen nada.
  function responder(posicion) {
    const p = partida;
    if (!p || !p.actual || p.respondida || p.ocupado) return;
    const pregunta = p.actual;
    p.ocupado = true;
    pausarReloj(); // Lo primero: los efectos y la retroalimentación no cuentan.
    p.proveedor.responder(pregunta.numero, posicion).then(function (r) {
      if (partida !== p) return; // Partida reiniciada: la respuesta ya no cuenta.
      p.ocupado = false;
      if (!r.ok) {
        console.warn("[Trivia] No se pudo registrar la respuesta (" + r.error + ").");
        reanudarReloj();
        return;
      }
      p.respondida = true;
      p.terminada = r.terminada;
      if (r.terminada) p.aciertos = r.aciertos;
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
    ui.siguiente.disabled = false;
  }

  // Pasa a la siguiente pregunta o, si la partida terminó, al resultado.
  function siguiente() {
    const p = partida;
    if (!p || !p.respondida || p.ocupado) return;
    p.ocupado = true; // También evita mostrar el resultado dos veces.
    if (p.terminada) {
      terminar();
      return;
    }
    ui.siguiente.disabled = true;
    p.proveedor.pregunta(p.actual.numero + 1).then(function (r) {
      if (partida !== p) return;
      p.ocupado = false;
      if (!r.ok) {
        console.warn("[Trivia] No se pudo cargar la siguiente pregunta (" + r.error + ").");
        ui.siguiente.disabled = false;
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
    // Los aciertos los da el proveedor al terminar; en práctica coinciden con
    // las respuestas registradas.
    const aciertos = Number.isInteger(partida.aciertos) ? partida.aciertos : contados;
    return {
      version: 4,                                   // v1: aciertos, total, respuestas. v2: HU-20. v3: tiempoMs. v4: modo, oficial.
      aciertos: aciertos,
      incorrectas: total - aciertos,
      total: total,
      porcentaje: total ? Math.round((aciertos / total) * 100) : 0,
      // Tiempo de respuesta en ms enteros (cronómetro local); null sin cronómetro.
      tiempoMs: tiempoPartidaMs(),
      fecha: new Date().toISOString(),
      respuestas: partida.respuestas.map(function (r) { return Object.assign({}, r); }),
      modo: partida.proveedor.modo,                 // "practica" (o "competitivo").
      oficial: partida.proveedor.oficial            // true solo si el servidor calculó aciertos y tiempo.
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
    const cantidad = cantidadElegida();
    mostrarTotalConfigurado();
    const banco = prepararBanco(cantidad);
    if (banco.validas.length < cantidad) {
      mostrarPantalla("inicio");
      return;
    }
    const proveedor = Practica.crearProveedor(banco.validas, { cantidad: cantidad });
    const nueva = {
      proveedor: proveedor, total: cantidad, actual: null, respondida: false,
      ocupado: true, terminada: false, aciertos: null, respuestas: []
    };
    partida = nueva; // Desde aquí, lo pendiente de la partida anterior se ignora.
    reiniciarReloj(); // 00:00; mostrarPregunta() lo pone en marcha.
    // Dentro del clic de «Comenzar» o «Jugar otra vez»: empieza desde el inicio.
    detenerEfecto();
    pausarMusica(true);
    sonarMusica();
    proveedor.iniciar().then(function (r) {
      if (partida !== nueva) return;
      nueva.ocupado = false;
      if (!r.ok) {
        console.warn("[Trivia] No se pudo iniciar la partida (" + r.error + ").");
        pausarMusica(true);
        mostrarAviso(true);
        mostrarPantalla("inicio");
        return;
      }
      nueva.total = r.total;
      mostrarPantalla("partida");
      mostrarPregunta(r.pregunta);
    });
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
    prepararBanco(cantidadElegida());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arrancar);
  } else {
    arrancar();
  }
})();
