// Pruebas locales del SQL del leaderboard con PGlite (PostgreSQL 17 en WASM).
// Uso: npm run test:sql
// No sustituyen la verificación en Supabase (permisos reales, RLS por la API y
// concurrencia entre conexiones).
import { test, describe, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const BASE = leer("./base-simulada.sql");
const leerSql = (n) => leer(`../sql/${n}.sql`);
const MIGRACION = leerSql("00_migracion_aciertos_20");
const SQL = ["01_esquema", "02_funciones_partida", "03_ranking"].map(leerSql);
const RECORD = leerSql("05_record_por_apodo"); // Un récord por apodo (incremental).
// Tabla tal como está hoy en el proyecto, antes de la migración.
assert.equal(BASE.split("between 0 and 20").length, 2);
const BASE_ACTUAL = BASE.replace("between 0 and 20", "between 0 and 10");
const TOTAL = 20;
const VERIFICAR = leer("../sql/90_verificar_permisos.sql");
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// Preguntas FICTICIAS: la opción correcta siempre empieza por "Correcta".
function preguntasFicticias() {
  const filas = [];
  for (const [prefijo, dificultad, cuantas] of [["FAC", "facil", 9], ["MED", "media", 12], ["DIF", "dificil", 9]]) {
    for (let i = 1; i <= cuantas; i++) {
      const id = `${prefijo}-${String(i).padStart(3, "0")}`;
      const opciones = [`Falsa A ${id}`, `Falsa B ${id}`, `Falsa C ${id}`];
      opciones.splice(i % 4, 0, `Correcta ${id}`);
      filas.push(`('${id}', 'Prueba', '${dificultad}', 'Pregunta ficticia ${id}', array['${opciones.join("','")}'], ${i % 4}, 'Explicación ${id}')`);
    }
  }
  return `insert into trivia_privado.preguntas (id, categoria, dificultad, pregunta, opciones, correcta, explicacion) values ${filas.join(",")};`;
}

async function crearBase({ sql = true, preguntas = true, base = BASE } = {}) {
  const db = await PGlite.create();
  await db.exec(base);
  if (sql) await aplicar(db);
  if (sql && preguntas) await db.exec(preguntasFicticias());
  await db.exec("set role service_role"); // Rol con el que llama la Edge Function.
  return db;
}

async function aplicar(db) {
  await db.exec("set role supa_postgres");
  for (const archivo of [MIGRACION, ...SQL, RECORD]) await db.exec(archivo);
  await db.exec("reset role");
}

// Consulta como administrador y vuelve al rol de la API.
async function admin(db, sql, params) {
  await db.exec("reset role");
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec("set role service_role");
  }
}

async function como(db, rol, accion) {
  await db.exec(`set role ${rol}`);
  try {
    return await accion();
  } finally {
    await db.exec("set role service_role");
  }
}

async function llamar(db, funcion, ...args) {
  const marcas = args.map((_, i) => `$${i + 1}`).join(",");
  return (await db.query(`select public.${funcion}(${marcas}) as r`, args)).rows[0].r;
}

const posicionCorrecta = (pregunta) => pregunta.opciones.findIndex((o) => o.startsWith("Correcta"));
const posicionFalsa = (pregunta) => (posicionCorrecta(pregunta) + 1) % 4;

// Juega una partida completa. "segundos" adelanta la hora de entrega para que
// el tiempo sea determinista sin esperar.
async function jugar(db, { aciertos = TOTAL, segundos = 0, ip = "ip-prueba", hasta = TOTAL } = {}) {
  const inicio = await llamar(db, "trivia_iniciar", ip);
  assert.equal(inicio.ok, true, inicio.error);
  const preguntas = [], correcciones = [];
  let pregunta = inicio.pregunta;
  for (let n = 1; n <= hasta; n++) {
    if (n > 1) pregunta = (await llamar(db, "trivia_pregunta", inicio.token, n)).pregunta;
    preguntas.push(pregunta);
    if (segundos) {
      await admin(db, `update trivia_privado.sesion_preguntas sp set entregada_en = clock_timestamp() - make_interval(secs => $1)
        from trivia_privado.sesiones s where s.id = sp.sesion_id and s.token_hash = $2 and sp.numero = $3`,
        [segundos, huella(inicio.token), n]);
    }
    const elegida = n <= aciertos ? posicionCorrecta(pregunta) : posicionFalsa(pregunta);
    correcciones.push(await llamar(db, "trivia_responder", inicio.token, n, elegida));
  }
  return { token: inicio.token, preguntas, correcciones, final: correcciones.at(-1) };
}

const huella = (token) => new Uint8Array(createHash("sha256").update(token).digest());

const instantanea = async (db) => (await admin(db, `select
  (select jsonb_agg(jsonb_build_object('n', attname, 't', format_type(atttypid, atttypmod), 'nn', attnotnull) order by attnum)
     from pg_attribute where attrelid = 'public.trivia_puntuaciones'::regclass and attnum > 0) as columnas,
  (select jsonb_agg(pg_get_constraintdef(oid) order by conname) from pg_constraint where conrelid = 'public.trivia_puntuaciones'::regclass) as restricciones,
  (select jsonb_agg(to_jsonb(p)) from pg_policies p where tablename = 'trivia_puntuaciones') as politicas,
  (select jsonb_build_object('acl', relacl::text, 'dueno', relowner, 'rls', relrowsecurity, 'forzado', relforcerowsecurity, 'oid', oid)
     from pg_class where oid = 'public.trivia_puntuaciones'::regclass) as tabla,
  (select jsonb_agg(indexdef order by indexname) from pg_indexes where tablename = 'trivia_puntuaciones') as indices,
  (select count(*) from pg_trigger where tgrelid = 'public.trivia_puntuaciones'::regclass) as triggers,
  (select jsonb_agg(to_jsonb(x) order by x.id) from public.trivia_puntuaciones x) as datos`))[0];

