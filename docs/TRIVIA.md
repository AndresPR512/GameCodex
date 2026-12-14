# Trivia gamer: cómo administrar las preguntas (HU-19)

Las preguntas se editan solo en `js/trivia-preguntas.js`. No hace falta tocar `js/trivia.js` ni el HTML.

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `trivia.html` | Estructura de la página (inicio, partida y final). |
| `css/trivia.css` | Estilos de la trivia (clases con prefijo `trivia-`). |
| `js/trivia-config.js` | Configuración: cantidades de la práctica (10/20/30) y su distribución por dificultad; datos públicos del modo competitivo. |
| `js/trivia-preguntas.js` | Banco de preguntas. Solo datos. |
| `js/trivia-practica.js` | Modo práctica, sin DOM ni red: validación del banco, selección de preguntas, mezcla de opciones y el **proveedor local** de la partida. |
| `js/trivia-api.js` | Comunicación con Supabase (Edge Function `trivia` y ranking), sin DOM. Es el único archivo que usa la red. |
| `js/trivia-competitivo.js` | Proveedor del modo competitivo (mismo contrato que el de práctica) y clasificación de los fallos para la interfaz. Sin DOM. |
| `js/trivia-cronometro.js` | Cronómetro de la partida (cálculo y formato del tiempo, también con décimas, sin DOM). |
| `js/trivia-resultados.js` | Pantalla de resultados (HU-20): puntuación, porcentaje, valoración y «Revisar respuestas». Solo presentación. |
| `js/trivia-ranking.js` | Clasificación global: TOP 10, general paginada y búsqueda por apodo. |
| `js/trivia.js` | Interfaz: selector de modo y cantidad, partida, incidencias, registro del apodo, música, efectos y cronómetro. |

Orden de carga (ya está así en `trivia.html`): `trivia-config.js`, `trivia-preguntas.js`, `trivia-practica.js`, `trivia-api.js`, `trivia-competitivo.js`, `trivia-cronometro.js`, `trivia-resultados.js`, `trivia-ranking.js` y, al final, `trivia.js`. El banco es un archivo JS y no un JSON con `fetch()`, para que la página funcione abriéndola directamente con `file://`. El modo práctica no hace ninguna petición de red.

`trivia.js` no corrige ni elige preguntas: se lo pide a un **proveedor** con tres operaciones que devuelven promesas (`iniciar`, `pregunta(n)` y `responder(n, elegida)`). El de práctica es local y el competitivo usa el mismo contrato con el servidor. El proveedor entrega cada pregunta **sin** la respuesta, y la corrección llega al responder.

## Formato de una pregunta

```javascript
{
  id: "TR-040",
  categoria: "Nintendo",
  dificultad: "facil",
  pregunta: "¿Cómo se llama el hermano de Mario?",
  opciones: ["Wario", "Luigi", "Toad", "Yoshi"],
  correcta: 1,
  explicacion: "Luigi es el hermano menor de Mario."
}
```

| Campo | Regla |
| --- | --- |
| `id` | Único y permanente. Formato `TR-` más al menos 3 dígitos (`TR-040`). No se reutiliza ni se cambia, aunque la pregunta se elimine. No tiene relación con los IDs de `juegos.js`. |
| `categoria` | Texto libre (Nintendo, PlayStation, Xbox, PC, Retro, Indie...). Escríbela siempre igual para poder agrupar después. |
| `dificultad` | `"facil"`, `"media"` o `"dificil"`. |
| `pregunta` | Texto no vacío. No puede repetirse (se compara sin tildes, mayúsculas ni signos). |
| `opciones` | Exactamente 4 textos, no vacíos y distintos entre sí. |
| `correcta` | Posición de la opción correcta: `0`, `1`, `2` o `3` (empieza en 0). |
| `explicacion` | Opcional. Una frase breve que se muestra tras responder. |

## Agregar, modificar y eliminar

- **Agregar:** copia una pregunta al final de la lista, usa el siguiente ID libre (el mayor usado más uno) y recuerda la coma entre registros.
- **Modificar:** edita el texto, las opciones o la explicación. Si cambias el orden de las opciones, actualiza `correcta`. Deja el `id` igual.
- **Eliminar:** borra el registro completo. No reutilices su ID.
- Cada partida toma preguntas al azar, sin repetir, según su cantidad: 10 (3 fáciles, 4 medias y 3 difíciles), 20 (6/8/6) o 30 (9/12/9). Las distribuciones están en `practica.distribuciones` de `js/trivia-config.js`. Si de alguna dificultad no hay suficientes, se completa con preguntas de las otras. Conviene tener bastantes más de las necesarias para que varíen.
- Las 4 opciones se muestran en orden aleatorio en cada partida. En el banco, `correcta` siempre indica la posición **tal como está escrita** en `opciones`; la trivia la recalcula sola al mezclar.

## Qué valida la trivia

Antes de cada partida se revisa todo el banco (`validarBanco` en `js/trivia-practica.js`). Si un registro falla, se omite y se escribe un aviso en la consola del navegador (F12). El jugador no ve detalles técnicos. El resto de la página sigue funcionando.

