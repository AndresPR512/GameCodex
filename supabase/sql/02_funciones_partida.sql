-- GameCodex | Leaderboard | 02: funciones de la partida competitiva.
-- Modalidad única: 20 preguntas (6 fáciles, 8 medias y 6 difíciles).
-- Las funciones de public son SECURITY DEFINER, con search_path fijo y solo
-- ejecutables por service_role (la Edge Function). Los errores esperados se
-- devuelven como {"ok": false, "error": "..."} sin lanzar excepción: así no se
-- revierten los contadores de abuso ni quedan datos en los logs.
begin;

/* ---------- Auxiliares privadas ---------- */

create or replace function trivia_privado.error(p_codigo text)
returns jsonb language sql immutable
set search_path = pg_catalog, pg_temp
as $$ select jsonb_build_object('ok', false, 'error', p_codigo) $$;

create or replace function trivia_privado.permutacion()
returns smallint[] language sql volatile
set search_path = pg_catalog, pg_temp
as $$ select array_agg(i::smallint order by random()) from generate_series(0, 3) i $$;

-- Cuenta un intento y dice si sigue dentro del límite (atómico).
create or replace function trivia_privado.permitir(p_clave text, p_maximo integer, p_segundos integer)
returns boolean language plpgsql volatile
set search_path = pg_catalog, pg_temp
as $$
declare
  v_contador integer;
begin
  insert into trivia_privado.limites as l (clave, ventana)
  values (p_clave, to_timestamp(floor(extract(epoch from clock_timestamp()) / p_segundos) * p_segundos))
  on conflict (clave, ventana) do update set contador = l.contador + 1
  returning l.contador into v_contador;
  return v_contador <= p_maximo;
end $$;

-- Busca la sesión por el hash del token y la bloquea hasta el fin de la
-- transacción: las peticiones simultáneas de una partida se atienden en fila.
create or replace function trivia_privado.buscar_sesion(p_token text)
returns trivia_privado.sesiones language plpgsql volatile
set search_path = pg_catalog, pg_temp
as $$
declare
  v_sesion trivia_privado.sesiones;
begin
  if p_token ~ '^[0-9a-f]{64}$' then
    select * into v_sesion from trivia_privado.sesiones s
    where s.token_hash = sha256(convert_to(p_token, 'UTF8'))
    for update;
  end if;
  return v_sesion;  -- id nulo si no existe
end $$;

-- Entrega una pregunta SIN la respuesta. El reloj arranca la primera vez;
-- volver a pedirla no lo reinicia.
create or replace function trivia_privado.entregar(p_sesion uuid, p_numero integer)
returns jsonb language plpgsql volatile
set search_path = pg_catalog, pg_temp
as $$
declare
  v_resultado jsonb;
begin
  update trivia_privado.sesion_preguntas
  set entregada_en = clock_timestamp()
  where sesion_id = p_sesion and numero = p_numero and entregada_en is null;

  select jsonb_build_object(
    'numero', sp.numero,
    'categoria', p.categoria,
    'dificultad', p.dificultad,
    'pregunta', p.pregunta,
    'opciones', (select jsonb_agg(p.opciones[o.indice + 1] order by o.posicion)
                 from unnest(sp.orden) with ordinality o(indice, posicion)))
  into v_resultado
  from trivia_privado.sesion_preguntas sp
  join trivia_privado.preguntas p on p.id = sp.pregunta_id
  where sp.sesion_id = p_sesion and sp.numero = p_numero;

  return v_resultado;
end $$;

-- Corrección de una pregunta YA respondida.
create or replace function trivia_privado.correccion(p_sesion uuid, p_numero integer)
returns jsonb language sql stable
set search_path = pg_catalog, pg_temp
as $$
  select jsonb_build_object(
      'ok', true,
      'numero', sp.numero,
      'id', p.id,
      'elegida', sp.elegida,
      'correcta', array_position(sp.orden, p.correcta) - 1,
      'acierto', sp.acierto,
      'explicacion', p.explicacion,
      'respondidas', (select count(*) from trivia_privado.sesion_preguntas x
                      where x.sesion_id = p_sesion and x.respondida_en is not null),
      'terminada', s.estado <> 'en_curso')
    || case when s.estado <> 'en_curso'
            then jsonb_build_object('aciertos', s.aciertos, 'tiempo_ms', s.tiempo_ms)
            else '{}'::jsonb end
  from trivia_privado.sesion_preguntas sp
  join trivia_privado.preguntas p on p.id = sp.pregunta_id
  join trivia_privado.sesiones s on s.id = sp.sesion_id
  where sp.sesion_id = p_sesion and sp.numero = p_numero and sp.respondida_en is not null
