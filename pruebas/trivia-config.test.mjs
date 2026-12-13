// Pruebas de js/trivia-config.js (npm run test:front). Sin red.
// Cada prueba fija la URL y la clave que ve el archivo: el resultado no
// depende de que trivia-config.js tenga los marcadores o datos reales.
import { test, describe, after } from "node:test";
import assert from "node:assert/strict";
import {
  cargarScripts, plano, leerScript, fijarConfiguracion, bloquearRedReal, vaciarIntentosDeRed,
  SIN_CONFIGURAR, FICTICIA, DEL_ARCHIVO,
} from "./apoyo/navegador.mjs";

bloquearRedReal();
after(() => assert.deepEqual(vaciarIntentosDeRed(), [], "ninguna prueba intentó usar la red"));

const RUTA = "js/trivia-config.js";
const PUBLICABLE = "sb_publishable_AbCdEf0123456789_xyz";

// Carga la configuración con la URL y la clave indicadas y captura los avisos.
function cargar(supabase, opciones = {}) {
  const avisos = [];
  const consola = { warn: (...a) => avisos.push(a.join(" ")), log() {}, info() {}, error() {} };
  const ventana = cargarScripts([RUTA], { supabase, globales: { console: consola }, ...opciones });
  return { config: ventana.GameCodexTriviaConfig, avisos };
}

describe("Configuración", () => {
  test("con los marcadores, el competitivo queda deshabilitado y sin avisos", () => {
    const { config, avisos } = cargar(SIN_CONFIGURAR);
    assert.deepEqual(plano(config.supabase), { configurado: false, url: null, clavePublicable: null, motivo: "sin_url" });
    assert.equal(avisos.length, 0);
    const soloUrl = cargar({ url: "https://abc.supabase.co", clave: SIN_CONFIGURAR.clave });
    assert.equal(soloUrl.config.supabase.motivo, "sin_clave");
    assert.equal(soloUrl.avisos.length, 0);
    assert.equal(cargar({ url: "", clave: "" }).config.supabase.motivo, "sin_url");
  });

  test("con valores válidos queda configurado y normaliza la URL", () => {
    const { config, avisos } = cargar({ url: "https://abcdefgh.supabase.co/", clave: ` ${PUBLICABLE} ` });
    assert.deepEqual(plano(config.supabase),
      { configurado: true, url: "https://abcdefgh.supabase.co", clavePublicable: PUBLICABLE, motivo: null });
    assert.equal(avisos.length, 0);
  });

  test("rechaza claves secretas, JWT y URL inseguras, sin escribir la clave en la consola", () => {
    const casos = [
      ["https://a.supabase.co", "sb_secret_AbCdEf0123456789", "clave_no_publicable"],
      ["https://a.supabase.co", "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.firma", "clave_no_publicable"],
      ["https://a.supabase.co", "sb_publishable_corta", "clave_no_publicable"],
      ["https://a.supabase.co", "sb_publishable_AbCd sb_secret_0123456789", "clave_no_publicable"],
      ["http://a.supabase.co", PUBLICABLE, "url_invalida"],
      ["https://a.supabase.co/rest/v1", PUBLICABLE, "url_invalida"],
      ["https://usuario:clave@a.supabase.co", PUBLICABLE, "url_invalida"],
      ["https://a.supabase.co?x=1", PUBLICABLE, "url_invalida"],
      ["javascript:alert(1)", PUBLICABLE, "url_invalida"],
      ["no es una url", PUBLICABLE, "url_invalida"],
    ];
    for (const [url, clave, motivo] of casos) {
      const { config, avisos } = cargar({ url, clave });
      assert.equal(config.supabase.configurado, false, `${url} / ${clave}`);
      assert.equal(config.supabase.motivo, motivo, `${url} / ${clave}`);
      assert.equal(config.supabase.clavePublicable, null);
      assert.equal(avisos.length, 1);
      assert.ok(!avisos[0].includes(clave), "el aviso no contiene la clave");
    }
  });

  test("http solo se admite en localhost (pruebas locales)", () => {
    for (const url of ["http://localhost:54321", "http://127.0.0.1:8080"]) {
      assert.equal(cargar({ url, clave: PUBLICABLE }).config.supabase.configurado, true, url);
    }
  });

  test("modos: práctica 10/20/30 (3/4/3, 6/8/6, 9/12/9) y competitivo único de 20 (6/8/6)", () => {
    const { config } = cargar(SIN_CONFIGURAR);
    assert.deepEqual(plano(config.practica.cantidades), [10, 20, 30]);
    assert.equal(config.practica.predeterminada, 10);
    const esperadas = { 10: [3, 4, 3], 20: [6, 8, 6], 30: [9, 12, 9] };
    for (const [n, [f, m, d]] of Object.entries(esperadas)) {
      assert.deepEqual(plano(config.practica.distribuciones[n]), { facil: f, media: m, dificil: d });
    }
    for (const n of config.practica.cantidades) {
      const dist = config.practica.distribuciones[n];
      assert.equal(dist.facil + dist.media + dist.dificil, n);
    }
    const c = config.competitivo;
    assert.equal(c.total, 20);
    assert.equal(c.distribucion.facil + c.distribucion.media + c.distribucion.dificil, c.total);
  });

  test("ranking, apodo y red con los valores acordados", () => {
    const { config } = cargar(SIN_CONFIGURAR);
    assert.equal(config.ranking.top, 10);
    assert.equal(config.ranking.tamanoPagina, 20);
    assert.equal(config.ranking.esperaBusquedaMs, 300);
    assert.equal(config.ranking.maxBusqueda, 30);
    assert.equal(config.apodo.minimo, 3);
    assert.equal(config.apodo.maximo, 12);
    for (const v of ["Ana", "Ñandú_Ágil", "jugador-1", "Mi Apodo"]) assert.ok(config.apodo.patron.test(v), v);
    for (const v of ["<b>", "a.b", "emoji😀", "tab\tx"]) assert.ok(!config.apodo.patron.test(v), v);
    assert.ok(config.red.reintentos >= 0 && config.red.tiempoEsperaMs > 0);
  });

  test("el objeto está congelado (otro script no puede cambiar la clave ni los modos)", () => {
    const { config } = cargar(FICTICIA);
    assert.ok(Object.isFrozen(config) && Object.isFrozen(config.supabase) &&
      Object.isFrozen(config.practica.distribuciones[10]));
    assert.throws(() => { config.supabase.url = "https://otro.example"; }, TypeError);
  });
});

