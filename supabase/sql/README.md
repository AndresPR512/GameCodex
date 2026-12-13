# SQL del leaderboard

Estos scripts **no son migraciones** y no se aplican con `db push`. Se pegan en el SQL Editor de Supabase (rol `postgres`), en orden y solo con autorización del equipo.

| Archivo | Qué hace |
| --- | --- |
| `01_esquema.sql` | Comprueba la tabla pública y crea el esquema `trivia_privado`. |
| `02_funciones_partida.sql` | `trivia_iniciar`, `trivia_pregunta`, `trivia_responder`, `trivia_registrar` (solo `service_role`). |
| `03_ranking.sql` | `trivia_ranking(p_busqueda, p_pagina, p_tamano)` (lectura pública). |
| `90_verificar_permisos.sql` | Solo lectura. Debe devolver **cero filas**. |

Cada script es una transacción y se puede repetir. Ninguno modifica la definición ni los datos existentes de `public.trivia_puntuaciones`.

## Contrato

Las funciones de partida devuelven `{"ok": true, ...}` o `{"ok": false, "error": "codigo"}`:

`demasiadas_solicitudes`, `banco_insuficiente`, `sesion_no_encontrada`, `sesion_expirada`, `numero_invalido`, `fuera_de_orden`, `no_entregada`, `opcion_invalida`, `ya_respondida`, `partida_incompleta`, `nombre_invalido`, `nombre_no_permitido`, `resultado_rechazado`, `ya_registrada`.

Las posiciones de las opciones van de 0 a 3, en el orden que se mostró al jugador.

## Cómo llama la Edge Function

Con `ctx.supabaseAdmin.rpc("trivia_iniciar", { p_ip_hash })` (rol `service_role`), a través de la API REST:

- Las funciones que se llaman están en `public`, con `EXECUTE` solo para `service_role` (`trivia_ranking` es pública).
- Las tablas, las respuestas y las funciones auxiliares están en `trivia_privado`, que **no** se expone en la API y sobre el que `anon`, `authenticated` y `service_role` no tienen permisos. Las funciones `SECURITY DEFINER` acceden a él como su propietario.

Se descartó la conexión directa a PostgreSQL: la credencial disponible en la función (`SUPABASE_DB_URL`) tiene muchos más privilegios que ejecutar cuatro funciones, y obligaría a añadir un controlador y gestionar conexiones.

No añadas `trivia_privado` a los esquemas expuestos del panel.

## Tiempo oficial

Es la suma, para las diez preguntas, de la hora en que llega la respuesta menos la hora en que se entregó la pregunta, medidas con el reloj de la base. Las pausas entre preguntas no cuentan.

Incluye los retrasos de red: el viaje de la pregunta al navegador y el de la respuesta al servidor, más el tiempo de la Edge Function (incluido un posible arranque en frío al responder). Una conexión lenta penaliza, y el cronómetro del navegador mostrará algo menos que el tiempo oficial.

## Banco competitivo

El banco real **no se guarda en Git**. Vive en `supabase/privado/` (ignorada) con una copia de respaldo fuera del equipo de trabajo, y en la tabla `trivia_privado.preguntas`. Para retirar una pregunta usa `activa = false`.

## Pruebas locales

```
npm run test:sql
```

Usan PGlite (PostgreSQL 17) con preguntas ficticias y una réplica de la estructura y los permisos confirmados de la tabla pública (`supabase/pruebas/base-simulada.sql`). No prueban la concurrencia entre conexiones, la API REST ni los permisos reales del proyecto: eso se verifica en Supabase.