$$;

-- Puesto global de una fila (mismo orden que public.trivia_ranking).
create or replace function trivia_privado.posicion_de(p_puntuacion_id text)
returns bigint language sql stable
set search_path = pg_catalog, pg_temp
as $$
  select o.posicion
  from (select p.id::text as id,
               row_number() over (order by p.aciertos desc, p.tiempo_ms asc, p.creado_en asc, p.id asc) as posicion
        from public.trivia_puntuaciones p) o
  where o.id = p_puntuacion_id
$$;

/* ---------- API para la Edge Function ---------- */

-- p_ip_hash: huella de la IP calculada por la Edge Function (nunca la IP).
create or replace function public.trivia_iniciar(p_ip_hash text)
returns jsonb language plpgsql volatile security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_ip text := coalesce(nullif(left(btrim(p_ip_hash), 128), ''), 'desconocida');
  v_token text;
  v_sesion uuid;
begin
  -- Límites holgados: en la universidad muchos comparten IP.
  if not trivia_privado.permitir('iniciar:ip:' || v_ip, 30, 600)
     or not trivia_privado.permitir('iniciar:global', 600, 600) then
    return trivia_privado.error('demasiadas_solicitudes');
  end if;

  if (select count(*) filter (where dificultad = 'facil') < 6
          or count(*) filter (where dificultad = 'media') < 8
          or count(*) filter (where dificultad = 'dificil') < 6
      from trivia_privado.preguntas where activa) then
    return trivia_privado.error('banco_insuficiente');
  end if;

  -- Limpieza de sesiones y contadores viejos.
  delete from trivia_privado.sesiones where expira_en < clock_timestamp() - interval '1 day';
  delete from trivia_privado.limites where ventana < clock_timestamp() - interval '1 day';

  -- Dos UUID v4 = 244 bits aleatorios.
  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into trivia_privado.sesiones (token_hash, ip_hash, expira_en)
  values (sha256(convert_to(v_token, 'UTF8')), v_ip, clock_timestamp() + interval '2 hours')
  returning id into v_sesion;

  -- 6 fáciles, 8 medias y 6 difíciles, sin repetir y en orden aleatorio.
  insert into trivia_privado.sesion_preguntas (sesion_id, numero, pregunta_id, orden)
  select v_sesion, row_number() over (order by random()), e.id, trivia_privado.permutacion()
  from (
    (select id from trivia_privado.preguntas where activa and dificultad = 'facil' order by random() limit 6)
    union all
    (select id from trivia_privado.preguntas where activa and dificultad = 'media' order by random() limit 8)
    union all
    (select id from trivia_privado.preguntas where activa and dificultad = 'dificil' order by random() limit 6)
  ) e;

  return jsonb_build_object('ok', true, 'token', v_token, 'total', 20,
                            'pregunta', trivia_privado.entregar(v_sesion, 1));
end $$;

-- Entrega la pregunta p_numero. Pedir el número explícito hace seguro reintentar.
create or replace function public.trivia_pregunta(p_token text, p_numero integer)
returns jsonb language plpgsql volatile security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  s trivia_privado.sesiones;
begin
  s := trivia_privado.buscar_sesion(p_token);
  if s.id is null then return trivia_privado.error('sesion_no_encontrada'); end if;
  if s.expira_en <= clock_timestamp() then return trivia_privado.error('sesion_expirada'); end if;
  if p_numero is null or p_numero not between 1 and 20 then return trivia_privado.error('numero_invalido'); end if;
  if p_numero > 1 and not exists (
       select 1 from trivia_privado.sesion_preguntas
       where sesion_id = s.id and numero = p_numero - 1 and respondida_en is not null) then
    return trivia_privado.error('fuera_de_orden');
  end if;
  return jsonb_build_object('ok', true, 'pregunta', trivia_privado.entregar(s.id, p_numero));
end $$;

-- Evalúa una respuesta. p_elegida es la posición (0-3) tal como se mostró.
-- Reintentar con la misma elección devuelve lo mismo; con otra, se rechaza.
create or replace function public.trivia_responder(p_token text, p_numero integer, p_elegida integer)
returns jsonb language plpgsql volatile security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_ahora timestamptz := clock_timestamp();  -- llegada: la espera del bloqueo no cuenta
  s trivia_privado.sesiones;
  sp trivia_privado.sesion_preguntas;
