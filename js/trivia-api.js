/* ==========================================================================
   GameCodex | trivia-api.js
   Comunicación con el backend del modo competitivo (Supabase). Sin DOM.
   Contrato: supabase/functions/README.md y docs/TRIVIA.md.
   - Partida: POST {url}/functions/v1/trivia (Edge Function "trivia").
   - Ranking: POST {url}/rest/v1/rpc/trivia_ranking.
   Solo se envía la clave PUBLICABLE (cabecera apikey). El navegador nunca
   manda aciertos, tiempos ni respuestas correctas: los calcula el servidor.

   Orden de carga: después de js/trivia-config.js (defer).
   API: window.GameCodexTriviaApi = { crear, normalizarApodo, validarApodo }
   - crear([opciones]) → cliente con:
       disponible, motivo
       iniciar([o])                        → { ok, token, total, pregunta }
       pregunta(token, numero[, o])        → { ok, pregunta }
       responder(token, numero, elegida[, o])
                                           → { ok, numero, id, elegida, correcta, acierto,
                                               explicacion, respondidas, terminada
                                               [, aciertos, tiempo_ms] }
       registrar(token, nombre[, o])       → { ok, nombre, aciertos, tiempo_ms, posicion, resultado, mejor }
                                             aciertos y tiempo_ms: de la partida.
                                             resultado: "nuevo" | "mejorado" | "mantenido" (o null).
                                             mejor: { nombre, aciertos, tiempo_ms } del récord (o null).
                                             posicion: la del récord (null si la fila se moderó).
       ranking([{busqueda, pagina, tamano}][, o])
                                           → { ok, total, pagina, tamano, filas }
     o = { senal }: AbortSignal para abandonar la petición (resultado "cancelada").
     opciones (para pruebas): url, clavePublicable, fetch, esperar, red, ranking.
   Las promesas nunca se rechazan. Un fallo es siempre:
     { ok:false, error, estado, red, incierto [, reintentarEn] [, local] [, motivo] }
     - error: código del contrato o uno del cliente (ver ERRORES_CLIENTE).
     - red: no hubo respuesta del servidor (sin conexión o tiempo agotado).
     - incierto: el servidor pudo haber aplicado la acción (en este intento o
       en uno anterior). Repetirla con los MISMOS datos es seguro en pregunta,
       responder, registrar y ranking.
     - local: el cliente rechazó los datos sin llegar a enviarlos.

   Reintentos automáticos: solo si el resultado es incierto y la acción es
   repetible, y siempre con el mismo cuerpo. "iniciar" nunca se repite: crea
   otra sesión y cuenta para el límite por IP.
   ========================================================================== */
