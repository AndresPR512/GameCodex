// Chrome sin interfaz para probar las páginas reales, sin dependencias:
// se controla con el protocolo de depuración (CDP) mediante el WebSocket que
// trae Node. Toda la red http(s)/ws queda BLOQUEADA en el navegador; las
// peticiones que se intenten se anotan para comprobarlas.
//
// Chrome se busca en CHROME_PATH o en las rutas habituales. Si no hay, las
// pruebas que lo usan se omiten (skip) con un aviso.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function buscarChrome() {
  const local = process.env.LOCALAPPDATA;
  const candidatos = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    local && join(local, "Google/Chrome/Application/chrome.exe"),
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  ];
  return candidatos.find((c) => c && existsSync(c)) ?? null;
}

const TECLAS = {
  Tab: { key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 },
  Enter: { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" },
  Space: { key: " ", code: "Space", windowsVirtualKeyCode: 32, text: " " },
  ArrowUp: { key: "ArrowUp", code: "ArrowUp", windowsVirtualKeyCode: 38 },
  ArrowDown: { key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 },
  ArrowLeft: { key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 },
  ArrowRight: { key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 },
  a: { key: "a", code: "KeyA", windowsVirtualKeyCode: 65, text: "a" },
  b: { key: "b", code: "KeyB", windowsVirtualKeyCode: 66, text: "b" },
};

export async function abrirChrome(ejecutable) {
  const perfil = mkdtempSync(join(tmpdir(), "gamecodex-chrome-"));
  const proceso = spawn(ejecutable, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${perfil}`,
    "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-sync",
    "--disable-background-networking", "--disable-component-update", "--mute-audio",
    "--autoplay-policy=no-user-gesture-required", "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });
  const terminado = new Promise((r) => proceso.once("exit", r));

  const direccion = await new Promise((resolver, rechazar) => {
    let texto = "";
    const limite = setTimeout(() => rechazar(new Error("Chrome no arrancó a tiempo")), 30000);
    proceso.stderr.on("data", (d) => {
      texto += d;
      const m = texto.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(limite); resolver(m[1]); }
    });
    proceso.once("exit", (c) => { clearTimeout(limite); rechazar(new Error(`Chrome terminó (${c})`)); });
  });

  const ws = new WebSocket(direccion);
  await new Promise((r, x) => { ws.onopen = r; ws.onerror = () => x(new Error("Sin conexión con Chrome")); });
  let siguienteId = 0;
  const pendientes = new Map();
  const oyentes = new Set();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pendientes.has(m.id)) {
      const { resolver, rechazar } = pendientes.get(m.id);
      pendientes.delete(m.id);
      if (m.error) rechazar(new Error(m.error.message)); else resolver(m.result);
    } else if (m.method) {
      for (const f of oyentes) f(m);
    }
  };
  const enviar = (method, params = {}, sessionId) => new Promise((resolver, rechazar) => {
    const id = ++siguienteId;
    pendientes.set(id, { resolver, rechazar });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

  return {
    // permitir: un origen local (http://127.0.0.1:puerto) al que SÍ se deja
    // llegar; el resto de http(s) se sigue bloqueando (Fetch.requestPaused).
    async nuevaPagina({ ancho = 1280, alto = 900, permitir = null } = {}) {
      const { targetId } = await enviar("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await enviar("Target.attachToTarget", { targetId, flatten: true });
      const s = (method, params) => enviar(method, params, sessionId);
      const pagina = { peticiones: [], excepciones: [], consola: [] };
      const esperas = [];
      oyentes.add((m) => {
        if (m.sessionId !== sessionId) return;
        const p = m.params;
        if (m.method === "Network.requestWillBeSent") pagina.peticiones.push(p.request.url);
        if (m.method === "Runtime.exceptionThrown") {
          pagina.excepciones.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
        }
        if (m.method === "Runtime.consoleAPICalled") {
          pagina.consola.push({ tipo: p.type, texto: p.args.map((a) => a.value ?? a.description ?? "").join(" ") });
        }
        if (m.method === "Fetch.requestPaused") {
          const permitida = permitir && new URL(p.request.url).origin === permitir;
          s(permitida ? "Fetch.continueRequest" : "Fetch.failRequest",
            permitida ? { requestId: p.requestId } : { requestId: p.requestId, errorReason: "BlockedByClient" }).catch(() => {});
        }
        for (const espera of esperas.splice(0)) {
          if (espera.metodo === m.method) espera.resolver(); else esperas.push(espera);
        }
      });
      const evento = (metodo) => new Promise((resolver) => esperas.push({ metodo, resolver }));

      await s("Page.enable");
      await s("Runtime.enable");
      await s("Network.enable");
      if (permitir) {
        await s("Network.setBlockedURLs", { urls: ["ws://*", "wss://*"] });
        await s("Fetch.enable", { patterns: [{ urlPattern: "http*" }] });
      } else {
        await s("Network.setBlockedURLs", { urls: ["http://*", "https://*", "ws://*", "wss://*"] });
      }
      await s("Emulation.setFocusEmulationEnabled", { enabled: true });
      await s("Emulation.setDeviceMetricsOverride", { width: ancho, height: alto, deviceScaleFactor: 1, mobile: false });

      pagina.ir = async (url) => {
        const cargada = evento("Page.loadEventFired");
        await s("Page.navigate", { url });
        await cargada;
      };
      // Evalúa una expresión (puede devolver una promesa) y devuelve su valor JSON.
      pagina.evaluar = async (expresion) => {
        const r = await s("Runtime.evaluate", { expression: expresion, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) {
          throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        }
        return r.result.value;
      };
      // Ejecuta en la página la función "fn" con "args" (serializables).
      pagina.ejecutar = (fn, args) => pagina.evaluar(`(${fn.toString()})(${JSON.stringify(args ?? null)})`);
      // Pulsa una tecla real (llega como evento de teclado de confianza).
      pagina.tecla = async (nombre) => {
        const t = TECLAS[nombre];
        await s("Input.dispatchKeyEvent", { type: "keyDown", ...t });
        await s("Input.dispatchKeyEvent", { type: "keyUp", key: t.key, code: t.code, windowsVirtualKeyCode: t.windowsVirtualKeyCode });
      };
      pagina.tamano = (w, h) => s("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
      // Captura PNG de la página entera (para revisar el diseño a mano).
      pagina.captura = async () =>
        Buffer.from((await s("Page.captureScreenshot", { format: "png", captureBeyondViewport: true })).data, "base64");
      // Orden directa del protocolo (emular preferencias, ratón, etc.).
      pagina.cdp = s;
      pagina.cerrar = () => enviar("Target.closeTarget", { targetId });
      return pagina;
    },

    async cerrar() {
      try { await enviar("Browser.close"); } catch { /* ya cerrado */ }
      ws.close();
      await Promise.race([terminado, new Promise((r) => setTimeout(r, 5000))]);
      if (proceso.exitCode === null) proceso.kill();
      rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    },
  };
}
