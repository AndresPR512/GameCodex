// Pruebas de js/trivia-api.js (npm run test:front).
// 1) Unitarias, con un fetch simulado: cabeceras, validación, errores,
//    reintentos, tiempos de espera y cancelación.
// 2) Integración local: la Edge Function REAL y el SQL REAL en PGlite, con
//    preguntas ficticias. No se conecta con Supabase.
import { test, describe, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  cargarScripts, plano, bloquearRedReal, vaciarIntentosDeRed, SIN_CONFIGURAR, FICTICIA,
} from "./apoyo/navegador.mjs";
import { crearSupabaseLocal, URL_PRUEBAS, PUBLICABLE } from "./apoyo/supabase-local.mjs";

// Ninguna prueba sale a Internet, aunque trivia-config.js tenga el proyecto real.
bloquearRedReal();
after(() => assert.deepEqual(vaciarIntentosDeRed(), [], "ninguna prueba intentó usar la red real"));

const TOKEN = "ab".repeat(32);
const SIN_ESPERA = async () => {};

// Carga config + API como en trivia.html. El archivo de configuración se carga
// SIN_CONFIGURAR (sea cual sea su contenido) y el cliente recibe la URL y la
// clave ficticias como opciones de crear().
function crearApi(opciones = {}, { conConfig = true } = {}) {
  const rutas = conConfig ? ["js/trivia-config.js", "js/trivia-api.js"] : ["js/trivia-api.js"];
  const ventana = cargarScripts(rutas, { supabase: SIN_CONFIGURAR });
  const cliente = ventana.GameCodexTriviaApi.crear({
    url: URL_PRUEBAS, clavePublicable: PUBLICABLE, esperar: SIN_ESPERA, ...opciones,
  });
  return { api: cliente, modulo: ventana.GameCodexTriviaApi };
}

// fetch simulado: cada llamada consume la siguiente respuesta de la lista.
// Una respuesta puede ser un Response, una función (init) => Response o un Error.
function fetchFalso(respuestas) {
  const llamadas = [];
  const fn = async (url, init) => {
    llamadas.push({ url, init, cuerpo: JSON.parse(init.body) });
    const r = respuestas[Math.min(llamadas.length - 1, respuestas.length - 1)];
    if (r instanceof Error) throw r;
    return typeof r === "function" ? r(init) : r.clone();
  };
  fn.llamadas = llamadas;
  return fn;
}

const json = (cuerpo, estado = 200, cabeceras = {}) => Response.json(cuerpo, { status: estado, headers: cabeceras });
const error = (codigo, estado) => json({ ok: false, error: codigo }, estado);
const preguntaValida = (numero = 1) => ({
  numero, categoria: "Historia", dificultad: "media", pregunta: "¿Año de «Ñu»?", opciones: ["á", "é", "í", "ó"],
});
const respuestaValida = (extra = {}) => ({
  ok: true, numero: 3, id: "CP-007", elegida: 2, correcta: 1, acierto: false,
  explicacion: "Explicación", respondidas: 3, terminada: false, ...extra,
});
// fetch que nunca contesta hasta que se cancela (como una red colgada).
const fetchColgado = () => {
  const fn = (url, init) => new Promise((_, rechazar) => {
    fn.llamadas++;
    init.signal.addEventListener("abort", () => rechazar(new DOMException("abortada", "AbortError")));
  });
  fn.llamadas = 0;
  return fn;
};

/* ---------- 1. Unitarias ---------- */

