/* ==========================================================================
   GameCodex | trivia.js (HU-19)
   Lógica de la trivia gamer. Los datos viven en js/trivia-preguntas.js.
   Orden de carga: trivia-preguntas.js primero, trivia.js después (ambos defer).

   Bloques: 1 configuración, 2 utilidades, 3 validación del banco,
            4 partida (sin DOM), 5 interfaz, 6 arranque.
   Para ampliar (resultados, estadísticas, historial) la partida avisa al
   terminar con el evento "gamecodex:trivia-finalizada" y no guarda nada.
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- 1. Configuración ---------- */
  const CONFIG = {
    preguntasPorPartida: 10,
    opcionesPorPregunta: 4,
    patronId: /^TR-\d{3,}$/,
    eventoFinal: "gamecodex:trivia-finalizada",
    dificultades: { facil: "Fácil", media: "Media", dificil: "Difícil" }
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

  // Crea una partida con preguntas al azar, sin repetir.
  function crearPartida(validas) {
    return {
      preguntas: mezclar(validas).slice(0, CONFIG.preguntasPorPartida),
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
      id: pregunta.id,
      categoria: pregunta.categoria,
      dificultad: pregunta.dificultad,
      elegida: elegida,
      correcta: pregunta.correcta,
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
    ui.finalResumen = id("trivia-final-resumen");
    ui.reiniciar = id("trivia-reiniciar");
    return Object.keys(ui).every(function (clave) { return ui[clave]; });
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

  // Muestra el aviso técnico del banco en la pantalla inicial.
  function mostrarAviso(banco) {
    const mensajes = [];
    if (banco.error) {
      mensajes.push(banco.error);
    } else if (banco.validas.length < CONFIG.preguntasPorPartida) {
      mensajes.push(
        "Hay " + banco.validas.length + " preguntas válidas y se necesitan al menos " +
        CONFIG.preguntasPorPartida + " para iniciar una partida."
      );
    }
    ui.aviso.replaceChildren();
    ui.aviso.hidden = !(mensajes.length || banco.avisos.length);
    if (ui.aviso.hidden) return;

    ui.aviso.appendChild(crear("strong", "trivia-aviso-titulo", "Aviso técnico del banco de preguntas"));
    mensajes.forEach(function (mensaje) {
      ui.aviso.appendChild(crear("p", "trivia-aviso-texto", mensaje));
    });
    if (banco.avisos.length) {
      ui.aviso.appendChild(crear(
        "p", "trivia-aviso-texto",
        "Se omitieron " + banco.avisos.length + " registros inválidos (detalle en la consola del navegador):"
      ));
      const lista = crear("ul", "trivia-aviso-lista");
      banco.avisos.forEach(function (aviso) { lista.appendChild(crear("li", "", aviso)); });
      ui.aviso.appendChild(lista);
    }
  }

  // Valida el banco, actualiza el aviso y la consola. Devuelve el resultado.
  function prepararBanco() {
    const banco = validarBanco(window.GameCodexTriviaPreguntas);
    if (banco.error) console.warn("[Trivia] " + banco.error);
    banco.avisos.forEach(function (aviso) { console.warn("[Trivia] Registro omitido. " + aviso); });
    mostrarAviso(banco);
    ui.comenzar.disabled = banco.validas.length < CONFIG.preguntasPorPartida;
    return banco;
  }

  // Crea el botón de una opción de respuesta.
  function crearOpcion(texto, posicion) {
    const boton = crear("button", "trivia-opcion");
    boton.type = "button";
    boton.dataset.posicion = String(posicion);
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

    ui.juego.classList.remove("trivia-entrada");
    void ui.juego.offsetWidth;
    ui.juego.classList.add("trivia-entrada");
    ui.pregunta.focus();
  }

  // Marca las opciones, muestra la explicación y habilita el avance.
  function responder(posicion) {
    if (!partida || !registrarRespuesta(partida, posicion)) return;
    const pregunta = preguntaActual(partida);
    const acierto = posicion === pregunta.correcta;

    ui.opciones.querySelectorAll(".trivia-opcion").forEach(function (boton, i) {
      const estado = boton.querySelector(".trivia-opcion-estado");
      boton.setAttribute("aria-disabled", "true");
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

    ui.siguiente.disabled = false;
    ui.siguiente.focus();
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

  // Muestra el estado de trivia completada y avisa con un evento.
  function terminar() {
    const total = partida.preguntas.length;
    ui.finalResumen.textContent = "Acertaste " + partida.aciertos + " de " + total + " preguntas.";
    mostrarPantalla("final");
    ui.finalTitulo.focus();
    document.dispatchEvent(new CustomEvent(CONFIG.eventoFinal, {
      detail: {
        aciertos: partida.aciertos,
        total: total,
        respuestas: partida.respuestas.map(function (r) { return Object.assign({}, r); })
      }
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
    mostrarPantalla("partida");
    mostrarPregunta();
  }

  /* ---------- 6. Arranque ---------- */

  // Conecta los botones y prepara la pantalla inicial.
  function arrancar() {
    if (!buscarElementos()) {
      console.warn("[Trivia] Falta algún elemento en trivia.html. Revisa los ids que usa js/trivia.js.");
      return;
    }
    mostrarTotalConfigurado();
    ui.comenzar.addEventListener("click", iniciar);
    ui.siguiente.addEventListener("click", siguiente);
    ui.reiniciar.addEventListener("click", iniciar);
    mostrarPantalla("inicio");
    prepararBanco();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arrancar);
  } else {
    arrancar();
  }
})();
