-- GameCodex | Leaderboard | 03: consulta pública del ranking (solo lectura).
-- SECURITY INVOKER: se ejecuta con los permisos y la política RLS de quien
-- llama. El TOP 10 es la página 1 con tamaño 10.
begin;

create or replace function public.trivia_ranking(
  p_busqueda text default null,
  p_pagina integer default 1,
  p_tamano integer default 10
)
returns jsonb language sql stable security invoker
set search_path = pg_catalog, pg_temp
as $$
  with parametros as (
    select lower(left(btrim(coalesce(p_busqueda, '')), 30)) as busqueda,
           least(greatest(coalesce(p_pagina, 1), 1), 100000) as pagina,
           least(greatest(coalesce(p_tamano, 10), 1), 50) as tamano
  ),
  -- La posición se calcula sobre TODA la tabla, antes de filtrar.
  ordenadas as (
    select row_number() over (order by p.aciertos desc, p.tiempo_ms asc, p.creado_en asc, p.id asc) as posicion,
           p.nombre, p.aciertos, p.tiempo_ms, p.creado_en
    from public.trivia_puntuaciones p
  ),
  filtradas as (
    select o.* from ordenadas o, parametros x
    where x.busqueda = '' or strpos(lower(o.nombre), x.busqueda) > 0  -- sin comodines de LIKE
  )
  select jsonb_build_object(
    'total', (select count(*) from filtradas),
    'pagina', x.pagina,
    'tamano', x.tamano,
    'filas', coalesce((
      select jsonb_agg(to_jsonb(f) order by f.posicion)
      from (select * from filtradas order by posicion
            limit x.tamano offset (x.pagina - 1) * x.tamano) f), '[]'::jsonb))
  from parametros x
$$;

revoke all on function public.trivia_ranking(text, integer, integer) from public;
grant execute on function public.trivia_ranking(text, integer, integer) to anon, authenticated, service_role;

commit;