describe("Instalación y permisos", () => {
  let db;
  before(async () => { db = await crearBase(); });

  test("sin la tabla pública no se crea nada", async () => {
    const vacia = await PGlite.create();
    await vacia.exec("create role anon; create role authenticated; create role service_role;");
    await assert.rejects(vacia.exec(SQL[0]), /No existe public.trivia_puntuaciones/);
    await vacia.exec("rollback");
    assert.equal((await vacia.query("select count(*)::int c from pg_namespace where nspname = 'trivia_privado'")).rows[0].c, 0);
  });

  test("los scripts se pueden repetir y no alteran la tabla pública (05 solo añade su índice)", async () => {
    const nueva = await crearBase({ sql: false });
    await admin(nueva, "insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms) values ('Previo', 5, 1234)");
    const antes = await instantanea(nueva);
    assert.equal(antes.datos.length, 1);
    await nueva.exec("reset role");
    await aplicar(nueva);
    await nueva.exec("set role service_role");
    const despues = await instantanea(nueva);
    await nueva.exec("reset role");
    await aplicar(nueva);
    await nueva.exec("set role service_role");
    assert.deepEqual(await instantanea(nueva), despues, "repetible");
    const { indices, ...resto } = despues;
    const { indices: indicesAntes, ...restoAntes } = antes;
    assert.deepEqual(resto, restoAntes);
    assert.deepEqual(indices.filter((i) => !indicesAntes.includes(i)).map((i) => i.replace(/\s+/g, " ")),
      ["CREATE UNIQUE INDEX trivia_puntuaciones_apodo_unico ON public.trivia_puntuaciones USING btree (lower(translate((nombre)::text, 'ÁÉÍÓÚÜÑ'::text, 'áéíóúüñ'::text)))"]);
  });

  test("04 retira UPDATE, DELETE y TRUNCATE a service_role y se puede repetir", async () => {
    const otra = await crearBase({ preguntas: false });
    const AJUSTE = leerSql("04_ajuste_permisos_puntuaciones");
    const privilegios = async () => (await admin(otra, `select
      has_table_privilege('service_role','public.trivia_puntuaciones','UPDATE') as u,
      has_table_privilege('service_role','public.trivia_puntuaciones','DELETE') as d,
      has_table_privilege('service_role','public.trivia_puntuaciones','TRUNCATE') as t,
      has_table_privilege('service_role','public.trivia_puntuaciones','SELECT') as s,
      has_table_privilege('service_role','public.trivia_puntuaciones','INSERT') as i`))[0];
    // Como en el proyecto real antes del ajuste.
    await admin(otra, "grant update, delete, truncate on public.trivia_puntuaciones to service_role");
    assert.deepEqual((await admin(otra, VERIFICAR)).map((f) => f.problema), ["puede modificar o borrar"]);
    for (let i = 0; i < 2; i++) {
      await otra.exec("set role supa_postgres");
      await otra.exec(AJUSTE);
      await otra.exec("set role service_role");
      assert.deepEqual(await privilegios(), { u: false, d: false, t: false, s: true, i: true });
      assert.deepEqual(await admin(otra, VERIFICAR), []);
    }
  });

  test("el script de verificación no encuentra problemas", async () => {
    assert.deepEqual(await admin(db, VERIFICAR), []);
  });

  test("el script de verificación detecta un EXECUTE filtrado", async () => {
    await admin(db, "grant execute on function public.trivia_iniciar(text) to public");
    const problemas = await admin(db, VERIFICAR);
    await admin(db, "revoke execute on function public.trivia_iniciar(text) from public");
    assert.ok(problemas.some((p) => p.rol === "PUBLIC"));
    assert.ok(problemas.some((p) => p.rol === "anon"));
  });

  for (const rol of ["anon", "authenticated"]) {
    test(`${rol}: no ejecuta la partida, no ve lo privado, no escribe; sí consulta el ranking`, async () => {
      await como(db, rol, async () => {
        for (const consulta of [
          "select public.trivia_iniciar('x')",
          "select public.trivia_pregunta('x', 1)",
          "select public.trivia_responder('x', 1, 0)",
          "select public.trivia_registrar('x', 'Ana')",
          "select * from trivia_privado.preguntas",
          "select trivia_privado.correccion(gen_random_uuid(), 1)",
          "insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms) values ('Falso', 10, 1)",
          "update public.trivia_puntuaciones set aciertos = 10",
          "delete from public.trivia_puntuaciones",
        ]) {
          await assert.rejects(db.query(consulta), /permission denied/, consulta);
        }
        assert.equal((await llamar(db, "trivia_ranking")).total, 0);
      });
    });
  }

  test("service_role tampoco accede a las tablas privadas ni modifica puntuaciones", async () => {
    for (const consulta of [
      "select * from trivia_privado.preguntas",
      "select * from trivia_privado.sesiones",
      "update public.trivia_puntuaciones set aciertos = 0",
      "delete from public.trivia_puntuaciones",
    ]) {
      await assert.rejects(db.query(consulta), /permission denied/, consulta);
    }
  });
});

