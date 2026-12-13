// Carga scripts clásicos del frontend (js/*.js) en un contexto aislado de Node
// que imita al navegador: solo existen los globales que se pasan aquí.
// Así se prueba el mismo archivo que carga trivia.html, sin dependencias.
//
// Configuración: cada carga decide qué URL y clave ve js/trivia-config.js,
// sustituyendo en memoria el VALOR de sus dos constantes, sea cual sea el que
// tenga el archivo (marcadores o datos reales). El archivo nunca se modifica.
//
// Red: el fetch del contexto está bloqueado (anota el intento y falla), y
// bloquearRedReal() hace lo mismo con el fetch de Node. Ninguna prueba puede
// salir a Internet aunque trivia-config.js tenga el proyecto real.
import vm from "node:vm";
import { readFileSync } from "node:fs";

const RAIZ = new URL("../../", import.meta.url);
const CONFIG = "js/trivia-config.js";

/** Configuración sin rellenar (los marcadores de serie). */
export const SIN_CONFIGURAR = Object.freeze({ url: "PENDIENTE_SUPABASE_URL", clave: "PENDIENTE_SUPABASE_CLAVE_PUBLICABLE" });
/** Configuración ficticia válida: el dominio .invalid no existe (RFC 2606). */
export const FICTICIA = Object.freeze({
  url: "https://proyecto-ficticio.invalid",
  clave: "sb_publishable_ficticia_para_pruebas_front",
});
/** Deja trivia-config.js tal como está en disco (solo para revisarlo). */
export const DEL_ARCHIVO = "archivo";

const intentos = [];
const anotar = (origen) => (url) => {
  intentos.push({ origen, url: String(url) });
  return Promise.reject(new TypeError("Red bloqueada en las pruebas"));
};

/** Devuelve y vacía la lista de intentos de red bloqueados. */
export function vaciarIntentosDeRed() {
  return intentos.splice(0);
}

/** Sustituye el fetch de Node por uno bloqueado. Llamar al inicio de cada archivo de pruebas. */
export function bloquearRedReal() {
  globalThis.fetch = anotar("node");
}

// Reemplaza el valor de "const NOMBRE = '…';" (comillas simples o dobles).
// Falla si la declaración no aparece exactamente una vez.
function fijarConstante(codigo, nombre, valor) {
  const patron = new RegExp(`const ${nombre} = (["'])(?:(?!\\1)[^\\\\]|\\\\.)*\\1;`, "g");
  const coincidencias = codigo.match(patron) ?? [];
  if (coincidencias.length !== 1) {
    throw new Error(`${CONFIG}: se esperaba una declaración "const ${nombre} = '…';" y hay ${coincidencias.length}`);
  }
  return codigo.replace(patron, () => `const ${nombre} = ${JSON.stringify(valor)};`);
}

/** Código de trivia-config.js con la URL y la clave indicadas (en memoria). */
export function fijarConfiguracion(codigo, { url, clave }) {
  return fijarConstante(fijarConstante(codigo, "SUPABASE_URL", url), "SUPABASE_CLAVE_PUBLICABLE", clave);
}

/** Lee un script del proyecto (ruta relativa a la raíz). */
export const leerScript = (ruta) => readFileSync(new URL(ruta, RAIZ), "utf8");

/**
 * @param {string[]} rutas  Scripts relativos a la raíz, en orden de carga.
 * @param {object} [o]
 * @param {{url: string, clave: string} | "archivo"} [o.supabase]
 *        Configuración que verá js/trivia-config.js. Por defecto SIN_CONFIGURAR.
 * @param {object} [o.globales]  Globales extra (por ejemplo, una console simulada).
 * @param {Record<string, string>} [o.codigo]  Código ya preparado para alguna ruta
 *        (en lugar de leerlo del disco). Solo para probar este cargador.
 */
export function cargarScripts(rutas, { supabase = SIN_CONFIGURAR, globales = {}, codigo: preparado = {} } = {}) {
  const ventana = {
    console, URL, AbortController, AbortSignal, setTimeout, clearTimeout, TextEncoder,
    fetch: anotar("navegador"),
    ...globales,
  };
  ventana.window = ventana;
  vm.createContext(ventana);
  for (const ruta of rutas) {
    let codigo = preparado[ruta] ?? leerScript(ruta);
    if (ruta === CONFIG && supabase !== DEL_ARCHIVO) codigo = fijarConfiguracion(codigo, supabase);
    vm.runInContext(codigo, ventana, { filename: ruta });
  }
  return ventana;
}

// Los objetos del contexto aislado tienen otro Object.prototype: se pasan a
// objetos normales para compararlos con assert.deepStrictEqual.
export const plano = (valor) => (valor === undefined ? valor : JSON.parse(JSON.stringify(valor)));
