// Modo competitivo de extremo a extremo en Chrome sin interfaz
// (npm run test:front). La página real se sirve desde 127.0.0.1 con la
// configuración ficticia (en memoria) y habla con el backend local: la Edge
// Function REAL y el SQL REAL en PGlite. Cualquier otra dirección http(s)
// queda bloqueada en el navegador. No se conecta con Supabase.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { buscarChrome, abrirChrome } from "./apoyo/chrome.mjs";
import { crearSupabaseLocal } from "./apoyo/supabase-local.mjs";
import { abrirServidorWeb } from "./apoyo/servidor-web.mjs";

const CHROME = buscarChrome();
const FUENTES = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

/* ---------- Código que se ejecuta DENTRO de la página ---------- */

// Espera a que "cond" (texto de una expresión) sea verdadera.
const hasta = (pagina, cond, ms = 15000) => pagina.evaluar(`new Promise((ok, mal) => {
  const t0 = Date.now();
  (function v() {
    let r; try { r = (${cond}); } catch (e) { r = false; }
    if (r) return ok(r);
    if (Date.now() - t0 > ${ms}) return mal(new Error("Tiempo agotado esperando: " + ${JSON.stringify(cond)}));
    setTimeout(v, 15);
  })();
})`);

// ¿El aviso de salida está activo? (beforeunload cancelado)
const AVISO_SALIDA = `!window.dispatchEvent(new Event("beforeunload", { cancelable: true }))`;

// Juega las 20 preguntas con clics, acertando las impares, y con dobles clics
// en «Comenzar», en las opciones y en «Siguiente».
async function jugarCompetitivoEnPagina() {
  const $ = (id) => document.getElementById(id);
  const espera = (cond, ms = 15000) => new Promise((ok, mal) => {
    const t0 = Date.now();
    (function v() {
      const r = cond();
      if (r) return ok(r);
      if (Date.now() - t0 > ms) return mal(new Error("Tiempo agotado en la partida"));
      setTimeout(v, 10);
    })();
  });
  const eventos = [];
  const oyente = (e) => eventos.push(e.detail);
  document.addEventListener("gamecodex:trivia-finalizada", oyente);

  $("trivia-comenzar").click();
  $("trivia-comenzar").click();
  const preparando = $("trivia-comenzar").textContent;
  await espera(() => $("trivia-app").dataset.estado === "partida");
  const avisoEnPartida = !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));

  const pasos = [];
  for (let n = 1; n <= 20; n++) {
    await espera(() => $("trivia-progreso-texto").textContent === `Pregunta ${n} de 20` &&
      !document.querySelector(".trivia-opcion[aria-disabled]"));
    const opciones = Array.from(document.querySelectorAll(".trivia-opcion"));
    const textos = opciones.map((o) => o.querySelector(".trivia-opcion-texto").textContent);
    const correcta = textos.findIndex((t) => t.startsWith("Correcta"));
    const elegida = n % 2 ? correcta : (correcta + 1) % 4;
    opciones[elegida].click();
    opciones[(elegida + 1) % 4].click(); // Ignorado: la elección ya se envió.
    const enviando = {
      clase: opciones[elegida].classList.contains("trivia-opcion--enviando"),
      estado: opciones[elegida].querySelector(".trivia-opcion-estado").textContent,
      otrasDeshabilitadas: opciones.filter((o, i) => i !== elegida && o.disabled).length,
    };
    await espera(() => $("trivia-retro").dataset.resultado);
    pasos.push({
      enviando,
      chip: !$("trivia-modo-chip").hidden,
      elegidaMarcada: opciones[elegida].dataset.elegida === "true",
      acierto: $("trivia-retro").dataset.resultado === "correcta",
      esperado: n % 2 === 1,
      correctaMarcada: opciones[correcta].classList.contains("trivia-opcion--correcta"),
      siguiente: $("trivia-siguiente").textContent,
    });
    $("trivia-siguiente").click();
    $("trivia-siguiente").click();
    pasos[pasos.length - 1].cargando = $("trivia-siguiente").textContent;
  }
  await espera(() => $("trivia-app").dataset.estado === "final");
  document.removeEventListener("gamecodex:trivia-finalizada", oyente);
  const tiempo = document.querySelector(".trivia-estadistica--tiempo");
  return {
    preparando, avisoEnPartida, pasos, eventos,
    anillo: document.querySelector(".trivia-anillo")?.getAttribute("aria-label"),
    tiempo: tiempo ? tiempo.textContent : null,
    revision: document.querySelectorAll("#trivia-revision details").length,
    notaOficial: !$("trivia-nota-oficial").hidden,
    registro: !$("trivia-registro").hidden,
    verRanking: !$("trivia-final-ranking").hidden,
    foco: document.activeElement && document.activeElement.id,
    avisoAlTerminar: !window.dispatchEvent(new Event("beforeunload", { cancelable: true })),
  };
}