describe("Partida", () => {
  let db;
  before(async () => { db = await crearBase(); });
  beforeEach(async () => { await admin(db, "delete from trivia_privado.limites"); });

  test("iniciar: 20 preguntas 6/8/6, sin repetidas, sin respuestas y con el token solo como hash", async () => {
    const r = await llamar(db, "trivia_iniciar", "ip-a");
    assert.match(r.token, /^[0-9a-f]{64}$/);
    assert.deepEqual(Object.keys(r).sort(), ["ok", "pregunta", "token", "total"]);
    assert.deepEqual(Object.keys(r.pregunta).sort(), ["categoria", "dificultad", "numero", "opciones", "pregunta"]);
    assert.equal(r.pregunta.opciones.length, 4);
    const filas = await admin(db, `select p.dificultad, p.id, sp.orden, sp.entregada_en, s.token_hash
      from trivia_privado.sesion_preguntas sp join trivia_privado.preguntas p on p.id = sp.pregunta_id
      join trivia_privado.sesiones s on s.id = sp.sesion_id where s.token_hash = $1 order by sp.numero`, [huella(r.token)]);
    assert.equal(r.total, TOTAL);
    assert.equal(filas.length, TOTAL);
    assert.equal(new Set(filas.map((f) => f.id)).size, TOTAL);
    const reparto = (d) => filas.filter((f) => f.dificultad === d).length;
    assert.deepEqual([reparto("facil"), reparto("media"), reparto("dificil")], [6, 8, 6]);
    for (const f of filas) assert.deepEqual([...f.orden].sort(), [0, 1, 2, 3]);
    assert.ok(new Set(filas.map((f) => f.orden.join())).size > 1, "cada pregunta mezcla por separado");
    assert.equal(filas.filter((f) => f.entregada_en).length, 1, "solo corre el reloj de la primera");
    assert.ok(!JSON.stringify(await admin(db, "select * from trivia_privado.sesiones")).includes(r.token));
  });

  test("banco insuficiente", async () => {
    const vacia = await crearBase({ preguntas: false });
    assert.equal((await llamar(vacia, "trivia_iniciar", "ip")).error, "banco_insuficiente");
  });

  test("pregunta: exige orden y reintentar no reinicia el reloj", async () => {
    const { token, pregunta } = await llamar(db, "trivia_iniciar", "ip-b");
    assert.equal((await llamar(db, "trivia_pregunta", token, 2)).error, "fuera_de_orden");
    assert.equal((await llamar(db, "trivia_pregunta", token, 21)).error, "numero_invalido");
    assert.equal((await llamar(db, "trivia_pregunta", token, 0)).error, "numero_invalido");
    assert.equal((await llamar(db, "trivia_pregunta", "0".repeat(64), 1)).error, "sesion_no_encontrada");
    assert.equal((await llamar(db, "trivia_pregunta", "' or 1=1 --", 1)).error, "sesion_no_encontrada");
    const hora = () => admin(db, `select entregada_en::text h from trivia_privado.sesion_preguntas sp
      join trivia_privado.sesiones s on s.id = sp.sesion_id where s.token_hash = $1 and numero = 1`, [huella(token)]);
    const antes = await hora();
    await dormir(20);
    assert.deepEqual((await llamar(db, "trivia_pregunta", token, 1)).pregunta, pregunta);
    assert.deepEqual(await hora(), antes);
  });

  test("responder: valida, corrige y no admite cambiar la respuesta", async () => {
    const { token, pregunta } = await llamar(db, "trivia_iniciar", "ip-c");
    assert.equal((await llamar(db, "trivia_responder", token, 2, 0)).error, "no_entregada");
    assert.equal((await llamar(db, "trivia_responder", token, 1, 4)).error, "opcion_invalida");
    assert.equal((await llamar(db, "trivia_responder", token, 1, null)).error, "opcion_invalida");
    assert.equal((await llamar(db, "trivia_responder", token, 99, 0)).error, "numero_invalido");
    const mala = posicionFalsa(pregunta);
    const r = await llamar(db, "trivia_responder", token, 1, mala);
    assert.equal(r.acierto, false);
    assert.equal(r.elegida, mala);
    assert.equal(r.correcta, posicionCorrecta(pregunta));
    assert.match(r.explicacion, /^Explicación/);
    assert.equal(r.aciertos, undefined, "sin totales a mitad de partida");
    assert.deepEqual(await llamar(db, "trivia_responder", token, 1, mala), r, "reintento idéntico");
    assert.equal((await llamar(db, "trivia_responder", token, 1, posicionCorrecta(pregunta))).error, "ya_respondida");
    assert.equal((await llamar(db, "trivia_responder", token, 1, mala)).acierto, false);
  });

  test("peticiones duplicadas en paralelo: una sola respuesta", async () => {
    const { token, pregunta } = await llamar(db, "trivia_iniciar", "ip-d");
    const buena = posicionCorrecta(pregunta);
    const [a, b, c] = await Promise.all([buena, buena, posicionFalsa(pregunta)]
      .map((e) => llamar(db, "trivia_responder", token, 1, e)));
    assert.deepEqual(a, b);
    assert.equal(c.error, "ya_respondida");
  });

  test("todas las puntuaciones de 0/20 a 20/20, con tiempo determinista", async () => {
    for (let aciertos = 0; aciertos <= TOTAL; aciertos++) {
      const { final, correcciones } = await jugar(db, { aciertos, segundos: 2 });
      assert.equal(correcciones.filter((c) => c.acierto).length, aciertos);
      assert.deepEqual(correcciones.map((c) => c.terminada), [...Array(TOTAL - 1).fill(false), true]);
      assert.equal(final.aciertos, aciertos);
      assert.ok(final.tiempo_ms >= 40000 && final.tiempo_ms < 42000, `tiempo ${final.tiempo_ms}`);
    }
  });

  test("con menos de 20 respuestas la partida no finaliza", async () => {
    for (const hasta of [10, 19]) {
      const { token, final } = await jugar(db, { hasta });
      assert.equal(final.terminada, false);
      assert.equal(final.tiempo_ms, undefined);
      assert.equal((await llamar(db, "trivia_registrar", token, "Ana")).error, "partida_incompleta");
      const [s] = await admin(db, "select estado, aciertos, tiempo_ms from trivia_privado.sesiones where token_hash = $1", [huella(token)]);
      assert.deepEqual(s, { estado: "en_curso", aciertos: null, tiempo_ms: null });
    }
  });

  test("la última respuesta enviada varias veces finaliza una sola vez", async () => {
    const { token } = await jugar(db, { hasta: 19 });
    const { pregunta } = await llamar(db, "trivia_pregunta", token, 20);
    const buena = posicionCorrecta(pregunta);
    const [a, b, c] = await Promise.all([buena, buena, posicionFalsa(pregunta)]
      .map((e) => llamar(db, "trivia_responder", token, 20, e)));
    assert.deepEqual(a, b);
    assert.equal(c.error, "ya_respondida");
    assert.deepEqual([a.terminada, a.aciertos, a.respondidas], [true, 20, 20]);
  });

  test("las pausas entre preguntas no cuentan", async () => {
    const inicio = await llamar(db, "trivia_iniciar", "ip-pausas");
    let pregunta = inicio.pregunta, ultima;
    const empezo = performance.now();
    for (let n = 1; n <= TOTAL; n++) {
      if (n > 1) {
        await dormir(60); // retroalimentación y transición
        pregunta = (await llamar(db, "trivia_pregunta", inicio.token, n)).pregunta;
      }
      await dormir(15); // el jugador piensa
      ultima = await llamar(db, "trivia_responder", inicio.token, n, 0);
    }
    const total = performance.now() - empezo;
    assert.ok(ultima.tiempo_ms >= 280, `tiempo ${ultima.tiempo_ms}`);
    assert.ok(ultima.tiempo_ms <= total - 19 * 60 + 50, `tiempo ${ultima.tiempo_ms} de ${total}`);
  });

  test("sesión expirada", async () => {
    const { token } = await llamar(db, "trivia_iniciar", "ip-exp");
    await admin(db, "update trivia_privado.sesiones set expira_en = clock_timestamp() - interval '1 second' where token_hash = $1", [huella(token)]);
    for (const r of [
      await llamar(db, "trivia_pregunta", token, 1),
      await llamar(db, "trivia_responder", token, 1, 0),
      await llamar(db, "trivia_registrar", token, "Ana"),
    ]) assert.equal(r.error, "sesion_expirada");
  });

  test("las sesiones viejas se limpian al iniciar otra", async () => {
    const { token } = await jugar(db, { hasta: 1, ip: "ip-vieja" });
    await admin(db, "update trivia_privado.sesiones set expira_en = clock_timestamp() - interval '2 days' where token_hash = $1", [huella(token)]);
    await llamar(db, "trivia_iniciar", "ip-nueva");
    assert.equal((await admin(db, "select 1 from trivia_privado.sesiones where token_hash = $1", [huella(token)])).length, 0);
  });

  test("límite por IP y global, contando los intentos rechazados", async () => {
    for (let i = 0; i < 30; i++) assert.equal((await llamar(db, "trivia_iniciar", "ip-abuso")).ok, true);
    assert.equal((await llamar(db, "trivia_iniciar", "ip-abuso")).error, "demasiadas_solicitudes");
    assert.equal((await llamar(db, "trivia_iniciar", "ip-abuso")).error, "demasiadas_solicitudes");
    assert.equal((await llamar(db, "trivia_iniciar", "otra-ip")).ok, true);
    const [{ contador }] = await admin(db, "select contador from trivia_privado.limites where clave = 'iniciar:ip:ip-abuso'");
    assert.equal(contador, 32);
    await admin(db, "update trivia_privado.limites set contador = 600 where clave = 'iniciar:global'");
    assert.equal((await llamar(db, "trivia_iniciar", "tercera-ip")).error, "demasiadas_solicitudes");
  });
});