begin
  s := trivia_privado.buscar_sesion(p_token);
  if s.id is null then return trivia_privado.error('sesion_no_encontrada'); end if;
  if s.expira_en <= v_ahora then return trivia_privado.error('sesion_expirada'); end if;
  if p_elegida is null or p_elegida not between 0 and 3 then return trivia_privado.error('opcion_invalida'); end if;

  select * into sp from trivia_privado.sesion_preguntas where sesion_id = s.id and numero = p_numero;
  if not found then return trivia_privado.error('numero_invalido'); end if;
  if sp.entregada_en is null then return trivia_privado.error('no_entregada'); end if;

  if sp.respondida_en is not null then
    if sp.elegida <> p_elegida then return trivia_privado.error('ya_respondida'); end if;
    return trivia_privado.correccion(s.id, p_numero);
  end if;

  update trivia_privado.sesion_preguntas x
  set respondida_en = greatest(v_ahora, x.entregada_en),
      elegida = p_elegida,
      acierto = (x.orden[p_elegida + 1] = p.correcta)
  from trivia_privado.preguntas p
  where p.id = x.pregunta_id and x.sesion_id = s.id and x.numero = p_numero;

  -- Con la vigésima respuesta se fijan aciertos y tiempo (suma de los tramos
  -- entre entrega y respuesta; las pausas entre preguntas no cuentan).
  update trivia_privado.sesiones
  set estado = 'terminada', aciertos = t.aciertos, tiempo_ms = t.tiempo_ms
  from (select count(*) filter (where acierto) as aciertos,
               greatest(1, round(extract(epoch from sum(respondida_en - entregada_en)) * 1000))::bigint as tiempo_ms
        from trivia_privado.sesion_preguntas
        where sesion_id = s.id
        having count(respondida_en) = 20) t
  where id = s.id and estado = 'en_curso';

  return trivia_privado.correccion(s.id, p_numero);
end $$;

-- Registra el resultado una sola vez. Aciertos y tiempo los pone el servidor.
-- Solo hace SELECT e INSERT sobre la tabla pública.
create or replace function public.trivia_registrar(p_token text, p_nombre text)
returns jsonb language plpgsql volatile security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  s trivia_privado.sesiones;
  v_nombre text := btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_plano text;
  v_id text;
begin
  s := trivia_privado.buscar_sesion(p_token);
  if s.id is null then return trivia_privado.error('sesion_no_encontrada'); end if;

  if s.estado = 'registrada' then  -- reintento seguro
    if s.nombre <> v_nombre then return trivia_privado.error('ya_registrada'); end if;
    return jsonb_build_object('ok', true, 'nombre', s.nombre, 'aciertos', s.aciertos,
                              'tiempo_ms', s.tiempo_ms, 'posicion', trivia_privado.posicion_de(s.puntuacion_id));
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

  begin
    insert into public.trivia_puntuaciones (nombre, aciertos, tiempo_ms)
    values (v_nombre, s.aciertos, s.tiempo_ms)
    returning id::text into v_id;
  exception when check_violation then  -- restricciones propias de la tabla
    return trivia_privado.error('resultado_rechazado');
  end;

  update trivia_privado.sesiones
  set estado = 'registrada', nombre = v_nombre, puntuacion_id = v_id
  where id = s.id;

  return jsonb_build_object('ok', true, 'nombre', v_nombre, 'aciertos', s.aciertos,
                            'tiempo_ms', s.tiempo_ms, 'posicion', trivia_privado.posicion_de(v_id));
end $$;

/* ---------- Permisos (en la misma transacción que crea las funciones) ---------- */

revoke all on all functions in schema trivia_privado from public, anon, authenticated, service_role;

revoke all on function public.trivia_iniciar(text) from public, anon, authenticated;
revoke all on function public.trivia_pregunta(text, integer) from public, anon, authenticated;
revoke all on function public.trivia_responder(text, integer, integer) from public, anon, authenticated;
revoke all on function public.trivia_registrar(text, text) from public, anon, authenticated;

grant execute on function public.trivia_iniciar(text) to service_role;
grant execute on function public.trivia_pregunta(text, integer) to service_role;
grant execute on function public.trivia_responder(text, integer, integer) to service_role;
grant execute on function public.trivia_registrar(text, text) to service_role;

commit;
