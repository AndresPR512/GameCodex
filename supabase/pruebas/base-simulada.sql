-- SOLO PARA PRUEBAS LOCALES (PGlite). Nunca ejecutar en Supabase.
-- Imita lo que Supabase ya trae: roles, privilegios por defecto y la tabla
-- pública: estructura y permisos confirmados en el proyecto real, DESPUÉS de
-- aplicar 00 (aciertos de 0 a 20). Las pruebas de la migración parten de 0 a 10.
-- (Los nombres de las restricciones y de la política son los de aquí.)

create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
-- Como el "postgres" de Supabase: dueño de los objetos, sin ser superusuario.
create role supa_postgres nologin nosuperuser createrole bypassrls;

-- Permite crear esquemas. (PGlite falla con GRANT ... ON DATABASE.)
do $$ begin
  execute format('alter database %I owner to supa_postgres', current_database());
end $$;
grant usage, create on schema public to supa_postgres;
grant usage on schema public to anon, authenticated, service_role;

alter default privileges for role supa_postgres in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role supa_postgres in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges for role supa_postgres in schema public
  grant execute on functions to anon, authenticated, service_role;

set role supa_postgres;

create table public.trivia_puntuaciones (
  id        uuid primary key default gen_random_uuid(),
  nombre    varchar(16) not null check (length(btrim(nombre)) between 2 and 16),
  aciertos  smallint not null check (aciertos between 0 and 20),
  tiempo_ms bigint not null check (tiempo_ms > 0),
  creado_en timestamptz not null default now()
);
alter table public.trivia_puntuaciones enable row level security;
create policy "lectura publica" on public.trivia_puntuaciones for select using (true);

revoke all on public.trivia_puntuaciones from anon, authenticated, service_role;
grant select on public.trivia_puntuaciones to anon, authenticated;
grant select, insert on public.trivia_puntuaciones to service_role;

reset role;