describe("Registro", () => {
    let db;
    before(async () => { db = await crearBase(); });
    const filas = async () => (await db.query("select nombre, aciertos, tiempo_ms from public.trivia_puntuaciones")).rows;

    test("exige la partida completa y un apodo válido", async () => {
      const a = await jugar(db, { hasta: 19 });
      assert.equal((await llamar(db, "trivia_registrar", a.token, "Ana")).error, "partida_incompleta");
      const b = await jugar(db);
      for (const malo of ["", "  ", "ab", "a".repeat(13), "<script>", "Ana!", null]) {
        assert.equal((await llamar(db, "trivia_registrar", b.token, malo)).error, "nombre_invalido", String(malo));
      }
      for (const malo of ["P-u_t a", "ADMIN", "xXmierdaXx"]) {
        assert.equal((await llamar(db, "trivia_registrar", b.token, malo)).error, "nombre_no_permitido", malo);
      }
      assert.equal((await filas()).length, 0);
    });

    test("registra una sola vez con los datos del servidor", async () => {
      const { token, final } = await jugar(db, { aciertos: 17, segundos: 1 });
      const r = await llamar(db, "trivia_registrar", token, "  Señor   Ñu ");
      assert.deepEqual(r, { ok: true, nombre: "Señor Ñu", aciertos: 17, tiempo_ms: final.tiempo_ms, posicion: 1,
        resultado: "nuevo", mejor: { nombre: "Señor Ñu", aciertos: 17, tiempo_ms: final.tiempo_ms } });
      assert.deepEqual(await llamar(db, "trivia_registrar", token, "Señor Ñu"), r, "reintento idéntico");
      assert.equal((await llamar(db, "trivia_registrar", token, "Otro")).error, "ya_registrada");
      await admin(db, "update trivia_privado.sesiones set expira_en = clock_timestamp() - interval '1 second'");
      assert.deepEqual(await llamar(db, "trivia_registrar", token, "Señor Ñu"), r, "reintento tras expirar");
      assert.deepEqual(await filas(), [{ nombre: "Señor Ñu", aciertos: 17, tiempo_ms: final.tiempo_ms }]);
    });

    test("registros simultáneos: una sola fila", async () => {
      const { token } = await jugar(db);
      const antes = (await filas()).length;
      const [a, b, c] = await Promise.all(["Uno", "Uno", "Dos"].map((n) => llamar(db, "trivia_registrar", token, n)));
      assert.deepEqual(a, b);
      assert.equal(c.error, "ya_registrada");
      assert.equal((await filas()).length, antes + 1);
    });

    test("si la tabla rechaza la fila, se responde con un error y no se marca como registrada", async () => {
      const { token } = await jugar(db);
      await admin(db, "alter table public.trivia_puntuaciones add constraint temporal check (nombre <> 'Nadie') not valid");
      assert.equal((await llamar(db, "trivia_registrar", token, "Nadie")).error, "resultado_rechazado");
      await admin(db, "alter table public.trivia_puntuaciones drop constraint temporal");
      assert.equal((await llamar(db, "trivia_registrar", token, "Alguien")).ok, true);
    });

    test("partidas registradas se ordenan por aciertos y luego por tiempo", async () => {
      const limpia = await crearBase();
      for (const [nombre, aciertos, segundos] of [["Lenta", 18, 3], ["Rapida", 18, 1], ["Perfecta", 20, 5]]) {
        const { token } = await jugar(limpia, { aciertos, segundos });
        assert.equal((await llamar(limpia, "trivia_registrar", token, nombre)).ok, true);
      }
      const { filas: ranking } = await llamar(limpia, "trivia_ranking");
      assert.deepEqual(ranking.map((f) => [f.posicion, f.nombre, f.aciertos]),
        [[1, "Perfecta", 20], [2, "Rapida", 18], [3, "Lenta", 18]]);
    });

    test("los apodos en los límites (3 y 12) caben en la tabla", async () => {
      for (const nombre of ["Ana", "Ññññññññññññ"]) {
        const { token } = await jugar(db);
        assert.equal((await llamar(db, "trivia_registrar", token, nombre)).ok, true, nombre);
      }
    });
  });