describe("Independencia de los valores reales de trivia-config.js", () => {
  // Simula el archivo ya rellenado por Andrés (con comillas dobles o simples).
  const original = leerScript(RUTA);
  const rellenado = fijarConfiguracion(original, { url: "https://real-simulado.supabase.co", clave: PUBLICABLE });
  const rellenadoSimples = rellenado
    .replace('"https://real-simulado.supabase.co"', "'https://real-simulado.supabase.co'")
    .replace(`"${PUBLICABLE}"`, `'${PUBLICABLE}'`);

  test("con el archivo rellenado, cada prueba sigue viendo la configuración que pide", () => {
    for (const codigo of [rellenado, rellenadoSimples]) {
      const tal = cargar(DEL_ARCHIVO, { codigo: { [RUTA]: codigo } });
      assert.equal(tal.config.supabase.url, "https://real-simulado.supabase.co", "el simulado está rellenado");
      const sin = cargar(SIN_CONFIGURAR, { codigo: { [RUTA]: codigo } });
      assert.equal(sin.config.supabase.motivo, "sin_url");
      const ficticia = cargar(FICTICIA, { codigo: { [RUTA]: codigo } });
      assert.equal(ficticia.config.supabase.url, FICTICIA.url);
    }
  });

  test("si cambia la forma de las constantes, el cargador falla en vez de usar el valor real", () => {
    const roto = original.replace("const SUPABASE_URL =", "let SUPABASE_URL =");
    assert.throws(() => cargar(SIN_CONFIGURAR, { codigo: { [RUTA]: roto } }), /se esperaba una declaración/);
  });

  test("el archivo en disco está sin rellenar o tiene una configuración válida", () => {
    const { config, avisos } = cargar(DEL_ARCHIVO);
    if (config.supabase.configurado) {
      assert.match(config.supabase.url, /^https:\/\//);
      assert.match(config.supabase.clavePublicable, /^sb_publishable_/);
    } else {
      assert.ok(["sin_url", "sin_clave"].includes(config.supabase.motivo),
        `trivia-config.js tiene valores no válidos (${config.supabase.motivo})`);
    }
    assert.equal(avisos.length, 0);
  });
});
