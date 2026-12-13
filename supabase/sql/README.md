# SQL del leaderboard

Estos scripts no se aplican con `db push`. Se pegan en el SQL Editor de Supabase (rol `postgres`), **en este orden** y solo con autorización del equipo.

## Modalidad competitiva

Una sola: **20 preguntas** (6 fáciles, 8 medias, 6 difíciles), un único ranking global, sin categorías ni duraciones a elegir. El modo práctica es local y no usa este backend.

| Archivo | Qué hace |
| --- | --- |
| `00_migracion_aciertos_20.sql` | Cambia la restricción de `aciertos` de 0–10 a 0–20. Conserva las filas. Se detiene si la restricción no es la esperada. |
| `01_esquema.sql` | Comprueba la tabla pública (exige haber ejecutado 00) y crea el esquema `trivia_privado`. |
| `02_funciones_partida.sql` | `trivia_iniciar`, `trivia_pregunta`, `trivia_responder`, `trivia_registrar` (solo `service_role`). |
| `03_ranking.sql` | `trivia_ranking(p_busqueda, p_pagina, p_tamano)` (lectura pública). |
| `04_ajuste_permisos_puntuaciones.sql` | Retira a `service_role` los permisos `UPDATE`, `DELETE` y `TRUNCATE` sobre la tabla pública. Ya aplicado en remoto. |
| `90_verificar_permisos.sql` | Solo lectura. Debe devolver **cero filas**. |

Orden de una instalación nueva: `00` → `01` → `02` → `03` → `04` → carga del banco privado → `90`.

Cada script es una transacción y se puede repetir. Sobre `public.trivia_puntuaciones`, `00` es el único que modifica su estructura (la restricción de `aciertos`) y `04` el único que modifica sus permisos (los de `service_role`). Ninguno modifica ni borra filas existentes.

El banco necesita al menos 6 preguntas fáciles, 8 medias y 6 difíciles activas; con menos, `trivia_iniciar` responde `banco_insuficiente`.

Para volver a 0–10 habría que borrar antes las filas con más de 10 aciertos.

## Contrato

Las funciones de partida devuelven `{"ok": true, ...}` o `{"ok": false, "error": "codigo"}`:

`demasiadas_solicitudes`, `banco_insuficiente`, `sesion_no_encontrada`, `sesion_expirada`, `numero_invalido`, `fuera_de_orden`, `no_entregada`, `opcion_invalida`, `ya_respondida`, `partida_incompleta`, `nombre_invalido`, `nombre_no_permitido`, `resultado_rechazado`, `ya_registrada`.

Las posiciones de las opciones van de 0 a 3, en el orden que se mostró al jugador.

## Cómo llama la Edge Function

Contrato HTTP, configuración y despliegue: [supabase/functions/README.md](../functions/README.md).

Con `ctx.supabaseAdmin.rpc("trivia_iniciar", { p_ip_hash })` (rol `service_role`), a través de la API REST:

- Las funciones que se llaman están en `public`, con `EXECUTE` solo para `service_role` (`trivia_ranking` es pública).
- Las tablas, las respuestas y las funciones auxiliares están en `trivia_privado`, que **no** se expone en la API y sobre el que `anon`, `authenticated` y `service_role` no tienen permisos. Las funciones `SECURITY DEFINER` acceden a él como su propietario.

Se descartó la conexión directa a PostgreSQL: la credencial disponible en la función (`SUPABASE_DB_URL`) tiene muchos más privilegios que ejecutar cuatro funciones, y obligaría a añadir un controlador y gestionar conexiones.

No añadas `trivia_privado` a los esquemas expuestos del panel.

## Tiempo oficial

Es la suma, para las veinte preguntas, de la hora en que llega la respuesta menos la hora en que se entregó la pregunta, medidas con el reloj de la base. Las pausas entre preguntas no cuentan.

Incluye los retrasos de red: el viaje de la pregunta al navegador y el de la respuesta al servidor, más el tiempo de la Edge Function (incluido un posible arranque en frío al responder). Una conexión lenta penaliza, y el cronómetro del navegador mostrará algo menos que el tiempo oficial.

## Banco competitivo

El banco real **no se guarda en Git**. Vive en `supabase/privado/` (ignorada) con una copia de respaldo fuera del equipo de trabajo, y en la tabla `trivia_privado.preguntas`. Para retirar una pregunta usa `activa = false`.

## Pruebas locales

```
npm run test        # todo
npm run test:sql    # solo SQL
npm run test:edge   # solo la Edge Function
```

Usan PGlite (PostgreSQL 17) con preguntas ficticias y una réplica de la estructura y los permisos confirmados de la tabla pública (`supabase/pruebas/base-simulada.sql`). No prueban la concurrencia entre conexiones, la API REST ni los permisos reales del proyecto: eso se verifica en Supabase.
