/* ==========================================================================
   GameCodex | trivia-resultados.js (HU-20)
   Pantalla de resultados de la trivia: puntuación, porcentaje, valoración y
   «Revisar respuestas». Solo presenta datos: no toca la partida, no usa red
   ni almacenamiento.

   Orden de carga: después de js/trivia-cronometro.js (formato del tiempo)
   y antes que js/trivia.js (todos defer).
   API: window.GameCodexTriviaResultados = { calcularResumen, obtenerNivel, mostrar }
   - mostrar({ resumen, revision }, datos) recibe los dos contenedores y el
     mismo objeto que viaja en el evento "gamecodex:trivia-finalizada".
   Cada llamada reconstruye el contenido, así que se puede usar en cualquier
   número de partidas sin acumular nodos ni listeners.
   ========================================================================== */
(function () {
  "use strict";

  const DIFICULTADES = { facil: "Fácil", media: "Media", dificil: "Difícil" };
  const DURACION_CONTADOR = 900; // ms; igual que la animación del anillo en CSS.

  // Escala de valoración. "minimo" es el porcentaje de aciertos necesario.
  // Aciertos por rango con 10 preguntas: 10, 9, 7-8, 4-6 y 0-3;
  // con 20: 20, 18-19, 14-17, 8-13 y 0-7; con 30: 30, 27-29, 21-26, 12-20 y 0-11.
  const NIVELES = [
    {
      id: "leyenda", minimo: 100, rango: "Leyenda", icono: "trofeo",
      titulo: "¡Leyenda de GameCodex!",
      mensaje: "Puntuación perfecta: respondiste todas las preguntas correctamente. ¡Impresionante!"
    },
    {
      id: "casi", minimo: 90, rango: "Maestro", icono: "estrella",
      titulo: "¡Casi perfecto!",
      mensaje: "Te quedaste muy cerca de la puntuación máxima. La próxima puede ser la perfecta."
    },
    {
      id: "gran", minimo: 70, rango: "Experto", icono: "rayo",
      titulo: "¡Gran conocimiento gamer!",
      mensaje: "Se nota que conoces bien el mundo de los videojuegos. ¡Muy buena partida!"
    },
    {
      id: "camino", minimo: 40, rango: "Explorador", icono: "diana",
      titulo: "¡Vas por buen camino!",
      mensaje: "Ya tienes una buena base. Revisa tus respuestas y sube de nivel en la próxima partida."
    },
    {
      id: "entrena", minimo: 0, rango: "Aprendiz", icono: "mando",
      titulo: "¡Sigue entrenando!",
      mensaje: "Cada partida suma experiencia. Revisa las respuestas, aprende algo nuevo y vuelve a intentarlo."
    }
  ];

  // Iconos propios (SVG 24×24, sin librerías). "relleno": se pinta en vez de trazar.
  const ICONOS = {
    trofeo: { d: "M7 4h10v4a5 5 0 0 1-10 0V4zM7 6H4v1a4 4 0 0 0 3.5 4M17 6h3v1a4 4 0 0 1-3.5 4M12 13v4M8 21h8M9.5 17h5l.5 4h-6z" },
    estrella: { d: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z", relleno: true },
    rayo: { d: "M13 2 4 14h7l-1 8 9-12h-7z", relleno: true },
    diana: { d: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12.5v-1" },
    mando: { d: "M6 10h4M8 8v4M15.5 11h.01M18 9h.01M7 6h10a4.5 4.5 0 0 1 4.3 5.8l-1.2 4a2.5 2.5 0 0 1-4.3.9L14 15h-4l-1.8 1.7a2.5 2.5 0 0 1-4.3-.9l-1.2-4A4.5 4.5 0 0 1 7 6z" }
  };

  /* ---------- 1. Cálculo (sin DOM, se puede probar con Node) ---------- */

  // Nivel de valoración según aciertos y total. Compara con enteros para
  // evitar errores de redondeo (aciertos·100 ≥ mínimo·total).
  function obtenerNivel(aciertos, total) {
    if (!total) return NIVELES[NIVELES.length - 1];
    for (let i = 0; i < NIVELES.length; i++) {
      if (aciertos * 100 >= NIVELES[i].minimo * total) return NIVELES[i];
    }
    return NIVELES[NIVELES.length - 1];
  }

  // Cuenta a partir de las respuestas registradas (lo que el jugador hizo de
  // verdad), no de un contador aparte. "total" es el número de preguntas.
  // "oficiales": aciertos calculados por el servidor (modo competitivo); si
  // llegan, mandan sobre el recuento local.
  function calcularResumen(respuestas, total, oficiales) {
    const lista = Array.isArray(respuestas) ? respuestas : [];
    const cantidad = Number.isInteger(total) && total > 0 ? total : lista.length;
    const aciertos = Number.isInteger(oficiales) && oficiales >= 0 && oficiales <= cantidad
      ? oficiales
      : lista.filter(function (r) { return r && r.acierto === true; }).length;
    return {
      aciertos: aciertos,
      incorrectas: cantidad - aciertos,
      total: cantidad,
      porcentaje: cantidad ? Math.round((aciertos / cantidad) * 100) : 0,
      nivel: obtenerNivel(aciertos, cantidad)
    };
  }

  /* ---------- 2. Utilidades de DOM ---------- */

  const SVG = "http://www.w3.org/2000/svg";

  // Crea un elemento con clase y texto seguro (textContent, nunca innerHTML).
  function crear(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function crearSvg(etiqueta, atributos) {
    const el = document.createElementNS(SVG, etiqueta);
    Object.keys(atributos || {}).forEach(function (clave) { el.setAttribute(clave, atributos[clave]); });
    return el;
  }

  function crearIcono(nombre, clase) {
    const datos = ICONOS[nombre] || ICONOS.estrella;
    const svg = crearSvg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false", class: clase });
    svg.appendChild(crearSvg("path", datos.relleno
      ? { d: datos.d, fill: "currentColor" }
      : { d: datos.d, fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round" }));
    return svg;
  }

  function prefiereMenosMovimiento() {
    return typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /* ---------- 3. Resumen: anillo, puntuación y valoración ---------- */

  let animacion = 0; // requestAnimationFrame del contador en curso.

  // Sube el número del anillo de 0 al porcentaje, en sincronía con el CSS.
  function animarContador(elemento, valor) {
    if (animacion) cancelAnimationFrame(animacion);
    animacion = 0;
    if (prefiereMenosMovimiento() || valor === 0 || typeof requestAnimationFrame !== "function") {
      elemento.textContent = valor + "%";
      return;
    }
    let inicio = 0;
    elemento.textContent = "0%";
    function paso(ahora) {
      if (!inicio) inicio = ahora;
      const t = Math.min(1, (ahora - inicio) / DURACION_CONTADOR);
      const suave = 1 - Math.pow(1 - t, 3); // ease-out
      elemento.textContent = Math.round(valor * suave) + "%";
      animacion = t < 1 ? requestAnimationFrame(paso) : 0;
    }
    animacion = requestAnimationFrame(paso);
  }

  // Indicador circular. pathLength="100" permite usar el porcentaje directo.
  function crearAnillo(resumen) {
    const anillo = crear("div", "trivia-anillo");
    anillo.setAttribute("role", "img");
    anillo.setAttribute("aria-label", resumen.porcentaje + " % de aciertos");
    anillo.style.setProperty("--trivia-anillo-resto", String(100 - resumen.porcentaje));

    const svg = crearSvg("svg", { viewBox: "0 0 120 120", "aria-hidden": "true", focusable: "false", class: "trivia-anillo-svg" });
    const defs = crearSvg("defs");
    const degradado = crearSvg("linearGradient", { id: "trivia-anillo-degradado", x1: "0", y1: "0", x2: "1", y2: "1" });
    degradado.appendChild(crearSvg("stop", { offset: "0%", class: "trivia-anillo-color-1" }));
    degradado.appendChild(crearSvg("stop", { offset: "100%", class: "trivia-anillo-color-2" }));
    defs.appendChild(degradado);
    svg.appendChild(defs);
    svg.appendChild(crearSvg("circle", { class: "trivia-anillo-pista", cx: "60", cy: "60", r: "52", pathLength: "100" }));
    if (resumen.porcentaje > 0) {
      svg.appendChild(crearSvg("circle", {
        class: "trivia-anillo-valor-arco", cx: "60", cy: "60", r: "52", pathLength: "100",
        stroke: "url(#trivia-anillo-degradado)"
      }));
    }
    anillo.appendChild(svg);

    const centro = crear("div", "trivia-anillo-centro");
    centro.setAttribute("aria-hidden", "true");
    const numero = crear("span", "trivia-anillo-numero", resumen.porcentaje + "%");
    centro.appendChild(numero);
    centro.appendChild(crear("span", "trivia-anillo-etiqueta", "aciertos"));
    anillo.appendChild(centro);

    animarContador(numero, resumen.porcentaje);
    return anillo;
  }

  function crearEstadistica(clase, valor, etiqueta) {
    const item = crear("li", "trivia-estadistica " + clase);
    item.appendChild(crear("span", "trivia-estadistica-valor", valor));
    item.appendChild(crear("span", "trivia-estadistica-etiqueta", etiqueta));
    return item;
  }

  // Tarjeta del tiempo de respuesta. null si no hay tiempo o falta el cronómetro.
  // El oficial (servidor) se muestra con décimas, como en la clasificación.
  function crearEstadisticaTiempo(tiempoMs, oficial) {
    const cronometro = window.GameCodexTriviaCronometro;
    if (!Number.isFinite(tiempoMs) || tiempoMs < 0 || !cronometro) return null;
    const item = crear("li", "trivia-estadistica trivia-estadistica--tiempo");
    const texto = oficial && cronometro.formatearDecimas ? cronometro.formatearDecimas(tiempoMs) : cronometro.formatear(tiempoMs);
    const valor = crear("time", "trivia-estadistica-valor", texto);
    valor.setAttribute("datetime", "PT" + (Math.round(tiempoMs) / 1000) + "S");
    item.appendChild(valor);
    item.appendChild(crear("span", "trivia-estadistica-etiqueta", oficial ? "Tiempo oficial" : "Tiempo"));
    return item;
  }

  function crearMarcador(resumen, tiempoMs, oficial) {
    const marcador = crear("div", "trivia-marcador");
    marcador.appendChild(crearAnillo(resumen));

    const info = crear("div", "trivia-marcador-info");
    const puntos = crear("p", "trivia-marcador-puntos");
    puntos.appendChild(crear("span", "trivia-puntaje", String(resumen.aciertos)));
    puntos.appendChild(crear("span", "trivia-marcador-total", " / " + resumen.total));
    puntos.appendChild(crear("span", "trivia-marcador-texto",
      resumen.aciertos === 1 ? "respuesta correcta" : "respuestas correctas"));
    info.appendChild(puntos);

    const lista = crear("ul", "trivia-estadisticas");
    lista.setAttribute("aria-label", "Detalle de la puntuación");
    lista.appendChild(crearEstadistica("trivia-estadistica--correctas", String(resumen.aciertos),
      resumen.aciertos === 1 ? "Correcta" : "Correctas"));
    lista.appendChild(crearEstadistica("trivia-estadistica--incorrectas", String(resumen.incorrectas),
      resumen.incorrectas === 1 ? "Incorrecta" : "Incorrectas"));
    lista.appendChild(crearEstadistica("trivia-estadistica--porcentaje", resumen.porcentaje + "%", "De aciertos"));
    const tiempo = crearEstadisticaTiempo(tiempoMs, oficial);
    if (tiempo) {
      lista.appendChild(tiempo);
      lista.classList.add("trivia-estadisticas--con-tiempo"); // 2 × 2 en lugar de 3 columnas.
    }
    info.appendChild(lista);

    marcador.appendChild(info);
    return marcador;
  }

  function crearValoracion(nivel) {
    const caja = crear("div", "trivia-valoracion");
    caja.dataset.nivel = nivel.id;
    const medalla = crear("div", "trivia-medalla");
    medalla.appendChild(crearIcono(nivel.icono, "trivia-medalla-icono"));
    caja.appendChild(medalla);

    const texto = crear("div", "trivia-valoracion-texto");
    texto.appendChild(crear("p", "trivia-valoracion-rango", "Rango: " + nivel.rango));
    texto.appendChild(crear("p", "trivia-valoracion-titulo", nivel.titulo));
    texto.appendChild(crear("p", "trivia-valoracion-mensaje", nivel.mensaje));
    caja.appendChild(texto);
    return caja;
  }

  /* ---------- 4. Revisar respuestas ---------- */

  function crearFilaRespuesta(clase, etiqueta, valor) {
    const fila = crear("div", "trivia-revision-fila " + clase);
    fila.appendChild(crear("dt", "trivia-revision-etiqueta", etiqueta));
    fila.appendChild(crear("dd", "trivia-revision-valor", valor));
    return fila;
  }

  // Una tarjeta desplegable por pregunta. Todos los textos vienen del registro
  // guardado al responder, así coinciden con lo que vio el jugador.
  function crearItemRevision(respuesta, posicion) {
    const numero = Number.isInteger(respuesta.numero) ? respuesta.numero : posicion + 1;
    const acierto = respuesta.acierto === true;
    const item = crear("li", "trivia-revision-item");
    item.dataset.resultado = acierto ? "correcta" : "incorrecta";

    const detalles = crear("details", "trivia-revision-detalles");
    const resumen = crear("summary", "trivia-revision-resumen");
    const marca = crear("span", "trivia-revision-marca", acierto ? "✓" : "✗");
    marca.setAttribute("aria-hidden", "true");
    resumen.appendChild(marca);

    const cabecera = crear("span", "trivia-revision-cabecera");
    const linea = crear("span", "trivia-revision-linea");
    linea.appendChild(crear("span", "trivia-revision-numero", "Pregunta " + numero));
    linea.appendChild(crear("span", "trivia-revision-estado", acierto ? "Correcta" : "Incorrecta"));
    cabecera.appendChild(linea);
    cabecera.appendChild(crear("span", "trivia-revision-pregunta", respuesta.pregunta || "(Pregunta sin texto)"));
    resumen.appendChild(cabecera);
    detalles.appendChild(resumen);

    const cuerpo = crear("div", "trivia-revision-cuerpo");
    const datos = crear("div", "trivia-datos trivia-revision-datos");
    if (respuesta.categoria) datos.appendChild(crear("span", "trivia-dato trivia-dato-categoria", respuesta.categoria));
    if (DIFICULTADES[respuesta.dificultad]) {
      const dificultad = crear("span", "trivia-dato trivia-dato-dificultad", "Dificultad: " + DIFICULTADES[respuesta.dificultad]);
      dificultad.dataset.nivel = respuesta.dificultad;
      datos.appendChild(dificultad);
    }
    if (datos.childNodes.length) cuerpo.appendChild(datos);

    const lista = crear("dl", "trivia-revision-respuestas");
    lista.appendChild(crearFilaRespuesta(
      acierto ? "trivia-revision-fila--correcta" : "trivia-revision-fila--incorrecta",
      "Tu respuesta", respuesta.textoElegida));
    if (!acierto) {
      lista.appendChild(crearFilaRespuesta("trivia-revision-fila--solucion", "Respuesta correcta", respuesta.textoCorrecta));
    }
    cuerpo.appendChild(lista);

    if (respuesta.explicacion) {
      const explicacion = crear("p", "trivia-revision-explicacion");
      explicacion.appendChild(crear("strong", "", "Explicación: "));
      explicacion.appendChild(document.createTextNode(respuesta.explicacion));
      cuerpo.appendChild(explicacion);
    }

    detalles.appendChild(cuerpo);
    item.appendChild(detalles);
    return item;
  }

  function crearControl(texto, abrir, lista) {
    const boton = crear("button", "trivia-revision-control", texto);
    boton.type = "button";
    boton.setAttribute("aria-controls", "trivia-revision-lista");
    boton.addEventListener("click", function () {
      lista.querySelectorAll("details").forEach(function (d) { d.open = abrir; });
    });
    return boton;
  }

  function crearRevision(respuestas, resumen) {
    const fragmento = document.createDocumentFragment();

    const cabecera = crear("div", "trivia-revision-encabezado");
    const titulos = crear("div", "trivia-revision-titulos");
    titulos.appendChild(crear("h3", "trivia-revision-titulo", "Revisar respuestas")).id = "trivia-revision-titulo";
    titulos.appendChild(crear("p", "trivia-revision-nota",
      resumen.incorrectas
        ? "Despliega cada pregunta para ver tu respuesta, la correcta y su explicación."
        : "¡Sin fallos! Despliega cada pregunta para repasar su explicación."));
    cabecera.appendChild(titulos);

    const lista = crear("ol", "trivia-revision-lista");
    lista.id = "trivia-revision-lista";
    respuestas.forEach(function (r, i) { lista.appendChild(crearItemRevision(r, i)); });

    const controles = crear("div", "trivia-revision-controles");
    controles.appendChild(crearControl("Expandir todo", true, lista));
    controles.appendChild(crearControl("Contraer todo", false, lista));
    cabecera.appendChild(controles);

    fragmento.appendChild(cabecera);
    fragmento.appendChild(lista);
    return fragmento;
  }

  /* ---------- 5. Punto de entrada ---------- */

  // destinos = { resumen: Element, revision: Element }
  // datos = { total, respuestas, ... } (detalle del evento final)
  // Devuelve el resumen calculado.
  function mostrar(destinos, datos) {
    if (!destinos || !destinos.resumen || !destinos.revision) {
      throw new Error("Faltan los contenedores de resultados.");
    }
    const respuestas = datos && Array.isArray(datos.respuestas) ? datos.respuestas : [];
    // Competitivo (oficial): aciertos y tiempo del servidor. Práctica: se
    // cuentan las respuestas registradas, como siempre.
    const oficial = Boolean(datos && datos.oficial === true);
    const resumen = calcularResumen(respuestas, datos && datos.total, oficial ? datos.aciertos : undefined);
    if (!oficial && datos && Number.isInteger(datos.aciertos) && datos.aciertos !== resumen.aciertos) {
      console.warn("[Trivia] El contador de aciertos no coincide con las respuestas registradas; se usan las respuestas.");
    }

    destinos.resumen.dataset.nivel = resumen.nivel.id;
    destinos.resumen.replaceChildren(crearMarcador(resumen, datos && datos.tiempoMs, oficial), crearValoracion(resumen.nivel));
    destinos.revision.replaceChildren(crearRevision(respuestas, resumen));
    destinos.revision.hidden = respuestas.length === 0;
    return resumen;
  }

  window.GameCodexTriviaResultados = {
    calcularResumen: calcularResumen,
    obtenerNivel: obtenerNivel,
    mostrar: mostrar
  };
})();
