# Trivia gamer: cómo administrar las preguntas (HU-19)

Las preguntas se editan solo en `js/trivia-preguntas.js`. No hace falta tocar `js/trivia.js` ni el HTML.

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `trivia.html` | Estructura de la página (inicio, partida y final). |
| `css/trivia.css` | Estilos de la trivia (clases con prefijo `trivia-`). |
| `js/trivia-preguntas.js` | Banco de preguntas. Solo datos. |
| `js/trivia.js` | Validación del banco y lógica de la partida. |

`trivia-preguntas.js` debe cargarse antes que `trivia.js` (ya está así en `trivia.html`). El banco es un archivo JS y no un JSON con `fetch()`, para que la página funcione abriéndola directamente con `file://`.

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
- Cada partida toma 10 preguntas al azar: 3 fáciles, 4 medias y 3 difíciles (`CONFIG.distribucion` en `js/trivia.js`). Si de alguna dificultad no hay suficientes, se completa con preguntas de las otras. Conviene tener bastantes más de las necesarias para que varíen.
- Las 4 opciones se muestran en orden aleatorio en cada partida. En el banco, `correcta` siempre indica la posición **tal como está escrita** en `opciones`; la trivia la recalcula sola al mezclar.

## Qué valida la trivia

Antes de cada partida `trivia.js` revisa todo el banco. Si un registro falla, se omite y se escribe un aviso en la consola del navegador (F12). El jugador no ve detalles técnicos. El resto de la página sigue funcionando.

Se detectan estos problemas:

- ID con formato incorrecto o duplicado.
- Pregunta vacía o repetida.
- Categoría vacía o dificultad no permitida.
- Opciones que no son 4, vacías o repetidas.
- `correcta` que no es un número entero de 0 a 3.
- `explicacion` que no es texto.
- Registros que no son objetos.

Si quedan menos de 10 preguntas válidas, el botón «Comenzar trivia» se deshabilita y el jugador solo ve un mensaje amigable; el motivo aparece en la consola. Si el banco no carga o no es una lista, pasa lo mismo.

## Cambiar el número de preguntas por partida

Está en `CONFIG.preguntasPorPartida`, al inicio de `js/trivia.js`. El texto «10 preguntas» de la pantalla inicial se actualiza solo. La HU-19 pide 10, así que no lo cambies sin acordarlo.

## Preparado para ampliar (otra HU)

Al terminar una partida, `trivia.js` lanza el evento `gamecodex:trivia-finalizada` en `document`. Una futura pantalla de resultados, estadísticas o historial puede escucharlo sin modificar la lógica de la partida:

```javascript
document.addEventListener("gamecodex:trivia-finalizada", function (e) {
  // e.detail = { aciertos, total, respuestas: [{ id, categoria, dificultad, elegida, correcta,
  //              textoElegida, textoCorrecta, acierto }] }
  // elegida y correcta son posiciones en el orden mostrado (ya mezclado).
});
```

La trivia no guarda nada por sí sola.

## Probar los cambios

1. Abre `trivia.html` (doble clic o con un servidor local).
2. Revisa la consola del navegador: cada registro omitido explica el motivo.
