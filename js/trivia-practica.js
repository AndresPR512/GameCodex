/* ==========================================================================
   GameCodex | trivia-practica.js
   Modo práctica: validación del banco público y proveedor LOCAL de partidas.
   Sin DOM y sin red: funciona abriendo la página con file://.

   Orden de carga (defer): trivia-config.js → trivia-preguntas.js →
   trivia-practica.js → trivia.js. Sin trivia-config.js usa 10 preguntas (3/4/3).

   API: window.GameCodexTriviaPractica = {
     validarBanco(banco)          → { validas, avisos, error }
     cantidades                   → [10, 20, 30]
     predeterminada               → 10
     distribucion(cantidad)       → { facil, media, dificil } o null si no se admite
     crearProveedor(validas[, { cantidad, aleatorio }]) → proveedor
   }

   Proveedor: mismo contrato que tendrá el modo competitivo, para que la
   interfaz sea una sola. Promesas que nunca se rechazan.
     modo: "practica", oficial: false, total
     iniciar()                 → { ok, total, pregunta }   (empieza una partida nueva)
     pregunta(numero)          → { ok, pregunta }
     responder(numero, elegida)→ { ok, numero, id, elegida, correcta, acierto,
                                   explicacion, respondidas, terminada [, aciertos] }
     Error: { ok: false, error } con los códigos del contrato competitivo
     (sesion_no_encontrada, numero_invalido, opcion_invalida, fuera_de_orden,
      no_entregada, ya_respondida, banco_insuficiente).
   "pregunta" = { numero, categoria, dificultad, pregunta, opciones } SIN la
   respuesta: la interfaz solo la conoce al responder, igual que en competitivo.
   Las posiciones "elegida" y "correcta" son las del orden mostrado.
   ========================================================================== */
