# Edge Function `trivia`

Intermediario HTTP del modo competitivo. Valida la petición y llama a las funciones SQL; las reglas de la partida están en PostgreSQL ([contrato SQL](../sql/README.md)). El ranking **no** pasa por aquí: el navegador llama a `trivia_ranking` con la clave publicable.

## Petición

`POST {SUPABASE_URL}/functions/v1/trivia` con `apikey: <clave publicable>` y `Content-Type: application/json`. Cuerpo máximo: 1024 bytes. No se admiten campos que no estén en la tabla.

| Cuerpo | Respuesta correcta (200) |
| --- | --- |
| `{"accion":"iniciar"}` | `{ok, token, total, pregunta}` |
| `{"accion":"pregunta","token":"…","numero":2}` | `{ok, pregunta}` |
| `{"accion":"responder","token":"…","numero":2,"elegida":0}` | `{ok, numero, id, elegida, correcta, acierto, explicacion, respondidas, terminada}` y, al terminar, `aciertos`, `tiempo_ms` |
| `{"accion":"registrar","token":"…","nombre":"Ana"}` | `{ok, nombre, aciertos, tiempo_ms, posicion, resultado, mejor}` |

En `registrar`, `nombre`, `aciertos` y `tiempo_ms` son los de esta partida; `resultado` es `nuevo`, `mejorado` o `mantenido`, y `mejor` (`{nombre, aciertos, tiempo_ms}`) y `posicion` describen el récord del apodo que queda en la clasificación (requiere `05_record_por_apodo.sql`).

`pregunta` es `{numero, categoria, dificultad, pregunta, opciones}`. `elegida` y `correcta` son posiciones 0–3 en el orden mostrado. El token se guarda solo en memoria de la página.

## Errores

Siempre `{"ok": false, "error": "codigo"}`.

| Estado | Códigos |
| --- | --- |
| 400 | `json_invalido`, `accion_invalida`, `campo_no_permitido`, `parametro_invalido`, `numero_invalido`, `opcion_invalida` |
| 404 / 410 | `sesion_no_encontrada` / `sesion_expirada` |
| 405 / 413 / 415 | `metodo_no_permitido` / `cuerpo_demasiado_grande` / `tipo_no_admitido` |
| 409 | `fuera_de_orden`, `no_entregada`, `ya_respondida`, `partida_incompleta`, `ya_registrada` |
| 422 | `nombre_invalido`, `nombre_no_permitido`, `resultado_rechazado` |
| 429 | `demasiadas_solicitudes` (con `Retry-After`) |
| 500 / 503 | `error_interno` / `banco_insuficiente` |

Excepción: sin una clave publicable válida responde 401 con el formato de `@supabase/server` (`{code, message}`).

## Reintentos

`pregunta`, `responder` (con la misma opción) y `registrar` (con el mismo nombre) se pueden repetir sin efectos. `iniciar` **no**: cada llamada crea una partida y cuenta para el límite.

## Configuración

| Variable | Quién la pone |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEYS`, `SUPABASE_SECRET_KEYS` | La plataforma. No se configuran. |
| `TRIVIA_IP_SECRET` | Nosotros: aleatorio, 32 caracteres o más. Sin él no se pueden iniciar partidas. |

`verify_jwt = false` (en `config.jsonc`): las claves publicables no son JWT.

## Protección contra abusos

- La IP se toma de `cf-connecting-ip` y se guarda solo como HMAC-SHA256 (IPv6 agrupada por /64). Si la cabecera faltara, todos compartirían un mismo cupo.
- Los límites están en `trivia_iniciar` (30 por IP y 600 en total cada 10 minutos). Las demás acciones exigen un token válido y no tienen límite propio.
- La clave publicable está a la vista en el navegador: no impide que alguien automatice peticiones.

## Desplegar (con autorización)

Sin Docker. En PowerShell, desde la raíz del proyecto:

```powershell
npm run test
npx --no-install supabase login
# 1. Secreto de la huella de IP (no se muestra ni se guarda en el repositorio).
$b = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
$s = -join ($b | ForEach-Object { $_.ToString('x2') })
npx --no-install supabase secrets set "TRIVIA_IP_SECRET=$s" --project-ref <ref-del-proyecto>
Remove-Variable s, b
# 2. Solo esta función.
npx --no-install supabase functions deploy trivia --use-api --project-ref <ref-del-proyecto>
```

## Comprobar después de desplegar

1. `OPTIONS` y una partida completa desde el navegador.
2. En los logs no aparece `sin cf-connecting-ip`; si aparece, hay que revisar de dónde sale la IP.
3. Enviar una cabecera `cf-connecting-ip` inventada no permite saltarse el límite.
4. Sin clave, o con una clave errónea, responde 401.
5. Con la clave publicable, llamar a `/rest/v1/rpc/trivia_iniciar` devuelve un error de permisos.
6. El tiempo oficial con arranque en frío es aceptable.
