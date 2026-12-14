// Pulido final: recursos del sitio, código Konami, búsqueda y filtros,
// animaciones, favoritos y ajustes de diseño, en Chrome sin interfaz.
// El sitio se sirve bajo /GameCodex/ y distingue mayúsculas, como en GitHub
// Pages. El resto de la red queda bloqueada.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { abrirChrome, buscarChrome } from "./apoyo/chrome.mjs";
import { cargarScripts, leerScript } from "./apoyo/navegador.mjs";

const RAIZ = resolve(import.meta.dirname, "..");
const BASE = "/GameCodex/";
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg", ".wav": "audio/wav", ".glb": "model/gltf-binary",
};
const PUBLICAS = [
  "index.html", "catalogo.html", "ficha.html?id=1", "ficha.html?id=9999", "favoritos.html", "generos.html",
  "consolas.html", "recomendaciones.html", "curiosidades.html", "trivia.html",
];
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

// ¿Existe la ruta escrita exactamente así? (Windows no distingue mayúsculas; Pages sí)
function existeExacto(ruta) {
  let carpeta = RAIZ;
  return ruta.split("/").every((parte) => {
    const esta = existsSync(carpeta) && readdirSync(carpeta).includes(parte);
    carpeta = join(carpeta, parte);
    return esta;
  });
}

test("las imágenes de los datos existen con el nombre exacto", () => {
  const datos = (archivo, nombre) => {
    const codigo = `${leerScript(archivo)}\nwindow.resultado = ${nombre};`;
    return cargarScripts([archivo], { codigo: { [archivo]: codigo } }).resultado;
  };
  for (const [archivo, nombre] of [
    ["js/juegos.js", "juegos"],
    ["js/curiosidades-datos.js", "CURIOSIDADES_DATOS"],
    ["js/trucos-datos.js", "TRUCOS_DATOS"],
  ]) {
    const faltan = Array.from(datos(archivo, nombre)).map((d) => d.imagen).filter((i) => i && !existeExacto(i));
    assert.deepEqual(faltan, [], archivo);
  }
});

const ejecutable = buscarChrome();

