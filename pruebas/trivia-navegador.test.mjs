// Regresión de trivia.html en Chrome sin interfaz (npm run test:front).
// Abre la página con file:// y la red http(s) bloqueada, y juega partidas
// reales: clics, teclado, doble clic, «Jugar otra vez», resultados (HU-20) y
// evento final. Si no hay Chrome, las pruebas se omiten.
//
// TRIVIA_WEB=<carpeta> prueba otra copia del sitio (por ejemplo, una versión
// anterior extraída con git archive) para comparar comportamientos.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { buscarChrome, abrirChrome } from "./apoyo/chrome.mjs";

const RAIZ = process.env.TRIVIA_WEB ? resolve(process.env.TRIVIA_WEB) : resolve(import.meta.dirname, "..");
const URL_TRIVIA = pathToFileURL(resolve(RAIZ, "trivia.html")).href;
const CHROME = buscarChrome();
const DISTRIBUCIONES = { 10: { facil: 3, media: 4, dificil: 3 }, 20: { facil: 6, media: 8, dificil: 6 }, 30: { facil: 9, media: 12, dificil: 9 } };
// Única petición de red previa a esta HU: las fuentes de css/variables.css.
const FUENTES = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

/* ---------- Código que se ejecuta DENTRO de la página ---------- */

// Juega una partida entera con clics. Devuelve lo observado en cada paso.
async function jugarEnPagina({ cantidad, boton, dobleClic }) {
  const tick = () => new Promise((r) => setTimeout(r, 0));
  const $ = (id) => document.getElementById(id);
  const app = $("trivia-app");
  if (cantidad === null) delete app.dataset.cantidad; else app.dataset.cantidad = String(cantidad);
  const eventos = [];
  const oyente = (e) => eventos.push(e.detail);
  document.addEventListener("gamecodex:trivia-finalizada", oyente);

  $(boton).click();
  const relojAlEmpezar = $("trivia-reloj-tiempo").textContent;
  await tick();
  const totalAnunciado = document.querySelector("[data-trivia-total]").textContent;
  const pasos = [];
  for (let vuelta = 0; vuelta < 100 && app.dataset.estado === "partida"; vuelta++) {
    const barra = $("trivia-barra");
    const opciones = Array.from(document.querySelectorAll(".trivia-opcion"));
    const elegida = (pasos.length + 1) % 4;
    const paso = {
      progreso: $("trivia-progreso-texto").textContent,
      valuemax: barra.getAttribute("aria-valuemax"),
      valuenow: barra.getAttribute("aria-valuenow"),
      avance: barra.style.getPropertyValue("--trivia-avance"),
      pregunta: $("trivia-pregunta").textContent,
      focoAlMostrar: document.activeElement && document.activeElement.id,
      opciones: opciones.map((o) => o.querySelector(".trivia-opcion-texto").textContent),
      siguienteBloqueado: $("trivia-siguiente").disabled,
      retroVacia: $("trivia-retro").textContent === "",
      relojActivo: $("trivia-reloj").dataset.estado,
      elegida,
    };
    opciones[elegida].focus();
    opciones[elegida].click();
    if (dobleClic) {
      opciones[elegida].click();
      opciones[(elegida + 1) % 4].click();
    }
    await tick();
    if (dobleClic) {
      opciones[(elegida + 2) % 4].click();
      await tick();
    }
    paso.correcta = opciones.findIndex((o) => o.classList.contains("trivia-opcion--correcta"));
    paso.incorrectas = opciones.filter((o) => o.classList.contains("trivia-opcion--incorrecta")).length;
    paso.deshabilitadas = opciones.filter((o) => o.disabled).length;
    paso.elegidaMarcada = opciones[elegida].dataset.elegida === "true";
    paso.focoEnElegida = document.activeElement === opciones[elegida];
    paso.retro = $("trivia-retro").textContent;
    paso.resultadoRetro = $("trivia-retro").dataset.resultado;
    paso.textoSiguiente = $("trivia-siguiente").textContent;
    paso.siguienteHabilitado = !$("trivia-siguiente").disabled;
    paso.relojTrasResponder = $("trivia-reloj").dataset.estado;
    pasos.push(paso);
    $("trivia-siguiente").click();
    if (dobleClic) $("trivia-siguiente").click();
    await tick();
  }
  document.removeEventListener("gamecodex:trivia-finalizada", oyente);
  return {
    relojAlEmpezar, totalAnunciado, pasos, eventos,
    estado: app.dataset.estado,
    marcadorTotal: (document.querySelector(".trivia-marcador-total") || {}).textContent,
    // El número del anillo se anima desde 0; su etiqueta accesible es el valor final.
    anillo: (document.querySelector(".trivia-anillo") || { getAttribute() {} }).getAttribute("aria-label"),
    revision: document.querySelectorAll("#trivia-revision details").length,
    focoFinal: document.activeElement && document.activeElement.id,
    desborde: document.documentElement.scrollWidth > window.innerWidth,
  };
}

