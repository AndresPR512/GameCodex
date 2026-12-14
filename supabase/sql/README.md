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
| `05_record_por_apodo.sql` | Un récord por apodo: índice único sin distinguir mayúsculas y nueva `trivia_registrar` que inserta, mejora o mantiene. Se detiene si ya hay apodos repetidos. |
| `05a_limpiar_apodos_repetidos.sql` | **Borra filas.** Deja la mejor puntuación de cada apodo repetido. Solo si `91` devuelve filas y con autorización expresa. |
| `90_verificar_permisos.sql` | Solo lectura. Debe devolver **cero filas**. |
| `91_diagnostico_apodos_repetidos.sql` | Solo lectura. Lista los apodos repetidos y qué fila se conservaría. |

Orden de una instalación nueva: `00` → `01` → `02` → `03` → `04` → `05` → carga del banco privado → `90`. Si se vuelve a ejecutar `02`, hay que volver a ejecutar `05` (ambos definen `trivia_registrar`).

Cada script es una transacción y se puede repetir. Sobre `public.trivia_puntuaciones`, `00` (la restricción de `aciertos`) y `05` (el índice único por apodo) son los únicos que modifican su estructura, y `04` el único que modifica sus permisos (los de `service_role`). Ningún script borra filas salvo `05a`. Desde `05`, `trivia_registrar` actualiza la fila de un apodo cuando la partida la mejora.

## Récord por apodo (05)

Cada apodo tiene una sola fila en la clasificación, la de su mejor partida. Los apodos se comparan sin distinguir mayúsculas ni las mayúsculas acentuadas (`Ana` = `ANA`, `Ñandú` = `ÑANDÚ`), con la misma clave que usa el índice: `lower(translate(nombre, 'ÁÉÍÓÚÜÑ', 'áéíóúüñ'))`.

| Situación | Resultado | Ranking |
| --- | --- | --- |
| Apodo nuevo | `nuevo` | Se inserta la fila. |
| Más aciertos, o los mismos en menos tiempo oficial | `mejorado` | Se actualiza la fila (apodo tal como se escribió, aciertos, tiempo y fecha). |
| Menos aciertos, más tiempo o empate exacto | `mantenido` | No cambia. La partida queda registrada igualmente. |

La comparación usa solo los aciertos y el tiempo oficiales de la sesión. El índice único y el bloqueo de la fila del apodo (`for update`) evitan duplicados y pérdidas con registros simultáneos. Repetir `registrar` con la misma sesión y el mismo apodo devuelve la misma respuesta sin volver a comparar.

### Actualizar un proyecto existente

En el SQL Editor, como `postgres`:

1. `91_diagnostico_apodos_repetidos.sql`. Si devuelve **cero filas**, pasa al paso 3.
2. Solo con autorización: `05a_limpiar_apodos_repetidos.sql` (conserva la fila `conservar` de cada apodo, borra las `sobrante` y apunta a ella las sesiones). Vuelve a ejecutar `91`: cero filas.
3. `05_record_por_apodo.sql`.
4. `90_verificar_permisos.sql`: cero filas.
5. Volver a desplegar la Edge Function `trivia` (deja pasar `resultado` y `mejor`).

El banco necesita al menos 6 preguntas fáciles, 8 medias y 6 difíciles activas; con menos, `trivia_iniciar` responde `banco_insuficiente`.

Para volver a 0–10 habría que borrar antes las filas con más de 10 aciertos.

## Contrato

Las funciones de partida devuelven `{"ok": true, ...}` o `{"ok": false, "error": "codigo"}`:

`trivia_registrar` devuelve `{ok, nombre, aciertos, tiempo_ms, posicion, resultado, mejor}`: `nombre`, `aciertos` y `tiempo_ms` son los de **esta partida**; `resultado` es `nuevo`, `mejorado` o `mantenido`; `mejor` es `{nombre, aciertos, tiempo_ms}`, la fila que queda en la clasificación, y `posicion` su puesto (`null` si se retiró).

Códigos de error:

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
