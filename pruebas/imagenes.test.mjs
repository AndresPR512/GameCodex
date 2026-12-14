// Portadas del catálogo (completas y miniaturas), qué versión pide cada página
// y estabilidad del diseño mientras carga, en Chrome sin interfaz.
// El sitio se sirve bajo /GameCodex/; los .js llegan con retraso para que la
// página se pinte antes de ejecutarlos, como en una conexión real.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { abrirChrome, buscarChrome } from "./apoyo/chrome.mjs";
import { cargarScripts, leerScript } from "./apoyo/navegador.mjs";

const RAIZ = resolve(import.meta.dirname, "..");
const CARPETA = join(RAIZ, "img/juegos");
const BASE = "/GameCodex/";
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".wav": "audio/wav",
};

const juegos = cargarScripts(["js/juegos.js"], {
  codigo: { "js/juegos.js": `${leerScript("js/juegos.js")}\nwindow.resultado = juegos;` },
}).resultado;

// Ancho y alto leídos de la cabecera del WebP (VP8, VP8L o VP8X).
function medidas(ruta) {
  const b = readFileSync(ruta);
  assert.equal(b.toString("latin1", 0, 4) + b.toString("latin1", 8, 12), "RIFFWEBP", ruta);
  const tipo = b.toString("latin1", 12, 16);
  if (tipo === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (tipo === "VP8L") {
    const n = b.readUInt32LE(21);
    return [(n & 0x3fff) + 1, ((n >>> 14) & 0x3fff) + 1];
  }
  assert.equal(tipo, "VP8 ", ruta);
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

test("portadas: cada juego tiene su WebP y su miniatura, sin archivos de sobra", () => {
  const usadas = Array.from(juegos, (j) => j.imagen);
  assert.equal(usadas.length, 220);
  for (const imagen of usadas) assert.match(imagen, /^img\/juegos\/[^/]+\.webp$/);
  const nombres = usadas.map((i) => i.split("/").pop()).sort();
  const archivos = (carpeta) => readdirSync(carpeta, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name).sort();
  assert.deepEqual(archivos(CARPETA), nombres);
  assert.deepEqual(archivos(join(CARPETA, "mini")), nombres);
});

test("portadas: completas de 1280 px como máximo, miniaturas de 640 y misma proporción", () => {
  for (const { imagen } of juegos) {
    const nombre = imagen.split("/").pop();
    const [ancho, alto] = medidas(join(CARPETA, nombre));
    const [anchoMini, altoMini] = medidas(join(CARPETA, "mini", nombre));
    assert.ok(ancho <= 1280, nombre);
    assert.equal(anchoMini, Math.min(ancho, 640), nombre);
    assert.ok(Math.abs(altoMini - (alto * anchoMini) / ancho) <= 1, nombre);
  }
});

test("portadas: las rutas escritas en el HTML existen y la franja tiene sus estilos en el <head>", () => {
  const rutas = leerScript("index.html").match(/img\/juegos\/[^"\s]+/g);
  assert.ok(rutas.length >= 3);
  for (const ruta of rutas) assert.ok(existsSync(join(RAIZ, ruta)), ruta);
  // Sin esta hoja desde el principio, la franja se pinta un instante sin estilos.
  assert.match(leerScript("catalogo.html").split("</head>")[0], /href="css\/catalogo-franja\.css"/);
});

const ejecutable = buscarChrome();

describe("Imágenes y estabilidad en el navegador", { skip: ejecutable ? false : "No se encontró Chrome (usar CHROME_PATH)" }, () => {
  let chrome, http, origen;

  before(async () => {
    http = createServer(async (req, res) => {
      const relativa = decodeURIComponent(new URL(req.url, "http://localhost").pathname).slice(BASE.length);
      const tipo = TIPOS[extname(relativa)];
      try {
        if (!tipo || relativa.startsWith(".")) throw new Error("no permitido");
        const contenido = await readFile(join(RAIZ, relativa));
        if (extname(relativa) === ".js") await new Promise((r) => setTimeout(r, 250));
        res.writeHead(200, { "content-type": tipo, "cache-control": "no-store" }).end(contenido);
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

  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  async function abrir(archivo, { ancho = 1280, alto = 800, densidad = 1, antes } = {}) {
    const pagina = await chrome.nuevaPagina({ ancho, alto, permitir: origen });
    if (ancho < 600 || densidad !== 1) {
      await pagina.cdp("Emulation.setDeviceMetricsOverride", { width: ancho, height: alto, deviceScaleFactor: densidad, mobile: ancho < 600 });
    }
    if (antes) await pagina.cdp("Page.addScriptToEvaluateOnNewDocument", { source: antes });
    await pagina.ir(origen + BASE + archivo);
    await espera(500);
    return pagina;
  }

  // Rutas (relativas a img/juegos/) de las portadas que muestra un selector.
  const portadas = (pagina, selector) => pagina.evaluar(
    `[...document.querySelectorAll(${JSON.stringify(selector)})].map((i) => (i.currentSrc || i.src).split("/img/juegos/")[1])`);
  const sonMiniaturas = (lista, donde) => {
    assert.ok(lista.length > 0, donde);
    for (const ruta of lista) assert.match(ruta, /^mini\/[^/]+\.webp$/, donde);
  };

  test("las tarjetas y portadas pequeñas usan miniaturas", async () => {
    for (const [archivo, selector] of [
      ["index.html", ".inicio-juego-marco img"],
      ["catalogo.html", ".tarjeta-juego img"],
      ["catalogo.html", ".pp-portada img"],
      ["generos.html", ".genero-portada img"],
      ["consolas.html", ".plataforma-visual img"],
      ["recomendaciones.html", ".reco-tarjeta img"],
      ["favoritos.html", ".favorito-tarjeta img"],
      ["ficha.html?id=1", ".similar-tarjeta img"],
    ]) {
      const pagina = await abrir(archivo, { antes: `localStorage.setItem("gamecodex-favoritos", "[1,2]")` });
      sonMiniaturas(await portadas(pagina, selector), `${archivo} ${selector}`);
      assert.deepEqual(pagina.peticiones.filter((u) => u.endsWith(".jpg")), [], archivo);
      assert.deepEqual(pagina.excepciones, [], archivo);
      await pagina.evaluar("localStorage.clear()");
      await pagina.cerrar();
    }
  });

  test("Inicio: la escena usa miniatura o portada completa según la densidad de pantalla", async () => {
    for (const [densidad, patron] of [[1, /^mini\//], [2, /^[^/]+\.webp$/]]) {
      const pagina = await abrir("index.html", { densidad });
      const escena = await portadas(pagina, ".inicio-portada");
      assert.equal(escena.length, 3);
      for (const ruta of escena) assert.match(ruta, patron, `densidad ${densidad}`);
      await pagina.cerrar();
    }
  });

  test("Ficha: la portada principal es la completa, con prioridad y dimensiones", async () => {
    const pagina = await abrir("ficha.html?id=1");
    const r = await pagina.ejecutar(() => {
      const img = document.querySelector(".ficha-portada img");
      return [img.src.split("/img/juegos/")[1], img.getAttribute("fetchpriority"), img.getAttribute("width"), img.getAttribute("height")];
    });
    assert.deepEqual(r, ["minecraft.webp", "high", "1280", "720"]);
    await pagina.cerrar();
  });

  test("Géneros: las portadas fuera de la pantalla no cambian", async () => {
    const pagina = await abrir("generos.html");
    const r = await pagina.evaluar(`(async () => {
      const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
      // Se recorren todas las tarjetas para que entren y carguen su primera portada.
      for (const tarjeta of document.querySelectorAll(".genero-card")) {
        tarjeta.scrollIntoView({ behavior: "instant", block: "center" });
        await pausa(80);
      }
      await pausa(600);
      scrollTo({ top: 0, behavior: "instant" });
      await pausa(2000); // terminan los cambios que ya estaban programados
      const cambiadas = [];
      window.mostrarPortada = (estado) => cambiadas.push(estado.tarjeta);
      rotarPortadas();
      await pausa(1800);
      return {
        cambiadas: cambiadas.length,
        fuera: cambiadas.filter((t) => { const c = t.getBoundingClientRect(); return c.bottom < 0 || c.top > innerHeight; }).length,
      };
    })()`);
    assert.ok(r.cambiadas > 0, "las visibles siguen rotando");
    assert.equal(r.fuera, 0);
    await pagina.cerrar();
  });

  test("el contenido no salta al cargar y el pie termina visible", async () => {
    const observar = `window.__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true });`;
    for (const archivo of [
      "index.html", "catalogo.html", "generos.html", "recomendaciones.html", "favoritos.html",
      "ficha.html?id=1", "ficha.html?id=9999", "curiosidades.html",
    ]) {
      for (const ancho of [412, 1280]) {
        const pagina = await abrir(archivo, { ancho, antes: observar });
        await espera(400);
        const [cls, pie] = await pagina.evaluar(`[window.__cls, getComputedStyle(document.getElementById("pie-pagina")).display]`);
        assert.ok(cls < 0.1, `${archivo} a ${ancho}px: CLS ${cls.toFixed(3)}`);
        assert.notEqual(pie, "none", archivo);
        await pagina.cerrar();
      }
    }
  });
});