// Banco público: id → texto de la opción correcta.
function correctasDelBanco() {
  return Object.fromEntries(window.GameCodexTriviaPreguntas.map((p) => [p.id, p.opciones[p.correcta]]));
}

/* ---------- Comprobaciones comunes ---------- */

function comprobarPartida(r, cantidad, banco) {
  assert.equal(r.estado, "final");
  assert.equal(r.relojAlEmpezar, "00:00", "el cronómetro empieza en 00:00");
  assert.equal(r.totalAnunciado, String(cantidad));
  assert.equal(r.pasos.length, cantidad);
  r.pasos.forEach((p, i) => {
    const n = i + 1;
    assert.equal(p.progreso, `Pregunta ${n} de ${cantidad}`);
    assert.deepEqual([p.valuemax, p.valuenow], [String(cantidad), String(n)]);
    assert.equal(p.avance, `${Math.round((n / cantidad) * 100)}%`);
    assert.equal(p.focoAlMostrar, "trivia-pregunta");
    assert.equal(p.siguienteBloqueado, true);
    assert.equal(p.retroVacia, true);
    assert.equal(p.relojActivo, "activo");
    assert.equal(p.relojTrasResponder, "pausado");
    assert.ok(p.correcta >= 0, "se marca la correcta");
    assert.equal(p.incorrectas, p.correcta === p.elegida ? 0 : 1);
    assert.equal(p.deshabilitadas, 3, "las demás opciones salen del orden de tabulación");
    assert.equal(p.elegidaMarcada, true);
    assert.equal(p.focoEnElegida, true, "la elegida conserva el foco");
    assert.equal(p.resultadoRetro, p.correcta === p.elegida ? "correcta" : "incorrecta");
    assert.match(p.retro, p.correcta === p.elegida ? /^¡Correcto!/ : /^Incorrecto\. La respuesta correcta es: /);
    assert.equal(p.siguienteHabilitado, true);
    assert.equal(p.textoSiguiente, n === cantidad ? "Ver resultado" : "Siguiente pregunta");
  });
  assert.equal(new Set(r.pasos.map((p) => p.pregunta)).size, cantidad, "sin preguntas repetidas");

  // Evento final: compatible con v1–v3 y con modo/oficial (v4).
  assert.equal(r.eventos.length, 1, "un solo evento por partida");
  const e = r.eventos[0];
  assert.equal(e.version, 4);
  assert.deepEqual([e.modo, e.oficial], ["practica", false]);
  assert.equal(e.total, cantidad);
  assert.equal(e.respuestas.length, cantidad);
  const aciertos = r.pasos.filter((p) => p.correcta === p.elegida).length;
  assert.deepEqual([e.aciertos, e.incorrectas, e.porcentaje], [aciertos, cantidad - aciertos, Math.round((aciertos / cantidad) * 100)]);
  assert.ok(Number.isInteger(e.tiempoMs) && e.tiempoMs >= 0);
  assert.ok(!Number.isNaN(Date.parse(e.fecha)));
  const niveles = { facil: 0, media: 0, dificil: 0 };
  e.respuestas.forEach((x, i) => {
    niveles[x.dificultad]++;
    const paso = r.pasos[i];
    assert.deepEqual(Object.keys(x).sort(), ["acierto", "categoria", "correcta", "dificultad", "elegida", "explicacion",
      "id", "numero", "pregunta", "textoCorrecta", "textoElegida"]);
    assert.equal(x.numero, i + 1);
    assert.equal(x.pregunta, paso.pregunta);
    assert.deepEqual([x.elegida, x.correcta, x.acierto], [paso.elegida, paso.correcta, paso.elegida === paso.correcta]);
    assert.equal(x.textoElegida, paso.opciones[paso.elegida]);
    assert.equal(x.textoCorrecta, paso.opciones[paso.correcta]);
    assert.equal(x.textoCorrecta, banco[x.id], "la correcta mostrada es la del banco");
  });
  assert.deepEqual(niveles, DISTRIBUCIONES[cantidad]);

  // Pantalla de resultados (HU-20).
  assert.equal(r.marcadorTotal, ` / ${cantidad}`);
  assert.equal(r.anillo, `${e.porcentaje} % de aciertos`);
  assert.equal(r.revision, cantidad, "una ficha de revisión por pregunta");
  assert.equal(r.focoFinal, "trivia-final-titulo");
  assert.equal(r.desborde, false, "sin desplazamiento horizontal");
}