(function (global) {
  "use strict";

  // Errores que produce el propio cliente (los del servidor están en el contrato).
  const ERRORES_CLIENTE = [
    "no_configurado",     // Falta la URL o la clave publicable, o no son válidas.
    "sin_conexion",       // fetch falló (sin red, DNS, CORS…).
    "tiempo_agotado",     // Sin respuesta dentro del tiempo de espera.
    "cancelada",          // Quien llamó abandonó la petición (AbortSignal).
    "no_autorizado",      // 401/403 sin cuerpo del contrato (clave rechazada).
    "error_servidor",     // Respuesta HTTP fuera del contrato (502, 504, HTML…).
    "respuesta_invalida", // 2xx con datos que no cumplen el contrato.
    "parametro_invalido", // Datos locales incorrectos (no se envía nada).
    "nombre_invalido",    // El apodo no cumple la regla (no se envía nada).
    "error_cliente"       // Excepción inesperada en el cliente.
  ];

  // Errores del contrato de la Edge Function. Todos son definitivos salvo
  // error_interno (la base pudo fallar a medias; repetir es seguro).
  const ERRORES_CONTRATO = [
    "json_invalido", "accion_invalida", "campo_no_permitido", "parametro_invalido",
    "numero_invalido", "opcion_invalida", "sesion_no_encontrada", "metodo_no_permitido",
    "fuera_de_orden", "no_entregada", "ya_respondida", "partida_incompleta",
    "ya_registrada", "sesion_expirada", "cuerpo_demasiado_grande", "tipo_no_admitido",
    "nombre_invalido", "nombre_no_permitido", "resultado_rechazado",
    "demasiadas_solicitudes", "error_interno", "banco_insuficiente"
  ];

  // Contrato del backend (supabase/sql/01 a 03). No depende de la configuración.
  const PATRON_TOKEN = /^[0-9a-f]{64}$/;
  const PATRON_ID = /^[A-Z]{2,4}-[0-9]{3,}$/;  // trivia_privado.preguntas.id
  // timestamptz en JSON (to_jsonb). Sin Date.parse: no todos los navegadores
  // aceptan los microsegundos de PostgreSQL.
  const PATRON_FECHA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
  const DIFICULTADES = ["facil", "media", "dificil"];
  const TOTAL = 20;     // Preguntas por partida competitiva.
  const OPCIONES = 4;
  const MAX_PAGINA = 100000;
  const MAX_TAMANO = 50;

  // Valores si falta js/trivia-config.js (iguales a los de ese archivo).
  const PREDETERMINADOS = {
    red: { tiempoEsperaMs: 15000, reintentos: 2, esperasReintentoMs: [700, 2000], esperaLimiteSegundos: 600 },
    ranking: { tamanoPagina: 20, maxBusqueda: 30, tiempoEsperaMs: 10000 },
    apodo: { minimo: 3, maximo: 12, patron: /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ_ -]+$/ }
  };

  /* ---------- Utilidades ---------- */

  function config() {
    return global.GameCodexTriviaConfig || null;
  }

  function ajustes(seccion, extra) {
    const c = config();
    return Object.assign({}, PREDETERMINADOS[seccion], c && c[seccion], extra);
  }

  const esObjeto = function (v) { return typeof v === "object" && v !== null && !Array.isArray(v); };
  const esEntero = function (v, min, max) {
    return Number.isInteger(v) && v >= min && (max === undefined || v <= max);
  };
  // Como check (btrim(x) <> '') del esquema: btrim solo quita espacios.
  const esTexto = function (v) { return typeof v === "string" && v.replace(/^ +| +$/g, "") !== ""; };
  // tiempo_ms: bigint con check (tiempo_ms > 0).
  const esTiempo = function (v) { return Number.isSafeInteger(v) && v > 0; };
  const esToken = function (v) { return typeof v === "string" && PATRON_TOKEN.test(v); };

  function fallo(error, extra) {
    return Object.assign({ ok: false, error: error, estado: 0, red: false, incierto: false }, extra);
  }

  function esperarPorDefecto(ms, senal) {
    return new Promise(function (resolver) {
      if (senal && senal.aborted) return resolver();
      function fin() {
        clearTimeout(temporizador);
        if (senal) senal.removeEventListener("abort", fin);
        resolver();
      }
      const temporizador = setTimeout(fin, ms);
      if (senal) senal.addEventListener("abort", fin);
    });
  }

  /* ---------- Apodo (misma regla que trivia_registrar) ---------- */

  // Recorta y colapsa espacios, como hace el servidor.
  function normalizarApodo(texto) {
    return typeof texto === "string" ? texto.trim().replace(/\s+/g, " ") : "";
  }

  // null si el apodo (ya normalizado) cumple la regla; si no, "nombre_invalido".
  // La lista de palabras bloqueadas solo la conoce el servidor.
  function validarApodo(texto) {
    const regla = ajustes("apodo");
    const apodo = normalizarApodo(texto);
    const valido = apodo.length >= regla.minimo && apodo.length <= regla.maximo && regla.patron.test(apodo);
    return valido ? null : "nombre_invalido";
  }

  /* ---------- Validación de las respuestas del servidor ---------- */

  // trivia_privado.entregar: numero 1–20 y 4 opciones de texto (el esquema
  // exige que no sean nulas, no que tengan contenido).
  function limpiarPregunta(p, numero) {
    if (!esObjeto(p) || p.numero !== numero || !esEntero(p.numero, 1, TOTAL) || !esTexto(p.categoria) ||
        !esTexto(p.pregunta) || DIFICULTADES.indexOf(p.dificultad) === -1 || !Array.isArray(p.opciones) ||
        p.opciones.length !== OPCIONES ||
        !p.opciones.every(function (o) { return typeof o === "string"; })) return null;
    return {
      numero: p.numero, categoria: p.categoria, dificultad: p.dificultad,
      pregunta: p.pregunta, opciones: p.opciones.slice()
    };
  }

  // trivia_iniciar: total fijo de 20 y siempre entrega la pregunta 1.
  function limpiarInicio(d) {
    const pregunta = limpiarPregunta(d.pregunta, 1);
    if (!esToken(d.token) || d.total !== TOTAL || !pregunta) return null;
    return { ok: true, token: d.token, total: d.total, pregunta: pregunta };
  }

  // trivia_privado.correccion. En un reintento idempotente devuelve el estado
  // ACTUAL de la sesión, así que:
  // - respondidas va de numero a 20 (se responde en orden);
  // - terminada ⇔ respondidas = 20, aunque numero < 20 (pregunta ya cerrada);
  // - aciertos y tiempo_ms vienen si y solo si terminada.
  // No se exige acierto = (elegida = correcta): "acierto" es el valor oficial
  // guardado al responder y "correcta" se recalcula con el banco actual.
  function limpiarRespuesta(d, numero, elegida) {
    if (d.numero !== numero || d.elegida !== elegida || !esEntero(d.correcta, 0, OPCIONES - 1) ||
        typeof d.acierto !== "boolean" || typeof d.id !== "string" || !PATRON_ID.test(d.id) ||
        typeof d.explicacion !== "string" || !esEntero(d.respondidas, numero, TOTAL) ||
        typeof d.terminada !== "boolean" || d.terminada !== (d.respondidas === TOTAL)) return null;
    const limpia = {
      ok: true, numero: d.numero, id: d.id, elegida: d.elegida, correcta: d.correcta,
      acierto: d.acierto, explicacion: d.explicacion, respondidas: d.respondidas, terminada: d.terminada
    };
    if (d.terminada) {
      if (!esEntero(d.aciertos, 0, TOTAL) || !esTiempo(d.tiempo_ms)) return null;
      limpia.aciertos = d.aciertos;
      limpia.tiempo_ms = d.tiempo_ms;
    } else if ("aciertos" in d || "tiempo_ms" in d) {
      return null;
    }
    return limpia;
  }

  // trivia_registrar. El nombre devuelto es el normalizado que se envió (el
  // servidor normaliza igual). "posicion" puede ser null en un reintento si la
  // fila pública se moderó (puntuacion_id no tiene clave foránea).
  // aciertos y tiempo_ms son los de la partida; resultado y mejor, el récord del
  // apodo (script 05). Sin esos dos campos (backend anterior) llegan como null.
  const RESULTADOS = ["nuevo", "mejorado", "mantenido"];
  function limpiarRegistro(d, nombre) {
    if (d.nombre !== nombre || !esEntero(d.aciertos, 0, TOTAL) || !esTiempo(d.tiempo_ms) ||
        !(d.posicion === null || esEntero(d.posicion, 1))) return null;
    const resultado = d.resultado === undefined ? null : d.resultado;
    if (resultado !== null && RESULTADOS.indexOf(resultado) === -1) return null;
    let mejor = null;
    if (d.mejor !== undefined && d.mejor !== null) {
      const m = d.mejor;
      if (!esObjeto(m) || !esTexto(m.nombre) || !esEntero(m.aciertos, 0, TOTAL) || !esTiempo(m.tiempo_ms)) return null;
      mejor = { nombre: m.nombre, aciertos: m.aciertos, tiempo_ms: m.tiempo_ms };
    }
    return { ok: true, nombre: d.nombre, aciertos: d.aciertos, tiempo_ms: d.tiempo_ms, posicion: d.posicion,
      resultado: resultado, mejor: mejor };
  }

  // trivia_ranking: página y tamaño son los enviados (ya ajustados igual que en
  // el SQL), el número de filas cuadra con total, y las posiciones (globales)
  // crecen y nunca son menores que el puesto dentro del filtro.
  function limpiarRanking(d, pagina, tamano) {
    if (!esEntero(d.total, 0) || d.pagina !== pagina || d.tamano !== tamano || !Array.isArray(d.filas)) return null;
    const desde = (pagina - 1) * tamano;
    if (d.filas.length !== Math.max(0, Math.min(tamano, d.total - desde))) return null;
    const filas = [];
    for (let i = 0; i < d.filas.length; i++) {
      const f = d.filas[i];
      const anterior = i > 0 ? filas[i - 1].posicion : 0;
      if (!esObjeto(f) || !esEntero(f.posicion, desde + i + 1) || f.posicion <= anterior ||
          typeof f.nombre !== "string" || !esEntero(f.aciertos, 0, TOTAL) || !esTiempo(f.tiempo_ms) ||
          typeof f.creado_en !== "string" || !PATRON_FECHA.test(f.creado_en)) return null;
      filas.push({ posicion: f.posicion, nombre: f.nombre, aciertos: f.aciertos,
        tiempo_ms: f.tiempo_ms, creado_en: f.creado_en });
    }
    return { ok: true, total: d.total, pagina: d.pagina, tamano: d.tamano, filas: filas };
  }

  /* ---------- Cliente ---------- */

  function crear(opciones) {
    opciones = opciones || {};
    const c = config();
    const red = ajustes("red", opciones.red);
    const ranking = ajustes("ranking", opciones.ranking);
    const esperar = typeof opciones.esperar === "function" ? opciones.esperar : esperarPorDefecto;
    const hacerFetch = typeof opciones.fetch === "function" ? opciones.fetch
      : typeof global.fetch === "function" ? function (url, init) { return global.fetch(url, init); }
      : null;

    let conexion;
    if ("url" in opciones || "clavePublicable" in opciones) {
      conexion = c && typeof c.comprobarSupabase === "function"
        ? c.comprobarSupabase(opciones.url, opciones.clavePublicable)
        : { configurado: false, motivo: "sin_configuracion" };
    } else {
      conexion = c && c.supabase ? c.supabase : { configurado: false, motivo: "sin_configuracion" };
    }
    let motivo = conexion.configurado ? null : conexion.motivo;
    if (!motivo && !hacerFetch) motivo = "sin_fetch";
    if (!motivo && typeof AbortController !== "function") motivo = "navegador_no_compatible";
    const disponible = motivo === null;

    // Un intento: respuesta interpretada o fallo normalizado. Nunca lanza.
    async function intento(ruta, cuerpo, ajuste) {
      const senal = ajuste.senal;
      const controlador = new AbortController();
      let porTiempo = false;
      let estado = 0;
      let cabeceras = null;
      let texto = "";
      const alCancelar = function () { controlador.abort(); };
      if (senal) senal.addEventListener("abort", alCancelar);
      const temporizador = setTimeout(function () {
        porTiempo = true;
        controlador.abort();
      }, ajuste.tiempoEsperaMs);
      try {
        const res = await hacerFetch(conexion.url + ruta, {
          method: "POST",
          headers: { "apikey": conexion.clavePublicable, "Content-Type": "application/json" },
          body: JSON.stringify(cuerpo),
          credentials: "omit",
          cache: "no-store",
          signal: controlador.signal
        });
        estado = res.status;
        cabeceras = res.headers;
        texto = await res.text();
      } catch (e) {
        if (senal && senal.aborted && !porTiempo) return fallo("cancelada", { estado: estado, incierto: true });
        return fallo(porTiempo ? "tiempo_agotado" : "sin_conexion", { estado: estado, red: true, incierto: true });
      } finally {
        clearTimeout(temporizador);
        if (senal) senal.removeEventListener("abort", alCancelar);
      }

      let datos = null;
      try {
        datos = texto ? JSON.parse(texto) : null;
      } catch (e) {
        datos = null;
      }

      if (estado >= 200 && estado < 300) {
        const valido = esObjeto(datos) && (ajuste.sinOk || datos.ok === true);
        const limpio = valido ? ajuste.limpiar(datos) : null;
        // Un 2xx que no cumple el contrato no se repite: el fallo no es de red.
        return limpio || fallo("respuesta_invalida", { estado: estado, incierto: true, repetir: false });
      }
      if (esObjeto(datos) && datos.ok === false && ERRORES_CONTRATO.indexOf(datos.error) !== -1) {
        const extra = { estado: estado, incierto: datos.error === "error_interno" };
        if (datos.error === "demasiadas_solicitudes") {
          // Retry-After no es legible desde el navegador sin Access-Control-Expose-Headers.
          const segundos = parseInt(cabeceras && cabeceras.get("retry-after"), 10);
          extra.reintentarEn = segundos > 0 ? segundos : red.esperaLimiteSegundos;
        }
        return fallo(datos.error, extra);
      }
      if (estado === 401 || estado === 403) return fallo("no_autorizado", { estado: estado });
      const transitorio = estado >= 500 || estado === 408;
      return fallo("error_servidor", { estado: estado, incierto: transitorio });
    }

    // Envía con reintentos (solo si es repetible y el resultado es incierto).
    // La incertidumbre se acumula: solo una respuesta correcta la despeja. Un
    // rechazo posterior (401, 410…) no prueba que un intento anterior, sin
    // respuesta, no se aplicara en el servidor.
    async function enviar(ruta, cuerpo, ajuste) {
      if (!disponible) return fallo("no_configurado", { motivo: motivo });
      const senal = ajuste.senal;
      const intentos = ajuste.repetible ? 1 + Math.max(0, red.reintentos | 0) : 1;
      let resultado = null;
      let incierto = false;
      try {
        for (let i = 0; i < intentos; i++) {
          if (i > 0) {
            const esperas = red.esperasReintentoMs;
            await esperar(esperas[Math.min(i - 1, esperas.length - 1)] || 0, senal);
          }
          if (senal && senal.aborted) return fallo("cancelada", { incierto: incierto });
          resultado = await intento(ruta, cuerpo, ajuste);
          // Una respuesta tardía de una petición abandonada nunca llega a quien llamó.
          if (senal && senal.aborted) return fallo("cancelada", { incierto: true });
          incierto = incierto || (!resultado.ok && resultado.incierto);
          if (resultado.ok || !resultado.incierto || resultado.repetir === false) break;
        }
      } catch (e) {
        return fallo("error_cliente", { incierto: true });
      }
      delete resultado.repetir;
      if (!resultado.ok && incierto) resultado.incierto = true;
      return resultado;
    }

    const PARTIDA = "/functions/v1/trivia";
    const tokenValido = esToken;
    const numeroValido = function (n) { return esEntero(n, 1, TOTAL); };
    const local = function (error) { return fallo(error, { local: true }); };
    const senalDe = function (o) { return o && o.senal ? o.senal : null; };

    return {
      disponible: disponible,
      motivo: motivo,

      iniciar: function (o) {
        return enviar(PARTIDA, { accion: "iniciar" }, {
          repetible: false, senal: senalDe(o), tiempoEsperaMs: red.tiempoEsperaMs, limpiar: limpiarInicio
        });
      },

      pregunta: function (token, numero, o) {
        if (!tokenValido(token) || !numeroValido(numero)) return Promise.resolve(local("parametro_invalido"));
        return enviar(PARTIDA, { accion: "pregunta", token: token, numero: numero }, {
          repetible: true, senal: senalDe(o), tiempoEsperaMs: red.tiempoEsperaMs,
          limpiar: function (d) {
            const pregunta = limpiarPregunta(d.pregunta, numero);
            return pregunta ? { ok: true, pregunta: pregunta } : null;
          }
        });
      },

      // Los reintentos repiten exactamente la misma pregunta y la misma elección.
      responder: function (token, numero, elegida, o) {
        if (!tokenValido(token) || !numeroValido(numero) || !esEntero(elegida, 0, OPCIONES - 1)) {
          return Promise.resolve(local("parametro_invalido"));
        }
        return enviar(PARTIDA, { accion: "responder", token: token, numero: numero, elegida: elegida }, {
          repetible: true, senal: senalDe(o), tiempoEsperaMs: red.tiempoEsperaMs,
          limpiar: function (d) { return limpiarRespuesta(d, numero, elegida); }
        });
      },

      // Se envía el apodo normalizado; los reintentos repiten el mismo nombre.
      registrar: function (token, nombre, o) {
        if (!tokenValido(token)) return Promise.resolve(local("parametro_invalido"));
        if (validarApodo(nombre)) return Promise.resolve(local("nombre_invalido"));
        const apodo = normalizarApodo(nombre);
        return enviar(PARTIDA, { accion: "registrar", token: token, nombre: apodo }, {
          repetible: true, senal: senalDe(o), tiempoEsperaMs: red.tiempoEsperaMs,
          limpiar: function (d) { return limpiarRegistro(d, apodo); }
        });
      },

      // Solo lectura. La posición de cada fila es global (antes de filtrar).
      ranking: function (parametros, o) {
        const p = parametros || {};
        const busqueda = typeof p.busqueda === "string"
          ? p.busqueda.trim().slice(0, ranking.maxBusqueda) : "";
        const entero = function (v, porDefecto, max) {
          return Number.isInteger(v) ? Math.min(Math.max(v, 1), max) : porDefecto;
        };
        const pagina = entero(p.pagina, 1, MAX_PAGINA);
        const tamano = entero(p.tamano, Math.min(ranking.tamanoPagina, MAX_TAMANO), MAX_TAMANO);
        return enviar("/rest/v1/rpc/trivia_ranking", {
          p_busqueda: busqueda || null, p_pagina: pagina, p_tamano: tamano
        }, {
          repetible: true, sinOk: true, senal: senalDe(o), tiempoEsperaMs: ranking.tiempoEsperaMs,
          limpiar: function (d) { return limpiarRanking(d, pagina, tamano); }
        });
      }
    };
  }

  global.GameCodexTriviaApi = Object.freeze({
    crear: crear,
    normalizarApodo: normalizarApodo,
    validarApodo: validarApodo,
    ERRORES_CLIENTE: Object.freeze(ERRORES_CLIENTE.slice()),
    ERRORES_CONTRATO: Object.freeze(ERRORES_CONTRATO.slice())
  });
})(typeof window !== "undefined" ? window : globalThis);
