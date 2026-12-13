// Supabase local para las pruebas del frontend. No se conecta con Supabase.
// - Edge Function: la aplicación REAL (withSupabase + manejador) del repositorio.
// - Base de datos: el SQL REAL (00–04) en PGlite, con preguntas FICTICIAS.
// - PostgREST: simulado; ejecuta las funciones con el rol que corresponde
//   (service_role para la Edge Function, anon para el ranking público).
// Devuelve un fetch que el cliente js/trivia-api.js usa como si fuera el real.
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { crearAplicacion } from "../../supabase/functions/trivia/aplicacion.ts";
import { FICTICIA } from "./navegador.mjs";

export const URL_PRUEBAS = FICTICIA.url;
export const PUBLICABLE = FICTICIA.clave;
const SECRETA = "sb_secret_ficticia_para_pruebas_front";
const SECRETO_IP = "secreto-ficticio-de-pruebas-front-0123456789abcdef";

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const sql = (texto) => `'${String(texto).replaceAll("'", "''")}'`;

// 30 preguntas (9/12/9) con tildes, «», ¿?, ñ y ü. La correcta empieza por
// "Correcta" y se guarda en la posición 0: el servidor baraja al entregar.
export function preguntasFicticias() {
  const filas = [];
  for (const [prefijo, dificultad, cuantas] of [["F", "facil", 9], ["M", "media", 12], ["D", "dificil", 9]]) {
    for (let i = 0; i < cuantas; i++) {
      const id = `T${prefijo}-${100 + i}`;
      filas.push(`(${sql(id)}, ${sql("Categoría «Ñandú»")}, ${sql(dificultad)},
        ${sql(`¿Pregunta ficticia ${id} con pingüino y año?`)},
        array[${[`Correcta ${id} — sí`, "Falsa á", "Falsa é", "Falsa ü"].map(sql).join(",")}], 0,
        ${sql(`Explicación ficticia ${id}: «ñ».`)})`);
    }
  }
  return `insert into trivia_privado.preguntas (id, categoria, dificultad, pregunta, opciones, correcta, explicacion)
    values ${filas.join(",")};`;
}

export async function crearSupabaseLocal({ preguntas = true } = {}) {
  const db = await PGlite.create();
  await db.exec(leer("../../supabase/pruebas/base-simulada.sql"));
  await db.exec("set role supa_postgres");
  for (const n of ["00_migracion_aciertos_20", "01_esquema", "02_funciones_partida", "03_ranking",
    "04_ajuste_permisos_puntuaciones", "05_record_por_apodo"]) await db.exec(leer(`../../supabase/sql/${n}.sql`));
  await db.exec("reset role");
  if (preguntas) await db.exec(preguntasFicticias());

  // Cada llamada en su transacción con "set local role": las peticiones
  // simultáneas no se mezclan los roles.
  async function rpc(rol, funcion, args) {
    const nombres = Object.keys(args);
    const consulta = `select public.${funcion}(${nombres.map((n, i) => `${n} => $${i + 1}`).join(",")}) as r`;
    return db.transaction(async (tx) => {
      await tx.exec(`set local role ${rol}`);
      return (await tx.query(consulta, Object.values(args))).rows[0].r;
    });
  }

  // PostgREST simulado para la Edge Function (solo acepta la clave secreta).
  const postgrestInterno = async (url, init) => {
    const funcion = String(url).match(/\/rest\/v1\/rpc\/(trivia_\w+)$/)?.[1];
    if (!funcion || new Headers(init.headers).get("apikey") !== SECRETA) {
      return Response.json({ message: "no permitido" }, { status: 401 });
    }
    try {
      return Response.json(await rpc("service_role", funcion, JSON.parse(init.body)));
    } catch (error) {
      return Response.json({ code: error.code, message: error.message }, { status: 400 });
    }
  };

  const app = crearAplicacion({
    secretoIp: SECRETO_IP,
    env: { url: URL_PRUEBAS, publishableKeys: { default: PUBLICABLE }, secretKeys: { default: SECRETA }, jwks: null },
    supabaseOptions: { global: { fetch: postgrestInterno } },
  });

  const entorno = {
    db,
    ip: "203.0.113.50",       // La añade la plataforma (cf-connecting-ip), no el navegador.
    peticiones: [],           // { ruta, cabeceras, cuerpo } de cada petición del navegador.
    rpc,

    // fetch que ve el navegador.
    async fetch(url, init = {}) {
      const destino = new URL(url);
      if (destino.origin !== URL_PRUEBAS) throw new TypeError("fetch failed");
      const cabeceras = new Headers(init.headers);
      entorno.peticiones.push({ ruta: destino.pathname, cabeceras: Object.fromEntries(cabeceras), cuerpo: init.body });
      init.signal?.throwIfAborted();

      if (destino.pathname === "/functions/v1/trivia") {
        cabeceras.set("cf-connecting-ip", entorno.ip);
        return app(new Request(url, { method: init.method, headers: cabeceras, body: init.body, signal: init.signal }));
      }
      if (destino.pathname === "/rest/v1/rpc/trivia_ranking") {
        if (cabeceras.get("apikey") !== PUBLICABLE) return Response.json({ message: "Invalid API key" }, { status: 401 });
        try {
          return Response.json(await rpc("anon", "trivia_ranking", JSON.parse(init.body)));
        } catch (error) {
          return Response.json({ code: error.code, message: "error" }, { status: 400 });
        }
      }
      return Response.json({ message: "no encontrado" }, { status: 404 });
    },

    // Consulta como administrador (sin pasar por la API).
    async admin(consulta, params) {
      return (await db.query(consulta, params)).rows;
    },

    async limpiar() {
      await db.exec(`delete from trivia_privado.sesion_preguntas; delete from trivia_privado.sesiones;
        delete from public.trivia_puntuaciones; delete from trivia_privado.limites;`);
      entorno.peticiones = [];
    },
  };
  return entorno;
}