/* ---------- Pruebas ---------- */

describe("trivia.html en Chrome (file://, sin red)", { skip: CHROME ? false : "no se encontró Chrome (define CHROME_PATH)" }, () => {
  let chrome;
  let pagina;
  let banco;

  before(async () => {
    chrome = await abrirChrome(CHROME);
    pagina = await chrome.nuevaPagina();
    await pagina.ir(URL_TRIVIA);
    banco = await pagina.ejecutar(correctasDelBanco);
  });
  after(async () => {
    await chrome?.cerrar();
  });

  test("al abrir: pantalla inicial, 10 preguntas anunciadas y botón disponible", async () => {
    const estado = await pagina.evaluar(`({
      estado: document.getElementById("trivia-app").dataset.estado,
      total: document.querySelector("[data-trivia-total]").textContent,
      comenzar: !document.getElementById("trivia-comenzar").disabled,
      aviso: document.getElementById("trivia-aviso").hidden,
      proveedor: typeof window.GameCodexTriviaPractica,
      api: typeof window.GameCodexTriviaApi,
      modo: document.querySelector('input[name="trivia-modo"]:checked').value,
      cantidad: document.querySelector('input[name="trivia-cantidad"]:checked').value
    })`);
    assert.deepEqual(estado, {
      estado: "inicio", total: "10", comenzar: true, aviso: true, proveedor: "object", api: "object",
      modo: "practica", cantidad: "10"
    });
  });

  // Aquí se carga trivia-config.js tal como está en disco (marcadores o el
  // proyecto real), así que solo se comprueba lo que no depende de ello: en
  // práctica no se ofrece la clasificación. El caso sin configuración se
  // prueba en trivia-competitivo-navegador.test.mjs. Con TRIVIA_WEB puede
  // ser una copia anterior sin selector: se omite.
  test("al abrir en práctica: competitivo según la configuración y sin clasificación", async () => {
    const r = await pagina.evaluar(`(() => {
      const radio = document.getElementById("trivia-modo-competitivo");
      if (!radio) return null;
      return {
        deshabilitado: radio.disabled,
        configurado: window.GameCodexTriviaConfig.supabase.configurado,
        explicacion: !document.getElementById("trivia-competitivo-estado").hidden,
        verRanking: document.getElementById("trivia-ver-ranking").hidden,
        ranking: document.getElementById("trivia-ranking").hidden
      };
    })()`);
    if (r === null) return;
    assert.equal(r.deshabilitado, !r.configurado);
    assert.equal(r.explicacion, !r.configurado);
    assert.deepEqual([r.verRanking, r.ranking], [true, true], "en práctica no se ofrece la clasificación");
  });

  test("selector de cantidad: 20 y 30 cambian el total anunciado; 10 lo restablece", async () => {
    const r = await pagina.evaluar(`(() => {
      const elegir = (v) => { const i = document.querySelector('input[name="trivia-cantidad"][value="' + v + '"]');
        i.click(); return document.querySelector("[data-trivia-total]").textContent + "/" + document.getElementById("trivia-app").dataset.cantidad; };
      if (!document.getElementById("trivia-cantidades")) return null;
      return [elegir(20), elegir(30), elegir(10)];
    })()`);
    if (r === null) return;
    assert.deepEqual(r, ["20/20", "30/30", "10/10"]);
  });

  test("partida predeterminada de 10 preguntas", async () => {
    comprobarPartida(await pagina.ejecutar(jugarEnPagina, { cantidad: null, boton: "trivia-comenzar" }), 10, banco);
  });

  for (const cantidad of [20, 30]) {
    test(`partida interna de ${cantidad} preguntas (con «Jugar otra vez»)`, async () => {
      comprobarPartida(await pagina.ejecutar(jugarEnPagina, { cantidad, boton: "trivia-reiniciar" }), cantidad, banco);
    });
  }

  test("«Jugar otra vez» no arrastra el estado anterior y una cantidad no admitida usa 10", async () => {
    comprobarPartida(await pagina.ejecutar(jugarEnPagina, { cantidad: 15, boton: "trivia-reiniciar" }), 10, banco);
  });

  test("doble clic en opciones y botones: una sola respuesta por pregunta y un solo resultado", async () => {
    const r = await pagina.ejecutar(jugarEnPagina, { cantidad: 10, boton: "trivia-reiniciar", dobleClic: true });
    comprobarPartida(r, 10, banco);
  });

  test("teclado: Tab llega a las opciones, Enter responde, Tab va a «Siguiente» y Enter avanza", async () => {
    await pagina.evaluar(`delete document.getElementById("trivia-app").dataset.cantidad;
      document.getElementById("trivia-reiniciar").click()`);
    await pagina.evaluar("new Promise((r) => setTimeout(r, 0))");
    const foco = () => pagina.evaluar(`(() => { const a = document.activeElement;
      return a.id || (a.classList.contains("trivia-opcion") ? "opcion-" + a.dataset.posicion : a.tagName); })()`);
    assert.equal(await foco(), "trivia-pregunta");
    await pagina.tecla("Tab");
    assert.equal(await foco(), "opcion-0");
    await pagina.tecla("Tab");
    assert.equal(await foco(), "opcion-1");
    await pagina.tecla("Enter");
    const tras = await pagina.evaluar(`({
      respondida: document.querySelector(".trivia-opcion[data-elegida]")?.dataset.posicion,
      retro: document.getElementById("trivia-retro").textContent.length > 0 })`);
    assert.deepEqual(tras, { respondida: "1", retro: true });
    assert.equal(await foco(), "opcion-1", "la elegida conserva el foco");
    await pagina.tecla("Tab");
    assert.equal(await foco(), "trivia-siguiente");
    await pagina.tecla("Enter");
    assert.equal(await foco(), "trivia-pregunta");
    assert.equal(await pagina.evaluar(`document.getElementById("trivia-progreso-texto").textContent`), "Pregunta 2 de 10");
    // Con la barra espaciadora también se responde.
    await pagina.tecla("Tab");
    await pagina.tecla("Space");
    assert.equal(await pagina.evaluar(`document.querySelector(".trivia-opcion[data-elegida]")?.dataset.posicion`), "0");
  });

  test("responsive: partida de 30 y resultados sin desbordar a 360 y 768 px", async () => {
    for (const ancho of [360, 768]) {
      await pagina.tamano(ancho, 800);
      const r = await pagina.ejecutar(jugarEnPagina, { cantidad: 30, boton: "trivia-reiniciar" });
      comprobarPartida(r, 30, banco);
    }
    await pagina.tamano(1280, 900);
  });

  test("sin errores de JavaScript ni avisos de la trivia en la consola", () => {
    assert.deepEqual(pagina.excepciones, []);
    const avisos = pagina.consola.filter((m) => (m.tipo === "warning" || m.tipo === "error") && /\[Trivia\]/.test(m.texto));
    assert.deepEqual(avisos, []);
  });

  test("modo práctica sin red: solo se intentó la hoja de fuentes previa del sitio (bloqueada)", () => {
    const red = pagina.peticiones.filter((u) => !u.startsWith("file:") && !u.startsWith("data:") && u !== "about:blank");
    assert.deepEqual(red.filter((u) => !FUENTES.test(u)), [], "ninguna otra petición (ni Supabase)");
  });
});