Se detectan estos problemas:

- ID con formato incorrecto o duplicado.
- Pregunta vacía o repetida.
- Categoría vacía o dificultad no permitida.
- Opciones que no son 4, vacías o repetidas.
- `correcta` que no es un número entero de 0 a 3.
- `explicacion` que no es texto.
- Registros que no son objetos.

Si quedan menos preguntas válidas que las de la partida (10 por defecto), el botón «Comenzar trivia» se deshabilita y el jugador solo ve un mensaje amigable; el motivo aparece en la consola. Si el banco no carga o no es una lista, pasa lo mismo.

## Cambiar el número de preguntas por partida

La práctica admite 10, 20 y 30 preguntas (`practica.cantidades` en `js/trivia-config.js`) y usa 10 por defecto (`practica.predeterminada`). El jugador la elige en la pantalla inicial; el selector la guarda en el atributo `data-cantidad` de `#trivia-app`. Si falta o no es una cantidad admitida, se juegan 10. El modo competitivo siempre tiene 20 y oculta este selector. El texto «10 preguntas» de la pantalla inicial, el progreso, la barra y los resultados se calculan con la cantidad real.

## Pantalla de resultados (HU-20)

Al terminar, `trivia.js` arma los datos de la partida y se los pasa a `GameCodexTriviaResultados.mostrar()` (`js/trivia-resultados.js`), que dibuja:

- La puntuación (`8 / 10 respuestas correctas`), las incorrectas y el porcentaje, con un indicador circular animado.
- Un mensaje de valoración con medalla. La escala es por porcentaje: 100 %, ≥ 90 %, ≥ 70 %, ≥ 40 % y el resto. Con 10 preguntas son 10, 9, 7-8, 4-6 y 0-3 aciertos; con 20, 20, 18-19, 14-17, 8-13 y 0-7; con 30, 30, 27-29, 21-26, 12-20 y 0-11. Los textos están en `NIVELES`, al inicio del módulo.
- «Revisar respuestas»: una tarjeta desplegable (`<details>`) por pregunta, con la respuesta elegida, la correcta si se falló y la explicación.

En práctica, todo se calcula con las respuestas registradas durante la partida; no hay números fijos. En competitivo, los aciertos y el tiempo son los **oficiales** del servidor (el tiempo se muestra con décimas como «Tiempo oficial»), con una nota que explica que incluye la latencia de la conexión. Cada respuesta guarda los textos **tal como se mostraron** (opciones ya mezcladas), por eso la revisión no vuelve a consultar el banco ni usa las posiciones originales.

Si `trivia-resultados.js` no carga, la trivia muestra un resumen básico en texto y sigue funcionando.

## Cronómetro de la partida

Junto al progreso se muestra el tiempo de la partida en `MM:SS` (`H:MM:SS` desde una hora). Es informativo: **no hay límite de tiempo**.

- Cuenta solo mientras hay una pregunta visible y sin responder.
- Se pausa al elegir una respuesta: la retroalimentación, los sonidos y el paso a la siguiente pregunta no cuentan.
- Se reanuda cuando aparece la siguiente pregunta y se detiene con la última respuesta.
- Si el jugador cambia de pestaña con una pregunta pendiente, el tiempo sigue contando.
- «Jugar otra vez» lo vuelve a `00:00`.

El tiempo se calcula con marcas de `performance.now()` (reloj monotónico), sumando solo los tramos activos, con precisión de milisegundos. El intervalo de 250 ms solo repinta el texto. Hay un único cronómetro y un único intervalo por página.

El valor se mide en el navegador, así que no es seguro frente a manipulaciones. Por eso, en el modo competitivo el cronómetro es solo orientativo: el tiempo que cuenta lo mide el servidor.

## Evento al terminar (para ampliar en otra HU)

Al terminar una partida, `trivia.js` lanza el evento `gamecodex:trivia-finalizada` en `document`. Estadísticas o el futuro ranking pueden escucharlo sin modificar la lógica de la partida:

```javascript
document.addEventListener("gamecodex:trivia-finalizada", function (e) {
  // e.detail = {
  //   version: 4,
  //   aciertos, incorrectas, total, porcentaje,   // porcentaje entero de 0 a 100; total = 10, 20 o 30
  //   tiempoMs,                                     // ms enteros: cronómetro local en práctica (null sin cronómetro),
  //                                                 // tiempo oficial del servidor en competitivo
  //   fecha,                                        // ISO 8601 de cuando terminó la partida
  //   respuestas: [{ numero, id, categoria, dificultad, pregunta, explicacion,
  //                  elegida, correcta, textoElegida, textoCorrecta, acierto }],
  //   modo,                                         // "practica" o "competitivo"
  //   oficial                                       // true solo en competitivo (aciertos y tiempo del servidor)
  // }
  // elegida y correcta son posiciones en el orden mostrado (ya mezclado).
});
```

