// Pruebas locales de la Edge Function "trivia" (npm run test:edge).
// 1) El manejador con un cliente RPC simulado.
// 2) La aplicación completa (withSupabase real) contra el SQL real en PGlite,
//    sustituyendo la API REST por un fetch simulado.
// Claves, IP y preguntas son ficticias. No se conecta con Supabase.
import { test, describe, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { manejar, direccionCliente, huellaIp, ESTADOS } from "../functions/trivia/manejador.ts";
import { crearAplicacion } from "../functions/trivia/aplicacion.ts";

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const SECRETO_IP = "secreto-ficticio-de-pruebas-0123456789abcdef";
const PUBLICABLE = "sb_publishable_ficticia_para_pruebas";
const SECRETA = "sb_secret_ficticia_para_pruebas";
const TOKEN = "a".repeat(64);
const IP = "203.0.113.77";

// Se capturan los logs para comprobar que no filtran nada.
let logs = [];
const originales = {};
beforeEach(() => {
  logs = [];
  for (const nivel of ["log", "info", "warn", "error"]) {
    originales[nivel] = console[nivel];
    console[nivel] = (...a) => logs.push(a.map(String).join(" "));
  }
});
afterEach(() => Object.assign(console, originales));

function peticion(cuerpo, { metodo = "POST", cabeceras = {} } = {}) {
  return new Request("https://ejemplo.invalid/functions/v1/trivia", {
    method: metodo,
    headers: { "content-type": "application/json", "cf-connecting-ip": IP, ...cabeceras },
    body: metodo === "GET" || metodo === "HEAD" || cuerpo === undefined
      ? undefined
      : typeof cuerpo === "string" || cuerpo instanceof Uint8Array ? cuerpo : JSON.stringify(cuerpo),
  });
}

/* ---------- 1. Manejador con RPC simulado ---------- */

describe("Manejador (RPC simulado)", () => {
  async function llamar(cuerpo, { respuesta = { data: { ok: true } }, secretoIp = SECRETO_IP, ...opciones } = {}) {
    const llamadas = [];
    const rpc = async (funcion, args) => {
      llamadas.push({ funcion, args });
      if (respuesta instanceof Error) throw respuesta;
      return { error: null, ...respuesta };
    };
    const res = await manejar(peticion(cuerpo, opciones), { rpc, secretoIp });
    return { res, estado: res.status, cuerpo: await res.json(), llamadas };
  }

  test("cada acción llama a su función con los argumentos del contrato SQL", async () => {
    const casos = [
      [{ accion: "pregunta", token: TOKEN, numero: 2 }, "trivia_pregunta", { p_token: TOKEN, p_numero: 2 }],
      [{ accion: "responder", token: TOKEN, numero: 2, elegida: 0 }, "trivia_responder",
        { p_token: TOKEN, p_numero: 2, p_elegida: 0 }],
      [{ accion: "registrar", token: TOKEN, nombre: "Ana" }, "trivia_registrar", { p_token: TOKEN, p_nombre: "Ana" }],
    ];
    for (const [cuerpo, funcion, args] of casos) {
      assert.deepEqual((await llamar(cuerpo)).llamadas, [{ funcion, args }]);
    }
    const { llamadas } = await llamar({ accion: "iniciar" });
    assert.deepEqual(llamadas, [{ funcion: "trivia_iniciar", args: { p_ip_hash: await huellaIp(SECRETO_IP, IP) } }]);
  });

  test("rechaza métodos distintos de POST", async () => {
    for (const metodo of ["GET", "PUT", "PATCH", "DELETE"]) {
      const r = await llamar({ accion: "iniciar" }, { metodo });
      assert.equal(r.estado, 405);
      assert.equal(r.res.headers.get("allow"), "POST, OPTIONS");
      assert.equal(r.llamadas.length, 0);
    }
  });

  test("rechaza tipo de contenido, tamaño y JSON incorrectos sin tocar la base", async () => {
    const casos = [
      [{ accion: "iniciar" }, { cabeceras: { "content-type": "text/plain" } }, 415, "tipo_no_admitido"],
      ["x".repeat(1025), {}, 413, "cuerpo_demasiado_grande"],
      [{ accion: "iniciar" }, { cabeceras: { "content-length": "999999" } }, 413, "cuerpo_demasiado_grande"],
      ["", {}, 400, "json_invalido"],
      ["{mal", {}, 400, "json_invalido"],
      ["[1,2]", {}, 400, "json_invalido"],
      ["null", {}, 400, "json_invalido"],
      [new Uint8Array([0x7b, 0xff, 0x7d]), {}, 400, "json_invalido"],
      [{}, {}, 400, "accion_invalida"],
      [{ accion: "borrar" }, {}, 400, "accion_invalida"],
      [{ accion: "__proto__" }, {}, 400, "accion_invalida"],
      [{ accion: "constructor" }, {}, 400, "accion_invalida"],
      [{ accion: ["iniciar"] }, {}, 400, "accion_invalida"],
    ];
    for (const [cuerpo, opciones, estado, error] of casos) {
      const r = await llamar(cuerpo, opciones);
      assert.deepEqual([r.estado, r.cuerpo], [estado, { ok: false, error }], String(cuerpo));
      assert.equal(r.llamadas.length, 0);
    }
  });

  test("valida los tipos de todos los parámetros", async () => {
    const base = { accion: "responder", token: TOKEN, numero: 1, elegida: 0 };
    const malos = [
      { ...base, token: undefined }, { ...base, token: "corto" }, { ...base, token: TOKEN.toUpperCase() },
      { ...base, token: 5 }, { ...base, numero: "1" }, { ...base, numero: 1.5 }, { ...base, numero: null },
      { ...base, numero: 3e10 }, { ...base, elegida: "0" }, { ...base, elegida: true }, { ...base, elegida: [0] },
      { accion: "registrar", token: TOKEN, nombre: 123 },
      { accion: "registrar", token: TOKEN, nombre: "a".repeat(65) },
      { accion: "registrar", token: TOKEN, nombre: "a\u0000b" },
      { accion: "registrar", token: TOKEN },
    ];
    for (const cuerpo of malos) {
      const r = await llamar(cuerpo);
      assert.deepEqual([r.estado, r.cuerpo.error, r.llamadas.length], [400, "parametro_invalido", 0], JSON.stringify(cuerpo));
    }
  });

  test("no admite puntuaciones, tiempos ni huellas enviados por el navegador", async () => {
    const extras = ["aciertos", "tiempo_ms", "tiempoMs", "correcta", "acierto", "puntuacion", "posicion",
      "ip_hash", "p_ip_hash", "p_elegida"];
    for (const accion of [{ accion: "iniciar" }, { accion: "registrar", token: TOKEN, nombre: "Ana" },
      { accion: "responder", token: TOKEN, numero: 1, elegida: 0 }]) {
      for (const extra of extras) {
        const r = await llamar({ ...accion, [extra]: 20 });
        assert.deepEqual([r.estado, r.cuerpo.error, r.llamadas.length], [400, "campo_no_permitido", 0], extra);
      }
    }
    assert.equal((await llamar('{"accion":"iniciar","__proto__":{"a":1}}')).cuerpo.error, "campo_no_permitido");
  });

  test("todos los códigos de error del SQL tienen estado HTTP", async () => {
    const codigos = new Set([...leer("../sql/02_funciones_partida.sql").matchAll(/trivia_privado\.error\('(\w+)'\)/g)]
      .map((m) => m[1]));
    assert.deepEqual([...codigos].sort(), Object.keys(ESTADOS).sort());
    for (const codigo of codigos) {
      const r = await llamar({ accion: "iniciar" }, { respuesta: { data: { ok: false, error: codigo, extra: 1 } } });
      assert.deepEqual([r.estado, r.cuerpo], [ESTADOS[codigo], { ok: false, error: codigo }]);
      assert.equal(r.res.headers.get("retry-after"), codigo === "demasiadas_solicitudes" ? "600" : null);
    }
  });

  test("los fallos internos no muestran detalles ni escriben datos en los logs", async () => {
    const detalle = `relation trivia_privado.preguntas ${TOKEN} ${SECRETA} ${IP}`;
    const respuestas = [
      { data: null, error: { code: "42501", message: detalle, details: detalle, hint: detalle } },
      { data: null, error: { code: detalle, message: detalle } },
      new Error(detalle),
      { data: null }, { data: "texto" }, { data: [1] }, { data: { sin: "ok" } },
      { data: { ok: false, error: detalle } },
    ];
    for (const respuesta of respuestas) {
      const r = await llamar({ accion: "pregunta", token: TOKEN, numero: 1 }, { respuesta });
      assert.deepEqual([r.estado, r.cuerpo], [500, { ok: false, error: "error_interno" }]);
    }
    assert.ok(logs.length >= respuestas.length);
    for (const secreto of [TOKEN, SECRETA, SECRETO_IP, IP, "trivia_privado", "preguntas"]) {
      assert.ok(!logs.join("\n").includes(secreto), `el log filtra: ${secreto.slice(0, 12)}`);
    }
  });

  test("filtra cualquier campo que no sea parte del contrato", async () => {
    const data = { ok: true, correcta: 2, banco: ["x"], siguiente: {},
      pregunta: { numero: 2, categoria: "c", dificultad: "facil", pregunta: "p", opciones: ["a"], correcta: 1,
        explicacion: "no debe salir", id: "X-001" } };
    const r = await llamar({ accion: "pregunta", token: TOKEN, numero: 2 }, { respuesta: { data } });
    assert.deepEqual(r.cuerpo, { ok: true,
      pregunta: { numero: 2, categoria: "c", dificultad: "facil", pregunta: "p", opciones: ["a"] } });
    assert.equal(r.res.headers.get("cache-control"), "no-store");
  });

  test("sin secreto de IP suficiente no se inician partidas", async () => {
    for (const secretoIp of [null, "", "corto"]) {
      const r = await llamar({ accion: "iniciar" }, { secretoIp });
      assert.deepEqual([r.estado, r.llamadas.length], [500, 0]);
    }
  });

  test("la huella usa solo cf-connecting-ip y no permite recuperar la IP", async () => {
    const huella = async (cabeceras) =>
      (await llamar({ accion: "iniciar" }, { cabeceras })).llamadas[0].args.p_ip_hash;
    const normal = await huella({});
    assert.match(normal, /^[0-9a-f]{64}$/);
    assert.ok(!normal.includes(IP));
    // Cabeceras que un cliente puede inventar: no cambian nada.
    assert.equal(await huella({ "x-forwarded-for": "198.51.100.1", "x-real-ip": "198.51.100.2" }), normal);
    assert.notEqual(await huella({ "cf-connecting-ip": "203.0.113.78" }), normal);
    assert.notEqual(await huellaIp(SECRETO_IP + "x", IP), normal);
    // Sin cabecera fiable: cupo común, aunque venga x-forwarded-for.
    assert.equal(await huella({ "cf-connecting-ip": "", "x-forwarded-for": "198.51.100.1" }), null);
    assert.equal(await huella({ "cf-connecting-ip": "no-es-una-ip" }), null);
    assert.ok(!logs.join("\n").includes("198.51.100"));
  });

  test("normaliza IPv4 e IPv6 (/64)", () => {
    const d = (ip) => direccionCliente(new Headers({ "cf-connecting-ip": ip }));
    assert.equal(d("192.0.2.1"), "192.0.2.1");
    assert.equal(d("2001:db8:1:2:aaaa:bbbb:cccc:dddd"), "2001:db8:1:2::/64");
    assert.equal(d("2001:0DB8:0001:0002::1"), "2001:db8:1:2::/64");
    assert.equal(d("2001:db8::1"), "2001:db8:0:0::/64");
    assert.equal(d("::ffff:192.0.2.1"), "192.0.2.1");
    for (const mala of ["", "256.1.1.1", "1.2.3", "hola:mundo", ":::", "192.0.2.1, 10.0.0.1"]) assert.equal(d(mala), null, mala);
  });
});

/* ---------- 2. Aplicación completa contra el SQL real ---------- */

describe("Aplicación completa (withSupabase + SQL en PGlite)", () => {
  let db, app, rpcs, cuerposEnviados;

  async function crearBase({ preguntas = true } = {}) {
    const base = await PGlite.create();
    await base.exec(leer("./base-simulada.sql"));
    await base.exec("set role supa_postgres");
    for (const n of ["00_migracion_aciertos_20", "01_esquema", "02_funciones_partida", "03_ranking",
      "04_ajuste_permisos_puntuaciones", "05_record_por_apodo"]) await base.exec(leer(`../sql/${n}.sql`));
    await base.exec("reset role");
    if (preguntas) {
      const filas = [["facil", "F", 9], ["media", "M", 12], ["dificil", "D", 9]].flatMap(([dif, letra, n]) =>
        Array.from({ length: n }, (_, i) => `('T${letra}-${100 + i}','Prueba','${dif}','Pregunta ${letra}${i}',
          array['Correcta ${letra}${i}','Falsa 1','Falsa 2','Falsa 3'],0,'Explicacion ${letra}${i}')`));
      await base.exec(`insert into trivia_privado.preguntas (id,categoria,dificultad,pregunta,opciones,correcta,explicacion)
        values ${filas.join(",")}`);
    }
    await base.exec("set role service_role");
    return base;
  }

  // Sustituye a PostgREST: solo acepta la clave secreta y las funciones del contrato.
  const apiSimulada = async (url, init) => {
    const funcion = String(url).match(/\/rest\/v1\/rpc\/(trivia_\w+)$/)?.[1];
    const cabeceras = new Headers(init.headers);
    assert.ok(funcion, `URL inesperada ${url}`);
    assert.equal(cabeceras.get("apikey"), SECRETA, "las funciones se llaman con la clave secreta");
    const args = JSON.parse(init.body);
    rpcs.push({ funcion, args });
    const nombres = Object.keys(args);
    const sql = `select public.${funcion}(${nombres.map((n, i) => `${n} => $${i + 1}`).join(",")}) as r`;
    try {
      return Response.json((await db.query(sql, Object.values(args))).rows[0].r);
    } catch (error) {
      return Response.json({ code: error.code, message: error.message }, { status: 400 });
    }
  };

  const nuevaApp = () => crearAplicacion({
    secretoIp: SECRETO_IP,
    env: { url: "https://proyecto.invalid", publishableKeys: { default: PUBLICABLE },
      secretKeys: { default: SECRETA }, jwks: null },
    supabaseOptions: { global: { fetch: apiSimulada } },
  });

  async function enviar(cuerpo, { apikey = PUBLICABLE, cabeceras = {}, ...opciones } = {}) {
    const res = await app(peticion(cuerpo, { ...opciones, cabeceras: apikey ? { apikey, ...cabeceras } : cabeceras }));
    const texto = await res.text();
    cuerposEnviados.push(texto + JSON.stringify([...res.headers]));
    return { res, estado: res.status, cuerpo: texto ? JSON.parse(texto) : null };
  }

  const correctaDe = (p) => p.opciones.findIndex((o) => o.startsWith("Correcta"));

  async function jugar(cabeceras) {
    const inicio = await enviar({ accion: "iniciar" }, { cabeceras });
    assert.equal(inicio.estado, 200);
    const { token } = inicio.cuerpo;
    let pregunta = inicio.cuerpo.pregunta;
    let ultima;
    for (let n = 1; n <= 20; n++) {
      if (n > 1) pregunta = (await enviar({ accion: "pregunta", token, numero: n })).cuerpo.pregunta;
      ultima = (await enviar({ accion: "responder", token, numero: n, elegida: correctaDe(pregunta) })).cuerpo;
    }
    return { token, ultima };
  }

  before(async () => { db = await crearBase(); });
  beforeEach(async () => {
    rpcs = [];
    cuerposEnviados = [];
    app = nuevaApp();
    await db.exec("reset role; delete from trivia_privado.limites; set role service_role");
  });

  test("OPTIONS responde sin clave, con las cabeceras CORS y sin llamar a la base", async () => {
    const r = await enviar(undefined, { metodo: "OPTIONS", apikey: null });
    assert.equal(r.estado, 204);
    assert.equal(r.res.headers.get("access-control-allow-origin"), "*");
    assert.equal(r.res.headers.get("access-control-allow-methods"), "POST, OPTIONS");
    assert.match(r.res.headers.get("access-control-allow-headers"), /apikey.*content-type/);
    assert.equal(rpcs.length, 0);
  });

  test("exige la clave publicable; la secreta o una falsa no sirven", async () => {
    for (const apikey of [null, "sb_publishable_falsa", SECRETA]) {
      const r = await enviar({ accion: "iniciar" }, { apikey });
      assert.equal(r.estado, 401);
      assert.equal(r.res.headers.get("access-control-allow-origin"), "*");
      assert.deepEqual(Object.keys(r.cuerpo).sort(), ["code", "message"]);
      assert.ok(!JSON.stringify(r.cuerpo).includes(SECRETA));
    }
    assert.equal(rpcs.length, 0);
  });

  test("los errores también llevan CORS", async () => {
    for (const r of [await enviar({ accion: "nada" }), await enviar(undefined, { metodo: "GET" })]) {
      assert.equal(r.res.headers.get("access-control-allow-origin"), "*");
    }
  });

  test("partida completa: 20 preguntas en orden y sin respuestas por adelantado", async () => {
    const inicio = await enviar({ accion: "iniciar" });
    const { token, total } = inicio.cuerpo;
    assert.equal(total, 20);
    let pregunta = inicio.cuerpo.pregunta;
    const textos = new Set();
    for (let n = 1; n <= 20; n++) {
      if (n > 1) {
        const salto = await enviar({ accion: "pregunta", token, numero: n + 1 });
        assert.equal(salto.cuerpo.error, n === 20 ? "numero_invalido" : "fuera_de_orden");
        pregunta = (await enviar({ accion: "pregunta", token, numero: n })).cuerpo.pregunta;
      }
      assert.deepEqual(Object.keys(pregunta).sort(), ["categoria", "dificultad", "numero", "opciones", "pregunta"]);
      textos.add(pregunta.pregunta);
      const r = await enviar({ accion: "responder", token, numero: n, elegida: correctaDe(pregunta) });
      assert.equal(r.estado, 200);
      assert.equal(r.cuerpo.acierto, true);
      assert.equal(r.cuerpo.terminada, n === 20);
      assert.equal("aciertos" in r.cuerpo, n === 20);
    }
    assert.equal(textos.size, 20);
    assert.ok(!cuerposEnviados.join("").includes(SECRETA));
    assert.ok(!logs.join("\n").includes(token));
  });

  test("opciones fuera de rango, reintentos y respuestas repetidas", async () => {
    const { cuerpo: { token, pregunta } } = await enviar({ accion: "iniciar" });
    const buena = correctaDe(pregunta);
    for (const elegida of [-1, 4, 99]) {
      assert.equal((await enviar({ accion: "responder", token, numero: 1, elegida })).cuerpo.error, "opcion_invalida");
    }
    assert.equal((await enviar({ accion: "responder", token, numero: 2, elegida: 0 })).cuerpo.error, "no_entregada");
    assert.deepEqual((await enviar({ accion: "pregunta", token, numero: 1 })).cuerpo.pregunta, pregunta);
    const primera = await enviar({ accion: "responder", token, numero: 1, elegida: buena });
    const repetida = await enviar({ accion: "responder", token, numero: 1, elegida: buena });
    assert.deepEqual(repetida.cuerpo, primera.cuerpo);
    const cambiada = await enviar({ accion: "responder", token, numero: 1, elegida: (buena + 1) % 4 });
    assert.deepEqual([cambiada.estado, cambiada.cuerpo.error], [409, "ya_respondida"]);
    const registro = await enviar({ accion: "registrar", token, nombre: "Ana" });
    assert.deepEqual([registro.estado, registro.cuerpo.error], [409, "partida_incompleta"]);
    const otra = await enviar({ accion: "pregunta", token: TOKEN, numero: 1 });
    assert.deepEqual([otra.estado, otra.cuerpo.error], [404, "sesion_no_encontrada"]);
  });

  test("registrar usa los datos del servidor, una sola vez", async () => {
    const { token, ultima } = await jugar();
    for (const [nombre, error] of [["x", "nombre_invalido"], ["admin", "nombre_no_permitido"]]) {
      assert.equal((await enviar({ accion: "registrar", token, nombre })).cuerpo.error, error);
    }
    const trampa = await enviar({ accion: "registrar", token, nombre: "Ana", aciertos: 20, tiempo_ms: 1 });
    assert.equal(trampa.cuerpo.error, "campo_no_permitido");
    const r = await enviar({ accion: "registrar", token, nombre: "Ana" });
    assert.equal(r.estado, 200);
    assert.deepEqual([r.cuerpo.aciertos, r.cuerpo.tiempo_ms], [20, ultima.tiempo_ms]);
    assert.deepEqual((await enviar({ accion: "registrar", token, nombre: "Ana" })).cuerpo, r.cuerpo);
    assert.equal((await enviar({ accion: "registrar", token, nombre: "Otra" })).cuerpo.error, "ya_registrada");
    const filas = (await db.query("select nombre, aciertos, tiempo_ms::int as t from public.trivia_puntuaciones")).rows;
    assert.deepEqual(filas, [{ nombre: "Ana", aciertos: 20, t: ultima.tiempo_ms }]);
  });

  test("límite por IP: la partida 31 devuelve 429 y x-forwarded-for no lo evita", async () => {
    for (let i = 0; i < 30; i++) assert.equal((await enviar({ accion: "iniciar" })).estado, 200);
    const r = await enviar({ accion: "iniciar" }, { cabeceras: { "x-forwarded-for": "198.51.100.9" } });
    assert.deepEqual([r.estado, r.cuerpo.error, r.res.headers.get("retry-after")], [429, "demasiadas_solicitudes", "600"]);
    assert.equal((await enviar({ accion: "iniciar" }, { cabeceras: { "cf-connecting-ip": "203.0.113.200" } })).estado, 200);
    const guardado = JSON.stringify((await (async () => {
      await db.exec("reset role");
      const q = await db.query("select ip_hash from trivia_privado.sesiones union all select clave from trivia_privado.limites");
      await db.exec("set role service_role");
      return q;
    })()).rows);
    assert.ok(!guardado.includes("203.0.113"), "la base nunca recibe la IP");
  });

  test("banco insuficiente → 503", async () => {
    const completa = db;
    db = await crearBase({ preguntas: false });
    try {
      const r = await enviar({ accion: "iniciar" });
      assert.deepEqual([r.estado, r.cuerpo.error], [503, "banco_insuficiente"]);
    } finally {
      db = completa;
    }
  });

  test("un error real de PostgreSQL no llega al navegador ni al log con detalles", async () => {
    await db.exec("set role anon"); // Sin permiso de ejecución.
    try {
      const r = await enviar({ accion: "iniciar" });
      assert.deepEqual([r.estado, r.cuerpo], [500, { ok: false, error: "error_interno" }]);
    } finally {
      await db.exec("set role service_role");
    }
    assert.match(logs.join("\n"), /error de base de datos 42501/);
    assert.ok(!logs.join("\n").includes("permission denied"));
  });
});
