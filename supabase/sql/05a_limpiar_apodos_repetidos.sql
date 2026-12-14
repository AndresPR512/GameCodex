-- GameCodex | Leaderboard | 05a: limpieza de apodos repetidos.
-- BORRA FILAS: ejecutar solo con autorización del equipo, después de revisar
-- 91_diagnostico_apodos_repetidos.sql, y solo si 05 se detuvo por repetidos.
-- Conserva, por apodo (sin distinguir mayúsculas), la mejor fila según el
-- orden del ranking (más aciertos, menos tiempo, más antigua, id) y borra las
-- demás. Las sesiones que apuntaban a una fila borrada pasan a apuntar a la
-- conservada, para que sus reintentos sigan funcionando. Se puede repetir.
begin;

create temporary table trivia_sobrantes on commit drop as
select o.id::text as sobrante, o.conservar
from (select p.id,
             first_value(p.id::text) over w as conservar,
             row_number() over w as orden
      from public.trivia_puntuaciones p
      window w as (partition by lower(translate(p.nombre, 'ÁÉÍÓÚÜÑ', 'áéíóúüñ'))
                   order by p.aciertos desc, p.tiempo_ms asc, p.creado_en asc, p.id asc)) o
where o.orden > 1;

update trivia_privado.sesiones s
set puntuacion_id = x.conservar
from trivia_sobrantes x
where s.puntuacion_id = x.sobrante;

delete from public.trivia_puntuaciones p
using trivia_sobrantes x
where p.id::text = x.sobrante;

commit;