describe("API: configuración y forma de las peticiones", () => {
  test("sin configuración válida no hay red: no_configurado", async () => {
    const f = fetchFalso([json({})]);
    for (const opciones of [{ url: "PENDIENTE_SUPABASE_URL" }, { clavePublicable: "sb_secret_0123456789abcdef" }]) {
      const { api } = crearApi({ fetch: f, ...opciones });
      assert.equal(api.disponible, false);
      const r = plano(await api.iniciar());
      assert.equal(r.ok, false);
      assert.equal(r.error, "no_configurado");
      assert.equal((await api.ranking()).error, "no_configurado");
    }
    // Sin opciones url/clave: usa la del archivo, aquí fijada a los marcadores.
    const ventana = cargarScripts(["js/trivia-config.js", "js/trivia-api.js"], { supabase: SIN_CONFIGURAR });
    const porDefecto = ventana.GameCodexTriviaApi.crear({ fetch: f });
    assert.deepEqual([porDefecto.disponible, porDefecto.motivo], [false, "sin_url"]);
    // Sin js/trivia-config.js cargado.
    assert.equal(crearApi({ fetch: f }, { conConfig: false }).api.motivo, "sin_configuracion");
    assert.equal(f.llamadas.length, 0);
  });

  test("con una configuración válida en el archivo, el cliente la usa y la red de pruebas lo bloquea", async () => {
    const ventana = cargarScripts(["js/trivia-config.js", "js/trivia-api.js"], { supabase: FICTICIA });
    const api = ventana.GameCodexTriviaApi.crear({ esperar: SIN_ESPERA }); // Sin fetch propio.
    assert.equal(api.disponible, true);
    const r = plano(await api.iniciar());
    assert.deepEqual([r.error, r.red], ["sin_conexion", true]);
    assert.deepEqual(vaciarIntentosDeRed(), [{ origen: "navegador", url: `${FICTICIA.url}/functions/v1/trivia` }]);
  });

  test("solo envía la clave publicable, JSON y sin cookies; el cuerpo es el del contrato", async () => {
    const f = fetchFalso([
      json({ ok: true, token: TOKEN, total: 20, pregunta: preguntaValida(1) }),
      json({ ok: true, pregunta: preguntaValida(2) }),
      json(respuestaValida()),
      json({ ok: true, nombre: "Ana", aciertos: 1, tiempo_ms: 1, posicion: 1 }),
      json({ total: 0, pagina: 1, tamano: 20, filas: [] }),
    ]);
    const { api } = crearApi({ fetch: f, url: URL_PRUEBAS + "/" });
    assert.equal(api.disponible, true);
    await api.iniciar();
    await api.pregunta(TOKEN, 2);
    await api.responder(TOKEN, 3, 2);
    await api.registrar(TOKEN, "  Ana  ");
    await api.ranking();
    const [a, b, c, d, e] = f.llamadas;
    for (const { url, init } of f.llamadas) {
      assert.equal(init.method, "POST");
      assert.deepEqual(plano(init.headers), { apikey: PUBLICABLE, "Content-Type": "application/json" });
      assert.equal(init.credentials, "omit");
      assert.equal(init.cache, "no-store");
      assert.ok(init.signal, "siempre con señal para el tiempo de espera");
      assert.ok(url.startsWith(URL_PRUEBAS + "/") && !url.includes("//", 8));
    }
    assert.equal(a.url, `${URL_PRUEBAS}/functions/v1/trivia`);
    assert.deepEqual(a.cuerpo, { accion: "iniciar" });
    assert.deepEqual(b.cuerpo, { accion: "pregunta", token: TOKEN, numero: 2 });
    assert.deepEqual(c.cuerpo, { accion: "responder", token: TOKEN, numero: 3, elegida: 2 });
    assert.deepEqual(d.cuerpo, { accion: "registrar", token: TOKEN, nombre: "Ana" });
    assert.equal(e.url, `${URL_PRUEBAS}/rest/v1/rpc/trivia_ranking`);
    assert.deepEqual(e.cuerpo, { p_busqueda: null, p_pagina: 1, p_tamano: 20 });
  });

  test("valida localmente y no envía datos incorrectos", async () => {
    const f = fetchFalso([json({})]);
    const { api } = crearApi({ fetch: f });
    const casos = [
      api.pregunta("corto", 2), api.pregunta(TOKEN.toUpperCase(), 2), api.pregunta(TOKEN, 0),
      api.pregunta(TOKEN, 1.5), api.pregunta(TOKEN, "2"), api.pregunta(TOKEN, 21),
      api.responder(TOKEN, 1, 4), api.responder(TOKEN, 1, -1), api.responder(TOKEN, 1, "0"),
      api.responder(TOKEN, 0, 1), api.responder(TOKEN, 21, 1), api.registrar("x", "Ana"),
      api.registrar(["ab".repeat(32)], "Ana"),
    ];
    for (const r of await Promise.all(casos)) {
      assert.deepEqual([r.error, r.local], ["parametro_invalido", true]);
    }
    for (const nombre of ["ab", "  a  ", "abcdefghijklm", "<script>", "a.b.c", "emoji😀", "", null, 42]) {
      const r = await api.registrar(TOKEN, nombre);
      assert.deepEqual([r.error, r.local], ["nombre_invalido", true], String(nombre));
    }
    assert.equal(f.llamadas.length, 0);
  });

  test("normaliza y valida el apodo como el servidor", () => {
    const { modulo } = crearApi();
    assert.equal(modulo.normalizarApodo("  Ñandú   Ágil \n"), "Ñandú Ágil");
    for (const v of ["Ana", "Ñandú_Ágil", "  pingüino  ", "x-y z_1", "abcdefghijkl"]) {
      assert.equal(modulo.validarApodo(v), null, v);
    }
    for (const v of ["ab", "abcdefghijklm", "a/b", "ä€x"]) assert.equal(modulo.validarApodo(v), "nombre_invalido", v);
  });

  test("ranking: ajusta la búsqueda (recorte, 30 caracteres) y los límites de página y tamaño", async () => {
    const f = fetchFalso([json({ total: 0, pagina: 1, tamano: 10, filas: [] })]);
    const { api } = crearApi({ fetch: f });
    await api.ranking({ busqueda: "  Ñandú  ", pagina: 3, tamano: 10 });
    await api.ranking({ busqueda: "x".repeat(40), pagina: 0, tamano: 500 });
    await api.ranking({ busqueda: "   ", pagina: 2e6, tamano: -3 });
    await api.ranking({ busqueda: 5, pagina: "2", tamano: 1.5 });
    assert.deepEqual(f.llamadas.map((l) => l.cuerpo), [
      { p_busqueda: "Ñandú", p_pagina: 3, p_tamano: 10 },
      { p_busqueda: "x".repeat(30), p_pagina: 1, p_tamano: 50 },
      { p_busqueda: null, p_pagina: 100000, p_tamano: 1 },
      { p_busqueda: null, p_pagina: 1, p_tamano: 20 },
    ]);
  });
});

