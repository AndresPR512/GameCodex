/* ==========================================================================
   GameCodex | trivia-cronometro.js
   Cronómetro de la trivia: mide el tiempo de respuesta de la partida.
   Sin DOM: el tiempo sale de marcas de performance.now() (monotónico) y solo
   se suman los tramos en que está activo. Nunca se suma 1 por cada "tic",
   así no se desvía aunque el navegador frene los intervalos (pestaña oculta).

   Orden de carga: antes que js/trivia-resultados.js y js/trivia.js (defer).
   API: window.GameCodexTriviaCronometro = { crear, formatear, formatearDecimas }
   - crear([reloj]) → { reanudar, pausar, reiniciar, activo, tiempo }
     "reloj" es opcional (función que devuelve ms); sirve para las pruebas.
   - formatear(ms) → "MM:SS" o "H:MM:SS" desde una hora.
   - formatearDecimas(ms) → "MM:SS.d" (tiempo oficial y clasificación).

   Nota: es un valor calculado en el navegador; para un ranking competitivo
   debe validarse en el servidor.
   ========================================================================== */
(function (global) {
  "use strict";

  function relojDelSistema() {
    const perf = global.performance;
    return perf && typeof perf.now === "function" ? perf.now() : Date.now();
  }

  function crear(reloj) {
    const ahora = typeof reloj === "function" ? reloj : relojDelSistema;
    let acumulado = 0;  // ms de los tramos ya cerrados
    let desde = null;   // marca del tramo en curso (null = pausado)

    // Tramo en curso; nunca negativo aunque el reloj retroceda.
    function tramo() {
      return desde === null ? 0 : Math.max(0, ahora() - desde);
    }

    return {
      // Sin efecto si ya está activo: nunca hay dos tramos a la vez.
      reanudar: function () { if (desde === null) desde = ahora(); },
      pausar: function () {
        if (desde === null) return;
        acumulado += tramo();
        desde = null;
      },
      reiniciar: function () { acumulado = 0; desde = null; },
      activo: function () { return desde !== null; },
      // Milisegundos totales (con decimales si el navegador los da).
      tiempo: function () { return acumulado + tramo(); }
    };
  }

  function dosCifras(n) { return n < 10 ? "0" + n : String(n); }

  // Trunca a segundos (como un reloj): 1999 ms → "00:01".
  function formatear(ms) {
    const total = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) : 0;
    const horas = Math.floor(total / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const segundos = total % 60;
    return (horas ? horas + ":" : "") + dosCifras(minutos) + ":" + dosCifras(segundos);
  }

  // Con décimas (tiempo oficial y ranking). Trunca: 1999 ms → "00:01.9".
  function formatearDecimas(ms) {
    const decimas = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 100) : 0;
    return formatear(Math.floor(decimas / 10) * 1000) + "." + (decimas % 10);
  }

  global.GameCodexTriviaCronometro = { crear: crear, formatear: formatear, formatearDecimas: formatearDecimas };
})(typeof window !== "undefined" ? window : globalThis);