describe("Estructura real de la tabla", () => {
  test("la réplica aplica las restricciones confirmadas", async () => {
    const db = await crearBase({ sql: false });
    const insertar = (n, a, t) => admin(db, "insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms) values ($1, $2, $3)", [n, a, t]);
    await insertar("Ab", 0, 1);
    await insertar("x".repeat(16), 20, 9999999999);
    await assert.rejects(insertar(" a ", 5, 1), /check constraint/);
    await assert.rejects(insertar("x".repeat(17), 5, 1), /too long/);
    await assert.rejects(insertar("Ana", 21, 1), /check constraint/);
    await assert.rejects(insertar("Ana", -1, 1), /check constraint/);
    await assert.rejects(insertar("Ana", 5, 0), /check constraint/);
    await assert.rejects(insertar(null, 5, 1), /not-null/);
    const [fila] = await admin(db, "select id::text, creado_en from public.trivia_puntuaciones limit 1");
    assert.match(fila.id, /^[0-9a-f-]{36}$/);
    assert.ok(fila.creado_en);
  });

  test("con otra estructura el script se detiene sin crear nada", async () => {
    const db = await crearBase({ sql: false });
    await admin(db, "alter table public.trivia_puntuaciones alter column nombre type text");
    await db.exec("reset role; set role supa_postgres");
    await assert.rejects(db.exec(SQL[0]), /distintas en trivia_puntuaciones: nombre/);
    await db.exec("rollback; reset role");
    assert.equal((await db.query("select count(*)::int c from pg_namespace where nspname = 'trivia_privado'")).rows[0].c, 0);
  });

  test("01, 02 y 03 solo leen e insertan en la tabla pública", () => {
    const codigo = SQL.join("\n").replace(/--.*$/gm, "").replace(/raise exception[^;]*;/g, "");
    const usos = [...codigo.matchAll(/(\S+)\s+public\.trivia_puntuaciones/g)].map((m) => m[1].toLowerCase());
    assert.deepEqual([...new Set(usos)].sort(), ["from", "into"]);
    assert.doesNotMatch(codigo, /\b(drop|truncate)\b/i);
    assert.doesNotMatch(codigo, /(alter|create)\s+(table|policy|trigger|index)[^;]*trivia_puntuaciones/i);
  });

  test("05 no borra filas: solo añade el índice único y actualiza el récord desde trivia_registrar", () => {
    const codigo = RECORD.replace(/--.*$/gm, "").replace(/raise exception[^;]*;/g, "").replace(/v_fila\s+public\.trivia_puntuaciones;/g, "");
    const usos = [...codigo.matchAll(/(\S+)\s+public\.trivia_puntuaciones/g)].map((m) => m[1].toLowerCase());
    assert.deepEqual([...new Set(usos)].sort(), ["from", "into", "on", "update"]);
    assert.doesNotMatch(codigo, /\b(delete|drop|truncate)\b/i);
    assert.doesNotMatch(codigo, /(alter|create)\s+(table|policy|trigger)[^;]*trivia_puntuaciones/i);
  });
});