(function (global) {
  "use strict";

  const OPCIONES = 4;
  const PATRON_ID = /^TR-\d{3,}$/;
  const DIFICULTADES = ["facil", "media", "dificil"];
  // Si falta trivia-config.js: el comportamiento histórico (10 preguntas, 3/4/3).
  const RESPALDO = { cantidades: [10], predeterminada: 10, distribuciones: { 10: { facil: 3, media: 4, dificil: 3 } } };

  function ajustesPractica() {
    const c = global.GameCodexTriviaConfig;
    return c && c.practica ? c.practica : RESPALDO;
  }

  /* ---------- Utilidades ---------- */

  // Pasa a minúsculas, quita tildes y signos para comparar textos.
  function normalizar(texto) {
    return String(texto)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")  // Marcas diacríticas (tildes) tras NFD.
      .replace(/[^a-z0-9ñ ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Indica si el valor es un texto con contenido visible.
  function textoValido(valor) {
    return typeof valor === "string" && valor.trim().length > 0;
  }

  // Devuelve una copia mezclada con Fisher-Yates (sin repetir elementos).
  function mezclar(lista, aleatorio) {
    const copia = lista.slice();
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(aleatorio() * (i + 1));
      const temporal = copia[i];
      copia[i] = copia[j];
      copia[j] = temporal;
    }
    return copia;
  }

  function avisar(metodo, texto) {
    if (global.console && typeof global.console[metodo] === "function") global.console[metodo](texto);
  }

  /* ---------- Validación del banco ---------- */

  // Revisa un registro y devuelve la lista de problemas (vacía si es válido).
  function revisarRegistro(registro, idsVistos, enunciadosVistos) {
    const problemas = [];
    if (!registro || typeof registro !== "object" || Array.isArray(registro)) {
      return ["el registro no es un objeto"];
    }

    if (!textoValido(registro.id) || !PATRON_ID.test(registro.id)) {
      problemas.push("id inválido (formato esperado: TR-001)");
    } else if (idsVistos.has(registro.id)) {
      problemas.push("id duplicado");
    }

    if (!textoValido(registro.categoria)) problemas.push("categoría vacía");
    if (DIFICULTADES.indexOf(registro.dificultad) === -1) {
      problemas.push("dificultad inválida (usa facil, media o dificil)");
    }

    if (!textoValido(registro.pregunta)) {
      problemas.push("pregunta vacía");
    } else if (enunciadosVistos.has(normalizar(registro.pregunta))) {
      problemas.push("pregunta repetida");
    }

    const opciones = registro.opciones;
    if (!Array.isArray(opciones) || opciones.length !== OPCIONES) {
      problemas.push("debe tener exactamente " + OPCIONES + " opciones");
    } else if (!opciones.every(textoValido)) {
      problemas.push("hay opciones vacías o que no son texto");
    } else if (new Set(opciones.map(normalizar)).size !== opciones.length) {
      problemas.push("hay opciones repetidas");
    }

    const correcta = registro.correcta;
    if (!Number.isInteger(correcta) || correcta < 0 || correcta >= OPCIONES) {
      problemas.push("correcta debe ser un número de 0 a " + (OPCIONES - 1));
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

  /* ---------- Selección de preguntas ---------- */

  // Distribución por dificultad para una cantidad admitida (o null).
  function distribucion(cantidad) {
    const practica = ajustesPractica();
    if (practica.cantidades.indexOf(cantidad) === -1) return null;
    const d = practica.distribuciones[cantidad];
    return d ? { facil: d.facil, media: d.media, dificil: d.dificil } : null;
  }

  // Elige "cantidad" preguntas según su distribución, al azar y sin repetir.
  // Si alguna dificultad no alcanza, completa con sobrantes de las otras.
  function seleccionarPreguntas(validas, cantidad, aleatorio) {
    const cupos = distribucion(cantidad);
    const elegidas = [];
    const sobrantes = [];

    DIFICULTADES.forEach(function (nivel) {
      const grupo = mezclar(validas.filter(function (p) { return p.dificultad === nivel; }), aleatorio);
      const cupo = cupos[nivel] || 0;
      if (grupo.length < cupo) {
        avisar("info", "[Trivia] Solo hay " + grupo.length + " preguntas de dificultad \"" + nivel +
          "\" (se piden " + cupo + "). Se completará con otras dificultades.");
      }
      elegidas.push.apply(elegidas, grupo.slice(0, cupo));
      sobrantes.push.apply(sobrantes, grupo.slice(cupo));
    });

    const faltan = Math.max(0, cantidad - elegidas.length);
    const seleccion = elegidas.concat(mezclar(sobrantes, aleatorio).slice(0, faltan));
    // Orden final aleatorio para que la dificultad no sea predecible.
    return mezclar(seleccion, aleatorio).slice(0, cantidad);
  }

  // Copia de la pregunta con las opciones en orden aleatorio. Se mezclan las
  // POSICIONES y la correcta se recalcula desde su posición original, así
  // nunca se confunde con otra opción.
  function mezclarOpciones(pregunta, aleatorio) {
    const orden = mezclar(pregunta.opciones.map(function (_, i) { return i; }), aleatorio);
    const copia = Object.assign({}, pregunta, {
      opciones: orden.map(function (i) { return pregunta.opciones[i]; }),
      correcta: orden.indexOf(pregunta.correcta)
    });
    // Comprobación de seguridad: si algo no cuadra se usa el orden original.
    if (copia.opciones[copia.correcta] !== pregunta.opciones[pregunta.correcta]) {
      avisar("error", "[Trivia] No se pudieron mezclar las opciones de " + pregunta.id + "; se usa el orden original.");
      return Object.assign({}, pregunta, { opciones: pregunta.opciones.slice() });
    }
    return copia;
  }

  /* ---------- Proveedor local ---------- */

  function crearProveedor(validas, opciones) {
    opciones = opciones || {};
    const aleatorio = typeof opciones.aleatorio === "function" ? opciones.aleatorio : Math.random;
    const cantidad = opciones.cantidad === undefined ? ajustesPractica().predeterminada : opciones.cantidad;
    const lista = Array.isArray(validas) ? validas.slice() : [];

    // Estado de la partida en curso (null = sin iniciar).
    let estado = null;

    const fallo = function (error) { return Promise.resolve({ ok: false, error: error }); };

    // Pregunta tal como la ve el jugador: sin respuesta ni explicación.
    function vista(numero) {
      const p = estado.preguntas[numero - 1];
      return { numero: numero, categoria: p.categoria, dificultad: p.dificultad,
        pregunta: p.pregunta, opciones: p.opciones.slice() };
    }

    function correccion(numero) {
      const p = estado.preguntas[numero - 1];
      const r = estado.respuestas[numero - 1];
      const terminada = estado.respondidas === estado.preguntas.length;
      const datos = {
        ok: true, numero: numero, id: p.id, elegida: r.elegida, correcta: p.correcta,
        acierto: r.acierto, explicacion: p.explicacion, respondidas: estado.respondidas, terminada: terminada
      };
      if (terminada) datos.aciertos = estado.aciertos;
      return datos;
    }

    const numeroValido = function (n) { return Number.isInteger(n) && n >= 1 && n <= estado.preguntas.length; };

    const proveedor = {
      modo: "practica",
      oficial: false,
      total: cantidad,

      // Empieza una partida nueva (descarta cualquier estado anterior).
      iniciar: function () {
        estado = null;
        if (!distribucion(cantidad)) return fallo("cantidad_invalida");
        if (lista.length < cantidad) return fallo("banco_insuficiente");
        const preguntas = seleccionarPreguntas(lista, cantidad, aleatorio).map(function (p) {
          return mezclarOpciones(p, aleatorio);
        });
        estado = { preguntas: preguntas, entregadas: 1, respondidas: 0, aciertos: 0, respuestas: [] };
        return Promise.resolve({ ok: true, total: preguntas.length, pregunta: vista(1) });
      },

      // Para pedir la n hay que haber respondido la n-1 (como el servidor).
      pregunta: function (numero) {
        if (!estado) return fallo("sesion_no_encontrada");
        if (!numeroValido(numero)) return fallo("numero_invalido");
        if (numero > 1 && !estado.respuestas[numero - 2]) return fallo("fuera_de_orden");
        estado.entregadas = Math.max(estado.entregadas, numero);
        return Promise.resolve({ ok: true, pregunta: vista(numero) });
      },

      // Una sola respuesta por pregunta. Repetir la misma elección devuelve la
      // misma corrección; otra elección se rechaza.
      responder: function (numero, elegida) {
        if (!estado) return fallo("sesion_no_encontrada");
        if (!Number.isInteger(elegida) || elegida < 0 || elegida >= OPCIONES) return fallo("opcion_invalida");
        if (!numeroValido(numero)) return fallo("numero_invalido");
        if (numero > estado.entregadas) return fallo("no_entregada");
        const previa = estado.respuestas[numero - 1];
        if (previa) {
          return previa.elegida === elegida ? Promise.resolve(correccion(numero)) : fallo("ya_respondida");
        }
        const acierto = elegida === estado.preguntas[numero - 1].correcta;
        estado.respuestas[numero - 1] = { elegida: elegida, acierto: acierto };
        estado.respondidas++;
        if (acierto) estado.aciertos++;
        return Promise.resolve(correccion(numero));
      }
    };
    return Object.freeze(proveedor);
  }

  const practica = ajustesPractica();
  global.GameCodexTriviaPractica = Object.freeze({
    validarBanco: validarBanco,
    cantidades: Object.freeze(practica.cantidades.slice()),
    predeterminada: practica.predeterminada,
    distribucion: distribucion,
    crearProveedor: crearProveedor
  });
})(typeof window !== "undefined" ? window : globalThis);
