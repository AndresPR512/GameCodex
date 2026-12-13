-- GameCodex | Leaderboard | 90: verificación de permisos (SOLO LECTURA).
-- Ejecutar después de aplicar 00 a 05. Resultado correcto: CERO filas.
with roles(rol) as (values ('anon'), ('authenticated'), ('service_role')),
privadas as (
  select c.oid, c.relname, c.relrowsecurity from pg_catalog.pg_class c
  where c.relnamespace = 'trivia_privado'::regnamespace and c.relkind = 'r'
),
funciones as (
  select p.oid, p.oid::regprocedure::text as firma, p.proname, p.prosecdef, p.proconfig,
         n.nspname, p.proacl, p.proowner
  from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'trivia_privado' or (n.nspname = 'public' and p.proname like 'trivia\_%')
)
select 'esquema trivia_privado' as objeto, rol, 'tiene USAGE o CREATE' as problema
  from roles where has_schema_privilege(rol, 'trivia_privado', 'USAGE, CREATE')
union all
select t.relname, r.rol, 'tiene privilegios sobre una tabla privada'
  from privadas t cross join roles r
  where has_table_privilege(r.rol, t.oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
union all
select relname, '-', 'sin RLS' from privadas where not relrowsecurity
union all
select f.firma, 'PUBLIC', 'EXECUTE concedido a PUBLIC'
  from funciones f
  where exists (select 1 from aclexplode(coalesce(f.proacl, acldefault('f', f.proowner))) a
                where a.grantee = 0 and a.privilege_type = 'EXECUTE')
union all
select f.firma, r.rol, 'no debería poder ejecutarla'
  from funciones f cross join roles r
  where has_function_privilege(r.rol, f.oid, 'EXECUTE')
    and not (f.nspname = 'public' and (r.rol = 'service_role' or f.proname = 'trivia_ranking'))
union all
select f.firma, 'service_role', 'le falta EXECUTE'
  from funciones f
  where f.nspname = 'public' and not has_function_privilege('service_role', f.oid, 'EXECUTE')
union all
select firma, '-', 'sin search_path fijo' from funciones
  where not exists (select 1 from unnest(proconfig) c where c like 'search_path=%')
union all
select firma, '-', 'SECURITY DEFINER inesperado o ausente' from funciones
  where prosecdef <> (nspname = 'public' and proname <> 'trivia_ranking')
union all
select 'public.trivia_puntuaciones', rol, 'puede escribir'
  from roles where rol <> 'service_role'
    and (has_table_privilege(rol, 'public.trivia_puntuaciones', 'INSERT, UPDATE, DELETE, TRUNCATE')
         or has_any_column_privilege(rol, 'public.trivia_puntuaciones', 'INSERT, UPDATE'))
union all
select 'public.trivia_puntuaciones', 'service_role', 'puede modificar o borrar'
  where has_table_privilege('service_role', 'public.trivia_puntuaciones', 'UPDATE, DELETE, TRUNCATE')
union all
select 'public.trivia_puntuaciones', '-', 'sin RLS' from pg_catalog.pg_class
  where oid = 'public.trivia_puntuaciones'::regclass and not relrowsecurity
union all
select 'public.trivia_puntuaciones', '-', 'aciertos no permite hasta 20 (falta 00)'
  where not exists (select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.trivia_puntuaciones'::regclass and contype = 'c'
      and regexp_replace(pg_get_constraintdef(oid), '[()\s]', '', 'g') = 'CHECKaciertos>=0ANDaciertos<=20')
union all
select 'public.trivia_puntuaciones', '-', 'falta el índice único por apodo (05)'
  where pg_catalog.to_regclass('public.trivia_puntuaciones_apodo_unico') is null
union all
select f.firma, '-', 'el propietario no es el de la tabla pública'
  from funciones f
  where f.prosecdef and f.proowner <> (select relowner from pg_catalog.pg_class
                                       where oid = 'public.trivia_puntuaciones'::regclass);