describe("Pulido final", { skip: ejecutable ? false : "No se encontró Chrome (usar CHROME_PATH)" }, () => {
  let chrome, http, origen;
  let faltantes = [];

  before(async () => {
    http = createServer(async (req, res) => {
      const ruta = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      const relativa = ruta.startsWith(BASE) ? ruta.slice(BASE.length) : "";
      if (!relativa || relativa.startsWith(".") || !TIPOS[extname(relativa)] || !existeExacto(relativa)) {
        faltantes.push(ruta);
        return res.writeHead(404).end();
      }
      res.writeHead(200, { "content-type": TIPOS[extname(relativa)], "cache-control": "no-store" })
        .end(await readFile(join(RAIZ, relativa)));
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

  const espera = (ms = 400) => new Promise((r) => setTimeout(r, ms));

  async function abrir(archivo, { ancho = 1280, alto = 800, reducido = false, sinObservador = false } = {}) {
    const pagina = await chrome.nuevaPagina({ ancho, alto, permitir: origen });
    if (ancho < 600) await pagina.tamano(ancho, alto);
    await pagina.cdp("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: reducido ? "reduce" : "no-preference" }],
    });
    if (sinObservador) {
      await pagina.cdp("Page.addScriptToEvaluateOnNewDocument", { source: "delete window.IntersectionObserver;" });
    }
    await pagina.ir(origen + BASE + archivo);
    return pagina;
  }

  const teclas = async (pagina, lista) => { for (const t of lista) await pagina.tecla(t); };
  const enfocar = (pagina, selector) => pagina.evaluar(`document.querySelector(${JSON.stringify(selector)}).focus({ preventScroll: true })`);
  const texto = (pagina, selector) => pagina.evaluar(`document.querySelector(${JSON.stringify(selector)}).textContent.trim()`);

  // ---------- Todas las páginas ----------
  for (const archivo of PUBLICAS) {
    test(`${archivo}: sin 404, sin excepciones, sin desbordes, con favicon y descripción`, async () => {
      for (const ancho of [360, 1280]) {
        faltantes = [];
        const pagina = await abrir(archivo, { ancho, reducido: true });
        const rotas = await pagina.evaluar(`(async () => {
          const imagenes = [...document.querySelectorAll("img")];
          imagenes.forEach((i) => { i.loading = "eager"; });
          await Promise.all(imagenes.map((i) => i.complete || new Promise((r) => { i.onload = i.onerror = r; })));
          return imagenes.filter((i) => i.isConnected && !i.naturalWidth).map((i) => i.src);
        })()`);
        await espera(200);
        const datos = await pagina.ejecutar(() => ({
          icono: document.querySelector('link[rel="icon"]')?.getAttribute("href"),
          descripcion: document.querySelector('meta[name="description"]')?.content ?? "",
          sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          enlaces: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
        }));
        const contexto = `${archivo} a ${ancho}px`;
        assert.deepEqual(rotas, [], contexto);
        assert.deepEqual(faltantes, [], contexto);
        assert.deepEqual(pagina.excepciones, [], contexto);
        assert.deepEqual(pagina.consola.filter((c) => c.tipo === "error"), [], contexto);
        assert.equal(datos.icono, "img/favicon.svg", contexto);
        assert.ok(datos.descripcion.length > 20, `falta la descripción: ${contexto}`);
        assert.ok(datos.sobra <= 0, `desborde horizontal de ${datos.sobra}px: ${contexto}`);
        for (const enlace of new Set(datos.enlaces)) {
          if (/^(https?:|mailto:|#)/.test(enlace)) continue;
          const destino = enlace.split(/[?#]/)[0];
          assert.ok(!destino || existeExacto(destino), `enlace roto ${enlace}: ${contexto}`);
        }
        await pagina.cerrar();
      }
    });
  }

  // ---------- Código Konami ----------
  const mando = (pagina) => pagina.ejecutar(() => ({
    estado: document.getElementById("estado-secuencia").textContent.trim(),
    led: document.getElementById("led-estado").className,
    sala: !document.getElementById("sala-trucos").hidden,
    trucos: document.querySelectorAll(".tarjeta-truco").length,
    y: Math.round(window.scrollY),
  }));

  test("Konami: las flechas desplazan la página y no encienden la luz roja", async () => {
    const pagina = await abrir("curiosidades.html");
    await teclas(pagina, ["ArrowDown", "ArrowDown", "ArrowDown"]);
    await espera(700);
    const r = await mando(pagina);
    assert.ok(r.y > 0, "las flechas no desplazan");
    assert.equal(r.estado, "Esperando entrada...");
    assert.equal(r.led, "led-estado");
    await pagina.cerrar();
  });

  test("Konami: con el foco en el control las flechas no desplazan y sí cuentan", async () => {
    const pagina = await abrir("curiosidades.html");
    await enfocar(pagina, ".dpad-up");
    const antes = (await mando(pagina)).y;
    await teclas(pagina, ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown"]);
    await espera(500);
    const r = await mando(pagina);
    assert.equal(r.y, antes);
    assert.match(r.estado, /Progreso \(4\/10\)/);
    await pagina.cerrar();
  });

  test("Konami: el buscador conserva sus teclas", async () => {
    const pagina = await abrir("curiosidades.html");
    await enfocar(pagina, "#buscador-curiosidades");
    await teclas(pagina, KONAMI);
    const r = await mando(pagina);
    assert.equal(r.estado, "Esperando entrada...");
    assert.equal(r.sala, false);
    assert.equal(await pagina.evaluar(`document.getElementById("buscador-curiosidades").value`), "ba");
    await pagina.cerrar();
  });

  test("Konami: con el teclado abre la sala, carga sus 20 trucos y Reiniciar la cierra", async () => {
    faltantes = [];
    const pagina = await abrir("curiosidades.html");
    await teclas(pagina, KONAMI);
    await espera(1500);
    let r = await mando(pagina);
    assert.deepEqual([r.sala, r.trucos, r.led], [true, 20, "led-estado exito"]);
    const rotas = await pagina.evaluar(`(async () => {
      const imagenes = [...document.querySelectorAll(".truco-imagen")];
      imagenes.forEach((i) => { i.loading = "eager"; });
      await Promise.all(imagenes.map((i) => i.complete || new Promise((r) => { i.onload = i.onerror = r; })));
      return imagenes.filter((i) => !i.naturalWidth).length + 20 - document.querySelectorAll(".truco-imagen").length;
    })()`);
    assert.equal(rotas, 0);
    assert.deepEqual(faltantes, []);
    // La entrada termina con todas las tarjetas visibles
    assert.equal(await pagina.evaluar(`[...document.querySelectorAll(".tarjeta-truco")].every((t) => getComputedStyle(t).opacity === "1")`), true);

    await enfocar(pagina, "#btn-reiniciar-mando");
    await pagina.tecla("Enter");
    r = await mando(pagina);
    assert.deepEqual([r.sala, r.estado], [false, "Esperando entrada..."]);
    assert.deepEqual(pagina.excepciones, []);
    await pagina.cerrar();
  });

  test("Konami: los botones del control funcionan con Enter y Espacio", async () => {
    const pagina = await abrir("curiosidades.html", { ancho: 360, alto: 700 });
    for (const [i, entrada] of ["UP", "UP", "DOWN", "DOWN", "LEFT", "RIGHT", "LEFT", "RIGHT", "B", "A"].entries()) {
      await enfocar(pagina, `[data-input="${entrada}"]`);
      await pagina.tecla(i % 2 ? "Space" : "Enter");
    }
    const r = await mando(pagina);
    assert.deepEqual([r.sala, r.trucos], [true, 20]);
    await pagina.cerrar();
  });

  // ---------- Búsqueda y filtros ----------
  const buscar = (pagina, valor) => pagina.ejecutar((v) => {
    const campo = document.getElementById("buscador-curiosidades");
    campo.value = v;
    campo.dispatchEvent(new Event("input"));
    return {
      total: document.querySelectorAll(".tarjeta-curiosidad").length,
      contador: document.getElementById("contador-resultados").textContent,
    };
  }, valor);

  test("Curiosidades: la búsqueda ignora tildes y mayúsculas", async () => {
    const pagina = await abrir("curiosidades.html");
    for (const [sin, con] of [["pokemon", "Pokémon"], ["records", "RÉCORDS"]]) {
      const a = await buscar(pagina, sin);
      assert.ok(a.total > 0, `sin resultados: ${sin}`);
      assert.deepEqual(await buscar(pagina, con), a);
    }
    const nada = await buscar(pagina, "zzzz");
    assert.deepEqual(nada, { total: 0, contador: "Mostrando 0 curiosidades" });
    assert.equal((await buscar(pagina, "")).total, 40);
    await pagina.cerrar();
  });

  test("Curiosidades: filtrar con teclado conserva el foco y marca la categoría", async () => {
    const pagina = await abrir("curiosidades.html");
    const estado = () => pagina.ejecutar(() => ({
      foco: document.activeElement.dataset.cat ?? document.activeElement.tagName,
      actual: [...document.querySelectorAll("#curio-nav [aria-current]")].map((c) => c.dataset.cat),
      secciones: document.querySelectorAll("#curio-lista > section").length,
      tarjetas: document.querySelectorAll(".tarjeta-curiosidad").length,
    }));

    await enfocar(pagina, '[data-cat="historia-de-la-industria"]');
    await pagina.tecla("Enter");
    assert.deepEqual(await estado(), {
      foco: "historia-de-la-industria", actual: ["historia-de-la-industria"], secciones: 1, tarjetas: 8,
    });
    // La búsqueda se combina con la categoría elegida
    assert.ok((await buscar(pagina, "atari")).total < 8);
    await buscar(pagina, "");

    await enfocar(pagina, '[data-cat="todas"]');
    await pagina.tecla("Enter");
    assert.deepEqual(await estado(), { foco: "todas", actual: ["todas"], secciones: 5, tarjetas: 40 });
    await pagina.cerrar();
  });

  test("Curiosidades: con el ratón, el filtro lleva a la categoría", async () => {
    const pagina = await abrir("curiosidades.html");
    await pagina.evaluar(`document.querySelector('[data-cat="records-y-cultura"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }))`);
    await espera(1200);
    const [arriba, barra] = await pagina.evaluar(`[document.getElementById("records-y-cultura").getBoundingClientRect().top,
      document.querySelector(".barra-superior").getBoundingClientRect().bottom]`);
    assert.ok(arriba >= barra - 1 && arriba < 300, `la sección quedó en ${arriba}`);
    assert.equal(await pagina.evaluar("location.hash"), "#records-y-cultura");
    await pagina.cerrar();
  });

  test("Curiosidades: solo el contador se anuncia al buscar", async () => {
    const pagina = await abrir("curiosidades.html");
    assert.equal(await pagina.evaluar(`document.getElementById("curio-lista").hasAttribute("aria-live")`), false);
    assert.equal(await pagina.evaluar(`document.getElementById("contador-resultados").getAttribute("role")`), "status");
    await pagina.cerrar();
  });

  // ---------- Animaciones ----------
  const ocultos = (pagina, selector) => pagina.evaluar(
    `[...document.querySelectorAll(${JSON.stringify(selector)})].filter((e) => getComputedStyle(e).opacity !== "1").length`);

  for (const [archivo, selector] of [
    ["curiosidades.html", ".tarjeta-curiosidad, #curio-lista .encabezado-seccion, .konami-bonus"],
    ["recomendaciones.html", ".reco-item, #reco-lista .encabezado-seccion"],
  ]) {
    test(`${archivo}: las tarjetas aparecen al desplazarse`, async () => {
      const pagina = await abrir(archivo);
      await espera(1500);
      assert.ok(await ocultos(pagina, selector) > 0, "no hay entrada progresiva");
      await pagina.evaluar(`(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) {
          window.scrollTo({ top: y, behavior: "instant" });
          await new Promise((r) => setTimeout(r, 40));
        }
      })()`);
      await espera(1800);
      assert.equal(await ocultos(pagina, selector), 0);
      assert.deepEqual(pagina.excepciones, []);
      await pagina.cerrar();
    });

    for (const [caso, opciones] of [["con movimiento reducido", { reducido: true }], ["sin IntersectionObserver", { sinObservador: true }]]) {
      test(`${archivo}: ${caso} todo se ve sin desplazarse`, async () => {
        const pagina = await abrir(archivo, opciones);
        await espera(opciones.reducido ? 100 : 1000);
        assert.equal(await pagina.evaluar(`document.querySelectorAll(".revelar").length`), 0);
        assert.equal(await ocultos(pagina, selector), 0);
        assert.deepEqual(pagina.excepciones, []);
        await pagina.cerrar();
      });
    }
  }

  test("Tops: el número de posición se anima solo en la lista numerada", async () => {
    const pagina = await abrir("recomendaciones.html");
    await pagina.evaluar(`document.querySelector(".reco-item").scrollIntoView({ behavior: "instant", block: "center" })`);
    await espera(200);
    assert.equal(await pagina.evaluar(`getComputedStyle(document.querySelector(".reco-posicion")).animationName`), "reco-posicion-entra");
    assert.equal(await pagina.evaluar(`document.querySelectorAll(".reco-posicion").length`), 8);
    await pagina.cerrar();
  });

  for (const [archivo, tarjeta] of [["curiosidades.html", ".tarjeta-curiosidad"], ["recomendaciones.html", ".reco-tarjeta"]]) {
    test(`${archivo}: la tarjeta se eleva con el cursor y solo ella anima su borde`, async () => {
      const pagina = await abrir(archivo);
      await pagina.evaluar(`document.querySelector("${tarjeta}").scrollIntoView({ behavior: "instant", block: "center" })`);
      await espera(1200);
      const bordes = `[...document.querySelectorAll("${tarjeta}")].filter((t) => getComputedStyle(t, "::before").animationName !== "none").length`;
      assert.equal(await pagina.evaluar(bordes), 0, "hay bordes animados sin interacción");
      const [x, y] = await pagina.evaluar(`(() => { const c = document.querySelector("${tarjeta}").getBoundingClientRect();
        return [c.left + c.width / 2, c.top + c.height / 2]; })()`);
      await pagina.cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
      await espera(700);
      assert.equal(await pagina.evaluar(`new DOMMatrix(getComputedStyle(document.querySelector("${tarjeta}")).transform).m42`), -6);
      assert.equal(await pagina.evaluar(bordes), 1);
      await pagina.cerrar();
    });
  }

  // ---------- Ajustes de diseño ----------
  test("Ficha: deja margen a los lados y se alinea con el header", async () => {
    for (const [ancho, margen] of [[360, 16], [768, 24], [1280, null]]) {
      const pagina = await abrir("ficha.html?id=1", { ancho });
      const izquierda = (selector) => pagina.evaluar(`document.querySelector("${selector}").getBoundingClientRect().left`);
      const volver = await izquierda(".ficha-volver");
      if (margen) assert.equal(volver, margen, `a ${ancho}px`);
      else {
        const logo = await izquierda(".barra-contenido > .menu-logo");
        assert.ok(Math.abs(volver - logo) <= 1, `ficha ${volver} y header ${logo}`);
      }
      await pagina.cerrar();
    }
  });

  test("Inicio: los tres pilares caben en celular", async () => {
    for (const ancho of [320, 360, 600, 768]) {
      const pagina = await abrir("index.html", { ancho, reducido: true });
      const fuera = await pagina.ejecutar(() => [...document.querySelectorAll(".inicio-pilar :is(h3, p)")].filter((e) => {
        const rango = document.createRange();
        rango.selectNodeContents(e);
        const caja = e.closest(".inicio-pilar").getBoundingClientRect();
        return [...rango.getClientRects()].some((r) => r.left < caja.left - 0.5 || r.right > caja.right + 0.5);
      }).map((e) => e.textContent));
      assert.deepEqual(fuera, [], `a ${ancho}px`);
      await pagina.cerrar();
    }
  });

  test("Catálogo: el texto de los selectores no se corta", async () => {
    for (const ancho of [360, 768, 960, 1024, 1280]) {
      const pagina = await abrir("catalogo.html", { ancho, reducido: true });
      const cortados = await pagina.evaluar(`(async () => {
        await document.fonts.ready;
        const lienzo = document.createElement("canvas").getContext("2d");
        return [...document.querySelectorAll(".filtro-campo select")].filter((s) => {
          const e = getComputedStyle(s);
          lienzo.font = e.fontWeight + " " + e.fontSize + " " + e.fontFamily;
          // 24 px reservados para la flecha del navegador
          const libre = s.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight) - 24;
          return lienzo.measureText(s.selectedOptions[0].textContent).width > libre;
        }).map((s) => s.selectedOptions[0].textContent + " (" + s.clientWidth + "px)");
      })()`);
      assert.deepEqual(cortados, [], `a ${ancho}px`);
      if (ancho === 1280) {
        const filas = await pagina.ejecutar(() => new Set([...document.querySelector(".catalogo-herramientas").children]
          .map((c) => Math.round(c.getBoundingClientRect().bottom))).size);
        assert.equal(filas, 1, "buscador, filtros y botón en una sola fila");
      }
      await pagina.cerrar();
    }
  });

  test("Géneros: sin texto de relleno", async () => {
    const pagina = await abrir("generos.html", { reducido: true });
    const r = await pagina.ejecutar(() => {
      const tarjetas = [...document.querySelectorAll(".genero-card")];
      return {
        relleno: /próximamente|presente en el catálogo/i.test(document.getElementById("generos-lista").textContent),
        conCaracteristicas: tarjetas.filter((t) => t.querySelector(".genero-caracteristicas")).length,
        vacias: tarjetas.filter((t) => t.querySelector(".genero-caracteristicas:empty")).length,
        total: tarjetas.length,
      };
    });
    assert.equal(r.relleno, false);
    assert.equal(r.conCaracteristicas, 12);
    assert.equal(r.vacias, 0);
    assert.ok(r.total > 12);
    await pagina.cerrar();
  });

  // ---------- Géneros: filtros plegables ----------
  const filtros = (pagina) => pagina.ejecutar(() => {
    const boton = document.querySelector(".generos-mas-filtros");
    const visibles = [...document.querySelectorAll("#generos-filtros .chip")].filter((c) => c.offsetParent);
    return {
      visibles: visibles.map((c) => c.dataset.valor),
      cantidades: visibles.slice(1).map((c) => document.getElementById(c.dataset.valor).querySelector(".genero-contador").textContent).map((t) => parseInt(t, 10)),
      activo: document.querySelector("#generos-filtros .chip.activo").dataset.valor,
      boton: boton.textContent.trim(),
      abierto: boton.getAttribute("aria-expanded"),
      tarjetas: [...document.querySelectorAll(".genero-card")].filter((t) => t.offsetParent).length,
      sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  const clic = (pagina, selector) => pagina.evaluar(`document.querySelector(${JSON.stringify(selector)}).click()`);

  test("Géneros: de entrada, Todos y los 10 con más juegos, de mayor a menor", async () => {
    const codigo = `${leerScript("js/juegos.js")}\nwindow.resultado = juegos;`;
    const catalogo = cargarScripts(["js/juegos.js"], { codigo: { "js/juegos.js": codigo } }).resultado;
    const porGenero = new Map();
    for (const juego of catalogo) for (const g of juego.genero) porGenero.set(g, (porGenero.get(g) ?? 0) + 1);
    const esperadas = [...porGenero.values()].sort((a, b) => b - a).slice(0, 10);

    const pagina = await abrir("generos.html", { reducido: true });
    const r = await filtros(pagina);
    assert.equal(r.visibles.length, 11);
    assert.equal(r.visibles[0], "todos");
    assert.deepEqual(r.cantidades, esperadas);
    assert.equal(r.boton, "Mostrar más géneros");
    assert.equal(r.abierto, "false");
    assert.equal(r.tarjetas, porGenero.size, "se deben ver todas las tarjetas");
    await pagina.cerrar();
  });

  test("Géneros: desplegar, filtrar fuera de los 10 y plegar conservando la elección", async () => {
    for (const [ancho, reducido] of [[360, true], [1280, false]]) {
      const pagina = await abrir("generos.html", { ancho, reducido });
      const total = (await filtros(pagina)).tarjetas;
      await clic(pagina, ".generos-mas-filtros");
      await espera(600);
      let r = await filtros(pagina);
      assert.equal(r.visibles.length, total + 1);
      assert.deepEqual([r.boton, r.abierto], ["Mostrar menos", "true"]);
      assert.ok(r.sobra <= 0, "desborde desplegado");

      const elegido = r.visibles.at(-1);
      await clic(pagina, `.chip[data-valor="${elegido}"]`);
      await clic(pagina, ".generos-mas-filtros");
      await espera(600);
      r = await filtros(pagina);
      assert.equal(r.visibles.length, 12, "el elegido sigue visible al plegar");
      assert.deepEqual([r.activo, r.visibles.at(-1), r.tarjetas], [elegido, elegido, 1]);

      await clic(pagina, '.chip[data-valor="todos"]');
      r = await filtros(pagina);
      assert.deepEqual([r.visibles.length, r.tarjetas], [11, total]);
      assert.deepEqual(pagina.excepciones, []);
      await pagina.cerrar();
    }
  });

  test("Géneros: el enlace directo deja su filtro a la vista y llega a la tarjeta", async () => {
    const pagina = await abrir("generos.html#cartas", { reducido: true });
    await espera(300);
    const r = await filtros(pagina);
    assert.ok(r.visibles.includes("cartas"));
    assert.equal(r.visibles.length, 12);
    assert.equal(r.activo, "todos");
    const arriba = await pagina.evaluar(`document.getElementById("cartas").getBoundingClientRect().top`);
    assert.ok(arriba >= 0 && arriba < 300, `la tarjeta quedó a ${arriba}px`);
    await pagina.cerrar();
  });

  // ---------- Catálogo ----------
  const catalogo = (pagina) => pagina.ejecutar(() => {
    const tarjetas = [...document.querySelectorAll("#catalogo-lista > .tarjeta-juego")];
    return {
      total: tarjetas.length,
      visibles: tarjetas.filter((t) => !t.classList.contains("oculto")).length,
      pendientes: tarjetas.filter((t) => t.classList.contains("anim-espera")).length,
      entrando: tarjetas.filter((t) => t.classList.contains("anim-entra")).length,
      moviendo: tarjetas.reduce((n, t) => n + t.getAnimations().filter((a) => a.id === "anim-mover").length, 0),
      primera: tarjetas[0].querySelector(".juego-titulo").textContent,
    };
  });
  const escribir = (pagina, selector, valor, evento) => pagina.ejecutar(([s, v, e]) => {
    const control = document.querySelector(s);
    control.value = v;
    control.dispatchEvent(new Event(e));
  }, [selector, valor, evento]);

  test("Catálogo: las tarjetas entran una sola vez y buscar u ordenar las reacomoda", async () => {
    const pagina = await abrir("catalogo.html");
    await pagina.evaluar(`document.getElementById("catalogo-lista").scrollIntoView({ behavior: "instant" })`);
    await espera(1500);
    let r = await catalogo(pagina);
    assert.ok(r.pendientes > 100, "las de más abajo esperan al desplazamiento");
    assert.equal(r.entrando, 0, "la entrada no debe quedarse aplicada");

    await escribir(pagina, "#catalogo-buscador", "zelda", "input");
    r = await catalogo(pagina);
    assert.ok(r.visibles > 0 && r.visibles < r.total);
    assert.ok(r.moviendo > 0 && r.moviendo < 30, `${r.moviendo} animaciones`);

    // Repetir la misma búsqueda no vuelve a animar nada
    await espera(500);
    await escribir(pagina, "#catalogo-buscador", "zelda ", "input");
    r = await catalogo(pagina);
    assert.deepEqual([r.moviendo, r.entrando], [0, 0]);

    await escribir(pagina, "#catalogo-buscador", "", "input");
    await escribir(pagina, "#catalogo-orden", "nombre-desc", "change");
    const invertido = await catalogo(pagina);
    assert.equal(invertido.visibles, invertido.total);
    assert.ok(invertido.moviendo > 0 && invertido.moviendo < 30);
    assert.deepEqual(pagina.excepciones, []);
    await pagina.cerrar();
  });

  test("Catálogo: buscar, filtrar y ordenar siguen dando el mismo resultado", async () => {
    const pagina = await abrir("catalogo.html", { reducido: true });
    const antes = await catalogo(pagina);
    await escribir(pagina, "#catalogo-filtro-genero", "Terror", "change");
    await escribir(pagina, "#catalogo-filtro-plataforma", "PC", "change");
    const terror = await catalogo(pagina);
    assert.ok(terror.visibles > 0 && terror.visibles < antes.total);
    assert.equal(await texto(pagina, "#catalogo-contador"), `${terror.visibles} de ${antes.total} videojuegos`);
    assert.equal(terror.moviendo, 0, "con movimiento reducido no hay animaciones");
    await clic(pagina, "#catalogo-restablecer");
    await escribir(pagina, "#catalogo-orden", "nombre-asc", "change");
    const ordenado = await catalogo(pagina);
    assert.equal(ordenado.visibles, antes.total);
    assert.notEqual(ordenado.primera, antes.primera);
    await pagina.cerrar();
  });

  for (const [caso, opciones] of [["con movimiento reducido", { reducido: true }], ["sin IntersectionObserver", { sinObservador: true }]]) {
    test(`Catálogo, ficha y favoritos: ${caso} nada queda oculto`, async () => {
      for (const archivo of ["catalogo.html", "ficha.html?id=1", "favoritos.html"]) {
        const pagina = await abrir(archivo, opciones);
        if (archivo === "favoritos.html") {
          await pagina.evaluar(`localStorage.setItem("gamecodex-favoritos", "[1,2]")`);
          await pagina.ir(origen + BASE + archivo);
        }
        await espera(1200);
        assert.equal(await pagina.evaluar(`document.querySelectorAll(".anim-espera").length`), 0, archivo);
        assert.equal(await ocultos(pagina, ".tarjeta-juego, .favorito-tarjeta, .ficha-dato, .ficha-info, .similar-tarjeta"), 0, archivo);
        assert.deepEqual(pagina.excepciones, [], archivo);
        await pagina.evaluar("localStorage.clear()");
        await pagina.cerrar();
      }
    });
  }

  // ---------- Ficha y favoritos ----------
  test("Ficha: sin el rótulo de sección, con el título primero y las secciones al desplazarse", async () => {
    const pagina = await abrir("ficha.html?id=1", { ancho: 360 });
    const r = await pagina.ejecutar(() => ({
      texto: document.querySelector("main").textContent,
      primero: document.querySelector(".ficha-info").firstElementChild.querySelector("h1")?.textContent,
      pendientes: document.querySelectorAll(".anim-espera").length,
    }));
    assert.doesNotMatch(r.texto, /Consultar videojuegos/);
    assert.equal(r.primero, "Minecraft");
    assert.ok(r.pendientes > 0);
    await pagina.evaluar(`(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 300) {
        window.scrollTo({ top: y, behavior: "instant" });
        await new Promise((r) => setTimeout(r, 60));
      }
    })()`);
    await espera(1500);
    assert.equal(await ocultos(pagina, ".ficha-dato, .similar-tarjeta, .ficha-similares .encabezado-seccion"), 0);
    await pagina.cerrar();
  });

  test("Favoritos: añadir desde la ficha, quitar con animación y estado vacío", async () => {
    const ficha = await abrir("ficha.html?id=1");
    await ficha.evaluar("localStorage.clear()");
    for (const id of [1, 2, 3]) {
      await ficha.ir(origen + BASE + "ficha.html?id=" + id);
      await clic(ficha, ".ficha-titulo-fila .btn-favorito");
      assert.equal(await ficha.evaluar(`document.querySelector(".btn-favorito").getAttribute("aria-pressed")`), "true");
    }
    await ficha.cerrar();

    const pagina = await abrir("favoritos.html");
    await espera(1500);
    const estado = () => pagina.ejecutar(() => ({
      tarjetas: document.querySelectorAll("#favoritos-lista .favorito-tarjeta").length,
      copias: document.querySelectorAll(".anim-fantasma").length,
      guardados: localStorage.getItem("gamecodex-favoritos"),
      contador: document.getElementById("favoritos-contador").textContent,
      foco: document.activeElement?.className ?? "",
    }));
    assert.equal((await estado()).tarjetas, 3);
    const portada = `document.querySelector("#favoritos-lista .favorito-tarjeta:last-child img")`;
    await pagina.evaluar(`window.portada = ${portada}`);

    await enfocar(pagina, "#favoritos-lista .btn-favorito");
    await pagina.tecla("Enter");
    let r = await estado();
    assert.deepEqual([r.tarjetas, r.copias, r.guardados], [2, 1, "[1,2]"]);
    assert.match(r.foco, /btn-favorito/);
    assert.ok(await pagina.evaluar(`window.portada === ${portada}`), "las tarjetas que quedan no se vuelven a crear");
    await espera(700);
    assert.equal((await estado()).copias, 0);

    await pagina.tecla("Enter");
    await pagina.tecla("Enter");
    await espera(700);
    r = await estado();
    assert.deepEqual([r.tarjetas, r.copias, r.guardados, r.contador], [0, 0, "[]", "No hay videojuegos guardados"]);
    assert.equal(r.foco, "favoritos-vacio");
    assert.deepEqual(pagina.excepciones, []);
    await pagina.evaluar("localStorage.clear()");
    await pagina.cerrar();
  });

  test("Consolas: portadas, atajos y comparador sin las fotos inexistentes", async () => {
    const pagina = await abrir("consolas.html");
    await espera(1500);
    const r = await pagina.ejecutar(() => ({
      tarjetas: document.querySelectorAll(".plataforma-card").length,
      contadores: document.querySelectorAll(".plataforma-contador").length,
      filas: document.querySelectorAll(".comparador-tabla tbody tr").length,
    }));
    assert.deepEqual([r.tarjetas, r.contadores], [5, 5]);
    assert.ok(r.filas > 5);
    await pagina.evaluar(`document.querySelector('.plataformas-atajos a[href="#xbox"]').click()`);
    await espera(900);
    assert.equal(await pagina.evaluar("location.hash"), "#xbox");
    assert.deepEqual(pagina.excepciones, []);
    await pagina.cerrar();
  });
});
