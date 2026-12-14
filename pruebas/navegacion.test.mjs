// Navegación compartida (js/menu.js y css/menu.css) en Chrome sin interfaz:
// header de escritorio, desplegables, menú móvil, página activa y pie.
// Todo se sirve desde 127.0.0.1; el resto de la red queda bloqueada.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { abrirChrome, buscarChrome } from "./apoyo/chrome.mjs";

const RAIZ = resolve(import.meta.dirname, "..");
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg", ".wav": "audio/wav", ".glb": "model/gltf-binary",
};

// [archivo, enlaces marcados como actuales, desplegable marcado]
const PAGINAS = [
  ["index.html", [["index.html", "page"]], null],
  ["catalogo.html", [["catalogo.html", "page"]], null],
  ["ficha.html?id=1", [["catalogo.html", "true"]], null],
  ["favoritos.html", [["favoritos.html", "page"]], null],
  ["generos.html", [["generos.html", "page"]], "Aprender"],
  ["consolas.html", [["consolas.html", "page"]], "Aprender"],
  ["recomendaciones.html", [["recomendaciones.html", "page"]], "Descubrir"],
  ["trivia.html", [["trivia.html", "page"]], null],
  ["curiosidades.html", [["curiosidades.html", "page"]], "Descubrir"],
];

const ejecutable = buscarChrome();

