-- GameCodex | Leaderboard | 05: un solo récord por apodo.
-- Incremental: se ejecuta sobre una base con 00–04 aplicados, en el SQL
-- Editor con el rol postgres. No reinstala nada, no toca el banco ni la
-- lógica de las partidas y se puede repetir. Si se vuelve a ejecutar 02,
-- hay que volver a ejecutar este script (02 restaura el registro anterior).
--
-- Reglas (las compara el servidor con los aciertos y el tiempo OFICIALES):
--   apodo nuevo                                → se inserta       ("nuevo")
--   más aciertos, o iguales y menos tiempo     → se actualiza     ("mejorado")
--   menos aciertos, más tiempo o empate exacto → se conserva      ("mantenido")
-- El apodo se compara sin distinguir mayúsculas (tras la normalización de
-- siempre: espacios recortados y colapsados). Un índice único lo garantiza
-- también con registros simultáneos.
begin;

-- Precondiciones. Si hay apodos repetidos (de antes de este cambio) no se
-- aplica nada: revisa 91_diagnostico_apodos_repetidos.sql y, solo con
-- autorización, ejecuta 05a_limpiar_apodos_repetidos.sql.
do $$
declare
  v_repetidos integer;
begin
  if pg_catalog.to_regprocedure('public.trivia_registrar(text,text)') is null
     or pg_catalog.to_regclass('trivia_privado.sesiones') is null then
    raise exception 'Ejecuta antes 01, 02 y 03';
  end if;
  select count(*) into v_repetidos
  from (select 1 from public.trivia_puntuaciones p
        group by lower(translate(p.nombre, 'ÁÉÍÓÚÜÑ', 'áéíóúüñ'))
        having count(*) > 1) d;
  if v_repetidos > 0 then
    raise exception 'Hay % apodos repetidos en trivia_puntuaciones. Revisa 91_diagnostico_apodos_repetidos.sql', v_repetidos;
  end if;
end $$;

-- Un apodo, una fila. translate() pasa a minúsculas las letras con tilde y la
-- Ñ (las únicas no ASCII que admite el apodo), así no depende del locale.
create unique index if not exists trivia_puntuaciones_apodo_unico
  on public.trivia_puntuaciones (lower(translate(nombre, 'ÁÉÍÓÚÜÑ', 'áéíóúüñ')));

-- Qué pasó con el récord al registrar la partida (para repetir la respuesta).
alter table trivia_privado.sesiones
  add column if not exists resultado text check (resultado in ('nuevo', 'mejorado', 'mantenido'));

-- Respuesta del registro: la partida (aciertos, tiempo_ms, de la sesión), el
-- resultado y el récord que queda en la clasificación (mejor, posicion).
create or replace function trivia_privado.respuesta_registro(p_sesion uuid)
returns jsonb language sql stable
set search_path = pg_catalog, pg_temp
as $$
  select jsonb_build_object(
    'ok', true,
    'nombre', s.nombre,
    'aciertos', s.aciertos,
    'tiempo_ms', s.tiempo_ms,
    'resultado', coalesce(s.resultado, 'nuevo'),  -- registros anteriores a 05
    'posicion', trivia_privado.posicion_de(s.puntuacion_id),
    'mejor', (select jsonb_build_object('nombre', p.nombre, 'aciertos', p.aciertos, 'tiempo_ms', p.tiempo_ms)
              from public.trivia_puntuaciones p where p.id::text = s.puntuacion_id))
  from trivia_privado.sesiones s
  where s.id = p_sesion
$$;

-- Registra la partida una sola vez. Aciertos y tiempo los pone el servidor.
-- Una partida que no supera el récord también queda registrada.
create or replace function public.trivia_registrar(p_token text, p_nombre text)
returns jsonb language plpgsql volatile security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  s trivia_privado.sesiones;
  v_nombre text := btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_clave text;
  v_plano text;
  v_id text;
  v_fila public.trivia_puntuaciones;
  v_resultado text;
begin
  s := trivia_privado.buscar_sesion(p_token);  -- bloquea la sesión
  if s.id is null then return trivia_privado.error('sesion_no_encontrada'); end if;

  if s.estado = 'registrada' then  -- reintento seguro
    if s.nombre <> v_nombre then return trivia_privado.error('ya_registrada'); end if;
    return trivia_privado.respuesta_registro(s.id);
  end if;

  if s.expira_en <= clock_timestamp() then return trivia_privado.error('sesion_expirada'); end if;
  if s.estado <> 'terminada' then return trivia_privado.error('partida_incompleta'); end if;

  if v_nombre !~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ_ -]{3,12}$' then
    return trivia_privado.error('nombre_invalido');
  end if;
  v_plano := regexp_replace(translate(lower(v_nombre), 'ÁÉÍÓÚÜáéíóúü', 'aeiouuaeiouu'), '[ _-]', '', 'g');
  if exists (select 1 from trivia_privado.palabras_bloqueadas b where strpos(v_plano, b.palabra) > 0) then
    return trivia_privado.error('nombre_no_permitido');
  end if;

  v_clave := lower(translate(v_nombre, 'ÁÉÍÓÚÜÑ', 'áéíóúüñ'));
  begin
    -- Apodo nuevo: se inserta. Si ya existe (o otro registro simultáneo lo
    -- acaba de crear), el índice único lo impide y se compara con esa fila.
    insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms)
    values (v_nombre, s.aciertos, s.tiempo_ms)
    on conflict do nothing
    returning id::text into v_id;

    if v_id is not null then
      v_resultado := 'nuevo';
    else
      select * into v_fila from public.trivia_puntuaciones p
      where lower(translate(p.nombre, 'ÁÉÍÓÚÜÑ', 'áéíóúüñ')) = v_clave
      for update;  -- registros simultáneos del mismo apodo se comparan en fila
      -- Solo si la fila se borró en ese instante: se revierte y el cliente reintenta.
      if not found then raise exception 'trivia_registrar: fila del apodo no encontrada'; end if;
      v_id := v_fila.id::text;
      if s.aciertos > v_fila.aciertos or (s.aciertos = v_fila.aciertos and s.tiempo_ms < v_fila.tiempo_ms) then
        update public.trivia_puntuaciones
        set nombre = v_nombre, aciertos = s.aciertos, tiempo_ms = s.tiempo_ms, creado_en = now()
        where id = v_fila.id;
        v_resultado := 'mejorado';
      else
        v_resultado := 'mantenido';
      end if;
    end if;
  exception when check_violation then  -- restricciones propias de la tabla
    return trivia_privado.error('resultado_rechazado');
  end;

  update trivia_privado.sesiones
  set estado = 'registrada', nombre = v_nombre, puntuacion_id = v_id, resultado = v_resultado
  where id = s.id;

  return trivia_privado.respuesta_registro(s.id);
end $$;

/* ---------- Permisos (los mismos que en 02) ---------- */

revoke all on function trivia_privado.respuesta_registro(uuid) from public, anon, authenticated, service_role;
revoke all on function public.trivia_registrar(text, text) from public, anon, authenticated;
grant execute on function public.trivia_registrar(text, text) to service_role;

commit;