describe("Récord por apodo (05)", () => {
  let db;
  before(async () => { db = await crearBase(); });
  beforeEach(async () => {
    await admin(db, "delete from trivia_privado.sesion_preguntas");
    await admin(db, "delete from trivia_privado.sesiones");
    await admin(db, "delete from trivia_privado.limites");
    await admin(db, "delete from public.trivia_puntuaciones");
  });

  // Partida completa con aciertos y tiempo oficiales fijados (deterministas).
  async function partida(aciertos, tiempo) {
    const { token } = await jugar(db);
    await admin(db, "update trivia_privado.sesiones set aciertos = $1, tiempo_ms = $2 where token_hash = $3",
      [aciertos, tiempo, huella(token)]);
    return token;
  }
  const registrar = (token, nombre) => llamar(db, "trivia_registrar", token, nombre);
  const tabla = async () => (await admin(db, "select nombre, aciertos, tiempo_ms::int as t from public.trivia_puntuaciones order by nombre"));
  const sinPosicion = ({ posicion, ...r }) => r;

  test("primer registro: se inserta y devuelve la partida, el récord y el puesto", async () => {
    await registrar(await partida(15, 50000), "Otro");
    const r = await registrar(await partida(12, 40000), "Ana");
    assert.deepEqual(r, { ok: true, nombre: "Ana", aciertos: 12, tiempo_ms: 40000, resultado: "nuevo", posicion: 2,
      mejor: { nombre: "Ana", aciertos: 12, tiempo_ms: 40000 } });
  });

  test("mejora por aciertos y por tiempo: se actualiza la misma fila", async () => {
    await registrar(await partida(12, 40000), "Ana");
    const masAciertos = await registrar(await partida(14, 60000), "Ana");
    assert.deepEqual(sinPosicion(masAciertos), { ok: true, nombre: "Ana", aciertos: 14, tiempo_ms: 60000, resultado: "mejorado",
      mejor: { nombre: "Ana", aciertos: 14, tiempo_ms: 60000 } });
    const menosTiempo = await registrar(await partida(14, 55000), "Ana");
    assert.equal(menosTiempo.resultado, "mejorado");
    assert.deepEqual(menosTiempo.mejor, { nombre: "Ana", aciertos: 14, tiempo_ms: 55000 });
    assert.deepEqual(await tabla(), [{ nombre: "Ana", aciertos: 14, t: 55000 }]);
  });

  test("peor o empate exacto: se conserva el récord y la partida queda registrada", async () => {
    await registrar(await partida(14, 55000), "Ana");
    for (const [aciertos, tiempo] of [[13, 30000], [14, 56000], [14, 55000]]) {
      const token = await partida(aciertos, tiempo);
      const r = await registrar(token, "Ana");
      assert.deepEqual(sinPosicion(r), { ok: true, nombre: "Ana", aciertos, tiempo_ms: tiempo, resultado: "mantenido",
        mejor: { nombre: "Ana", aciertos: 14, tiempo_ms: 55000 } }, `${aciertos}/${tiempo}`);
      const [sesion] = await admin(db, "select estado, resultado from trivia_privado.sesiones where token_hash = $1", [huella(token)]);
      assert.deepEqual(sesion, { estado: "registrada", resultado: "mantenido" });
      assert.equal((await registrar(token, "Otra")).error, "ya_registrada");
    }
    assert.deepEqual(await tabla(), [{ nombre: "Ana", aciertos: 14, t: 55000 }]);
  });

  test("mayúsculas y tildes: el mismo apodo; el récord toma la grafía de la partida que lo mejora", async () => {
    await registrar(await partida(10, 50000), "Ñandú Rojo");
    assert.equal((await registrar(await partida(9, 40000), "ñANDÚ rojo")).resultado, "mantenido");
    const mejora = await registrar(await partida(11, 40000), "ÑANDÚ ROJO");
    assert.deepEqual([mejora.resultado, mejora.nombre, mejora.mejor.nombre], ["mejorado", "ÑANDÚ ROJO", "ÑANDÚ ROJO"]);
    const peor = await registrar(await partida(1, 40000), "ñandú rojo");
    assert.deepEqual([peor.resultado, peor.nombre, peor.mejor.nombre], ["mantenido", "ñandú rojo", "ÑANDÚ ROJO"]);
    assert.deepEqual(await tabla(), [{ nombre: "ÑANDÚ ROJO", aciertos: 11, t: 40000 }]);
    // Apodos distintos siguen siendo distintos.
    assert.equal((await registrar(await partida(1, 40000), "Nandu Rojo")).resultado, "nuevo");
  });

  test("reintento idempotente: misma respuesta y ningún cambio", async () => {
    const primera = await partida(12, 40000);
    const r1 = await registrar(primera, "Ana");
    const segunda = await partida(10, 30000);
    const r2 = await registrar(segunda, "Ana");
    const antes = await tabla();
    assert.deepEqual(await registrar(primera, "Ana"), r1);
    assert.deepEqual(await registrar(segunda, "Ana"), r2);
    assert.deepEqual(await tabla(), antes);
  });

  test("registros simultáneos del mismo apodo: una fila y gana el mejor", async () => {
    const tokens = [await partida(10, 50000), await partida(16, 70000), await partida(16, 60000), await partida(3, 10000)];
    const rs = await Promise.all(tokens.map((t) => registrar(t, "Rapido")));
    assert.ok(rs.every((r) => r.ok));
    assert.equal(rs.filter((r) => r.resultado === "nuevo").length, 1);
    assert.deepEqual(await tabla(), [{ nombre: "Rapido", aciertos: 16, t: 60000 }]);
  });

  test("una sola entrada visible por apodo y puesto coherente con el ranking", async () => {
    for (const [nombre, aciertos, tiempo] of [["Ana", 10, 50000], ["Beto", 12, 50000], ["ana", 15, 50000],
      ["Caro", 14, 50000], ["ANA", 2, 10000], ["beto", 11, 1000]]) {
      const r = await registrar(await partida(aciertos, tiempo), nombre);
      const { filas } = await llamar(db, "trivia_ranking", null, 1, 50);
      const fila = filas.find((f) => f.nombre === r.mejor.nombre);
      assert.equal(r.posicion, fila.posicion, `${nombre}: puesto devuelto = puesto en el ranking`);
    }
    const { total, filas } = await llamar(db, "trivia_ranking", null, 1, 50);
    assert.deepEqual([total, filas.map((f) => [f.posicion, f.nombre, f.aciertos])],
      [3, [[1, "ana", 15], [2, "Caro", 14], [3, "Beto", 12]]]);
    const busqueda = await como(db, "anon", () => llamar(db, "trivia_ranking", "AN", 1, 10));
    assert.deepEqual(busqueda.filas.map((f) => [f.posicion, f.nombre]), [[1, "ana"]]);
  });

  test("con apodos repetidos 05 se detiene; 91 los muestra y 05a conserva el mejor", async () => {
    const vieja = await crearBase({ sql: false });
    await vieja.exec("reset role; set role supa_postgres");
    for (const archivo of [MIGRACION, ...SQL]) await vieja.exec(archivo);
    await vieja.exec("set role service_role");
    await admin(vieja, `insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms, creado_en) values
      ('Ana', 10, 5000, '2026-01-01'), ('ANA', 12, 9000, '2026-01-02'), ('ana', 12, 9000, '2026-01-03'),
      ('Beto', 5, 1000, '2026-01-01')`);
    const [mejor] = await admin(vieja, "select id::text from public.trivia_puntuaciones where nombre = 'ANA'");
    const [sobrante] = await admin(vieja, "select id::text from public.trivia_puntuaciones where nombre = 'Ana'");
    await admin(vieja, `insert into trivia_privado.sesiones (token_hash, ip_hash, estado, expira_en, aciertos, tiempo_ms, nombre, puntuacion_id)
      values ('\\x01', 'ip', 'registrada', now() + interval '1 hour', 10, 5000, 'Ana', $1)`, [sobrante.id]);

    await vieja.exec("reset role; set role supa_postgres");
    await assert.rejects(vieja.exec(RECORD), /Hay 1 apodos repetidos/);
    await vieja.exec("rollback; reset role");
    const diagnostico = await admin(vieja, leerSql("91_diagnostico_apodos_repetidos"));
    assert.deepEqual(diagnostico.map((f) => [f.nombre, f.accion]), [["ANA", "conservar"], ["ana", "sobrante"], ["Ana", "sobrante"]]);

    await vieja.exec("reset role; set role supa_postgres");
    await vieja.exec(leerSql("05a_limpiar_apodos_repetidos"));
    await vieja.exec(RECORD);
    await vieja.exec("reset role");
    assert.deepEqual(await admin(vieja, "select nombre from public.trivia_puntuaciones order by nombre"), [{ nombre: "ANA" }, { nombre: "Beto" }]);
    assert.deepEqual(await admin(vieja, "select puntuacion_id from trivia_privado.sesiones"), [{ puntuacion_id: mejor.id }]);
    assert.deepEqual(await admin(vieja, leerSql("91_diagnostico_apodos_repetidos")), []);
    assert.deepEqual(await admin(vieja, VERIFICAR), []);
  });
});