Los campos `aciertos`, `total` y `respuestas` (con sus datos originales) se mantienen igual que en la versión 1. El resto se añadió después y es compatible: `version` 2 (HU-20), `tiempoMs` en la `version` 3 (cronómetro), y `modo` y `oficial` en la `version` 4. Una partida de práctica nunca es oficial ni se puede registrar: el ranking global solo admite resultados calculados por el servidor.

La trivia no guarda nada en el navegador. Solo el modo competitivo usa la red, y únicamente a través de `trivia-api.js`.

## Probar los cambios

1. Abre `trivia.html` (doble clic o con un servidor local).
2. Revisa la consola del navegador: cada registro omitido explica el motivo.

## Modo competitivo, registro y clasificación

La configuración está en `js/trivia-config.js` y la comunicación con Supabase en `js/trivia-api.js`.

- Rellena los marcadores `PENDIENTE_SUPABASE_URL` y `PENDIENTE_SUPABASE_CLAVE_PUBLICABLE` con la URL del proyecto y la clave **publicable** (`sb_publishable_…`). Nunca pongas una clave secreta (`sb_secret_…`) ni la de `service_role`: la configuración las rechaza.
- Mientras sigan los marcadores, o si los valores no son válidos, la opción «Competitivo» aparece deshabilitada («No disponible por ahora») y no se ofrece la clasificación. La página no hace ninguna petición.

**Partida.** 20 preguntas elegidas por el servidor (6/8/6). Cada pregunta se pide al pulsar «Siguiente» (no hay precarga) y las opciones llegan ya barajadas por el servidor. Al responder, las opciones se bloquean y la elegida muestra «Comprobando…».

- Si la conexión falla, un panel ofrece «Reintentar». Si la respuesta quedó sin confirmar, la elección **no se puede cambiar**: el reintento envía la misma (el servidor pudo haberla guardado).
- Si la partida caducó o hay un error que no se puede arreglar, el panel solo ofrece volver al inicio. Si se empezaron demasiadas partidas seguidas, se indica cuántos minutos esperar.
- «Comenzar» no se repite automáticamente (cada intento crea una sesión) y los dobles clics no crean sesiones duplicadas.
- El navegador avisa al salir de la página con una partida competitiva en curso o con un resultado sin registrar.

**Registro.** Tras una partida competitiva se puede registrar un apodo (3 a 12 caracteres: letras, números, espacios, guion o guion bajo). El formato se valida antes de enviar; las palabras no permitidas las rechaza el servidor. Cada apodo conserva solo su mejor puntuación (más aciertos y, a igualdad, menos tiempo oficial); los apodos se comparan sin distinguir mayúsculas. Al registrar se muestra «¡Puntuación registrada!» (apodo nuevo) o «¡Nuevo récord personal!» con los aciertos y el tiempo de la partida, o «Tu récord anterior se mantiene» con el mejor resultado del apodo; en los tres casos, el puesto del récord en la clasificación global si el servidor lo da. La pantalla de resultados sigue mostrando la partida recién jugada. Si la respuesta del registro no llega, el apodo queda bloqueado y «Reintentar registro» envía el mismo. «Jugar otra vez» o «Cambiar modo» sin registrar avisan una vez de que el resultado se perderá.

**Clasificación.** Se carga solo al abrirla con «Ver clasificación», que aparece en la pantalla inicial con el modo competitivo elegido y en los resultados competitivos. Se oculta al empezar cualquier partida y al cambiar a práctica; al ocultarse se cancelan la carga y la búsqueda pendientes. Ofrece TOP 10 o clasificación general en páginas de 20, con búsqueda por apodo (espera 300 ms tras dejar de escribir). Los tiempos se muestran con décimas. El servidor no devuelve un identificador de fila, así que la fila propia solo se resalta si coinciden el puesto y el apodo del récord; además se muestra el puesto obtenido al registrarse.

Pruebas automáticas del frontend (Node, sin conexión con Supabase):

```bash
npm run test:front   # solo frontend: pruebas/*.test.mjs
npm run test         # backend y frontend
```

Las pruebas de integración usan la Edge Function y el SQL reales sobre PGlite, con preguntas ficticias.

`pruebas/trivia-navegador.test.mjs` abre `trivia.html` con `file://` en Chrome sin interfaz, con la red bloqueada, y juega partidas reales (10, 20 y 30 preguntas, teclado, doble clic, «Jugar otra vez» y bancos incorrectos). Busca Chrome en las rutas habituales o en la variable `CHROME_PATH`; si no lo encuentra, esas pruebas se omiten.

`pruebas/trivia-competitivo-navegador.test.mjs` sirve la página desde `127.0.0.1` (`pruebas/apoyo/servidor-web.mjs`, que solo entrega `trivia.html`, `css/`, `js/`, `audio/` e `img/`) con una configuración ficticia en memoria, y juega una partida competitiva completa contra el backend local, con registro, clasificación y fallos de red simulados. `pruebas/trivia-competitivo.test.mjs` prueba el proveedor competitivo con el mismo backend local.
