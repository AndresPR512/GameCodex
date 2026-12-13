// Servidor web local (127.0.0.1, puerto libre) para probar el modo
// competitivo en Chrome sin conectarse con Supabase:
// - Sirve SOLO trivia.html y las carpetas css/, js/, audio/ e img/ (nunca
//   supabase/, node_modules/, pruebas/ ni archivos ocultos).
// - js/trivia-config.js se sirve con la URL de este servidor y la clave
//   ficticia, sustituidas en memoria: el archivo del disco no se toca.
// - Las rutas de la API se pasan al backend local (supabase-local.mjs):
//   la misma Edge Function y el mismo SQL que en producción, en PGlite.
// - servidor.fallar(accion, cuerpo) permite simular fallos de red:
//   "red" (no llega al servidor) o "perder" (llega y se aplica, pero la
//   respuesta se pierde).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fijarConfiguracion, FICTICIA, SIN_CONFIGURAR } from "./navegador.mjs";
import { URL_PRUEBAS } from "./supabase-local.mjs";

const RAIZ = resolve(import.meta.dirname, "../..");
const CARPETAS = ["css", "js", "audio", "img"];
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mp3": "audio/mpeg", ".wav": "audio/wav", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon",
};
const API = ["/functions/v1/trivia", "/rest/v1/rpc/trivia_ranking"];
const CABECERAS = ["apikey", "authorization", "content-type"];

// Ruta del disco si la URL pide un archivo permitido; null si no.
function archivoPermitido(raiz, ruta) {
  let relativa;
  try { relativa = decodeURIComponent(ruta).replace(/^\/+/, ""); } catch { return null; }
  if (relativa.split("/").some((parte) => parte === ".." || parte.startsWith("."))) return null;
  if (relativa !== "trivia.html" && !CARPETAS.some((c) => relativa.startsWith(c + "/"))) return null;
  const absoluta = resolve(raiz, relativa);
  return absoluta.startsWith(raiz + sep) ? absoluta : null;
}

function leerCuerpo(req) {
  return new Promise((resolver, rechazar) => {
    const partes = [];
    req.on("data", (d) => partes.push(d));
    req.on("end", () => resolver(Buffer.concat(partes).toString("utf8")));
    req.on("error", rechazar);
  });
}

/** Abre el servidor. "entorno": resultado de crearSupabaseLocal(). */
export async function abrirServidorWeb(entorno, { raiz = RAIZ } = {}) {
  const servidor = {
    origen: "",
    api: [],          // Acciones que llegaron a la API, en orden ("iniciar", "ranking"…).
    fallar: null,     // (accion, cuerpo) => "red" | "perder" | null
    sinConfigurar: false, // true: trivia-config.js se sirve con los marcadores (competitivo deshabilitado).
  };

  async function atenderApi(req, res, ruta) {
    const cuerpo = await leerCuerpo(req);
    let accion = "ranking";
    try { accion = JSON.parse(cuerpo).accion ?? "ranking"; } catch { /* lo valida el backend */ }
    servidor.api.push(accion);
    const fallo = servidor.fallar?.(accion, cuerpo) ?? null;
    if (fallo === "red") return req.socket.destroy();
    const cabeceras = {};
    for (const nombre of CABECERAS) if (req.headers[nombre]) cabeceras[nombre] = req.headers[nombre];
    const respuesta = await entorno.fetch(URL_PRUEBAS + ruta, { method: req.method, headers: cabeceras, body: cuerpo });
    const texto = await respuesta.text();
    if (fallo === "perder") return req.socket.destroy();
    res.writeHead(respuesta.status, { "content-type": respuesta.headers.get("content-type") ?? "application/json" });
    res.end(texto);
  }

  async function atenderArchivo(res, ruta) {
    const archivo = archivoPermitido(raiz, ruta);
    if (!archivo) { res.writeHead(404).end(); return; }
    let contenido;
    try { contenido = await readFile(archivo); } catch { res.writeHead(404).end(); return; }
    if (ruta === "/js/trivia-config.js") {
      contenido = fijarConfiguracion(contenido.toString("utf8"),
        servidor.sinConfigurar ? SIN_CONFIGURAR : { url: servidor.origen, clave: FICTICIA.clave });
    }
    res.writeHead(200, { "content-type": TIPOS[extname(archivo).toLowerCase()] ?? "application/octet-stream", "cache-control": "no-store" });
    res.end(contenido);
  }

  const http = createServer((req, res) => {
    // Sin conexiones reutilizadas: así Chrome no repite por su cuenta una
    // petición cuyo socket se cerró a propósito (fallos "red" y "perder").
    res.setHeader("connection", "close");
    const ruta = new URL(req.url, "http://localhost").pathname;
    const tarea = API.includes(ruta) && req.method === "POST" ? atenderApi(req, res, ruta)
      : req.method === "GET" ? atenderArchivo(res, ruta)
        : Promise.resolve(res.writeHead(405).end());
    tarea.catch(() => { if (!res.headersSent) res.writeHead(500).end(); else res.destroy(); });
  });
  await new Promise((r) => http.listen(0, "127.0.0.1", r));
  servidor.origen = `http://127.0.0.1:${http.address().port}`;
  servidor.cerrar = () => new Promise((r) => { http.closeAllConnections(); http.close(r); });
  return servidor;
}
