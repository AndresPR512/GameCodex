// Pruebas de js/trivia-competitivo.js y del formato de tiempo oficial
// (npm run test:front). El proveedor usa el cliente REAL (js/trivia-api.js)
// contra el backend local: la Edge Function REAL y el SQL REAL en PGlite,
// con preguntas ficticias. No se conecta con Supabase.
import { test, describe, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { cargarScripts, plano, bloquearRedReal, vaciarIntentosDeRed, SIN_CONFIGURAR } from "./apoyo/navegador.mjs";
import { crearSupabaseLocal, URL_PRUEBAS, PUBLICABLE } from "./apoyo/supabase-local.mjs";

bloquearRedReal();
after(() => assert.deepEqual(vaciarIntentosDeRed(), [], "ninguna prueba intentó usar la red real"));

const SIN_ESPERA = async () => {};
const RUTAS = ["js/trivia-config.js", "js/trivia-api.js", "js/trivia-competitivo.js", "js/trivia-cronometro.js"];

/* ---------- Formato del tiempo oficial ---------- */

describe("Cronómetro: formatearDecimas", () => {
  const { GameCodexTriviaCronometro: C } = cargarScripts(["js/trivia-cronometro.js"]);
  test("décimas truncadas (no redondeadas) y valores no válidos como 0", () => {
    assert.equal(C.formatearDecimas(0), "00:00.0");
    assert.equal(C.formatearDecimas(99), "00:00.0");
    assert.equal(C.formatearDecimas(1999), "00:01.9");
    assert.equal(C.formatearDecimas(61234), "01:01.2");
    assert.equal(C.formatearDecimas(3600000 + 5100), "1:00:05.1");
    for (const malo of [-5, NaN, Infinity, null, undefined, "12"]) assert.equal(C.formatearDecimas(malo), "00:00.0");
  });
});

/* ---------- Clasificación de fallos ---------- */

describe("Competitivo: clasificar", () => {
  const { GameCodexTriviaCompetitivo: K } = cargarScripts(RUTAS);
  test("cada fallo tiene un tipo para la interfaz", () => {
    const casos = {
      cancelada: { error: "cancelada" },
      bloqueada: { error: "eleccion_bloqueada" },
      caducada: { error: "sesion_expirada" },
      limite: { error: "demasiadas_solicitudes", reintentarEn: 600 },
      apodo: { error: "nombre_no_permitido" },
      ya_registrada: { error: "ya_registrada" },
      reintentar: { error: "sin_conexion", red: true, incierto: true },
      no_disponible: { error: "no_configurado" },
      irrecuperable: { error: "ya_respondida" },
    };
    for (const [tipo, r] of Object.entries(casos)) assert.equal(K.clasificar({ ok: false, ...r }), tipo, r.error);
    assert.equal(K.clasificar({ ok: false, error: "error_interno", incierto: true }), "reintentar");
    assert.equal(K.clasificar({ ok: false, error: "sesion_no_encontrada" }), "caducada");
    assert.equal(K.clasificar({ ok: false, error: "nombre_no_permitido", incierto: true }), "reintentar");
    assert.equal(K.clasificar({ ok: true }), null);
  });
});

/* ---------- Partidas contra el backend local ---------- */

describe("Competitivo: proveedor contra el backend local", () => {
  let entorno;
  let modo;    // Fallo inyectado por acción: { responder: "perder" | "red", ... }
  let red;     // Peticiones que llegan al fetch (incluidas las que fallan).

  before(async () => { entorno = await crearSupabaseLocal(); });
  beforeEach(async () => {
    await entorno.limpiar();
    modo = {};
    red = [];
  });

  // fetch con fallos: "red" no llega al servidor; "perder" llega (el servidor
  // aplica la acción) pero la respuesta se pierde.
  async function fetchConFallos(url, init) {
    const cuerpo = JSON.parse(init.body);
    const accion = cuerpo.accion || "ranking";
    red.push(accion);
    if (modo[accion] === "red") throw new TypeError("fetch failed");
    // Rechazo del apodo sin pasar por el servidor (para simular uno tras un intento incierto).
    if (modo[accion] === "rechazar") return Response.json({ ok: false, error: "nombre_no_permitido" }, { status: 422 });
    const respuesta = await entorno.fetch(url, init);
    if (modo[accion] === "perder") throw new TypeError("fetch failed");
    return respuesta;
  }

  function nuevo() {
    const ventana = cargarScripts(RUTAS, { supabase: SIN_CONFIGURAR });
    const api = ventana.GameCodexTriviaApi.crear({
      url: URL_PRUEBAS, clavePublicable: PUBLICABLE, esperar: SIN_ESPERA, fetch: fetchConFallos,
    });
    return { proveedor: ventana.GameCodexTriviaCompetitivo.crearProveedor(api), api };
  }

  const correctaDe = (pregunta) => pregunta.opciones.findIndex((o) => o.startsWith("Correcta"));

  // Juega hasta la pregunta "hasta" (incluida), acertando las impares.
  async function jugar(proveedor, hasta = 20) {
    const inicio = await proveedor.iniciar();
    assert.equal(inicio.ok, true, JSON.stringify(inicio));
    let pregunta = inicio.pregunta;
    let r;
    let aciertos = 0;
    for (let n = 1; n <= hasta; n++) {
      assert.equal(pregunta.numero, n);
      const correcta = correctaDe(pregunta);
      const elegida = n % 2 ? correcta : (correcta + 1) % 4;
      r = await proveedor.responder(n, elegida);
      assert.equal(r.ok, true, JSON.stringify(r));
      assert.equal(r.correcta, correcta, "la corrección es del orden mostrado");
      if (r.acierto) aciertos++;
      if (n < hasta) {
        const s = await proveedor.pregunta(n + 1);
        assert.equal(s.ok, true);
        pregunta = s.pregunta;
      }
    }
    return { ultima: r, aciertos, pregunta };
  }

  test("partida completa: 20 preguntas, aciertos y tiempo oficiales, registro y ranking", async () => {
    const { proveedor, api } = nuevo();
    assert.deepEqual([proveedor.modo, proveedor.oficial, proveedor.total], ["competitivo", true, 20]);
    const { ultima, aciertos } = await jugar(proveedor);
    assert.equal(ultima.terminada, true);
    assert.equal(ultima.respondidas, 20);
    assert.equal(ultima.aciertos, 10);
    assert.equal(aciertos, 10);
    assert.ok(Number.isSafeInteger(ultima.tiempoMs) && ultima.tiempoMs > 0, "tiempo oficial en ms");
    assert.equal(ultima.tiempo_ms, undefined, "se expone como tiempoMs");
    // Sin precarga: una petición por pregunta, en orden.
    assert.deepEqual(red, ["iniciar", ...Array.from({ length: 19 }, () => ["responder", "pregunta"]).flat(), "responder"]);

    const registro = await proveedor.registrar("  Andrés   Gamer ");
    assert.deepEqual(plano(registro), { ok: true, nombre: "Andrés Gamer", aciertos: 10, tiempoMs: ultima.tiempoMs, posicion: 1,
      resultado: "nuevo", mejor: { nombre: "Andrés Gamer", aciertos: 10, tiempoMs: ultima.tiempoMs } });
    // Repetir con el mismo apodo no vuelve a llamar; con otro, ya está registrada.
    const peticiones = red.length;
    assert.deepEqual(plano(await proveedor.registrar("Andrés Gamer")), plano(registro));
    assert.equal((await proveedor.registrar("Otro")).error, "ya_registrada");
    assert.equal(red.length, peticiones);

    const ranking = await api.ranking({ pagina: 1, tamano: 10 });
    assert.deepEqual(plano(ranking.filas.map((f) => [f.posicion, f.nombre, f.aciertos, f.tiempo_ms])),
      [[1, "Andrés Gamer", 10, ultima.tiempoMs]]);
  });

  test("respuesta incierta: la elección queda bloqueada y reenviarla es idempotente", async () => {
    const { proveedor } = nuevo();
    const inicio = await proveedor.iniciar();
    const correcta = correctaDe(inicio.pregunta);
    modo.responder = "perder"; // El servidor registra la respuesta, pero el navegador no lo sabe.
    const fallo = await proveedor.responder(1, correcta);
    assert.equal(fallo.ok, false);
    assert.equal(fallo.incierto, true);
    assert.equal(fallo.tipo, "reintentar");
    assert.equal(proveedor.eleccionPendiente(1), correcta);
    assert.equal(proveedor.eleccionPendiente(2), null);

    // Otra opción, aunque vuelva la red: rechazada sin enviar nada.
    delete modo.responder;
    const antes = red.length;
    const otra = await proveedor.responder(1, (correcta + 1) % 4);
    assert.deepEqual(plano(otra), { ok: false, error: "eleccion_bloqueada", tipo: "bloqueada", elegida: correcta });
    assert.equal(red.length, antes);

    // La misma: el servidor devuelve lo ya registrado.
    const ok = await proveedor.responder(1, correcta);
    assert.equal(ok.ok, true);
    assert.equal(ok.acierto, true);
    assert.equal(proveedor.eleccionPendiente(1), null);
    const filas = await entorno.admin("select count(*)::int as n from trivia_privado.sesion_preguntas where elegida is not null");
    assert.equal(filas[0].n, 1, "una sola respuesta guardada");
  });

  test("siguiente pregunta con fallo de red: se reintenta y llega la misma", async () => {
    const { proveedor } = nuevo();
    const inicio = await proveedor.iniciar();
    await proveedor.responder(1, 0);
    modo.pregunta = "perder";
    const fallo = await proveedor.pregunta(2);
    assert.equal(fallo.tipo, "reintentar");
    delete modo.pregunta;
    const a = await proveedor.pregunta(2);
    const b = await proveedor.pregunta(2);
    assert.equal(a.ok, true);
    assert.deepEqual(plano(a.pregunta), plano(b.pregunta), "sin barajar de nuevo");
    assert.notEqual(a.pregunta.pregunta, inicio.pregunta.pregunta);
  });

  test("registro incierto: el apodo queda bloqueado y el reintento no duplica la fila", async () => {
    const { proveedor } = nuevo();
    await jugar(proveedor);
    modo.registrar = "perder";
    const fallo = await proveedor.registrar("Primero");
    assert.equal(fallo.tipo, "reintentar");
    assert.equal(proveedor.apodoPendiente(), "Primero");
    delete modo.registrar;
    const otro = await proveedor.registrar("Segundo");
    assert.deepEqual(plano(otro), { ok: false, error: "apodo_bloqueado", tipo: "bloqueada", nombre: "Primero" });
    const ok = await proveedor.registrar("Primero");
    assert.equal(ok.ok, true);
    assert.equal(ok.nombre, "Primero");
    assert.equal(proveedor.apodoPendiente(), null);
    const filas = await entorno.admin("select nombre from public.trivia_puntuaciones");
    assert.deepEqual(plano(filas), [{ nombre: "Primero" }]);
  });

  test("regresión: un rechazo del apodo tras un registro incierto no libera el bloqueo", async () => {
    const { proveedor } = nuevo();
    await jugar(proveedor);
    modo.registrar = "perder"; // El servidor guarda «Primero», pero la respuesta se pierde.
    assert.equal((await proveedor.registrar("Primero")).tipo, "reintentar");
    modo.registrar = "rechazar"; // El reintento manual recibe un rechazo del nombre.
    const rechazo = await proveedor.registrar("Primero");
    assert.deepEqual([rechazo.error, rechazo.tipo, rechazo.incierto], ["nombre_no_permitido", "reintentar", true]);
    assert.equal(proveedor.apodoPendiente(), "Primero", "sigue bloqueado");
    delete modo.registrar;
    assert.equal((await proveedor.registrar("Segundo")).error, "apodo_bloqueado");
    const ok = await proveedor.registrar("Primero");
    assert.deepEqual([ok.ok, ok.nombre], [true, "Primero"]);
    assert.equal(proveedor.apodoPendiente(), null);
    assert.deepEqual(plano(await entorno.admin("select nombre from public.trivia_puntuaciones")), [{ nombre: "Primero" }]);
  });

  test("apodo rechazado (formato o palabra bloqueada): se puede elegir otro", async () => {
    const { proveedor } = nuevo();
    await jugar(proveedor);
    const corto = await proveedor.registrar("ab");
    assert.deepEqual([corto.error, corto.tipo, corto.local], ["nombre_invalido", "apodo", true]);
    const bloqueado = await proveedor.registrar("Admin_99");
    assert.deepEqual([bloqueado.error, bloqueado.tipo], ["nombre_no_permitido", "apodo"]);
    assert.equal(proveedor.apodoPendiente(), null);
    const ok = await proveedor.registrar("Jugador_99");
    assert.equal(ok.ok, true);
    assert.equal(ok.posicion, 1);
  });

  test("registrar antes de terminar: partida incompleta (no se registra nada)", async () => {
    const { proveedor } = nuevo();
    await jugar(proveedor, 3);
    const r = await proveedor.registrar("Rapido");
    assert.equal(r.ok, false);
    assert.equal(r.error, "partida_incompleta");
    assert.equal(r.tipo, "irrecuperable");
    assert.equal((await entorno.admin("select count(*)::int as n from public.trivia_puntuaciones"))[0].n, 0);
  });

  test("iniciar nunca se repite: ni automáticamente ni en el mismo proveedor", async () => {
    const { proveedor } = nuevo();
    modo.iniciar = "red";
    const fallo = await proveedor.iniciar();
    assert.equal(fallo.tipo, "reintentar");
    assert.deepEqual(red, ["iniciar"], "un solo intento");
    delete modo.iniciar;
    const otra = await proveedor.iniciar();
    assert.deepEqual([otra.error, otra.tipo], ["ya_iniciada", "irrecuperable"]);
    assert.deepEqual(red, ["iniciar"]);
  });

  test("sin partida iniciada: pregunta, responder y registrar fallan sin usar la red", async () => {
    const { proveedor } = nuevo();
    for (const r of [await proveedor.pregunta(1), await proveedor.responder(1, 0), await proveedor.registrar("Nadie")]) {
      assert.deepEqual([r.ok, r.tipo], [false, "caducada"]);
    }
    assert.deepEqual(red, []);
  });

  test("abandonar: lo pendiente llega como cancelada", async () => {
    const { proveedor } = nuevo();
    await proveedor.iniciar();
    const pendiente = proveedor.responder(1, 0);
    proveedor.abandonar();
    const r = await pendiente;
    assert.deepEqual([r.ok, r.tipo], [false, "cancelada"]);
  });
});
