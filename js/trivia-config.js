/* ==========================================================================
   GameCodex | trivia-config.js
   Configuración de la trivia: modos de juego, red, ranking y regla del apodo.
   Sin DOM y sin red. Solo valores PÚBLICOS: nunca una clave secreta
   (sb_secret_…) ni la de service_role.

   Orden de carga: antes que js/trivia-api.js (defer).
   API: window.GameCodexTriviaConfig (objeto congelado)
   - supabase: { configurado, url, clavePublicable, motivo }
     Si falta la URL o la clave, o no son válidas, configurado = false y el
     modo competitivo debe mostrarse deshabilitado. La práctica no depende de esto.
   - practica, competitivo, red, ranking, apodo: ver abajo.
   - comprobarSupabase(url, clave) → { configurado, url, clavePublicable, motivo }
   ========================================================================== */
(function (global) {
  "use strict";

  /* ---------- MARCADORES: rellenar con los datos del proyecto ----------
     Ambos valores son públicos por diseño (viajan al navegador).
     - URL del proyecto: https://<referencia>.supabase.co (sin barra final).
     - Clave PUBLICABLE: empieza por "sb_publishable_".
     Mientras sigan los marcadores, el modo competitivo queda deshabilitado. */
  const SUPABASE_URL = "https://ntdbgbxrofkahxajndry.supabase.co";
  const SUPABASE_CLAVE_PUBLICABLE = "sb_publishable__EGyrzw4-_IG08F5ZzAWhg_QiKGDPzL";
  /* --------------------------------------------------------------------- */

  const MARCADOR = /^PENDIENTE_/;
  const PATRON_PUBLICABLE = /^sb_publishable_[A-Za-z0-9_-]{10,}$/;
  // http solo para pruebas locales; en el sitio real siempre https.
  const HOSTS_LOCALES = ["localhost", "127.0.0.1", "[::1]"];

  // URL de la raíz del proyecto, sin ruta, credenciales, consulta ni fragmento.
  function normalizarUrl(texto) {
    if (typeof texto !== "string" || !texto.trim()) return null;
    let url;
    try {
      url = new URL(texto.trim());
    } catch (e) {
      return null;
    }
    const seguro = url.protocol === "https:" ||
      (url.protocol === "http:" && HOSTS_LOCALES.indexOf(url.hostname) !== -1);
    if (!seguro || url.username || url.password || url.search || url.hash) return null;
    if (url.pathname !== "/" && url.pathname !== "") return null;
    return url.origin;
  }

  // Motivo por el que una clave no sirve, o null si es una clave publicable.
  function motivoClave(clave) {
    if (typeof clave !== "string" || !clave.trim() || MARCADOR.test(clave)) return "sin_clave";
    // Nunca aceptar una clave secreta ni un JWT (service_role o anon heredada).
    if (/sb_secret_/i.test(clave) || /^eyJ/.test(clave.trim())) return "clave_no_publicable";
    return PATRON_PUBLICABLE.test(clave.trim()) ? null : "clave_no_publicable";
  }

  function comprobarSupabase(urlTexto, clave) {
    const fallo = function (motivo) {
      return { configurado: false, url: null, clavePublicable: null, motivo: motivo };
    };
    if (typeof urlTexto !== "string" || !urlTexto.trim() || MARCADOR.test(urlTexto)) return fallo("sin_url");
    const url = normalizarUrl(urlTexto);
    if (!url) return fallo("url_invalida");
    const motivo = motivoClave(clave);
    if (motivo) return fallo(motivo);
    return { configurado: true, url: url, clavePublicable: clave.trim(), motivo: null };
  }

  function congelar(objeto) {
    Object.keys(objeto).forEach(function (clave) {
      const valor = objeto[clave];
      if (valor && typeof valor === "object" && !(valor instanceof RegExp)) congelar(valor);
    });
    return Object.freeze(objeto);
  }

  const supabase = comprobarSupabase(SUPABASE_URL, SUPABASE_CLAVE_PUBLICABLE);
  // Con marcadores es lo esperado y no se avisa. Nunca se escribe la clave.
  if (!supabase.configurado && supabase.motivo !== "sin_url" && supabase.motivo !== "sin_clave" &&
      global.console) {
    global.console.warn("[GameCodex] Trivia competitiva deshabilitada: configuración no válida (" +
      supabase.motivo + ").");
  }

  global.GameCodexTriviaConfig = congelar({
    supabase: supabase,

    // Partida local con el banco público (js/trivia-preguntas.js). Sin red.
    practica: {
      cantidades: [10, 20, 30],
      predeterminada: 10,
      distribuciones: {
        10: { facil: 3, media: 4, dificil: 3 },
        20: { facil: 6, media: 8, dificil: 6 },
        30: { facil: 9, media: 12, dificil: 9 }
      }
    },

    // Modalidad única. Las preguntas las elige el servidor; esto es informativo.
    competitivo: {
      total: 20,
      distribucion: { facil: 6, media: 8, dificil: 6 },
      opcionesPorPregunta: 4
    },

    red: {
      tiempoEsperaMs: 15000,          // Por intento (incluye un posible arranque en frío).
      reintentos: 2,                  // Solo en acciones repetibles; "iniciar" nunca.
      esperasReintentoMs: [700, 2000],
      esperaLimiteSegundos: 600       // Ventana del límite de "iniciar" (429).
    },

    ranking: {
      top: 10,
      tamanoPagina: 20,
      esperaBusquedaMs: 300,
      maxBusqueda: 30,
      tiempoEsperaMs: 10000
    },

    // Misma regla que trivia_registrar; el servidor tiene la última palabra.
    apodo: {
      minimo: 3,
      maximo: 12,
      patron: /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ_ -]+$/
    },

    comprobarSupabase: comprobarSupabase
  });
})(typeof window !== "undefined" ? window : globalThis);
