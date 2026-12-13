/* ==========================================================================
   GameCodex | trivia-competitivo.js
   Proveedor del modo competitivo: el mismo contrato que el de práctica
   (js/trivia-practica.js), pero las preguntas, la corrección, los aciertos y
   el tiempo los decide el servidor a través de js/trivia-api.js. Sin DOM.

   Orden de carga (defer): trivia-config.js → trivia-api.js → trivia-competitivo.js → trivia.js.
   API: window.GameCodexTriviaCompetitivo = { crearProveedor(api), clasificar(resultado) }

   Proveedor (una partida por instancia):
     modo: "competitivo", oficial: true, total: 20
     iniciar()                  → { ok, total, pregunta }        (nunca se repite solo)
     pregunta(numero)           → { ok, pregunta }                (sin precarga)
     responder(numero, elegida) → { ok, numero, id, elegida, correcta, acierto, explicacion,
                                    respondidas, terminada [, aciertos, tiempoMs] }
     registrar(apodo)           → { ok, nombre, aciertos, tiempoMs (de la partida), posicion (o null),
                                    resultado ("nuevo" | "mejorado" | "mantenido" | null),
                                    mejor ({ nombre, aciertos, tiempoMs } del récord, o null) }
     abandonar()                → cancela lo pendiente; las respuestas tardías llegan como "cancelada".
     eleccionPendiente(numero)  → posición enviada sin resultado seguro, o null.
     apodoPendiente()           → apodo enviado sin resultado seguro, o null.
   Los fallos son los de trivia-api.js más "tipo" (ver clasificar) y, si hay
   una elección o un apodo bloqueados, los errores locales "eleccion_bloqueada"
   y "apodo_bloqueado". El token solo vive en memoria.
   ========================================================================== */
(function (global) {
  "use strict";

  const CADUCADA = ["sesion_expirada", "sesion_no_encontrada"];
  const NO_DISPONIBLE = ["banco_insuficiente", "no_autorizado", "no_configurado", "error_servidor"];
  const APODO = ["nombre_invalido", "nombre_no_permitido", "resultado_rechazado"];

  // Tipo de fallo para la interfaz:
  // reintentar | caducada | limite | no_disponible | apodo | ya_registrada |
  // bloqueada | cancelada | irrecuperable.
  function clasificar(r) {
    if (!r || r.ok) return null;
    if (r.error === "cancelada") return "cancelada";
    if (r.error === "eleccion_bloqueada" || r.error === "apodo_bloqueado") return "bloqueada";
    if (CADUCADA.indexOf(r.error) !== -1) return "caducada";
    if (r.error === "demasiadas_solicitudes") return "limite";
    // Un rechazo del apodo tras un intento incierto no prueba que no se registrara.
    if (APODO.indexOf(r.error) !== -1) return r.incierto ? "reintentar" : "apodo";
    if (r.error === "ya_registrada") return "ya_registrada";
    if (r.red || r.incierto) return "reintentar";
    if (NO_DISPONIBLE.indexOf(r.error) !== -1) return "no_disponible";
    return "irrecuperable";
  }

  function conTipo(r) {
    return Object.assign({}, r, { tipo: clasificar(r) });
  }

  function crearProveedor(api) {
    const controlador = new AbortController();
    const opciones = { senal: controlador.signal };
    let token = null;
    let iniciada = false;
    // Elección enviada sin resultado seguro: hasta que el servidor conteste
    // bien, solo se puede reenviar la MISMA (lo exige el contrato).
    let pendiente = null;    // { numero, elegida }
    let apodoEnviado = null; // Apodo con registro incierto.
    let registro = null;     // Registro confirmado.

    const sinPartida = function () {
      return Promise.resolve({ ok: false, error: "sesion_no_encontrada", tipo: "caducada" });
    };

    return Object.freeze({
      modo: "competitivo",
      oficial: true,
      total: 20,

      iniciar: function () {
        if (iniciada) return Promise.resolve({ ok: false, error: "ya_iniciada", tipo: "irrecuperable" });
        iniciada = true;
        return api.iniciar(opciones).then(function (r) {
          if (!r.ok) return conTipo(r);
          token = r.token;
          return { ok: true, total: r.total, pregunta: r.pregunta };
        });
      },

      pregunta: function (numero) {
        if (!token) return sinPartida();
        return api.pregunta(token, numero, opciones).then(function (r) {
          return r.ok ? { ok: true, pregunta: r.pregunta } : conTipo(r);
        });
      },

      responder: function (numero, elegida) {
        if (!token) return sinPartida();
        if (pendiente && pendiente.numero === numero && pendiente.elegida !== elegida) {
          return Promise.resolve({ ok: false, error: "eleccion_bloqueada", tipo: "bloqueada", elegida: pendiente.elegida });
        }
        pendiente = { numero: numero, elegida: elegida };
        return api.responder(token, numero, elegida, opciones).then(function (r) {
          if (!r.ok) return conTipo(r);
          pendiente = null;
          const datos = {
            ok: true, numero: r.numero, id: r.id, elegida: r.elegida, correcta: r.correcta, acierto: r.acierto,
            explicacion: r.explicacion, respondidas: r.respondidas, terminada: r.terminada
          };
          if (r.terminada) {
            datos.aciertos = r.aciertos;
            datos.tiempoMs = r.tiempo_ms;
          }
          return datos;
        });
      },

      registrar: function (apodo) {
        if (!token) return sinPartida();
        const nombre = global.GameCodexTriviaApi ? global.GameCodexTriviaApi.normalizarApodo(apodo) : apodo;
        if (registro) {
          return Promise.resolve(registro.nombre === nombre ? registro
            : { ok: false, error: "ya_registrada", tipo: "ya_registrada" });
        }
        if (apodoEnviado && apodoEnviado !== nombre) {
          return Promise.resolve({ ok: false, error: "apodo_bloqueado", tipo: "bloqueada", nombre: apodoEnviado });
        }
        return api.registrar(token, nombre, opciones).then(function (r) {
          if (r.ok) {
            apodoEnviado = null;
            registro = {
              ok: true, nombre: r.nombre, aciertos: r.aciertos, tiempoMs: r.tiempo_ms, posicion: r.posicion,
              resultado: r.resultado,
              mejor: r.mejor ? { nombre: r.mejor.nombre, aciertos: r.mejor.aciertos, tiempoMs: r.mejor.tiempo_ms } : null
            };
            return registro;
          }
          // La incertidumbre (de este intento o de uno anterior) solo la despeja
          // un éxito: mientras exista, el apodo sigue bloqueado. Un rechazo del
          // apodo solo libera el campo si no había nada incierto.
          if (r.incierto || apodoEnviado) {
            apodoEnviado = nombre;
            return conTipo(Object.assign({}, r, { incierto: true }));
          }
          return conTipo(r);
        });
      },

      abandonar: function () { controlador.abort(); },
      eleccionPendiente: function (numero) {
        return pendiente && pendiente.numero === numero ? pendiente.elegida : null;
      },
      apodoPendiente: function () { return apodoEnviado; }
    });
  }

  global.GameCodexTriviaCompetitivo = Object.freeze({ crearProveedor: crearProveedor, clasificar: clasificar });
})(typeof window !== "undefined" ? window : globalThis);