describe("API: respuestas y errores", () => {
  test("devuelve solo los campos del contrato", async () => {
    const f = fetchFalso([
      json({ ok: true, token: TOKEN, total: 20, pregunta: { ...preguntaValida(1), correcta: 0, explicacion: "x" }, extra: 1 }),
      json(respuestaValida({ respondidas: 20, terminada: true, aciertos: 2, tiempo_ms: 1234, secreto: "no" })),
      json({ total: 1, pagina: 1, tamano: 10, filas: [{ posicion: 1, nombre: "Ana", aciertos: 20, tiempo_ms: 5, creado_en: "2026-12-13T10:00:00Z", id: 9 }], extra: 1 }),
    ]);
    const { api } = crearApi({ fetch: f });
    const inicio = plano(await api.iniciar());
    assert.deepEqual(inicio, { ok: true, token: TOKEN, total: 20, pregunta: preguntaValida(1) });
    const final = plano(await api.responder(TOKEN, 3, 2));
    assert.deepEqual(final, respuestaValida({ respondidas: 20, terminada: true, aciertos: 2, tiempo_ms: 1234 }));
    const ranking = plano(await api.ranking({ tamano: 10 }));
    assert.deepEqual(ranking.filas, [{ posicion: 1, nombre: "Ana", aciertos: 20, tiempo_ms: 5, creado_en: "2026-12-13T10:00:00Z" }]);
    assert.equal("extra" in ranking, false);
  });

  test("respuestas 2xx que no cumplen el contrato → respuesta_invalida, sin reintentar", async () => {
    const inicio = (extra) => ({ ok: true, token: TOKEN, total: 20, pregunta: preguntaValida(1), ...extra });
    const final = (extra) => respuestaValida({ respondidas: 20, terminada: true, aciertos: 5, tiempo_ms: 9000, ...extra });
    const registro = (extra) => ({ ok: true, nombre: "Ana", aciertos: 5, tiempo_ms: 9000, posicion: 3, ...extra });
    const fila = (extra) => ({ posicion: 1, nombre: "Ana", aciertos: 5, tiempo_ms: 9000, creado_en: "2026-12-13T10:00:00+00:00", ...extra });
    const ranking = (filas, extra) => ({ total: filas.length, pagina: 1, tamano: 20, filas, ...extra });
    const malas = [
      // Token: cadena de exactamente 64 caracteres hexadecimales en minúscula.
      ["iniciar", [], inicio({ token: "corto" })],
      ["iniciar", [], inicio({ token: TOKEN.slice(1) })],
      ["iniciar", [], inicio({ token: TOKEN.toUpperCase() })],
      ["iniciar", [], inicio({ token: [TOKEN] })],
      ["iniciar", [], inicio({ token: null })],
      // Total: exactamente 20 (número).
      ["iniciar", [], inicio({ total: 10 })],
      ["iniciar", [], inicio({ total: "20" })],
      ["iniciar", [], inicio({ total: 21 })],
      // Pregunta: numero 1–20 y el pedido; 4 opciones de texto; dificultad conocida.
      ["iniciar", [], inicio({ pregunta: preguntaValida(2) })],
      ["iniciar", [], inicio({ pregunta: { ...preguntaValida(1), opciones: ["a", "b", "c"] } })],
      ["iniciar", [], inicio({ pregunta: { ...preguntaValida(1), opciones: ["a", "b", "c", null] } })],
      ["iniciar", [], inicio({ pregunta: { ...preguntaValida(1), dificultad: "extrema" } })],
      ["iniciar", [], inicio({ pregunta: { ...preguntaValida(1), pregunta: "   " } })],
      ["pregunta", [TOKEN, 2], { ok: true, pregunta: preguntaValida(3) }],
      ["pregunta", [TOKEN, 20], { ok: true, pregunta: { ...preguntaValida(20), numero: "20" } }],
      ["pregunta", [TOKEN, 2], { ok: false }],
      // Responder: eco de numero/elegida, id del banco y progreso coherente.
      ["responder", [TOKEN, 3, 2], respuestaValida({ elegida: 1 })],
      ["responder", [TOKEN, 3, 2], respuestaValida({ numero: 4 })],
      ["responder", [TOKEN, 3, 2], respuestaValida({ correcta: 4 })],
      ["responder", [TOKEN, 3, 2], respuestaValida({ id: "cp-007" })],
      ["responder", [TOKEN, 3, 2], respuestaValida({ id: "" })],
      ["responder", [TOKEN, 3, 2], respuestaValida({ respondidas: 2 })],
      ["responder", [TOKEN, 3, 2], respuestaValida({ respondidas: 21 })],
      ["responder", [TOKEN, 3, 2], respuestaValida({ terminada: true })],
      ["responder", [TOKEN, 3, 2], respuestaValida({ respondidas: 20, terminada: false })],
      ["responder", [TOKEN, 3, 2], respuestaValida({ aciertos: 3 })],
      ["responder", [TOKEN, 3, 2], respuestaValida({ tiempo_ms: 100 })],
      ["responder", [TOKEN, 3, 2], final({ respondidas: 19 })],
      ["responder", [TOKEN, 3, 2], final({ aciertos: 21 })],
      ["responder", [TOKEN, 3, 2], final({ aciertos: undefined })],
      ["responder", [TOKEN, 3, 2], final({ tiempo_ms: 0 })],
      ["responder", [TOKEN, 3, 2], final({ tiempo_ms: 1.5 })],
      ["responder", [TOKEN, 3, 2], final({ tiempo_ms: "9000" })],
      // Registrar: el nombre enviado, aciertos 0–20, tiempo entero positivo.
      ["registrar", [TOKEN, "Ana"], registro({ nombre: "Otra" })],
      ["registrar", [TOKEN, "Ana"], registro({ aciertos: 21 })],
      ["registrar", [TOKEN, "Ana"], registro({ tiempo_ms: 0 })],
      ["registrar", [TOKEN, "Ana"], registro({ tiempo_ms: -5 })],
      ["registrar", [TOKEN, "Ana"], registro({ posicion: 0 })],
      ["registrar", [TOKEN, "Ana"], registro({ posicion: "3" })],
      // Récord por apodo: resultado conocido y mejor con aciertos 0–20 y tiempo válido.
      ["registrar", [TOKEN, "Ana"], registro({ resultado: "otro" })],
      ["registrar", [TOKEN, "Ana"], registro({ resultado: "mantenido", mejor: "Ana" })],
      ["registrar", [TOKEN, "Ana"], registro({ resultado: "mantenido", mejor: { nombre: "Ana", aciertos: 21, tiempo_ms: 1 } })],
      ["registrar", [TOKEN, "Ana"], registro({ resultado: "mantenido", mejor: { nombre: "Ana", aciertos: 5, tiempo_ms: 0 } })],
      // Ranking: página y tamaño pedidos, filas que cuadran con total, orden de posiciones.
      ["ranking", [], ranking([fila({ nombre: null })])],
      ["ranking", [], ranking([fila()], { pagina: 2 })],
      ["ranking", [], ranking([fila()], { tamano: 10 })],
      ["ranking", [], ranking([fila()], { total: 5 })],
      ["ranking", [], ranking([fila(), fila({ posicion: 2 })], { total: 1 })],
      ["ranking", [], ranking([fila({ posicion: 3 }), fila({ posicion: 2 })])],
      ["ranking", [], ranking([fila({ posicion: 1 }), fila({ posicion: 1 })])],
      ["ranking", [], ranking([fila({ posicion: 0 })])],
      ["ranking", [], ranking([fila({ aciertos: 21 })])],
      ["ranking", [], ranking([fila({ tiempo_ms: 0 })])],
      ["ranking", [], ranking([fila({ creado_en: "ayer" })])],
      ["ranking", [], "<html>error</html>"],
    ];
    for (const [accion, args, cuerpo] of malas) {
      const f = fetchFalso([typeof cuerpo === "string" ? new Response(cuerpo) : json(cuerpo)]);
      const { api } = crearApi({ fetch: f });
      const r = plano(await api[accion](...args));
      assert.equal(r.error, "respuesta_invalida", `${accion} ${JSON.stringify(cuerpo)}`);
      assert.equal(r.incierto, true);
      assert.equal(f.llamadas.length, 1, "no se repite");
    }
  });

  test("acepta las respuestas legítimas del SQL, incluidos los reintentos idempotentes", async () => {
    const buenas = [
      // Reintento de una pregunta anterior con la partida ya terminada:
      // correccion() devuelve el estado actual (respondidas 20, terminada).
      ["responder", [TOKEN, 5, 1], respuestaValida({ numero: 5, elegida: 1, respondidas: 20, terminada: true, aciertos: 0, tiempo_ms: 1 })],
      // Reintento de la 3 cuando ya se respondió la 4: respondidas > numero.
      ["responder", [TOKEN, 3, 2], respuestaValida({ respondidas: 4 })],
      // "acierto" es el valor guardado; "correcta" se recalcula con el banco.
      ["responder", [TOKEN, 3, 2], respuestaValida({ correcta: 2, acierto: false })],
      ["responder", [TOKEN, 20, 0], respuestaValida({ numero: 20, elegida: 0, correcta: 0, acierto: true, explicacion: "", id: "ABCD-12345", respondidas: 20, terminada: true, aciertos: 20, tiempo_ms: 7200000 })],
      // Reintento de registrar tras moderar la fila pública: posicion null.
      ["registrar", [TOKEN, " Ana "], { ok: true, nombre: "Ana", aciertos: 0, tiempo_ms: 1, posicion: null }],
      // Récord mantenido: mejor es la fila del apodo (puede tener otras mayúsculas).
      ["registrar", [TOKEN, "ana"], { ok: true, nombre: "ana", aciertos: 3, tiempo_ms: 9, posicion: 2, resultado: "mantenido",
        mejor: { nombre: "Ana", aciertos: 8, tiempo_ms: 5 } }],
      // Opciones vacías y textos con espacios internos son válidos en el esquema.
      ["pregunta", [TOKEN, 20], { ok: true, pregunta: { ...preguntaValida(20), opciones: ["", "b", "c", "d"], categoria: " Cine " } }],
      // Con búsqueda, las posiciones son globales (no consecutivas).
      ["ranking", [{ busqueda: "an", pagina: 2, tamano: 2 }], { total: 3, pagina: 2, tamano: 2, filas: [
        { posicion: 40, nombre: "Ana_más_de_12", aciertos: 0, tiempo_ms: 1, creado_en: "2026-12-13T10:00:00.123456+00:00" }] }],
      ["ranking", [{ pagina: 9 }], { total: 3, pagina: 9, tamano: 20, filas: [] }],
    ];
    for (const [accion, args, cuerpo] of buenas) {
      const r = plano(await crearApi({ fetch: fetchFalso([json(cuerpo)]) }).api[accion](...args));
      assert.equal(r.ok, true, `${accion} ${JSON.stringify(cuerpo)} → ${r.error}`);
    }
  });

  test("errores del contrato: definitivos, con su estado HTTP y sin reintento", async () => {
    const casos = [
      ["pregunta", [TOKEN, 2], "fuera_de_orden", 409], ["pregunta", [TOKEN, 2], "sesion_no_encontrada", 404],
      ["pregunta", [TOKEN, 2], "sesion_expirada", 410], ["responder", [TOKEN, 1, 0], "ya_respondida", 409],
      ["responder", [TOKEN, 2, 0], "no_entregada", 409], ["registrar", [TOKEN, "Ana"], "nombre_no_permitido", 422],
      ["registrar", [TOKEN, "Ana"], "ya_registrada", 409], ["registrar", [TOKEN, "Ana"], "partida_incompleta", 409],
      ["iniciar", [], "banco_insuficiente", 503],
    ];
    for (const [accion, args, codigo, estado] of casos) {
      const f = fetchFalso([error(codigo, estado)]);
      const r = plano(await crearApi({ fetch: f }).api[accion](...args));
      assert.deepEqual(r, { ok: false, error: codigo, estado, red: false, incierto: false });
      assert.equal(f.llamadas.length, 1);
    }
  });

  test("429: reintentarEn sale de Retry-After o, si no es legible (CORS), de la configuración", async () => {
    const conCabecera = fetchFalso([json({ ok: false, error: "demasiadas_solicitudes" }, 429, { "Retry-After": "120" })]);
    assert.equal((await crearApi({ fetch: conCabecera }).api.iniciar()).reintentarEn, 120);
    const sinCabecera = fetchFalso([error("demasiadas_solicitudes", 429)]);
    const r = plano(await crearApi({ fetch: sinCabecera }).api.iniciar());
    assert.deepEqual([r.error, r.estado, r.reintentarEn, r.incierto], ["demasiadas_solicitudes", 429, 600, false]);
  });

  test("401 de la plataforma ({code, message}) → no_autorizado; otros fuera de contrato → error_servidor", async () => {
    const f = fetchFalso([json({ code: "UNAUTHORIZED", message: "Invalid key" }, 401)]);
    const r = plano(await crearApi({ fetch: f }).api.iniciar());
    assert.deepEqual([r.error, r.estado, r.incierto], ["no_autorizado", 401, false]);
    const noExiste = fetchFalso([json({ message: "Function not found" }, 404)]);
    const r2 = plano(await crearApi({ fetch: noExiste }).api.pregunta(TOKEN, 2));
    assert.deepEqual([r2.error, r2.estado, r2.incierto], ["error_servidor", 404, false]);
    assert.equal(noExiste.llamadas.length, 1);
  });

  test("nunca rechaza la promesa, aunque fetch lance de forma síncrona", async () => {
    const f = () => { throw new TypeError("Failed to fetch"); };
    const r = plano(await crearApi({ fetch: f }).api.pregunta(TOKEN, 2));
    assert.deepEqual([r.ok, r.error, r.red], [false, "sin_conexion", true]);
  });
});