describe("Migración 00: de 0–10 a 0–20 aciertos", () => {
  const insertar = (db, nombre, aciertos) =>
    admin(db, "insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms) values ($1, $2, 1000)", [nombre, aciertos]);
  const actual = () => crearBase({ sql: false, base: BASE_ACTUAL });
  async function ejecutar(db, sql) {
    await db.exec("reset role; set role supa_postgres");
    try {
      await db.exec(sql);
    } catch (error) {
      await db.exec("rollback");
      throw error;
    } finally {
      await db.exec("set role service_role");
    }
  }
  const sinRestricciones = ({ restricciones, ...resto }) => resto;

  test("conserva filas, permisos, políticas e índices; solo cambia el máximo", async () => {
    const db = await actual();
    for (const [nombre, aciertos] of [["Cero", 0], ["Cinco", 5], ["Diez", 10]]) await insertar(db, nombre, aciertos);
    await assert.rejects(insertar(db, "Once", 11), /check constraint/);
    const antes = await instantanea(db);
    await ejecutar(db, MIGRACION);
    await ejecutar(db, MIGRACION); // repetible
    const despues = await instantanea(db);
    assert.equal(despues.datos.length, 3);
    assert.deepEqual(sinRestricciones(despues), sinRestricciones(antes));
    assert.deepEqual(despues.restricciones,
      antes.restricciones.map((r) => r.replace("aciertos <= 10", "aciertos <= 20")));
    await insertar(db, "Veinte", 20);
    await assert.rejects(insertar(db, "Exceso", 21), /check constraint/);
    await assert.rejects(insertar(db, "Menos", -1), /check constraint/);
  });

  test("sin migrar, 01 se detiene y no crea nada", async () => {
    const db = await actual();
    await assert.rejects(ejecutar(db, SQL[0]), /Ejecuta antes 00_migracion_aciertos_20/);
    assert.equal((await admin(db, "select 1 from pg_namespace where nspname = 'trivia_privado'")).length, 0);
  });

  test("respeta el nombre que tenga la restricción", async () => {
    const db = await actual();
    await admin(db, "alter table public.trivia_puntuaciones rename constraint trivia_puntuaciones_aciertos_check to mi_limite");
    await ejecutar(db, MIGRACION);
    const [r] = await admin(db, "select pg_get_constraintdef(oid) d from pg_constraint where conname = 'mi_limite'");
    assert.match(r.d, /aciertos <= 20/);
  });

  for (const [caso, cambio, mensaje] of [
    ["otro rango", "drop constraint trivia_puntuaciones_aciertos_check, add check (aciertos between 0 and 15)", /Restricción inesperada/],
    ["dos restricciones", "add constraint extra check (aciertos <> 7)", /hay 2/],
    ["ninguna restricción", "drop constraint trivia_puntuaciones_aciertos_check", /hay 0/],
  ]) {
    test(`ante ${caso} se detiene sin cambiar nada`, async () => {
      const db = await actual();
      await admin(db, `alter table public.trivia_puntuaciones ${cambio}`);
      const antes = await instantanea(db);
      await assert.rejects(ejecutar(db, MIGRACION), mensaje);
      assert.deepEqual(await instantanea(db), antes);
    });
  }

  test("no borra ni reescribe filas, y solo altera la restricción", () => {
    const codigo = MIGRACION.replace(/--.*$/gm, "");
    assert.doesNotMatch(codigo, /\b(delete|truncate|update|insert|drop\s+(table|column|policy)|create\s+table)\b/i);
    assert.deepEqual(codigo.match(/alter table[^']*/gi),
      ["alter table public.trivia_puntuaciones drop constraint %I, add constraint %I check (aciertos between 0 and 20)"]);
  });
});

describe("Comunicación Edge Function → SQL (rpc)", () => {
  // Lo que supabaseAdmin.rpc() necesita: esquema expuesto, argumentos con
  // nombre y rol service_role.
  const API = {
    trivia_iniciar: "p_ip_hash",
    trivia_pregunta: "p_token,p_numero",
    trivia_responder: "p_token,p_numero,p_elegida",
    trivia_registrar: "p_token,p_nombre",
    trivia_ranking: "p_busqueda,p_pagina,p_tamano",
  };
  let db;
  before(async () => { db = await crearBase(); });

  test("el esquema privado no está entre los expuestos en config.jsonc", () => {
    const config = leer("../config.jsonc").replace(/^\s*\/\/.*$/gm, "");
    const expuestos = JSON.parse(config.match(/"schemas":\s*(\[[^\]]*\])/)[1]);
    assert.ok(expuestos.includes("public"));
    assert.ok(!expuestos.includes("trivia_privado"));
  });

  test("en public hay exactamente esas funciones, sin sobrecargas y con esos argumentos", async () => {
    const filas = await admin(db, `select proname, array_to_string(proargnames, ',') args, prorettype::regtype::text tipo
      from pg_proc where pronamespace = 'public'::regnamespace and proname like 'trivia%' order by proname`);
    assert.deepEqual(Object.fromEntries(filas.map((f) => [f.proname, f.args])), API);
    assert.equal(filas.length, Object.keys(API).length);
    assert.ok(filas.every((f) => f.tipo === "jsonb"));
  });

  test("service_role completa una partida llamando con argumentos por nombre", async () => {
    const rpc = async (funcion, args) => {
      const lista = Object.keys(args).map((k, i) => `${k} => $${i + 1}`).join(", ");
      return (await db.query(`select public.${funcion}(${lista}) as r`, Object.values(args))).rows[0].r;
    };
    const inicio = await rpc("trivia_iniciar", { p_ip_hash: "ip-rpc" });
    for (let n = 1; n <= TOTAL; n++) {
      if (n > 1) assert.equal((await rpc("trivia_pregunta", { p_token: inicio.token, p_numero: n })).ok, true);
      assert.equal((await rpc("trivia_responder", { p_token: inicio.token, p_numero: n, p_elegida: 0 })).ok, true);
    }
    assert.equal((await rpc("trivia_registrar", { p_token: inicio.token, p_nombre: "Rpc" })).ok, true);
    assert.equal((await rpc("trivia_ranking", { p_busqueda: "rpc", p_pagina: 1, p_tamano: 10 })).total, 1);
  });

  test("un search_path u objetos temporales del llamante no desvían las funciones definer", async () => {
    await db.exec("create temp table trivia_puntuaciones (id text); create temp table sesiones (id text)");
    await db.exec("set search_path = pg_temp, public");
    const { token } = await jugar(db);
    assert.equal((await llamar(db, "trivia_registrar", token, "Segura")).ok, true);
    await db.exec("reset search_path; drop table pg_temp.trivia_puntuaciones; drop table pg_temp.sesiones");
    assert.equal((await llamar(db, "trivia_ranking", "segura")).total, 1);
  });
});

describe("Ranking", () => {
  let db;
  const ranking = (...a) => como(db, "anon", () => llamar(db, "trivia_ranking", ...a));
  before(async () => {
    db = await crearBase();
    // Empates en aciertos (gana menor tiempo) y en ambos (gana el más antiguo, luego el id).
    await admin(db, `insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms, creado_en) values
      ('Lento', 20, 9000, '2026-01-01'), ('Rapido', 20, 5000, '2026-01-03'),
      ('Primero', 19, 4000, '2026-01-01'),
      ('Veloz_1', 3, 100, '2026-01-01'), ('A%B', 2, 100, '2026-01-01')`);
    // Mismos aciertos, tiempo y fecha: decide el id (aquí fijado; en producción es un UUID aleatorio).
    await admin(db, `insert into public.trivia_puntuaciones (id, nombre, aciertos, tiempo_ms, creado_en) values
      ('00000000-0000-0000-0000-000000000002', 'Tercero', 19, 4000, '2026-01-02'),
      ('00000000-0000-0000-0000-000000000001', 'Segundo', 19, 4000, '2026-01-02')`);
    await admin(db, `insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms, creado_en)
      select 'Relleno ' || i, 1, 1000 + i, '2026-02-01' from generate_series(1, 60) i`);
  });

  test("orden: aciertos, tiempo, fecha e id", async () => {
    const r = await ranking(null, 1, 5);
    assert.deepEqual(r.filas.map((f) => f.nombre), ["Rapido", "Lento", "Primero", "Segundo", "Tercero"]);
    assert.deepEqual(r.filas.map((f) => f.posicion), [1, 2, 3, 4, 5]);
    assert.equal(r.total, 67);
  });

  test("TOP 10 por defecto y sin exponer ids", async () => {
    const r = await ranking();
    assert.equal(r.filas.length, 10);
    assert.deepEqual(Object.keys(r.filas[0]).sort(), ["aciertos", "creado_en", "nombre", "posicion", "tiempo_ms"]);
  });

  test("la búsqueda conserva la posición global", async () => {
    const r = await ranking("  SEGUN ", 1, 10);
    assert.deepEqual([r.total, r.filas[0].nombre, r.filas[0].posicion], [1, "Segundo", 4]);
    const relleno = await ranking("relleno", 2, 10);
    assert.equal(relleno.total, 60);
    assert.equal(relleno.filas[0].posicion, 18);
  });

  test("% y _ se buscan como texto", async () => {
    assert.deepEqual((await ranking("%")).filas.map((f) => f.nombre), ["A%B"]);
    assert.deepEqual((await ranking("_")).filas.map((f) => f.nombre), ["Veloz_1"]);
    assert.equal((await ranking("' or true --")).total, 0);
  });

  test("paginación sin huecos ni repetidos, y límites", async () => {
    const posiciones = [];
    for (let p = 1; p <= 7; p++) posiciones.push(...(await ranking(null, p, 10)).filas.map((f) => f.posicion));
    assert.deepEqual(posiciones, Array.from({ length: 67 }, (_, i) => i + 1));
    assert.equal((await ranking(null, 1, 1000)).filas.length, 50);
    assert.equal((await ranking(null, -5, 0)).filas.length, 1);
    const fuera = await ranking(null, 2147483647, 50);
    assert.deepEqual([fuera.total, fuera.filas.length], [67, 0]);
  });
});
