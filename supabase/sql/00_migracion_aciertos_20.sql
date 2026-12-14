-- GameCodex | Leaderboard | 00: permitir de 0 a 20 aciertos (antes, de 0 a 10).
-- Es el ÚNICO script que cambia public.trivia_puntuaciones: sustituye la
-- restricción CHECK de "aciertos". No toca filas, columnas, RLS, políticas ni
-- permisos. Es una sola transacción: o se aplica entera o no cambia nada.
-- Ejecutar antes de 01. Repetirlo no hace nada.
begin;
set local lock_timeout = '5s';  -- si la tabla está ocupada, falla y se reintenta

do $$
declare
  v_tabla regclass := to_regclass('public.trivia_puntuaciones');
  v_columna smallint;
  v_cuantas integer;
  v_nombre text;
  v_definicion text;
  v_normal text;
begin
  if v_tabla is null then
    raise exception 'No existe public.trivia_puntuaciones';
  end if;

  select attnum into v_columna from pg_catalog.pg_attribute
  where attrelid = v_tabla and attname = 'aciertos' and not attisdropped
    and atttypid = 'smallint'::regtype;
  if v_columna is null then
    raise exception 'La columna aciertos no existe o no es smallint';
  end if;

  lock table public.trivia_puntuaciones in access exclusive mode;

  select count(*), min(conname::text), min(pg_get_constraintdef(oid))
  into v_cuantas, v_nombre, v_definicion
  from pg_catalog.pg_constraint
  where conrelid = v_tabla and contype = 'c' and v_columna = any (conkey);

  if v_cuantas <> 1 then
    raise exception 'Se esperaba una sola restricción CHECK sobre aciertos y hay %', v_cuantas;
  end if;

  v_normal := regexp_replace(v_definicion, '[()\s]', '', 'g');
  if v_normal = 'CHECKaciertos>=0ANDaciertos<=20' then
    raise notice 'La restricción ya permite de 0 a 20; no se cambia nada.';
    return;
  end if;
  if v_normal <> 'CHECKaciertos>=0ANDaciertos<=10' then
    raise exception 'Restricción inesperada, revísala a mano: %', v_definicion;
  end if;

  -- Se conserva el nombre. ADD valida todas las filas existentes.
  execute format(
    'alter table public.trivia_puntuaciones drop constraint %I, add constraint %I check (aciertos between 0 and 20)',
    v_nombre, v_nombre);
end $$;

commit;
