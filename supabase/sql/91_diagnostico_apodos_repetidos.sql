-- GameCodex | Leaderboard | 91: diagnóstico de apodos repetidos (SOLO LECTURA).
-- Ejecutar antes de 05. Lista los apodos con más de una fila (sin distinguir
-- mayúsculas) y qué fila se conservaría: la mejor según el orden del ranking
-- (más aciertos, menos tiempo, más antigua, id). CERO filas = 05 se puede aplicar.
select lower(translate(p.nombre, 'ÁÉÍÓÚÜÑ', 'áéíóúüñ')) as apodo,
       p.nombre, p.aciertos, p.tiempo_ms, p.creado_en, p.id,
       case when row_number() over w = 1 then 'conservar' else 'sobrante' end as accion
from public.trivia_puntuaciones p
where lower(translate(p.nombre, 'ÁÉÍÓÚÜÑ', 'áéíóúüñ')) in (
  select lower(translate(x.nombre, 'ÁÉÍÓÚÜÑ', 'áéíóúüñ'))
  from public.trivia_puntuaciones x
  group by 1
  having count(*) > 1)
window w as (partition by lower(translate(p.nombre, 'ÁÉÍÓÚÜÑ', 'áéíóúüñ'))
             order by p.aciertos desc, p.tiempo_ms asc, p.creado_en asc, p.id asc)
order by apodo, accion, p.aciertos desc, p.tiempo_ms asc;