describe("API: reintentos, tiempo de espera y cancelación", () => {
  const caida = () => new TypeError("Failed to fetch");

  test("iniciar NUNCA se reintenta (sin red, tiempo agotado, 500 o 502)", async () => {
    for (const respuesta of [caida(), error("error_interno", 500), new Response("Bad gateway", { status: 502 })]) {
      const f = fetchFalso([respuesta, json({ ok: true, token: TOKEN, total: 20, pregunta: preguntaValida(1) })]);
      const r = plano(await crearApi({ fetch: f }).api.iniciar());
      assert.equal(r.ok, false);
      assert.equal(r.incierto, true);
      assert.equal(f.llamadas.length, 1);
    }
    const colgado = fetchColgado();
    const r = plano(await crearApi({ fetch: colgado, red: { tiempoEsperaMs: 20 } }).api.iniciar());
    assert.deepEqual([r.error, r.red, r.incierto, colgado.llamadas], ["tiempo_agotado", true, true, 1]);
  });

  test("responder se reintenta con exactamente la misma pregunta y elección", async () => {
    const esperas = [];
    const f = fetchFalso([caida(), new Response("Gateway timeout", { status: 504 }), json(respuestaValida())]);
    const { api } = crearApi({ fetch: f, esperar: async (ms) => { esperas.push(ms); } });
    const r = plano(await api.responder(TOKEN, 3, 2));
    assert.equal(r.ok, true);
    assert.equal(f.llamadas.length, 3);
    assert.deepEqual(new Set(f.llamadas.map((l) => l.init.body)).size, 1, "mismo cuerpo en cada intento");
    assert.deepEqual(esperas, [700, 2000]);
  });

  test("agotados los reintentos devuelve el último fallo, incierto", async () => {
    const f = fetchFalso([caida()]);
    const r = plano(await crearApi({ fetch: f }).api.responder(TOKEN, 3, 2));
    assert.deepEqual([r.error, r.red, r.incierto], ["sin_conexion", true, true]);
    assert.equal(f.llamadas.length, 3);
  });

  test("registrar solo se reintenta si el resultado es incierto, y con el mismo nombre", async () => {
    const f = fetchFalso([error("error_interno", 500), json({ ok: true, nombre: "Ana Pérez", aciertos: 9, tiempo_ms: 1000, posicion: 2 })]);
    const r = plano(await crearApi({ fetch: f }).api.registrar(TOKEN, " Ana   Pérez "));
    assert.equal(r.posicion, 2);
    assert.deepEqual(f.llamadas.map((l) => l.cuerpo.nombre), ["Ana Pérez", "Ana Pérez"]);
    const definitivo = fetchFalso([error("nombre_no_permitido", 422)]);
    await crearApi({ fetch: definitivo }).api.registrar(TOKEN, "Ana");
    assert.equal(definitivo.llamadas.length, 1);
  });

  test("responder: un rechazo posterior no borra la incertidumbre de un intento anterior", async () => {
    const casos = [
      [caida(), json({ code: "UNAUTHORIZED", message: "x" }, 401), "no_autorizado"],
      [caida(), error("sesion_expirada", 410), "sesion_expirada"],
      [error("error_interno", 500), error("ya_respondida", 409), "ya_respondida"],
      [caida(), json({ message: "no" }, 404), "error_servidor"],
    ];
    for (const [primero, segundo, codigo] of casos) {
      const f = fetchFalso([primero, segundo]);
      const r = plano(await crearApi({ fetch: f }).api.responder(TOKEN, 3, 2));
      assert.deepEqual([r.ok, r.error, r.incierto], [false, codigo, true], codigo);
      assert.equal(f.llamadas.length, 2, "el rechazo es definitivo: no se sigue reintentando");
    }
  });

  test("registrar: un rechazo posterior no borra la incertidumbre de un intento anterior", async () => {
    const casos = [
      [caida(), json({ code: "UNAUTHORIZED", message: "x" }, 401), "no_autorizado"],
      [new Response("Bad gateway", { status: 502 }), error("sesion_expirada", 410), "sesion_expirada"],
      [caida(), error("ya_registrada", 409), "ya_registrada"],
    ];
    for (const [primero, segundo, codigo] of casos) {
      const f = fetchFalso([primero, segundo]);
      const r = plano(await crearApi({ fetch: f }).api.registrar(TOKEN, "Ana"));
      assert.deepEqual([r.ok, r.error, r.incierto], [false, codigo, true], codigo);
    }
  });

  test("solo una respuesta correcta despeja la incertidumbre; sin intentos inciertos, el rechazo es definitivo", async () => {
    const despejada = plano(await crearApi({ fetch: fetchFalso([caida(), json(respuestaValida())]) }).api.responder(TOKEN, 3, 2));
    assert.equal(despejada.ok, true);
    assert.equal("incierto" in despejada, false);
    const definitivo = plano(await crearApi({ fetch: fetchFalso([error("ya_respondida", 409)]) }).api.responder(TOKEN, 3, 2));
    assert.equal(definitivo.incierto, false);
    const local = plano(await crearApi({ fetch: fetchFalso([json({})]) }).api.registrar(TOKEN, "x"));
    assert.equal(local.incierto, false);
  });

  test("tiempo agotado en cada intento de una acción repetible", async () => {
    const colgado = fetchColgado();
    const r = plano(await crearApi({ fetch: colgado, red: { tiempoEsperaMs: 15 } }).api.pregunta(TOKEN, 2));
    assert.deepEqual([r.error, r.red, colgado.llamadas], ["tiempo_agotado", true, 3]);
  });

  test("cancelar durante la petición → cancelada, sin reintentos", async () => {
    const colgado = fetchColgado();
    const { api } = crearApi({ fetch: colgado });
    const controlador = new AbortController();
    const promesa = api.responder(TOKEN, 1, 0, { senal: controlador.signal });
    controlador.abort();
    const r = plano(await promesa);
    assert.deepEqual([r.error, r.red], ["cancelada", false]);
    assert.equal(colgado.llamadas, 1);
  });

  test("una respuesta que llega después de cancelar no se entrega", async () => {
    const controlador = new AbortController();
    // El servidor contesta bien, pero el jugador ya abandonó la partida.
    const f = fetchFalso([() => { controlador.abort(); return json(respuestaValida()); }]);
    const r = plano(await crearApi({ fetch: f }).api.responder(TOKEN, 3, 2, { senal: controlador.signal }));
    assert.equal(r.error, "cancelada");
  });

  test("cancelar durante la espera entre reintentos detiene los reintentos", async () => {
    const controlador = new AbortController();
    const f = fetchFalso([caida()]);
    const esperar = async () => { controlador.abort(); };
    const r = plano(await crearApi({ fetch: f, esperar }).api.pregunta(TOKEN, 2, { senal: controlador.signal }));
    assert.deepEqual([r.error, r.incierto], ["cancelada", true]);
    assert.equal(f.llamadas.length, 1);
  });

  test("una señal ya cancelada no envía nada", async () => {
    const f = fetchFalso([json({})]);
    const r = await crearApi({ fetch: f }).api.ranking({}, { senal: AbortSignal.abort() });
    assert.equal(r.error, "cancelada");
    assert.equal(f.llamadas.length, 0);
  });

  test("la espera por defecto entre reintentos es real y se corta al cancelar", async () => {
    const f = fetchFalso([caida()]);
    const ventana = cargarScripts(["js/trivia-config.js", "js/trivia-api.js"]);
    const api = ventana.GameCodexTriviaApi.crear({ url: URL_PRUEBAS, clavePublicable: PUBLICABLE, fetch: f,
      red: { esperasReintentoMs: [60000] } });
    const controlador = new AbortController();
    const inicio = Date.now();
    setTimeout(() => controlador.abort(), 30);
    const r = await api.pregunta(TOKEN, 2, { senal: controlador.signal });
    assert.equal(r.error, "cancelada");
    assert.ok(Date.now() - inicio < 5000, "no espera el minuto completo");
  });
});