describe("Navegación compartida", { skip: ejecutable ? false : "No se encontró Chrome (usar CHROME_PATH)" }, () => {
  let chrome, http, origen;
  let ocultarCuriosidades = false;

  before(async () => {
    http = createServer(async (req, res) => {
      const ruta = decodeURIComponent(new URL(req.url, "http://localhost").pathname).replace(/^\/+/, "");
      const archivo = resolve(RAIZ, ruta);
      if (!archivo.startsWith(RAIZ + sep) || ruta.startsWith(".") || !TIPOS[extname(ruta)]) return res.writeHead(404).end();
      try {
        let contenido = await readFile(archivo);
        if (ocultarCuriosidades && ruta === "js/menu.js") {
          contenido = contenido.toString("utf8").replace("disponible: true }", "disponible: false }");
        }
        res.writeHead(200, { "content-type": TIPOS[extname(ruta)], "cache-control": "no-store" }).end(contenido);
      } catch {
        res.writeHead(404).end();
      }
    });
    await new Promise((r) => http.listen(0, "127.0.0.1", r));
    origen = `http://127.0.0.1:${http.address().port}`;
    chrome = await abrirChrome(ejecutable);
  });

  after(async () => {
    await chrome?.cerrar();
    http?.closeAllConnections();
    http?.close();
  });

  async function abrir(archivo, ancho = 1280, alto = 800) {
    const pagina = await chrome.nuevaPagina({ ancho, alto, permitir: origen });
    if (ancho < 600) await pagina.tamano(ancho, alto);
    await pagina.ir(`${origen}/${archivo}`);
    return pagina;
  }

  const espera = (ms = 400) => new Promise((r) => setTimeout(r, ms));
  const escape = (pagina) => pagina.evaluar(
    `document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);
  const foco = (pagina) => pagina.evaluar(
    `(document.activeElement.getAttribute("aria-label") || document.activeElement.textContent).trim()`);
  const abiertos = (pagina) => pagina.evaluar(
    `[...document.querySelectorAll(".barra-grupo-boton[aria-expanded=true]")].map((b) => b.firstChild.textContent)`);

  for (const [archivo, actuales, grupo] of PAGINAS) {
    test(`${archivo}: enlaces, página activa, pie y consola`, async () => {
      const pagina = await abrir(archivo);
      const datos = await pagina.ejecutar(() => {
        const href = (a) => a.getAttribute("href");
        const enlaces = (s) => [...document.querySelectorAll(s)].map(href);
        const marcados = (s) => [...document.querySelectorAll(s + " a[aria-current]")]
          .filter((a) => !a.matches(".menu-logo"))
          .map((a) => [href(a), a.getAttribute("aria-current")]);
        return {
          orden: [...document.querySelectorAll(".barra-contenido :is(a.menu-logo, .barra-lista > li > :first-child, .barra-acciones > a)")]
            .map((e) => e.matches(".menu-logo") ? "logo" : e.querySelector("span")?.textContent ?? e.textContent),
          barra: enlaces(".barra-superior a"),
          panel: enlaces("#menu-lateral a"),
          pie: enlaces("#pie-pagina a"),
          actualesBarra: marcados(".barra-superior"),
          actualesPanel: marcados("#menu-lateral"),
          actualesPie: marcados("#pie-pagina"),
          grupoActivo: document.querySelector(".barra-grupo-boton.activo")?.firstChild.textContent ?? null,
          textos: [".barra-superior", "#menu-lateral", "#pie-pagina"].map((s) => document.querySelector(s).textContent).join(" "),
        };
      });

      assert.deepEqual(datos.orden, ["logo", "Inicio", "Catálogo", "Aprender", "Descubrir", "Favoritos", "Jugar trivia"]);
      for (const destino of [...datos.barra, ...datos.panel, ...datos.pie]) {
        assert.ok(existsSync(resolve(RAIZ, destino)), `enlace roto: ${destino}`);
        assert.doesNotMatch(destino, /galeria|demo-estilos|ficha/);
      }
      for (const menu of [datos.barra, datos.panel, datos.pie]) {
        assert.ok(menu.includes("curiosidades.html"), "falta el enlace a Curiosidades");
      }
      assert.doesNotMatch(datos.textos, /backlog|próximamente|fichas|galería/i);
      assert.deepEqual(datos.actualesBarra, actuales);
      assert.deepEqual(datos.actualesPanel, actuales);
      assert.deepEqual(datos.actualesPie, actuales);
      assert.equal(datos.grupoActivo, grupo);
      assert.deepEqual(pagina.excepciones, []);
      await pagina.cerrar();
    });
  }

  test("cada ancho muestra el header que corresponde, sin desbordes ni solapes", async () => {
    for (const [archivo] of PAGINAS) {
      const pagina = await abrir(archivo);
      for (const ancho of [360, 768, 959, 960, 1024, 1280, 1920]) {
        await pagina.tamano(ancho, 800);
        await espera(100);
        const r = await pagina.ejecutar(() => {
          const visibles = [...document.querySelectorAll(
            ".menu-boton, .barra-contenido > .menu-logo, .barra-lista > li, .barra-acciones > a")]
            .filter((e) => e.getClientRects().length)
            .map((e) => e.getBoundingClientRect());
          const barra = document.querySelector(".barra-superior").getBoundingClientRect();
          return {
            ancho: window.innerWidth,   // el que evalúan las media queries
            hamburguesa: Boolean(document.querySelector(".menu-boton").getClientRects().length),
            navegacion: Boolean(document.querySelector(".barra-nav").getClientRects().length),
            fuera: visibles.filter((c) => c.left < 0 || c.right > document.documentElement.clientWidth + 0.5
              || c.top < barra.top || c.bottom > barra.bottom + 0.5).length,
            solapes: visibles.filter((c, i) => i && c.left < visibles[i - 1].right - 0.5).length,
          };
        });
        const contexto = `${archivo} a ${ancho}px`;
        assert.equal(r.ancho, ancho, contexto);
        assert.equal(r.hamburguesa, ancho < 960, contexto);
        assert.equal(r.navegacion, ancho >= 960, contexto);
        assert.equal(r.fuera, 0, `elementos fuera del header: ${contexto}`);
        assert.equal(r.solapes, 0, `elementos solapados: ${contexto}`);
      }
      await pagina.cerrar();
    }
  });

  test("desplegables: clic, uno a la vez, dentro de la pantalla, Escape y clic fuera", async () => {
    const pagina = await abrir("catalogo.html", 960);
    const pulsar = (i) => pagina.evaluar(`(() => { const b = document.querySelectorAll(".barra-grupo-boton")[${i}]; b.focus(); b.click(); })()`);

    await pulsar(0);
    assert.deepEqual(await abiertos(pagina), ["Aprender"]);
    await pulsar(1);
    assert.deepEqual(await abiertos(pagina), ["Descubrir"]);
    await espera();
    for (const ancho of [960, 1280]) {
      await pagina.tamano(ancho, 800);
      for (const i of [0, 1]) {
        await pulsar(i);
        await espera();
        const [izq, der, vista] = await pagina.evaluar(`(() => {
          const c = document.querySelector(".barra-grupo.abierto .barra-desplegable").getBoundingClientRect();
          return [c.left, c.right, document.documentElement.clientWidth]; })()`);
        assert.ok(izq >= 0 && der <= vista, `desplegable ${i} fuera de pantalla a ${ancho}px`);
      }
    }
    await pulsar(1);
    assert.deepEqual(await abiertos(pagina), [], "un segundo clic lo cierra");

    await pulsar(0);
    await pagina.evaluar(`document.querySelector(".barra-opcion").focus()`);
    await escape(pagina);
    assert.deepEqual(await abiertos(pagina), []);
    assert.match(await foco(pagina), /^Aprender/);

    await pulsar(0);
    await pagina.evaluar(`document.querySelector("main").click()`);
    assert.deepEqual(await abiertos(pagina), []);
    await pagina.cerrar();
  });

  test("desplegables con teclado: Enter y Espacio abren, Tab recorre y al salir se cierra", async () => {
    const pagina = await abrir("index.html");
    await pagina.evaluar(`document.querySelector(".barra-grupo-boton").focus()`);
    await pagina.tecla("Enter");
    assert.deepEqual(await abiertos(pagina), ["Aprender"]);
    await pagina.tecla("Tab");
    assert.match(await foco(pagina), /^Géneros/);
    await pagina.tecla("Tab");
    assert.match(await foco(pagina), /^Consolas/);
    await pagina.tecla("Tab");
    assert.match(await foco(pagina), /^Descubrir/);
    assert.deepEqual(await abiertos(pagina), []);
    await pagina.tecla("Space");
    assert.deepEqual(await abiertos(pagina), ["Descubrir"]);
    await pagina.cerrar();
  });

  test("menú móvil: foco, bloqueo de scroll, Tab, Escape, fondo, botón y paso a escritorio", async () => {
    const pagina = await abrir("catalogo.html", 360, 640);
    const estado = () => pagina.ejecutar(() => ({
      expandido: document.querySelector(".menu-boton").getAttribute("aria-expanded"),
      bloqueado: document.documentElement.classList.contains("menu-abierto"),
      visible: getComputedStyle(document.getElementById("menu-lateral")).visibility,
      barraArriba: Math.round(document.querySelector(".barra-superior").getBoundingClientRect().top),
      scroll: window.scrollY,
    }));
    const abrirMenu = () => pagina.evaluar(`document.querySelector(".menu-boton").click()`);

    await pagina.evaluar(`window.scrollTo({ top: 500, behavior: "instant" })`);
    const antes = await estado();
    assert.equal(antes.barraArriba, 0, "el header queda fijo al desplazarse");

    await abrirMenu();
    await espera();
    let ahora = await estado();
    assert.deepEqual([ahora.expandido, ahora.bloqueado, ahora.visible], ["true", true, "visible"]);
    assert.equal(ahora.barraArriba, 0, "el header no salta al bloquear el scroll");
    assert.equal(ahora.scroll, antes.scroll);
    assert.equal(await foco(pagina), "Cerrar menú");

    const textos = await pagina.evaluar(`[...document.querySelectorAll("#menu-lateral :is(.panel-enlace, .panel-titulo, .panel-trivia)")].map((e) => e.textContent)`);
    assert.deepEqual(textos, ["Inicio", "Catálogo", "Favoritos", "Aprender", "Géneros", "Consolas",
      "Descubrir", "Tops y recomendaciones", "Curiosidades", "Jugar trivia"]);
    const cabe = await pagina.evaluar(`(() => { const p = document.getElementById("menu-lateral"); return p.scrollHeight <= p.clientHeight; })()`);
    assert.ok(cabe, "a 360x640 el panel cabe sin desplazarse");

    for (let i = 0; i < 12; i++) {
      await pagina.tecla("Tab");
      assert.ok(await pagina.evaluar(`document.getElementById("menu-lateral").contains(document.activeElement)`), "el foco sale del panel");
    }

    for (const cierre of [
      () => escape(pagina),
      () => pagina.evaluar(`document.querySelector(".menu-fondo").click()`),
      () => pagina.evaluar(`document.querySelector(".menu-cerrar").click()`),
    ]) {
      if ((await estado()).expandido === "false") await abrirMenu();
      await cierre();
      await espera();
      ahora = await estado();
      assert.deepEqual([ahora.expandido, ahora.bloqueado, ahora.visible], ["false", false, "hidden"]);
      assert.equal(await foco(pagina), "Menú de navegación");
    }

    await abrirMenu();
    await pagina.tamano(1280, 800);
    await espera();
    ahora = await estado();
    assert.deepEqual([ahora.expandido, ahora.bloqueado], ["false", false]);
    await pagina.cerrar();
  });

  test("las anclas y el enlace para saltar la escena no quedan bajo el header", async () => {
    const generos = await abrir("generos.html#rol");
    await espera(1500);
    const [destino, barra] = await generos.evaluar(`[document.getElementById("rol").getBoundingClientRect().top,
      document.querySelector(".barra-superior").getBoundingClientRect().bottom]`);
    assert.ok(destino >= barra, `ancla tapada: ${destino} < ${barra}`);
    await generos.cerrar();

    const consolas = await abrir("consolas.html");
    const medir = () => consolas.evaluar(`(() => {
      const e = document.querySelector(".escena-saltar").getBoundingClientRect();
      const b = document.querySelector(".barra-superior").getBoundingClientRect();
      return { arriba: e.top, abajo: e.bottom, barra: b.bottom }; })()`);
    // La clase la pone consolas-escena.js cuando carga Three.js (aquí sin red)
    await consolas.evaluar(`document.getElementById("escena").classList.add("activa")`);
    for (const y of [0, 1200]) {
      await consolas.evaluar(`(window.scrollTo({ top: ${y}, behavior: "instant" }), document.activeElement.blur())`);
      await espera();
      let m = await medir();
      // Oculto: fuera de la escena (scroll 0) o fuera de la pantalla (escena fija)
      const borde = y === 0 ? m.barra : 0;
      assert.ok(m.abajo <= borde, `sin foco se asoma con scroll ${y}: ${m.abajo}`);
      await consolas.evaluar(`document.querySelector(".escena-saltar").focus({ preventScroll: true })`);
      await espera();
      m = await medir();
      assert.ok(m.arriba >= m.barra, `con foco queda tapado con scroll ${y}: ${m.arriba}`);
    }
    await consolas.cerrar();
  });

  test("disponible: false oculta un enlace en los tres menús", async () => {
    ocultarCuriosidades = true;
    try {
      const pagina = await abrir("index.html");
      const hay = await pagina.ejecutar(() => [".barra-superior", "#menu-lateral", "#pie-pagina"]
        .map((s) => Boolean(document.querySelector(s + ' a[href="curiosidades.html"]'))));
      assert.deepEqual(hay, [false, false, false]);
      await pagina.cerrar();
    } finally {
      ocultarCuriosidades = false;
    }
  });
});
