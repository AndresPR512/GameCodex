-- GameCodex | Leaderboard | 01: esquema privado y tablas.
-- Ejecutar después de 00, en el SQL Editor con el rol postgres. No toca los
-- datos ni la definición de public.trivia_puntuaciones. Se puede ejecutar más de una vez.
begin;

-- Precondiciones: si algo no coincide, no se crea nada.
do $$
declare
  faltan text;
  tabla record;
begin
  select c.relowner, c.relforcerowsecurity into tabla
  from pg_catalog.pg_class c
  where c.oid = pg_catalog.to_regclass('public.trivia_puntuaciones');

  if not found then
    raise exception 'No existe public.trivia_puntuaciones';
  end if;

  select string_agg(e.col, ', ') into faltan
  from (values ('id', 'uuid'), ('nombre', 'character varying(16)'), ('aciertos', 'smallint'),
               ('tiempo_ms', 'bigint'), ('creado_en', 'timestamp with time zone')) e(col, tipo)
  where not exists (
    select 1 from pg_catalog.pg_attribute a
    where a.attrelid = 'public.trivia_puntuaciones'::regclass
      and a.attname = e.col and not a.attisdropped
      and pg_catalog.format_type(a.atttypid, a.atttypmod) = e.tipo
      -- id y creado_en se rellenan solos al registrar.
      and (e.col not in ('id', 'creado_en') or a.atthasdef));
  if faltan is not null then
    raise exception 'Columnas ausentes o distintas en trivia_puntuaciones: %', faltan;
  end if;

  -- Las partidas tienen 20 preguntas: la tabla debe permitir de 0 a 20 aciertos.
  if (select array_agg(regexp_replace(pg_catalog.pg_get_constraintdef(c.oid), '[()\s]', '', 'g'))
      from pg_catalog.pg_constraint c
      join pg_catalog.pg_attribute a
        on a.attrelid = c.conrelid and a.attname = 'aciertos' and a.attnum = any (c.conkey)
      where c.conrelid = 'public.trivia_puntuaciones'::regclass and c.contype = 'c')
     is distinct from array['CHECKaciertos>=0ANDaciertos<=20'] then
    raise exception 'Ejecuta antes 00_migracion_aciertos_20.sql: aciertos debe permitir de 0 a 20';
  end if;

  -- Las funciones insertan como propietario; así no hace falta otra política RLS.
  if tabla.relforcerowsecurity or not pg_catalog.pg_has_role(current_user, tabla.relowner, 'USAGE') then
    raise exception 'El rol % no puede insertar como propietario de trivia_puntuaciones', current_user;
  end if;
end $$;

create schema if not exists trivia_privado;
revoke all on schema trivia_privado from public, anon, authenticated, service_role;

-- Banco competitivo. "correcta" es la posición (0-3) en "opciones".
create table if not exists trivia_privado.preguntas (
  id          text primary key check (id ~ '^[A-Z]{2,4}-[0-9]{3,}$'),
  categoria   text not null check (btrim(categoria) <> ''),
  dificultad  text not null check (dificultad in ('facil', 'media', 'dificil')),
  pregunta    text not null unique check (btrim(pregunta) <> ''),
  opciones    text[] not null check (array_ndims(opciones) = 1 and cardinality(opciones) = 4
                                     and array_position(opciones, null) is null),
  correcta    smallint not null check (correcta between 0 and 3),
  explicacion text not null default '',
  activa      boolean not null default true  -- se desactiva en vez de borrar
);

create table if not exists trivia_privado.sesiones (
  id            uuid primary key default gen_random_uuid(),
  token_hash    bytea not null unique,  -- SHA-256; el token nunca se guarda
  ip_hash       text not null,
  estado        text not null default 'en_curso' check (estado in ('en_curso', 'terminada', 'registrada')),
  creada_en     timestamptz not null default clock_timestamp(),
  expira_en     timestamptz not null,
  aciertos      smallint check (aciertos between 0 and 20),
  tiempo_ms     bigint check (tiempo_ms > 0),
  nombre        text,
  puntuacion_id text  -- id de la fila pública, sin FK: se puede moderar esa tabla
);
create index if not exists sesiones_expira_en on trivia_privado.sesiones (expira_en);

create table if not exists trivia_privado.sesion_preguntas (
  sesion_id     uuid not null references trivia_privado.sesiones (id) on delete cascade,
  numero        smallint not null check (numero between 1 and 20),
  pregunta_id   text not null references trivia_privado.preguntas (id),
  orden         smallint[] not null,  -- permutación de {0,1,2,3} que ve el jugador
  entregada_en  timestamptz,
  respondida_en timestamptz,
  elegida       smallint check (elegida between 0 and 3),  -- posición mostrada
  acierto       boolean,
  primary key (sesion_id, numero),
  unique (sesion_id, pregunta_id)
);

-- Contadores de ventana fija contra abuso.
create table if not exists trivia_privado.limites (
  clave    text not null,
  ventana  timestamptz not null,
  contador integer not null default 1,
  primary key (clave, ventana)
);

-- Fragmentos no permitidos en apodos (minúsculas, sin tildes ni separadores).
create table if not exists trivia_privado.palabras_bloqueadas (
  palabra text primary key check (palabra ~ '^[a-z0-9]{3,}$')
);
insert into trivia_privado.palabras_bloqueadas (palabra)
values ('admin'), ('gamecodex'), ('moderador'), ('mierda'), ('puta'), ('puto')
on conflict do nothing;

-- Defensa en profundidad: sin permisos y con RLS sin políticas.
revoke all on all tables in schema trivia_privado from public, anon, authenticated, service_role;
alter table trivia_privado.preguntas           enable row level security;
alter table trivia_privado.sesiones            enable row level security;
alter table trivia_privado.sesion_preguntas    enable row level security;
alter table trivia_privado.limites             enable row level security;
alter table trivia_privado.palabras_bloqueadas enable row level security;

commit;
