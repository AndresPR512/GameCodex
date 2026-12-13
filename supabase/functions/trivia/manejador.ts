// GameCodex | Edge Function "trivia": intermediario HTTP del modo competitivo.
// Solo valida la forma de la petición y llama a las funciones SQL. Las reglas de
// la partida (orden, respuestas, tiempo, nombre, límites) están en PostgreSQL:
// ver supabase/sql/02_funciones_partida.sql.
// Sin dependencias de Deno ni de Supabase para poder probarlo en local.

export type Rpc = (
  funcion: string,
  args: Record<string, unknown>,
) => PromiseLike<{ data: unknown; error: { code?: string } | null }>;

export interface Dependencias {
  rpc: Rpc;
  /** Secreto del servidor para la huella de IP (TRIVIA_IP_SECRET). */
  secretoIp: string | undefined;
}

const MAXIMO_CUERPO = 1024; // bytes
const MINIMO_SECRETO = 32;
const MAXIMO_NOMBRE = 64; // La regla real (3–12) la aplica trivia_registrar.

type Validador = (valor: unknown) => boolean;

const esToken: Validador = (v) => typeof v === "string" && /^[0-9a-f]{64}$/.test(v);
// Solo tipo y que quepa en un integer de PostgreSQL; el rango lo decide el SQL.
const esEntero: Validador = (v) => Number.isInteger(v) && Math.abs(v as number) <= 2147483647;
const esNombre: Validador = (v) =>
  typeof v === "string" && v.length <= MAXIMO_NOMBRE && !v.includes("\u0000");

const OPERACIONES: Record<string, { funcion: string; campos: Record<string, Validador> }> = {
  iniciar: { funcion: "trivia_iniciar", campos: {} },
  pregunta: { funcion: "trivia_pregunta", campos: { token: esToken, numero: esEntero } },
  responder: { funcion: "trivia_responder", campos: { token: esToken, numero: esEntero, elegida: esEntero } },
  registrar: { funcion: "trivia_registrar", campos: { token: esToken, nombre: esNombre } },
};

// Código de error del SQL → estado HTTP.
export const ESTADOS: Record<string, number> = {
  demasiadas_solicitudes: 429,
  banco_insuficiente: 503,
  sesion_no_encontrada: 404,
  sesion_expirada: 410,
  numero_invalido: 400,
  opcion_invalida: 400,
  fuera_de_orden: 409,
  no_entregada: 409,
  ya_respondida: 409,
  partida_incompleta: 409,
  ya_registrada: 409,
  nombre_invalido: 422,
  nombre_no_permitido: 422,
  resultado_rechazado: 422,
};

// Solo estos campos salen hacia el navegador, aunque el SQL devolviera más.
const CAMPOS_PREGUNTA = ["numero", "categoria", "dificultad", "pregunta", "opciones"];
const CAMPOS_MEJOR = ["nombre", "aciertos", "tiempo_ms"]; // Récord del apodo (05).
const CAMPOS_RESPUESTA: Record<string, string[]> = {
  iniciar: ["ok", "token", "total", "pregunta"],
  pregunta: ["ok", "pregunta"],
  responder: ["ok", "numero", "id", "elegida", "correcta", "acierto", "explicacion",
    "respondidas", "terminada", "aciertos", "tiempo_ms"],
  // aciertos y tiempo_ms: de la partida; resultado y mejor: el récord del apodo.
  registrar: ["ok", "nombre", "aciertos", "tiempo_ms", "posicion", "resultado", "mejor"],
};

function json(estado: number, cuerpo: unknown, cabeceras: Record<string, string> = {}): Response {
  return Response.json(cuerpo, {
    status: estado,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...cabeceras },
  });
}

const fallo = (estado: number, error: string, cabeceras?: Record<string, string>) =>
  json(estado, { ok: false, error }, cabeceras);

const esObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const tomar = (origen: Record<string, unknown>, campos: string[]) =>
  Object.fromEntries(campos.filter((c) => Object.hasOwn(origen, c)).map((c) => [c, origen[c]]));

/** Lee el cuerpo con un tope real; no se fía de Content-Length. */
async function leerCuerpo(req: Request): Promise<Uint8Array | null> {
  if (Number(req.headers.get("content-length") ?? 0) > MAXIMO_CUERPO) return null;
  if (!req.body) return new Uint8Array();
  const lector = req.body.getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAXIMO_CUERPO) {
      await lector.cancel();
      return null;
    }
    trozos.push(value);
  }
  const bytes = new Uint8Array(total);
  let posicion = 0;
  for (const trozo of trozos) {
    bytes.set(trozo, posicion);
    posicion += trozo.byteLength;
  }
  return bytes;
}

/**
 * Dirección que se usa para los límites de abuso, o null si no es fiable.
 * Solo se lee cf-connecting-ip (la escribe el proxy de entrada). x-forwarded-for
 * no se usa porque el cliente puede inventar su primer valor.
 * En IPv6 se agrupa por prefijo /64 (un mismo equipo cambia el resto a menudo).
 */
