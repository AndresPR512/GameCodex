// Pruebas del modo práctica (npm run test:front): js/trivia-practica.js con el
// banco público real (js/trivia-preguntas.js) y la escala de js/trivia-resultados.js.
// Sin DOM y sin red.
import { test, describe, after } from "node:test";
import assert from "node:assert/strict";
import {
  cargarScripts, plano, leerScript, bloquearRedReal, vaciarIntentosDeRed, SIN_CONFIGURAR,
} from "./apoyo/navegador.mjs";

bloquearRedReal();
after(() => assert.deepEqual(vaciarIntentosDeRed(), [], "el modo práctica no usa la red"));

const DISTRIBUCIONES = { 10: [3, 4, 3], 20: [6, 8, 6], 30: [9, 12, 9] };

// Carga los scripts como trivia.html (configuración sin rellenar: la práctica no la necesita).
function cargar({ banco, conConfig = true, globales } = {}) {
  const rutas = [...(conConfig ? ["js/trivia-config.js"] : []), "js/trivia-preguntas.js", "js/trivia-practica.js",
    "js/trivia-resultados.js"];
  const ventana = cargarScripts(rutas, { supabase: SIN_CONFIGURAR, globales });
  if (banco !== undefined) ventana.GameCodexTriviaPreguntas = banco;
  return ventana;
}