/* ---------- Pruebas ---------- */

describe("trivia.html: modo competitivo con el backend local", { skip: CHROME ? false : "no se encontró Chrome" }, () => {
  let entorno;
  let servidor;
  let chrome;
  let pagina;

  before(async () => {
    entorno = await crearSupabaseLocal();
    servidor = await abrirServidorWeb(entorno);
    chrome = await abrirChrome(CHROME);
    pagina = await chrome.nuevaPagina({ permitir: servidor.origen });
    await pagina.ir(servidor.origen + "/trivia.html");
  });
  after(async () => {
    await chrome?.cerrar();
    await servidor?.cerrar();
  });

  // Simula que las sesiones caducaron o se borraron en el servidor.
  const borrarSesiones = async () => {
    await entorno.admin("delete from trivia_privado.sesion_preguntas");
    await entorno.admin("delete from trivia_privado.sesiones");
  };
  const $texto = (id) => pagina.evaluar(`document.getElementById(${JSON.stringify(id)}).textContent`);
  const $oculto = (id) => pagina.evaluar(`document.getElementById(${JSON.stringify(id)}).hidden`);
  const clic = (id) => pagina.evaluar(`document.getElementById(${JSON.stringify(id)}).click()`);

  test("sin Supabase configurado: competitivo deshabilitado con explicación y sin clasificación", async () => {
    servidor.sinConfigurar = true;
    const otra = await chrome.nuevaPagina({ permitir: servidor.origen });
    await otra.ir(servidor.origen + "/trivia.html");
    servidor.sinConfigurar = false;
    const r = await otra.evaluar(`(() => {
      document.querySelector('input[name="trivia-modo"][value="competitivo"]').click(); // Deshabilitado: no cambia.
      return {
        deshabilitado: document.getElementById("trivia-modo-competitivo").disabled,
        explicacion: document.getElementById("trivia-competitivo-estado").hidden ? "" : document.getElementById("trivia-competitivo-estado").textContent,
        modo: document.getElementById("trivia-app").dataset.modo,
        verRanking: document.getElementById("trivia-ver-ranking").hidden,
        ranking: document.getElementById("trivia-ranking").hidden
      };
    })()`);
    await otra.cerrar();
    assert.deepEqual(r, { deshabilitado: true, explicacion: "No disponible por ahora", modo: "practica", verRanking: true, ranking: true });
    assert.deepEqual(servidor.api, []);
  });

  test("al abrir: competitivo disponible, «Ver clasificación» oculto en práctica y ninguna petición", async () => {
    const r = await pagina.evaluar(`({
      competitivo: !document.getElementById("trivia-modo-competitivo").disabled,
      explicacion: document.getElementById("trivia-competitivo-estado").hidden,
      verRanking: !document.getElementById("trivia-ver-ranking").hidden,
      modo: document.getElementById("trivia-app").dataset.modo
    })`);
    assert.deepEqual(r, { competitivo: true, explicacion: true, verRanking: false, modo: "practica" });
    assert.deepEqual(servidor.api, []);
  });

  test("una partida de práctica no hace peticiones al servidor de la trivia", async () => {
    const r = await pagina.evaluar(`(async () => {
      const $ = (id) => document.getElementById(id);
      const tick = () => new Promise((ok) => setTimeout(ok, 0));
      $("trivia-comenzar").click();
      await tick();
      const aviso = ${AVISO_SALIDA};
      for (let i = 0; i < 40 && $("trivia-app").dataset.estado === "partida"; i++) {
        document.querySelector(".trivia-opcion").click();
        await tick();
        $("trivia-siguiente").click();
        await tick();
      }
      return { estado: $("trivia-app").dataset.estado, aviso, registro: $("trivia-registro").hidden,
        nota: $("trivia-nota-oficial").hidden, ranking: $("trivia-final-ranking").hidden };
    })()`);
    assert.deepEqual(r, { estado: "final", aviso: false, registro: true, nota: true, ranking: true });
    assert.deepEqual(servidor.api, [], "ninguna petición en modo práctica");
  });

  test("selector: el competitivo oculta la cantidad y muestra su descripción", async () => {
    await clic("trivia-cambiar-modo");
    const r = await pagina.evaluar(`(() => {
      document.querySelector('input[name="trivia-modo"][value="competitivo"]').click();
      return { estado: document.getElementById("trivia-app").dataset.estado,
        modo: document.getElementById("trivia-app").dataset.modo,
        cantidades: document.getElementById("trivia-cantidades").hidden,
        descripcion: document.getElementById("trivia-descripcion").hidden,
        competitiva: document.getElementById("trivia-descripcion-competitiva").hidden,
        verRanking: !document.getElementById("trivia-ver-ranking").hidden };
    })()`);
    assert.deepEqual(r, { estado: "inicio", modo: "competitivo", cantidades: true, descripcion: true, competitiva: false, verRanking: true });
    assert.deepEqual(servidor.api, [], "elegir el modo no hace peticiones");
  });

  let tiempoOficial;

  test("partida competitiva completa: sin precarga, sin envíos dobles y con resultado oficial", async () => {
    const r = await pagina.ejecutar(jugarCompetitivoEnPagina);
    assert.equal(r.preparando, "Preparando partida…");
    assert.equal(r.avisoEnPartida, true, "aviso al salir durante la partida");
    assert.equal(r.pasos.length, 20);
    r.pasos.forEach((p, i) => {
      assert.deepEqual(p.enviando, { clase: true, estado: "Comprobando…", otrasDeshabilitadas: 3 }, `paso ${i + 1}`);
      assert.equal(p.chip, true);
      assert.equal(p.elegidaMarcada, true);
      assert.equal(p.acierto, p.esperado, `corrección del servidor en el paso ${i + 1}`);
      assert.equal(p.correctaMarcada, true);
      assert.equal(p.siguiente, i === 19 ? "Ver resultado" : "Siguiente pregunta");
      if (i < 19) assert.equal(p.cargando, "Cargando…");
    });
    // Una sola sesión, una petición por pregunta y por respuesta, en orden.
    assert.deepEqual(servidor.api, ["iniciar", ...Array.from({ length: 19 }, () => ["responder", "pregunta"]).flat(), "responder"]);

    const [sesion] = await entorno.admin("select aciertos, tiempo_ms::int as tiempo_ms from trivia_privado.sesiones");
    tiempoOficial = sesion.tiempo_ms;
    assert.equal(sesion.aciertos, 10);
    assert.equal(r.eventos.length, 1);
    const e = r.eventos[0];
    assert.deepEqual([e.version, e.modo, e.oficial, e.total, e.aciertos, e.incorrectas, e.porcentaje, e.tiempoMs],
      [4, "competitivo", true, 20, 10, 10, 50, tiempoOficial]);
    assert.equal(e.respuestas.length, 20);
    assert.equal(r.anillo, "50 % de aciertos");
    const decimas = Math.floor(tiempoOficial / 100);
    const esperado = `${String(Math.floor(decimas / 600)).padStart(2, "0")}:${String(Math.floor(decimas / 10) % 60).padStart(2, "0")}.${decimas % 10}`;
    assert.match(r.tiempo, /Tiempo oficial/);
    assert.ok(r.tiempo.includes(esperado), `${r.tiempo} incluye ${esperado}`);
    assert.equal(r.revision, 20);
    assert.deepEqual([r.notaOficial, r.registro, r.verRanking], [true, true, true]);
    assert.equal(r.foco, "trivia-final-titulo");
    assert.equal(r.avisoAlTerminar, true, "aviso al salir con el resultado sin registrar");
  });

  test("registro: valida el apodo, informa del rechazo y muestra el puesto", async () => {
    const enviar = async (apodo) => {
      await pagina.evaluar(`(() => { const i = document.getElementById("trivia-apodo"); i.value = ${JSON.stringify(apodo)};
        document.getElementById("trivia-registrar").click(); })()`);
    };
    const antes = servidor.api.length;
    await enviar("ab");
    assert.match(await $texto("trivia-registro-mensaje"), /al menos 3 caracteres/);
    assert.equal(await pagina.evaluar(`document.getElementById("trivia-apodo").getAttribute("aria-invalid")`), "true");
    await enviar("hola<b>");
    assert.match(await $texto("trivia-registro-mensaje"), /letras, números/);
    assert.equal(servidor.api.length, antes, "los apodos inválidos no se envían");

    await enviar("Admin 1");
    await hasta(pagina, `document.getElementById("trivia-registro-mensaje").textContent.includes("no está permitido")`);
    assert.equal(await pagina.evaluar(`document.getElementById("trivia-apodo").readOnly`), false, "se puede elegir otro");

    // «Jugar otra vez» sin registrar: el primer clic solo avisa.
    await clic("trivia-reiniciar");
    assert.match(await $texto("trivia-registro-mensaje"), /se perderá/);
    assert.equal(await pagina.evaluar(`document.getElementById("trivia-app").dataset.estado`), "final");

    await enviar("  Andrés   Uno ");
    await hasta(pagina, `!document.getElementById("trivia-registro-exito").hidden`);
    assert.equal(await $texto("trivia-registro-posicion"), "¡Puntuación registrada!");
    const detalle = await $texto("trivia-registro-detalle");
    assert.ok(detalle.startsWith("Andrés Uno · 10 de 20 aciertos · "), detalle);
    assert.ok(detalle.endsWith(" · Puesto 1 de la clasificación global"), detalle);
    assert.equal(await $oculto("trivia-registro-form"), true);
    assert.equal(await pagina.evaluar(AVISO_SALIDA), false, "registrado: sin aviso al salir");
    const filas = await entorno.admin("select nombre, aciertos, tiempo_ms::int as t from public.trivia_puntuaciones");
    assert.deepEqual(filas, [{ nombre: "Andrés Uno", aciertos: 10, t: tiempoOficial }]);
  });

  test("clasificación: TOP 10 con la fila propia, general paginada y búsqueda", async () => {
    // 44 puntuaciones más (peores) para tener 3 páginas de 20.
    const valores = Array.from({ length: 44 }, (_, i) => `('Bot ${String(i + 1).padStart(2, "0")}', ${i % 10}, ${10000 + i * 137})`);
    await entorno.admin(`insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms) values ${valores.join(",")}`);

    await clic("trivia-final-ranking");
    await hasta(pagina, `document.querySelectorAll("#trivia-ranking-cuerpo tr").length === 10 &&
      !document.getElementById("trivia-ranking").hasAttribute("aria-busy")`);
    const top = await pagina.evaluar(`(() => {
      const filas = Array.from(document.querySelectorAll("#trivia-ranking-cuerpo tr"));
      return {
        visible: !document.getElementById("trivia-ranking").hidden,
        primera: Array.from(filas[0].cells).map((c) => c.textContent),
        propias: document.querySelectorAll(".trivia-ranking-fila--propia").length,
        medallas: filas.slice(0, 4).map((f) => f.dataset.medalla || ""),
        propio: document.getElementById("trivia-ranking-propio").textContent,
        buscador: document.getElementById("trivia-ranking-buscador").hidden,
        paginas: document.getElementById("trivia-ranking-paginas").hidden,
        pulsado: document.querySelector('[data-vista="top"]').getAttribute("aria-pressed")
      };
    })()`);
    assert.equal(top.visible, true);
    assert.equal(top.primera[0], "1");
    assert.equal(top.primera[1], "Andrés UnoTú");
    assert.equal(top.primera[2], "10");
    assert.match(top.primera[3], /^\d{2}:\d{2}\.\d$/, "tiempo con décimas");
    assert.equal(top.propias, 1);
    assert.deepEqual(top.medallas, ["1", "2", "3", ""]);
    assert.equal(top.propio, "Tu puesto al registrarte: 1 (Andrés Uno).");
    assert.deepEqual([top.buscador, top.paginas, top.pulsado], [true, true, "true"]);

    await pagina.evaluar(`document.querySelector('[data-vista="general"]').click()`);
    await hasta(pagina, `document.getElementById("trivia-ranking-pagina").textContent === "Página 1 de 3" &&
      document.querySelectorAll("#trivia-ranking-cuerpo tr").length === 20`);
    assert.equal(await $oculto("trivia-ranking-buscador"), false);
    assert.equal(await $texto("trivia-ranking-estado"), "Puntuaciones 1 a 20 de 45.");
    assert.equal(await pagina.evaluar(`document.getElementById("trivia-ranking-anterior").disabled`), true);

    await clic("trivia-ranking-siguiente");
    await clic("trivia-ranking-siguiente"); // Mientras carga, el segundo clic va a la página 3.
    await hasta(pagina, `document.getElementById("trivia-ranking-pagina").textContent === "Página 3 de 3" &&
      !document.getElementById("trivia-ranking").hasAttribute("aria-busy")`);
    assert.equal(await pagina.evaluar(`document.querySelectorAll("#trivia-ranking-cuerpo tr").length`), 5);
    assert.equal(await pagina.evaluar(`document.querySelector("#trivia-ranking-cuerpo tr td").textContent`), "41");

    // Búsqueda con espera: solo se envía la última.
    const peticiones = servidor.api.length;
    await pagina.evaluar(`(() => { const i = document.getElementById("trivia-ranking-busqueda");
      for (const t of ["B", "Bo", "Bot 0"]) { i.value = t; i.dispatchEvent(new Event("input")); } })()`);
    await hasta(pagina, `document.getElementById("trivia-ranking-estado").textContent.includes("coinciden con «Bot 0»")`);
    assert.equal(servidor.api.length - peticiones, 1, "una sola petición por búsqueda");
    const busqueda = await pagina.evaluar(`Array.from(document.querySelectorAll("#trivia-ranking-cuerpo tr td:nth-child(2)")).map((c) => c.textContent)`);
    assert.equal(busqueda.length, 9);
    assert.ok(busqueda.every((n) => n.startsWith("Bot 0")));
    assert.equal(await $oculto("trivia-ranking-paginas"), true);

    await pagina.evaluar(`(() => { const i = document.getElementById("trivia-ranking-busqueda");
      i.value = "zzz"; i.dispatchEvent(new Event("input")); })()`);
    await hasta(pagina, `document.getElementById("trivia-ranking-estado").textContent === "Ningún apodo coincide con «zzz»."`);
    assert.equal(await pagina.evaluar(`document.querySelectorAll("#trivia-ranking-cuerpo tr").length`), 0);
  });

  test("respuesta sin confirmar: el panel ofrece reintentar y la elección no cambia", async () => {
    await borrarSesiones();
    assert.equal(await $oculto("trivia-ranking"), false, "la clasificación quedó abierta");
    await clic("trivia-reiniciar"); // Ya registrada: empieza sin avisar.
    assert.equal(await $oculto("trivia-ranking"), true, "se oculta al empezar otra partida");
    await hasta(pagina, `document.getElementById("trivia-app").dataset.estado === "partida" &&
      document.querySelectorAll(".trivia-opcion").length === 4`);

    servidor.fallar = (accion) => (accion === "responder" ? "perder" : null);
    await pagina.evaluar(`document.querySelectorAll(".trivia-opcion")[2].click()`);
    await hasta(pagina, `!document.getElementById("trivia-incidencia").hidden`, 20000);
    const panel = await pagina.evaluar(`(() => {
      const opciones = Array.from(document.querySelectorAll(".trivia-opcion"));
      return {
        texto: document.getElementById("trivia-incidencia-texto").textContent,
        reintentar: !document.getElementById("trivia-reintentar").hidden,
        abandonar: document.getElementById("trivia-abandonar").textContent,
        foco: document.activeElement.id,
        enviando: opciones[2].classList.contains("trivia-opcion--enviando"),
        deshabilitadas: opciones.filter((o) => o.disabled).length
      };
    })()`);
    assert.match(panel.texto, /Tu elección se mantiene/);
    assert.deepEqual([panel.reintentar, panel.abandonar, panel.foco, panel.enviando, panel.deshabilitadas],
      [true, "Abandonar partida", "trivia-reintentar", true, 3]);

    // Otra opción (aunque se fuerce el clic) no se envía.
    servidor.fallar = null;
    const antes = servidor.api.length;
    await pagina.evaluar(`(() => { const o = document.querySelectorAll(".trivia-opcion")[0]; o.disabled = false; o.click(); })()`);
    assert.equal(servidor.api.length, antes);

    await clic("trivia-reintentar");
    await hasta(pagina, `document.getElementById("trivia-retro").dataset.resultado`);
    assert.equal(await $oculto("trivia-incidencia"), true);
    assert.equal(await pagina.evaluar(`document.querySelector(".trivia-opcion[data-elegida]").dataset.posicion`), "2");
    const [guardada] = await entorno.admin("select count(*)::int as n from trivia_privado.sesion_preguntas where elegida is not null");
    assert.equal(guardada.n, 1, "una sola respuesta guardada");
  });

  test("partida caducada: mensaje sin reintento y vuelta al inicio", async () => {
    await borrarSesiones();
    await clic("trivia-siguiente");
    await hasta(pagina, `!document.getElementById("trivia-incidencia").hidden`);
    assert.match(await $texto("trivia-incidencia-texto"), /caducó/);
    assert.equal(await $oculto("trivia-reintentar"), true);
    assert.equal(await $texto("trivia-abandonar"), "Volver al inicio");
    await clic("trivia-abandonar");
    assert.equal(await pagina.evaluar(`document.getElementById("trivia-app").dataset.estado`), "inicio");
    assert.equal(await pagina.evaluar(AVISO_SALIDA), false);
  });

  test("no se puede empezar: el inicio muestra un mensaje amigable", async () => {
    servidor.fallar = (accion) => (accion === "iniciar" ? "red" : null);
    const antes = servidor.api.filter((a) => a === "iniciar").length;
    await clic("trivia-comenzar");
    await hasta(pagina, `!document.getElementById("trivia-inicio-mensaje").hidden`);
    servidor.fallar = null;
    assert.match(await $texto("trivia-inicio-mensaje"), /No pudimos empezar/);
    assert.equal(await $texto("trivia-comenzar"), "Comenzar trivia");
    assert.equal(servidor.api.filter((a) => a === "iniciar").length - antes, 1, "iniciar no se repite solo");
  });

  test("clasificación: error con reintento y estado vacío", async () => {
    servidor.fallar = (accion) => (accion === "ranking" ? "red" : null);
    await clic("trivia-ver-ranking");
    await hasta(pagina, `!document.getElementById("trivia-ranking-reintentar").hidden`, 20000);
    assert.match(await $texto("trivia-ranking-estado"), /No pudimos cargar la clasificación/);
    assert.equal(await pagina.evaluar(`document.querySelectorAll("#trivia-ranking-cuerpo tr").length`), 0);

    // Se conserva la vista anterior (general, buscando «zzz»).
    servidor.fallar = null;
    await entorno.admin("delete from public.trivia_puntuaciones");
    await clic("trivia-ranking-reintentar");
    await hasta(pagina, `document.getElementById("trivia-ranking-estado").textContent === "Ningún apodo coincide con «zzz»."`);
    assert.equal(await $oculto("trivia-ranking-reintentar"), true);
    await pagina.evaluar(`document.querySelector('[data-vista="top"]').click()`);
    await hasta(pagina, `document.getElementById("trivia-ranking-estado").textContent.startsWith("Aún no hay puntuaciones")`);

    // Con un solo registro, el texto va en singular.
    await entorno.admin("insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms) values ('Solo Uno', 12, 61234)");
    await pagina.evaluar(`document.querySelector('[data-vista="general"]').click()`);
    await pagina.evaluar(`document.querySelector('[data-vista="top"]').click()`);
    await hasta(pagina, `document.getElementById("trivia-ranking-estado").textContent === "La mejor puntuación."`);
  });

  test("al cambiar a práctica se oculta la clasificación y se cancelan la carga y la búsqueda pendientes", async () => {
    const practica = `document.querySelector('input[name="trivia-modo"][value="practica"]').click()`;
    const competitivo = `document.querySelector('input[name="trivia-modo"][value="competitivo"]').click()`;
    const rankings = () => servidor.api.filter((a) => a === "ranking").length;

    // Búsqueda programada (espera de 300 ms) y cambio de modo antes de que se envíe.
    await pagina.evaluar(`document.querySelector('[data-vista="general"]').click()`);
    await hasta(pagina, `!document.getElementById("trivia-ranking").hasAttribute("aria-busy")`);
    const antes = rankings();
    await pagina.evaluar(`(() => { const i = document.getElementById("trivia-ranking-busqueda");
      i.value = "Solo"; i.dispatchEvent(new Event("input")); ${practica}; })()`);
    const tras = await pagina.evaluar(`({ ranking: document.getElementById("trivia-ranking").hidden,
      verRanking: document.getElementById("trivia-ver-ranking").hidden })`);
    assert.deepEqual(tras, { ranking: true, verRanking: true });
    await pagina.evaluar("new Promise((r) => setTimeout(r, 600))");
    assert.equal(rankings(), antes, "la búsqueda programada no se envió");

    // Carga en curso (con fallos de red y reintentos automáticos) y cambio de modo.
    await pagina.evaluar(competitivo);
    servidor.fallar = (accion) => (accion === "ranking" ? "red" : null);
    await clic("trivia-ver-ranking");
    await hasta(pagina, `document.getElementById("trivia-ranking").hasAttribute("aria-busy")`);
    const enCurso = rankings();
    await pagina.evaluar(practica);
    assert.equal(await pagina.evaluar(`document.getElementById("trivia-ranking").hasAttribute("aria-busy")`), false);
    await pagina.evaluar("new Promise((r) => setTimeout(r, 3500))"); // Más que las esperas de reintento (0,7 s + 2 s).
    servidor.fallar = null;
    assert.ok(rankings() <= enCurso + 1, "sin reintentos tras ocultarla");
    assert.doesNotMatch(await $texto("trivia-ranking-estado"), /No pudimos cargar/, "la respuesta cancelada se ignora");
    assert.equal(await $oculto("trivia-ranking"), true);
  });

  test("récord por apodo: el resultado es el de la partida y el registro dice si el récord se mantiene o se supera", async () => {
    const registrar = async (apodo) => {
      await pagina.evaluar(`(() => { document.getElementById("trivia-apodo").value = ${JSON.stringify(apodo)};
        document.getElementById("trivia-registrar").click(); })()`);
      await hasta(pagina, `!document.getElementById("trivia-registro-exito").hidden`);
    };
    const puntuaciones = () => entorno.admin("select nombre, aciertos from public.trivia_puntuaciones");
    const anillo = `document.querySelector(".trivia-anillo").getAttribute("aria-label")`;

    // «Solo Uno» tiene 12 aciertos en 61 234 ms; esta partida, 10: se mantiene.
    await pagina.evaluar(`document.querySelector('input[name="trivia-modo"][value="competitivo"]').click()`);
    await pagina.ejecutar(jugarCompetitivoEnPagina);
    await registrar("solo UNO");
    assert.equal(await $texto("trivia-registro-posicion"), "Tu récord anterior se mantiene");
    assert.equal(await $texto("trivia-registro-detalle"),
      "Tu mejor puntuación con «Solo Uno»: 12 de 20 aciertos en 01:01.2 · Puesto 1 de la clasificación global");
    assert.equal(await pagina.evaluar(anillo), "50 % de aciertos", "los resultados siguen siendo los de esta partida");
    assert.equal(await pagina.evaluar(AVISO_SALIDA), false, "la partida quedó registrada");
    assert.deepEqual(await puntuaciones(), [{ nombre: "Solo Uno", aciertos: 12 }]);

    // Una sola fila del apodo, marcada como propia.
    await clic("trivia-final-ranking");
    await pagina.evaluar(`document.querySelector('[data-vista="top"]').click()`);
    await hasta(pagina, `!document.getElementById("trivia-ranking").hasAttribute("aria-busy") &&
      document.querySelectorAll("#trivia-ranking-cuerpo tr").length === 1`);
    assert.deepEqual(await pagina.evaluar(`Array.from(document.querySelectorAll("#trivia-ranking-cuerpo tr td:nth-child(2)")).map((c) => c.textContent)`),
      ["Solo UnoTú"]);
    assert.equal(await pagina.evaluar(`document.querySelectorAll(".trivia-ranking-fila--propia").length`), 1);

    // Con 10 aciertos ahora sí se supera: la fila se actualiza con el nuevo apodo escrito.
    await entorno.admin("update public.trivia_puntuaciones set aciertos = 5");
    await clic("trivia-cambiar-modo");
    await pagina.ejecutar(jugarCompetitivoEnPagina);
    await registrar("SOLO uno");
    assert.equal(await $texto("trivia-registro-posicion"), "¡Nuevo récord personal!");
    const detalle = await $texto("trivia-registro-detalle");
    assert.ok(detalle.startsWith("SOLO uno · 10 de 20 aciertos · ") && detalle.endsWith(" · Puesto 1 de la clasificación global"), detalle);
    assert.equal(await pagina.evaluar(anillo), "50 % de aciertos");
    assert.deepEqual(await puntuaciones(), [{ nombre: "SOLO uno", aciertos: 10 }]);
    await clic("trivia-cambiar-modo");
  });

  test("responsive: inicio y clasificación sin desbordar a 360 px", async () => {
    await pagina.tamano(360, 800);
    await pagina.evaluar(`document.querySelector('input[name="trivia-modo"][value="competitivo"]').click()`);
    await clic("trivia-ver-ranking");
    await hasta(pagina, `!document.getElementById("trivia-ranking").hidden &&
      !document.getElementById("trivia-ranking").hasAttribute("aria-busy")`);
    const desborde = await pagina.evaluar(`document.documentElement.scrollWidth > window.innerWidth`);
    assert.equal(desborde, false);
    await pagina.tamano(1280, 900);
  });

  test("sin excepciones y sin peticiones fuera del servidor local", () => {
    assert.deepEqual(pagina.excepciones, []);
    const fuera = pagina.peticiones.filter((u) => !u.startsWith(servidor.origen) && !u.startsWith("data:") &&
      u !== "about:blank" && !FUENTES.test(u));
    assert.deepEqual(fuera, []);
  });
});