/* ---------- 2. Integración: Edge Function real + SQL real (PGlite) ---------- */

describe("API contra la Edge Function y el SQL reales (local)", () => {
  let entorno;
  const correctaDe = (p) => p.opciones.findIndex((o) => o.startsWith("Correcta"));
  const api = (opciones) => crearApi({ fetch: entorno.fetch, ...opciones }).api;

  async function jugar(cliente, { aciertos = 20 } = {}) {
    const inicio = await cliente.iniciar();
    assert.equal(inicio.ok, true, inicio.error);
    let pregunta = inicio.pregunta;
    let ultima;
    for (let n = 1; n <= inicio.total; n++) {
      if (n > 1) pregunta = (await cliente.pregunta(inicio.token, n)).pregunta;
      const elegida = n <= aciertos ? correctaDe(pregunta) : (correctaDe(pregunta) + 1) % 4;
      ultima = await cliente.responder(inicio.token, n, elegida);
      assert.equal(ultima.ok, true, ultima.error);
    }
    return { token: inicio.token, ultima };
  }

  before(async () => { entorno = await crearSupabaseLocal(); });
  beforeEach(async () => { await entorno.limpiar(); });

  test("partida completa de 20, registro con apodo UTF-8 y ranking", async () => {
    const cliente = api();
    const inicio = plano(await cliente.iniciar());
    assert.equal(inicio.total, 20);
    assert.match(inicio.pregunta.pregunta, /^¿Pregunta ficticia T[FMD]-\d+ con pingüino y año\?$/);
    assert.equal(inicio.pregunta.categoria, "Categoría «Ñandú»");
    const dificultades = { facil: 0, media: 0, dificil: 0 };
    let pregunta = inicio.pregunta;
    let r;
    for (let n = 1; n <= 20; n++) {
      if (n > 1) pregunta = plano(await cliente.pregunta(inicio.token, n)).pregunta;
      dificultades[pregunta.dificultad]++;
      r = plano(await cliente.responder(inicio.token, n, correctaDe(pregunta)));
      assert.equal(r.acierto, true);
      assert.equal(r.correcta, correctaDe(pregunta), "posición en el orden mostrado");
      assert.match(r.id, /^T[FMD]-\d+$/);
      assert.match(r.explicacion, /«ñ»/);
      assert.equal(r.terminada, n === 20);
    }
    assert.deepEqual(dificultades, { facil: 6, media: 8, dificil: 6 });
    assert.equal(r.aciertos, 20);
    assert.ok(Number.isInteger(r.tiempo_ms) && r.tiempo_ms > 0);

    // Reintento idempotente de una pregunta anterior con la partida terminada.
    const repetida = plano(await cliente.pregunta(inicio.token, 5));
    const otraVez = plano(await cliente.responder(inicio.token, 5, correctaDe(repetida.pregunta)));
    assert.deepEqual([otraVez.ok, otraVez.numero, otraVez.respondidas, otraVez.terminada, otraVez.aciertos],
      [true, 5, 20, true, 20]);

    const registro = plano(await cliente.registrar(inicio.token, "  Ñandú   Ágil "));
    assert.deepEqual(registro, { ok: true, nombre: "Ñandú Ágil", aciertos: 20, tiempo_ms: r.tiempo_ms, posicion: 1,
      resultado: "nuevo", mejor: { nombre: "Ñandú Ágil", aciertos: 20, tiempo_ms: r.tiempo_ms } });

    const ranking = plano(await cliente.ranking({ busqueda: "dú Á" }));
    assert.equal(ranking.total, 1);
    assert.equal(ranking.filas[0].nombre, "Ñandú Ágil");
    assert.equal(ranking.filas[0].posicion, 1);

    // El navegador nunca envió aciertos, tiempos, IP ni otra clave.
    for (const p of entorno.peticiones) {
      assert.equal(p.cabeceras.apikey, PUBLICABLE);
      assert.equal(p.cabeceras.authorization, undefined);
      assert.ok(!/aciertos|tiempo|correcta|ip_hash/.test(p.cuerpo), p.cuerpo);
    }
  });

  test("la respuesta de responder se pierde en la red: el reintento devuelve la misma corrección", async () => {
    let perder = 1;
    const fetchConPerdida = async (url, init) => {
      const res = await entorno.fetch(url, init);
      if (JSON.parse(init.body).accion === "responder" && perder-- > 0) throw new TypeError("Failed to fetch");
      return res;
    };
    const cliente = api({ fetch: fetchConPerdida });
    const inicio = await cliente.iniciar();
    const elegida = (correctaDe(inicio.pregunta) + 1) % 4;
    const r = plano(await cliente.responder(inicio.token, 1, elegida));
    assert.deepEqual([r.ok, r.elegida, r.acierto, r.respondidas], [true, elegida, false, 1]);
    const filas = await entorno.admin("select count(*)::int as n from trivia_privado.sesion_preguntas where respondida_en is not null");
    assert.equal(filas[0].n, 1, "se respondió una sola vez");
  });

  test("la respuesta de registrar se pierde: el reintento con el mismo nombre no duplica la fila", async () => {
    const cliente = api();
    const { token } = await jugar(cliente, { aciertos: 12 });
    let perder = 1;
    const conPerdida = api({ fetch: async (url, init) => {
      const res = await entorno.fetch(url, init);
      if (perder-- > 0) throw new TypeError("Failed to fetch");
      return res;
    } });
    const r = plano(await conPerdida.registrar(token, "Pingüino"));
    assert.deepEqual([r.ok, r.nombre, r.aciertos, r.posicion], [true, "Pingüino", 12, 1]);
    assert.equal((await entorno.admin("select count(*)::int as n from public.trivia_puntuaciones"))[0].n, 1);
    assert.equal((await cliente.registrar(token, "Otro")).error, "ya_registrada");

    // Si se modera (borra) la fila pública, el reintento es válido con posicion null.
    await entorno.admin("delete from public.trivia_puntuaciones");
    const moderada = plano(await cliente.registrar(token, "Pingüino"));
    assert.deepEqual([moderada.ok, moderada.posicion], [true, null]);
  });

  test("dos respuestas simultáneas a la misma pregunta: el servidor acepta solo una elección", async () => {
    const cliente = api();
    const inicio = await cliente.iniciar();
    const buena = correctaDe(inicio.pregunta);
    const [a, b, c] = (await Promise.all([
      cliente.responder(inicio.token, 1, buena),
      cliente.responder(inicio.token, 1, buena),
      cliente.responder(inicio.token, 1, (buena + 1) % 4),
    ])).map(plano);
    const aceptadas = [a, b, c].filter((r) => r.ok);
    const rechazadas = [a, b, c].filter((r) => !r.ok);
    assert.ok(aceptadas.length >= 1);
    assert.ok(aceptadas.every((r) => r.elegida === aceptadas[0].elegida), "nunca dos elecciones distintas");
    assert.ok(rechazadas.every((r) => r.error === "ya_respondida" && r.estado === 409));
  });

  test("errores reales del contrato a través de la API", async () => {
    const cliente = api();
    const inicio = await cliente.iniciar();
    const fuera = plano(await cliente.pregunta(inicio.token, 3));
    assert.deepEqual([fuera.error, fuera.estado], ["fuera_de_orden", 409]);
    const noEntregada = plano(await cliente.responder(inicio.token, 2, 0));
    assert.deepEqual([noEntregada.error, noEntregada.estado], ["no_entregada", 409]);
    const incompleta = plano(await cliente.registrar(inicio.token, "Ana"));
    assert.deepEqual([incompleta.error, incompleta.estado], ["partida_incompleta", 409]);
    const desconocida = plano(await cliente.pregunta("0".repeat(64), 1));
    assert.deepEqual([desconocida.error, desconocida.estado], ["sesion_no_encontrada", 404]);
    // Pedir de nuevo una pregunta ya entregada devuelve la misma (repetible).
    assert.deepEqual(plano(await cliente.pregunta(inicio.token, 1)).pregunta, plano(inicio.pregunta));

    const otraClave = api({ clavePublicable: "sb_publishable_otra_clave_que_no_vale" });
    const r401 = plano(await otraClave.iniciar());
    assert.deepEqual([r401.error, r401.estado], ["no_autorizado", 401]);
    assert.equal((await otraClave.ranking()).error, "no_autorizado");
  });

  test("límite de iniciar: la partida 31 da 429 con reintentarEn y no se repite sola", async () => {
    const cliente = api();
    for (let i = 0; i < 30; i++) assert.equal((await cliente.iniciar()).ok, true);
    const antes = entorno.peticiones.length;
    const r = plano(await cliente.iniciar());
    assert.deepEqual([r.error, r.estado, r.reintentarEn], ["demasiadas_solicitudes", 429, 600]);
    assert.equal(entorno.peticiones.length, antes + 1);
  });

  test("ranking: vacío, orden, paginación de 20 y posición global al buscar", async () => {
    const cliente = api();
    const vacio = plano(await cliente.ranking());
    assert.deepEqual(vacio, { ok: true, total: 0, pagina: 1, tamano: 20, filas: [] });

    await entorno.admin(`insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms)
      select 'Jugador ' || i, 20 - (i % 21), 1000 + i from generate_series(1, 45) i`);
    const pagina1 = plano(await cliente.ranking());
    const pagina3 = plano(await cliente.ranking({ pagina: 3 }));
    assert.equal(pagina1.total, 45);
    assert.equal(pagina1.filas.length, 20);
    assert.deepEqual(pagina1.filas.map((f) => f.posicion), Array.from({ length: 20 }, (_, i) => i + 1));
    assert.deepEqual(pagina3.filas.map((f) => f.posicion), [41, 42, 43, 44, 45]);
    for (let i = 1; i < pagina1.filas.length; i++) {
      const [a, b] = [pagina1.filas[i - 1], pagina1.filas[i]];
      assert.ok(a.aciertos > b.aciertos || (a.aciertos === b.aciertos && a.tiempo_ms <= b.tiempo_ms));
    }
    const top = plano(await cliente.ranking({ tamano: 10 }));
    assert.deepEqual(top.filas, pagina1.filas.slice(0, 10));

    const buscada = plano(await cliente.ranking({ busqueda: "jugador 45" }));
    assert.equal(buscada.total, 1);
    const global = pagina1.filas.concat(plano(await cliente.ranking({ pagina: 2 })).filas, pagina3.filas)
      .find((f) => f.nombre === "Jugador 45");
    assert.equal(buscada.filas[0].posicion, global.posicion, "la posición es la global");
    // Comodines de LIKE se buscan como texto.
    assert.equal((await cliente.ranking({ busqueda: "%" })).total, 0);
  });
});