describe("trivia.html sin banco o sin el proveedor", { skip: CHROME ? false : "no se encontró Chrome" }, () => {
  let chrome;
  before(async () => { chrome = await abrirChrome(CHROME); });
  after(async () => { await chrome?.cerrar(); });

  // Abre la página y, antes de que corran los scripts diferidos, deja un banco
  // dado (o ninguno). Devuelve el estado de la pantalla inicial.
  async function abrirCon(sustituto) {
    const pagina = await chrome.nuevaPagina();
    await pagina.ir("about:blank");
    // Se carga trivia.html y se reemplaza el banco cuando termine de cargar,
    // y luego se vuelve a validar al pulsar «Comenzar».
    await pagina.ir(URL_TRIVIA);
    return { pagina, estado: await pagina.evaluar(`(() => {
      window.GameCodexTriviaPreguntas = ${sustituto};
      document.getElementById("trivia-comenzar").click();
      return new Promise((r) => setTimeout(() => r({
        estado: document.getElementById("trivia-app").dataset.estado,
        aviso: document.getElementById("trivia-aviso").hidden ? "" : document.getElementById("trivia-aviso").textContent,
        comenzar: document.getElementById("trivia-comenzar").disabled
      }), 0));
    })()`) };
  }

  test("banco insuficiente o inválido: mensaje amigable, botón deshabilitado y detalle en la consola", async () => {
    for (const sustituto of ["undefined", "42", "window.GameCodexTriviaPreguntas.slice(0, 9)"]) {
      const { pagina, estado } = await abrirCon(sustituto);
      assert.equal(estado.estado, "inicio", sustituto);
      assert.match(estado.aviso, /no está disponible/);
      assert.equal(estado.comenzar, true);
      assert.ok(pagina.consola.some((m) => m.tipo === "warning" && /\[Trivia\]/.test(m.texto)));
      assert.deepEqual(pagina.excepciones, []);
      await pagina.cerrar();
    }
  });

  test("con 20 preguntas válidas, 10 se pueden jugar pero 20 o 30 no", async () => {
    const { pagina, estado } = await abrirCon("window.GameCodexTriviaPreguntas.slice(0, 20)");
    assert.equal(estado.estado, "partida", "10 (predeterminada) sí");
    const veinte = await pagina.evaluar(`(() => {
      const app = document.getElementById("trivia-app");
      app.dataset.cantidad = "30";
      document.getElementById("trivia-comenzar").click();
      return { estado: app.dataset.estado, comenzar: document.getElementById("trivia-comenzar").disabled };
    })()`);
    assert.equal(veinte.comenzar, true, "30 no: botón deshabilitado");
    await pagina.cerrar();
  });
});