// Generador pseudoaleatorio reproducible (mulberry32).
function semilla(n) {
  let a = n >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pregunta ficticia válida.
const ficticia = (n, dificultad = "media", extra = {}) => ({
  id: `TR-${String(n).padStart(3, "0")}`, categoria: "Prueba", dificultad,
  pregunta: `Pregunta ficticia número ${n}`, opciones: [`A${n}`, `B${n}`, `C${n}`, `D${n}`], correcta: n % 4,
  explicacion: `Explicación ${n}`, ...extra,
});

// Juega una partida completa con el proveedor. "elegir(n, pregunta)" decide la opción.
async function jugar(proveedor, elegir = (n) => n % 4) {
  const inicio = await proveedor.iniciar();
  assert.equal(inicio.ok, true, inicio.error);
  const vistas = [];
  const correcciones = [];
  let pregunta = inicio.pregunta;
  for (let n = 1; n <= inicio.total; n++) {
    if (n > 1) {
      const r = await proveedor.pregunta(n);
      assert.equal(r.ok, true, r.error);
      pregunta = r.pregunta;
    }
    vistas.push(plano(pregunta));
    const c = await proveedor.responder(n, elegir(n, pregunta));
    assert.equal(c.ok, true, c.error);
    correcciones.push(plano(c));
  }
  return { total: inicio.total, vistas, correcciones, final: correcciones.at(-1) };
}

describe("Práctica: banco público", () => {
  test("las 120 preguntas son válidas (36/48/36) y sin avisos", () => {
    const v = cargar();
    const { validas, avisos, error } = v.GameCodexTriviaPractica.validarBanco(v.GameCodexTriviaPreguntas);
    assert.equal(error, "");
    assert.deepEqual(plano(avisos), []);
    assert.equal(validas.length, 120);
    const porNivel = { facil: 0, media: 0, dificil: 0 };
    validas.forEach((p) => porNivel[p.dificultad]++);
    assert.deepEqual(porNivel, { facil: 36, media: 48, dificil: 36 });
  });

  test("cantidades admitidas: 10, 20 y 30 (10 por defecto) con sus distribuciones", () => {
    const P = cargar().GameCodexTriviaPractica;
    assert.deepEqual(plano(P.cantidades), [10, 20, 30]);
    assert.equal(P.predeterminada, 10);
    for (const [n, [f, m, d]] of Object.entries(DISTRIBUCIONES)) {
      assert.deepEqual(plano(P.distribucion(Number(n))), { facil: f, media: m, dificil: d });
    }
    for (const n of [0, 5, 15, 25, 40, "10", null, undefined, NaN]) assert.equal(P.distribucion(n), null, String(n));
  });

  test("sin trivia-config.js se mantiene el comportamiento anterior: solo 10 (3/4/3)", async () => {
    const v = cargar({ conConfig: false });
    const P = v.GameCodexTriviaPractica;
    assert.deepEqual(plano(P.cantidades), [10]);
    assert.equal(P.distribucion(20), null);
    const { validas } = P.validarBanco(v.GameCodexTriviaPreguntas);
    const partida = await jugar(P.crearProveedor(validas));
    assert.equal(partida.total, 10);
  });
});

describe("Práctica: partidas completas de 10, 20 y 30", () => {
  for (const cantidad of [10, 20, 30]) {
    test(`${cantidad} preguntas: distribución, sin repetir y opciones barajadas sin perder la correcta`, async () => {
      const v = cargar();
      const P = v.GameCodexTriviaPractica;
      const { validas } = P.validarBanco(v.GameCodexTriviaPreguntas);
      const porId = new Map(validas.map((p) => [p.id, p]));
      const [f, m, d] = DISTRIBUCIONES[cantidad];
      const posicionesCorrectas = new Set();
      let barajadas = 0;

      for (let partidaN = 0; partidaN < 40; partidaN++) {
        const { total, vistas, correcciones, final } = await jugar(P.crearProveedor(validas, { cantidad, aleatorio: semilla(partidaN + cantidad) }));
        assert.equal(total, cantidad);
        assert.equal(vistas.length, cantidad);

        // Distribución exacta y sin repetidas (por id y por enunciado).
        const ids = correcciones.map((c) => c.id);
        assert.equal(new Set(ids).size, cantidad, "sin preguntas repetidas");
        assert.equal(new Set(vistas.map((p) => p.pregunta)).size, cantidad);
        const niveles = { facil: 0, media: 0, dificil: 0 };
        vistas.forEach((p) => niveles[p.dificultad]++);
        assert.deepEqual(niveles, { facil: f, media: m, dificil: d });

        vistas.forEach((vista, i) => {
          const c = correcciones[i];
          const original = porId.get(c.id);
          // La pregunta mostrada no trae la respuesta.
          assert.deepEqual(Object.keys(vista).sort(), ["categoria", "dificultad", "numero", "opciones", "pregunta"]);
          assert.equal(vista.numero, i + 1);
          assert.equal(vista.pregunta, original.pregunta);
          // Mismas opciones, quizá en otro orden, y la correcta es la original.
          assert.deepEqual([...vista.opciones].sort(), [...original.opciones].sort());
          assert.equal(vista.opciones[c.correcta], original.opciones[original.correcta]);
          assert.equal(c.explicacion, original.explicacion);
          if (vista.opciones.join() !== original.opciones.join()) barajadas++;
          posicionesCorrectas.add(c.correcta);
        });

        // Progreso y final.
        correcciones.forEach((c, i) => {
          assert.equal(c.respondidas, i + 1);
          assert.equal(c.terminada, i === cantidad - 1);
          assert.equal("aciertos" in c, i === cantidad - 1);
        });
        assert.equal(final.aciertos, correcciones.filter((c) => c.acierto).length);
      }
      assert.deepEqual([...posicionesCorrectas].sort(), [0, 1, 2, 3], "la correcta aparece en cualquier posición");
      assert.ok(barajadas > 40 * cantidad * 0.5, "las opciones se barajan");
    });
  }

  test("aciertos, errores y porcentajes con la escala de resultados (HU-20)", async () => {
    const v = cargar();
    const P = v.GameCodexTriviaPractica;
    const R = v.GameCodexTriviaResultados;
    const { validas } = P.validarBanco(v.GameCodexTriviaPreguntas);
    for (const cantidad of [10, 20, 30]) {
      for (const objetivo of [0, 1, Math.floor(cantidad / 2), cantidad - 1, cantidad]) {
        // Acierta exactamente "objetivo" preguntas: las primeras.
        const proveedor = P.crearProveedor(validas, { cantidad, aleatorio: semilla(objetivo) });
        const inicio = await proveedor.iniciar();
        let pregunta = inicio.pregunta;
        const fichas = [];
        for (let n = 1; n <= cantidad; n++) {
          if (n > 1) pregunta = (await proveedor.pregunta(n)).pregunta;
          // La pregunta mostrada no trae la respuesta: se busca en el banco.
          const original = validas.find((p) => p.pregunta === pregunta.pregunta);
          const buena = pregunta.opciones.indexOf(original.opciones[original.correcta]);
          const c = await proveedor.responder(n, n <= objetivo ? buena : (buena + 1) % 4);
          fichas.push({ acierto: c.acierto, dificultad: pregunta.dificultad });
          if (n === cantidad) assert.equal(c.aciertos, objetivo, `${objetivo}/${cantidad}`);
        }
        const resumen = R.calcularResumen(fichas, cantidad);
        assert.equal(resumen.aciertos, objetivo);
        assert.equal(resumen.total, cantidad);
        assert.equal(resumen.porcentaje, Math.round((objetivo / cantidad) * 100));
      }
    }
  });

  test("rangos de valoración proporcionales para 10, 20 y 30 preguntas", () => {
    const R = cargar().GameCodexTriviaResultados;
    const rangos = {
      10: { leyenda: [10], casi: [9], gran: [7, 8], camino: [4, 6], entrena: [0, 3] },
      20: { leyenda: [20], casi: [18, 19], gran: [14, 17], camino: [8, 13], entrena: [0, 7] },
      30: { leyenda: [30], casi: [27, 29], gran: [21, 26], camino: [12, 20], entrena: [0, 11] },
    };
    for (const [total, niveles] of Object.entries(rangos)) {
      for (const [id, [desde, hasta = desde]] of Object.entries(niveles)) {
        for (let a = desde; a <= hasta; a++) assert.equal(R.obtenerNivel(a, Number(total)).id, id, `${a}/${total}`);
      }
    }
    // El texto del 90 % ya no habla de "un paso" (18/20 o 27/30 son varios fallos).
    assert.doesNotMatch(R.obtenerNivel(18, 20).mensaje, /un paso/);
  });
});

describe("Práctica: contrato del proveedor", () => {
  const preparar = (opciones) => {
    const v = cargar();
    const P = v.GameCodexTriviaPractica;
    return P.crearProveedor(P.validarBanco(v.GameCodexTriviaPreguntas).validas, opciones);
  };

  test("modo práctica, no oficial; sin iniciar no hay partida", async () => {
    const p = preparar();
    assert.deepEqual([p.modo, p.oficial, p.total], ["practica", false, 10]);
    assert.equal((await p.pregunta(1)).error, "sesion_no_encontrada");
    assert.equal((await p.responder(1, 0)).error, "sesion_no_encontrada");
    assert.ok(Object.isFrozen(p));
  });

  test("orden, una respuesta por pregunta y reintentos idénticos", async () => {
    const p = preparar({ aleatorio: semilla(7) });
    const inicio = await p.iniciar();
    assert.equal((await p.pregunta(3)).error, "fuera_de_orden");
    assert.equal((await p.pregunta(2)).error, "fuera_de_orden");
    assert.equal((await p.responder(2, 0)).error, "no_entregada");
    assert.equal((await p.responder(1, 4)).error, "opcion_invalida");
    assert.equal((await p.responder(1, "0")).error, "opcion_invalida");
    assert.equal((await p.responder(0, 0)).error, "numero_invalido");
    assert.equal((await p.responder(11, 0)).error, "numero_invalido");
    assert.equal((await p.pregunta(11)).error, "numero_invalido");
    // Pedir de nuevo la entregada devuelve la misma.
    assert.deepEqual(plano((await p.pregunta(1)).pregunta), plano(inicio.pregunta));
    const primera = plano(await p.responder(1, 2));
    assert.deepEqual(plano(await p.responder(1, 2)), primera, "misma elección: misma corrección");
    assert.equal((await p.responder(1, 3)).error, "ya_respondida");
    assert.equal(primera.respondidas, 1);
    assert.equal((await p.pregunta(2)).ok, true);
  });

  test("dos respuestas simultáneas: solo cuenta una elección", async () => {
    const p = preparar({ aleatorio: semilla(3) });
    await p.iniciar();
    const [a, b, c] = (await Promise.all([p.responder(1, 0), p.responder(1, 0), p.responder(1, 1)])).map(plano);
    assert.equal(a.ok && b.ok, true);
    assert.deepEqual(a, b);
    assert.equal(c.error, "ya_respondida");
    assert.equal(a.respondidas, 1);
  });

  test("iniciar de nuevo empieza otra partida sin arrastrar el estado anterior", async () => {
    const p = preparar({ cantidad: 20, aleatorio: semilla(11) });
    const primera = await jugar(p, () => 0);
    assert.equal(primera.final.terminada, true);
    const otra = await p.iniciar();
    assert.equal(otra.ok, true);
    assert.equal(otra.total, 20);
    assert.equal((await p.pregunta(2)).error, "fuera_de_orden", "la 1 de la nueva partida está sin responder");
    const c = plano(await p.responder(1, 0));
    assert.deepEqual([c.respondidas, c.terminada, "aciertos" in c], [1, false, false]);
    // Dos proveedores no comparten nada.
    const q = preparar({ cantidad: 20, aleatorio: semilla(11) });
    await q.iniciar();
    assert.equal((await q.pregunta(2)).error, "fuera_de_orden");
  });

  test("el proveedor no se ve afectado si cambian después el banco o las preguntas entregadas", async () => {
    const v = cargar();
    const P = v.GameCodexTriviaPractica;
    const validas = P.validarBanco(v.GameCodexTriviaPreguntas).validas;
    const p = P.crearProveedor(validas, { aleatorio: semilla(5) });
    const inicio = await p.iniciar();
    const texto = inicio.pregunta.opciones[0];
    inicio.pregunta.opciones[0] = "manipulada";
    validas.length = 0;
    assert.equal((await p.pregunta(1)).pregunta.opciones[0], texto);
  });
});

describe("Práctica: bancos insuficientes o incorrectos", () => {
  test("banco ausente o que no es una lista: error claro y ninguna pregunta", () => {
    const P = cargar().GameCodexTriviaPractica;
    for (const banco of [undefined, null, {}, "preguntas", 42]) {
      const r = P.validarBanco(banco);
      assert.equal(r.validas.length, 0);
      assert.ok(r.error.length > 0, String(banco));
    }
  });

  test("omite los registros incorrectos con un aviso y conserva los buenos", () => {
    const P = cargar().GameCodexTriviaPractica;
    const banco = [
      ficticia(1),
      ficticia(1, "media", { pregunta: "Otra con el mismo id" }),      // id duplicado
      ficticia(2, "extrema"),                                           // dificultad
      ficticia(3, "media", { opciones: ["a", "b", "c"] }),              // 3 opciones
      ficticia(4, "media", { opciones: ["Sí", "si", "x", "y"] }),       // repetidas (sin tildes)
      ficticia(5, "media", { correcta: 4 }),                            // correcta fuera de rango
      ficticia(6, "media", { explicacion: 7 }),                         // explicación no textual
      ficticia(7, "media", { pregunta: "  pregunta ficticia número 1 " }), // enunciado repetido
      ficticia(8, "media", { id: "X-1" }),                              // id con otro formato
      ficticia(9, "media", { opciones: ["a", "", "c", "d"] }),          // opción vacía
      null, "texto", [],
      ficticia(10, "facil", { explicacion: undefined }),
    ];
    const r = P.validarBanco(banco);
    assert.deepEqual(plano(r.validas.map((p) => p.id)), ["TR-001", "TR-010"]);
    assert.equal(r.avisos.length, banco.length - 2);
    assert.equal(r.validas[1].explicacion, "");
  });

  test("con menos preguntas que la cantidad pedida no se puede iniciar", async () => {
    const P = cargar().GameCodexTriviaPractica;
    const quince = Array.from({ length: 15 }, (_, i) => ficticia(i + 1, ["facil", "media", "dificil"][i % 3]));
    const { validas } = P.validarBanco(quince);
    assert.equal(validas.length, 15);
    assert.equal((await P.crearProveedor(validas, { cantidad: 10 }).iniciar()).ok, true);
    for (const cantidad of [20, 30]) {
      assert.deepEqual(plano(await P.crearProveedor(validas, { cantidad }).iniciar()), { ok: false, error: "banco_insuficiente" });
    }
    assert.deepEqual(plano(await P.crearProveedor(validas, { cantidad: 15 }).iniciar()), { ok: false, error: "cantidad_invalida" });
    assert.deepEqual(plano(await P.crearProveedor(null).iniciar()), { ok: false, error: "banco_insuficiente" });
  });

  test("si una dificultad no alcanza, completa con otras (sin repetir) y lo indica en la consola", async () => {
    const mensajes = [];
    const consola = { info: (m) => mensajes.push(m), warn() {}, error() {}, log() {} };
    const P = cargar({ globales: { console: consola } }).GameCodexTriviaPractica;
    const soloMedias = Array.from({ length: 12 }, (_, i) => ficticia(i + 1, "media"));
    const partida = await jugar(P.crearProveedor(P.validarBanco(soloMedias).validas, { cantidad: 10 }));
    assert.equal(new Set(partida.correcciones.map((c) => c.id)).size, 10);
    assert.equal(mensajes.filter((m) => /Se completará con otras dificultades/.test(m)).length, 2);
  });
});

describe("Práctica: sin red", () => {
  test("los scripts del modo práctica no contienen llamadas de red", () => {
    for (const ruta of ["js/trivia-practica.js", "js/trivia-resultados.js", "js/trivia-cronometro.js"]) {
      const codigo = leerScript(ruta);
      assert.doesNotMatch(codigo, /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|GameCodexTriviaApi/, ruta);
    }
  });

  test("la red solo se usa a través de js/trivia-api.js (la interfaz y los proveedores no la llaman)", () => {
    // trivia.js usa el cliente para el modo competitivo, pero nunca hace
    // peticiones por su cuenta; que la práctica no use la red lo comprueba
    // trivia-navegador.test.mjs con la página real.
    for (const ruta of ["js/trivia.js", "js/trivia-competitivo.js", "js/trivia-ranking.js"]) {
      assert.doesNotMatch(leerScript(ruta), /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/, ruta);
    }
  });
});