export function direccionCliente(cabeceras: Headers): string | null {
  const ip = (cabeceras.get("cf-connecting-ip") ?? "").trim();
  if (/^((25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(25[0-5]|2[0-4]\d|1?\d?\d)$/.test(ip)) return ip;
  if (!ip.includes(":") || !/^[0-9a-fA-F:.]+$/.test(ip)) return null;
  let normal: string;
  try {
    normal = new URL(`http://[${ip}]`).hostname.slice(1, -1);
  } catch {
    return null;
  }
  const [antes, despues] = normal.split("::");
  const inicio = antes ? antes.split(":") : [];
  const fin = despues ? despues.split(":") : [];
  const grupos = despues === undefined
    ? inicio
    : [...inicio, ...Array(8 - inicio.length - fin.length).fill("0"), ...fin];
  if (grupos.slice(0, 5).every((g) => g === "0") && grupos[5] === "ffff") { // IPv4 mapeada
    const [a, b] = [parseInt(grupos[6], 16), parseInt(grupos[7], 16)];
    return `${a >> 8}.${a & 255}.${b >> 8}.${b & 255}`;
  }
  return `${grupos.slice(0, 4).join(":")}::/64`;
}

/** HMAC-SHA256 de la dirección: sin el secreto no se puede recuperar la IP. */
export async function huellaIp(secreto: string, direccion: string): Promise<string> {
  const codificador = new TextEncoder();
  const clave = await crypto.subtle.importKey(
    "raw", codificador.encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const firma = await crypto.subtle.sign("HMAC", clave, codificador.encode(direccion));
  return Array.from(new Uint8Array(firma), (b) => b.toString(16).padStart(2, "0")).join("");
}

// En los logs solo entran la acción y un código corto: nunca tokens, IP,
// cuerpos, mensajes de SQL ni credenciales.
const anotar = (accion: string, motivo: string) => console.error(`[trivia] ${accion}: ${motivo}`);
const codigoSeguro = (codigo: unknown) =>
  typeof codigo === "string" && /^[A-Za-z0-9]{2,10}$/.test(codigo) ? codigo : "sin_codigo";

export async function manejar(req: Request, deps: Dependencias): Promise<Response> {
  let accion = "peticion";
  try {
    if (req.method !== "POST") return fallo(405, "metodo_no_permitido", { Allow: "POST, OPTIONS" });
    const tipo = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (tipo !== "application/json") return fallo(415, "tipo_no_admitido");

    const bytes = await leerCuerpo(req);
    if (bytes === null) return fallo(413, "cuerpo_demasiado_grande");
    let cuerpo: unknown;
    try {
      cuerpo = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch {
      return fallo(400, "json_invalido");
    }
    if (!esObjeto(cuerpo)) return fallo(400, "json_invalido");

    if (typeof cuerpo.accion !== "string" || !Object.hasOwn(OPERACIONES, cuerpo.accion)) {
      return fallo(400, "accion_invalida");
    }
    accion = cuerpo.accion;
    const { funcion, campos } = OPERACIONES[accion];

    // Lista cerrada: un cliente no puede colar aciertos, tiempo, huella de IP, etc.
    if (Object.keys(cuerpo).some((c) => c !== "accion" && !Object.hasOwn(campos, c))) {
      return fallo(400, "campo_no_permitido");
    }
    const args: Record<string, unknown> = {};
    for (const [campo, valido] of Object.entries(campos)) {
      if (!Object.hasOwn(cuerpo, campo) || !valido(cuerpo[campo])) return fallo(400, "parametro_invalido");
      args[`p_${campo}`] = cuerpo[campo];
    }

    if (accion === "iniciar") {
      if (!deps.secretoIp || deps.secretoIp.length < MINIMO_SECRETO) {
        anotar(accion, "falta TRIVIA_IP_SECRET o es demasiado corto");
        return fallo(500, "error_interno");
      }
      const direccion = direccionCliente(req.headers);
      if (direccion === null) anotar(accion, "sin cf-connecting-ip; se usa el cupo comun");
      // Con null, trivia_iniciar usa la clave compartida 'desconocida'.
      args.p_ip_hash = direccion === null ? null : await huellaIp(deps.secretoIp, direccion);
    }

    const { data, error } = await deps.rpc(funcion, args);
    if (error) {
      anotar(accion, `error de base de datos ${codigoSeguro(error.code)}`);
      return fallo(500, "error_interno");
    }
    if (!esObjeto(data) || typeof data.ok !== "boolean") {
      anotar(accion, "respuesta inesperada de la base de datos");
      return fallo(500, "error_interno");
    }
    if (!data.ok) {
      const codigo = String(data.error);
      if (!Object.hasOwn(ESTADOS, codigo)) {
        anotar(accion, "codigo de error desconocido");
        return fallo(500, "error_interno");
      }
      // 600 s = ventana de los límites de trivia_iniciar.
      return fallo(ESTADOS[codigo], codigo, codigo === "demasiadas_solicitudes" ? { "Retry-After": "600" } : {});
    }

    const salida = tomar(data, CAMPOS_RESPUESTA[accion]);
    if (esObjeto(salida.pregunta)) salida.pregunta = tomar(salida.pregunta, CAMPOS_PREGUNTA);
    if (esObjeto(salida.mejor)) salida.mejor = tomar(salida.mejor, CAMPOS_MEJOR);
    return json(200, salida);
  } catch (error) {
    anotar(accion, `excepcion ${error instanceof Error ? error.name : "desconocida"}`);
    return fallo(500, "error_interno");
  }
}
