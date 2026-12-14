// HU-04 a HU-08 — Adrián: catálogo de videojuegos con buscador, filtros combinables y orden.
// Dibuja una tarjeta por cada elemento del arreglo "juegos" de js/juegos.js.
// Cada juego nuevo que se agregue a juegos.js aparece solo, y sus géneros y
// plataformas aparecen solos en los filtros.
// Cada tarjeta enlaza a ficha.html?id=<id> (HU-09).
// Las tarjetas se crean una sola vez; la búsqueda y los filtros solo muestran u ocultan,
// y el orden las reacomoda en la cuadrícula.
//
// Parámetros de URL que entiende (los usan generos.html y consolas.html):
//   catalogo.html?genero=Terror   catalogo.html?plataforma=PC   catalogo.html?q=zelda
//   catalogo.html?orden=valoracion-desc

(function () {
  "use strict";

  const lista = document.getElementById("catalogo-lista");
  const contador = document.getElementById("catalogo-contador");
  const buscador = document.getElementById("catalogo-buscador");
  const selectGenero = document.getElementById("catalogo-filtro-genero");
  const selectPlataforma = document.getElementById("catalogo-filtro-plataforma");
  const selectOrden = document.getElementById("catalogo-orden");
  const botonRestablecer = document.getElementById("catalogo-restablecer");
  const botonRestablecerVacio = document.getElementById("catalogo-restablecer-vacio");
  const filtrosActivos = document.getElementById("catalogo-filtros-activos");
  const sinResultados = document.getElementById("catalogo-sin-resultados");
  const sinResultadosTexto = document.getElementById("catalogo-sin-resultados-texto");
  if (!lista) return;

  // Una entrada por juego: { juego, tarjeta, nombreNormalizado, indice }
  // "indice" es la posición original en juegos.js (orden "Predeterminado").
  const items = [];

  // Opciones del filtro de género: { valor, elemento }
  const opcionesGenero = [];

  // Opciones del filtro de plataforma: { clave, etiqueta, valores, total, elemento }
  // "valores" son los nombres de plataforma de juegos.js que cubre cada opción.
  const opcionesPlataforma = [];

  // consolas.html enlaza con ?plataforma=Móvil: ese grupo reúne estas plataformas de juegos.js
  const GRUPO_MOVIL = { clave: "Móvil", etiqueta: "Móvil (Android e iOS)", valores: ["Android", "iOS"] };

  // ---------- Utilidades ----------
  // Crea un elemento usando textContent (los datos nunca se insertan como HTML).
  function crear(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  // Minúsculas, sin tildes y sin espacios sobrantes: "  Pokémon " -> "pokemon"
  function normalizar(texto) {
    return String(texto)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function crearEstrellas(valoracion) {
    const llenas = Math.max(0, Math.min(5, Math.round(valoracion)));
    const estrellas = crear("span", "valoracion", "★".repeat(llenas) + "☆".repeat(5 - llenas));
    estrellas.setAttribute("aria-hidden", "true");
    return estrellas;
  }

  // ---------- Tarjeta ----------
  function crearTarjeta(juego) {
    const tarjeta = crear("article", "tarjeta tarjeta-juego anim-tarjeta");

    // Portada 16:9 (la proporción la fija .tarjeta-imagen en base.css)
    const imagen = crear("img", "tarjeta-imagen");
    // Miniatura de 640 px: la tarjeta nunca se muestra mucho más ancha
    imagen.src = juego.imagen.replace("img/juegos/", "img/juegos/mini/");
    imagen.alt = "Portada de " + juego.nombre;
    imagen.width = 640;
    imagen.height = 360;
    imagen.loading = "lazy";
    const portada = crear("div", "anim-portada"); // recorta el zoom y el destello
    portada.appendChild(imagen);
    tarjeta.appendChild(portada);

    const cuerpo = crear("div", "tarjeta-cuerpo");

    // Título con el enlace a la ficha (cubre toda la tarjeta)
    const titulo = crear("h3", "juego-titulo");
    const enlace = crear("a", "", juego.nombre);
    enlace.href = "ficha.html?id=" + encodeURIComponent(juego.id);
    titulo.appendChild(enlace);
    cuerpo.appendChild(titulo);

    // Géneros (máximo 3 para que la tarjeta no crezca demasiado)
    const generos = crear("div", "etiquetas");
    generos.setAttribute("aria-label", "Géneros");
    juego.genero.slice(0, 3).forEach(function (genero) {
      generos.appendChild(crear("span", "etiqueta", genero));
    });
    cuerpo.appendChild(generos);

    // Plataformas
    const plataformas = crear("p", "juego-plataformas", juego.plataformas.join(" · "));
    plataformas.setAttribute("aria-label", "Plataformas: " + juego.plataformas.join(", "));
    cuerpo.appendChild(plataformas);

    cuerpo.appendChild(crear("p", "juego-descripcion", juego.descripcion));

    // Valoración. Los juegos sin lanzar tienen valoracion -1 (o 0) en juegos.js: se muestra "Próximamente"
    const valoracion = crear("div", "juego-valoracion");
    if (Number(juego.valoracion) > 0) {
      valoracion.appendChild(crearEstrellas(juego.valoracion));
      valoracion.appendChild(crear("span", "", Number(juego.valoracion).toFixed(1) + " / 5"));
    } else {
      valoracion.appendChild(crear("span", "juego-proximamente", "Próximamente"));
    }
    cuerpo.appendChild(valoracion);

    tarjeta.appendChild(cuerpo);
    return tarjeta;
  }

  // ---------- Opciones de los filtros (HU-06) ----------
  function agregarOpcion(select, valor, texto) {
    const opcion = crear("option", "", texto);
    opcion.value = valor;
    select.appendChild(opcion);
    return opcion;
  }

  // Los géneros y plataformas se leen de juegos.js: no hay listas escritas a mano
  function prepararFiltros() {
    if (!selectGenero || !selectPlataforma) return;

    const generos = new Map();
    const plataformas = new Map();
    juegos.forEach(function (juego) {
      juego.genero.forEach(function (g) { generos.set(g, (generos.get(g) || 0) + 1); });
      juego.plataformas.forEach(function (p) { plataformas.set(p, (plataformas.get(p) || 0) + 1); });
    });

    // Géneros en orden alfabético (son muchos y así es más fácil encontrarlos)
    Array.from(generos.keys())
      .sort(function (a, b) { return a.localeCompare(b, "es"); })
      .forEach(function (genero) {
        const elemento = agregarOpcion(selectGenero, genero, genero + " (" + generos.get(genero) + ")");
        opcionesGenero.push({ valor: genero, elemento: elemento });
      });

    // Plataformas de más a menos juegos
    plataformas.forEach(function (total, plataforma) {
      opcionesPlataforma.push({ clave: plataforma, etiqueta: plataforma, valores: [plataforma], total: total });
    });

    const valoresMovil = GRUPO_MOVIL.valores.filter(function (p) { return plataformas.has(p); });
    if (valoresMovil.length) {
      const totalMovil = juegos.filter(function (j) {
        return j.plataformas.some(function (p) { return valoresMovil.indexOf(p) !== -1; });
      }).length;
      opcionesPlataforma.push({ clave: GRUPO_MOVIL.clave, etiqueta: GRUPO_MOVIL.etiqueta, valores: valoresMovil, total: totalMovil });
    }

    opcionesPlataforma
      .sort(function (a, b) { return b.total - a.total || a.etiqueta.localeCompare(b.etiqueta, "es"); })
      .forEach(function (opcion) {
        opcion.elemento = agregarOpcion(selectPlataforma, opcion.clave, opcion.etiqueta + " (" + opcion.total + ")");
      });
  }

  function opcionDePlataforma(clave) {
    return opcionesPlataforma.find(function (o) { return o.clave === clave; });
  }

  // ---------- Orden (HU-07) ----------
  // Compara nombres en español: ignora mayúsculas y tildes y ordena los números como números
  const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

  function porNombre(a, b) {
    return collator.compare(a.juego.nombre, b.juego.nombre);
  }

  // Los juegos sin lanzar tienen valoracion 0 o -1 en juegos.js (se muestran como "Próximamente").
  // Nunca deben aparecer como los mejor valorados, así que van al final en cualquier dirección.
  function tieneValoracion(item) {
    return Number(item.juego.valoracion) > 0;
  }

  function porValoracion(direccion) {
    return function (a, b) {
      const conA = tieneValoracion(a);
      const conB = tieneValoracion(b);
      if (conA !== conB) return conA ? -1 : 1;
      return direccion * (Number(a.juego.valoracion) - Number(b.juego.valoracion)) || porNombre(a, b);
    };
  }

  function porAnio(direccion) {
    return function (a, b) {
      return direccion * ((Number(a.juego.anio) || 0) - (Number(b.juego.anio) || 0)) || porNombre(a, b);
    };
  }

  // Si dos juegos empatan (hay muchos con la misma valoración o año), desempata el nombre A-Z
  const COMPARADORES = {
    "": function (a, b) { return a.indice - b.indice; },
    "nombre-asc": porNombre,
    "nombre-desc": function (a, b) { return porNombre(b, a); },
    "anio-desc": porAnio(-1),
    "anio-asc": porAnio(1),
    "valoracion-desc": porValoracion(-1),
    "valoracion-asc": porValoracion(1)
  };

  // Reacomoda las tarjetas en la cuadrícula. Se mueven las mismas tarjetas (no se vuelven a crear),
  // así conservan sus enlaces y la búsqueda y los filtros siguen funcionando sobre ellas.
  function ordenar(clave) {
    const comparador = COMPARADORES[clave] || COMPARADORES[""];
    const ordenados = items.slice().sort(comparador);
    lista.append.apply(lista, ordenados.map(function (item) { return item.tarjeta; }));
  }

  // ---------- Búsqueda y filtros (HU-05, HU-06 y HU-08) ----------
  // Los tres controles se combinan: un juego se muestra si cumple todos los activos.
  function coincide(item, texto, genero, plataforma) {
    if (texto && !item.nombreNormalizado.includes(texto)) return false;
    if (genero && item.juego.genero.indexOf(genero) === -1) return false;
    if (plataforma) {
      const alguna = item.juego.plataformas.some(function (p) { return plataforma.valores.indexOf(p) !== -1; });
      if (!alguna) return false;
    }
    return true;
  }

  // HU-08: al combinar controles, cada opción muestra cuántos juegos quedarían si se eligiera,
  // teniendo en cuenta la búsqueda y el otro filtro. Las opciones sin juegos se desactivan
  // para no llegar a una lista vacía. La opción ya elegida nunca se desactiva.
  function contar(texto, genero, plataforma) {
    let total = 0;
    items.forEach(function (item) {
      if (coincide(item, texto, genero, plataforma)) total++;
    });
    return total;
  }

  function actualizarConteos(texto, genero, plataforma) {
    const clavePlataforma = plataforma ? plataforma.clave : "";

    opcionesGenero.forEach(function (opcion) {
      const total = contar(texto, opcion.valor, plataforma);
      opcion.elemento.textContent = opcion.valor + " (" + total + ")";
      opcion.elemento.disabled = total === 0 && opcion.valor !== genero;
    });

    opcionesPlataforma.forEach(function (opcion) {
      const total = contar(texto, genero, opcion);
      opcion.elemento.textContent = opcion.etiqueta + " (" + total + ")";
      opcion.elemento.disabled = total === 0 && opcion.clave !== clavePlataforma;
    });
  }

  function crearChipFiltro(texto, alQuitar) {
    const chip = crear("button", "chip activo", texto + " ✕");
    chip.type = "button";
    chip.setAttribute("aria-label", "Quitar filtro " + texto);
    chip.addEventListener("click", alQuitar);
    return chip;
  }

  // Deja en la URL lo que hay en los controles, para que al volver desde una ficha
  // (botón "atrás") el catálogo siga como estaba. Si el navegador no lo permite, se ignora.
  function sincronizarUrl(consulta, genero, plataforma, orden) {
    try {
      const url = new URL(window.location.href);
      [["q", consulta], ["genero", genero], ["plataforma", plataforma], ["orden", orden]].forEach(function (par) {
        if (par[1]) url.searchParams.set(par[0], par[1]);
        else url.searchParams.delete(par[0]);
      });
      window.history.replaceState(null, "", url);
    } catch (error) { /* sin sincronización de URL */ }
  }

  function textoContador(visibles, hayActivos) {
    if (!hayActivos) {
      return items.length === 1 ? "1 videojuego" : items.length + " videojuegos";
    }
    return visibles + " de " + items.length + " videojuegos";
  }

  // Cambios hechos por el visitante: las tarjetas se reacomodan con suavidad
  // (si js/animaciones.js no cargó, el cambio es inmediato)
  function conTransicion(cambio) {
    if (window.Animaciones) window.Animaciones.reacomodar(lista, cambio);
    else cambio();
  }

  function filtrarConTransicion() {
    conTransicion(actualizar);
  }

  // Muestra u oculta las tarjetas según el buscador y los filtros
  function actualizar() {
    const consulta = buscador ? buscador.value.trim() : "";
    const texto = normalizar(consulta);
    const genero = selectGenero ? selectGenero.value : "";
    const clavePlataforma = selectPlataforma ? selectPlataforma.value : "";
    const plataforma = clavePlataforma ? opcionDePlataforma(clavePlataforma) || null : null;
    const hayActivos = Boolean(texto || genero || plataforma);
    let visibles = 0;

    items.forEach(function (item) {
      const mostrar = coincide(item, texto, genero, plataforma);
      item.tarjeta.classList.toggle("oculto", !mostrar);
      if (mostrar) visibles++;
    });

    if (contador) contador.textContent = textoContador(visibles, hayActivos);
    if (botonRestablecer) botonRestablecer.disabled = !hayActivos;

    actualizarConteos(texto, genero, plataforma);

    mostrarFiltrosActivos(consulta, genero, plataforma);
    mostrarSinResultados(visibles === 0, consulta, genero, plataforma);
    sincronizarUrl(consulta, genero, plataforma ? plataforma.clave : "", selectOrden ? selectOrden.value : "");
  }

  // Fila de "filtros activos": deja claro qué está seleccionado y permite quitarlo
  function mostrarFiltrosActivos(consulta, genero, plataforma) {
    if (!filtrosActivos) return;
    const chips = [];

    if (consulta) {
      chips.push(crearChipFiltro("Búsqueda: «" + consulta + "»", function () {
        buscador.value = "";
        filtrarConTransicion();
        buscador.focus();
      }));
    }
    if (genero) {
      chips.push(crearChipFiltro("Género: " + genero, function () {
        selectGenero.value = "";
        filtrarConTransicion();
        selectGenero.focus();
      }));
    }
    if (plataforma) {
      chips.push(crearChipFiltro("Plataforma: " + plataforma.etiqueta, function () {
        selectPlataforma.value = "";
        filtrarConTransicion();
        selectPlataforma.focus();
      }));
    }

    filtrosActivos.replaceChildren.apply(filtrosActivos, chips);
    filtrosActivos.classList.toggle("oculto", chips.length === 0);
  }

  // Mensaje cuando ningún juego cumple la búsqueda y los filtros elegidos
  function mostrarSinResultados(vacio, consulta, genero, plataforma) {
    if (!sinResultados) return;
    sinResultados.classList.toggle("oculto", !vacio);
    if (!vacio || !sinResultadosTexto) return;

    if (consulta && !genero && !plataforma) {
      sinResultadosTexto.textContent =
        "No encontramos videojuegos que coincidan con «" + consulta + "». Revisa la ortografía o prueba con otro nombre.";
    } else {
      sinResultadosTexto.textContent =
        "No hay videojuegos que cumplan los filtros seleccionados. Prueba con otra combinación o restablece los filtros.";
    }
  }

  // Vuelve al catálogo completo: borra la búsqueda y deja los filtros en "Todos".
  // El orden elegido se conserva: no es un filtro, solo cambia cómo se ve la lista.
  function restablecer() {
    if (buscador) buscador.value = "";
    if (selectGenero) selectGenero.value = "";
    if (selectPlataforma) selectPlataforma.value = "";
    filtrarConTransicion();
    if (buscador) buscador.focus();
  }

  // Lee ?q=, ?genero=, ?plataforma= y ?orden= (generos.html y consolas.html enlazan así).
  // Si el valor no existe en los datos, se ignora sin romper nada.
  function aplicarParametrosUrl() {
    const parametros = new URLSearchParams(window.location.search);

    function elegir(select, valor) {
      if (!select || !valor) return;
      const buscado = normalizar(valor);
      Array.from(select.options).forEach(function (opcion) {
        if (opcion.value && normalizar(opcion.value) === buscado) select.value = opcion.value;
      });
    }

    if (buscador && parametros.get("q")) buscador.value = parametros.get("q");
    elegir(selectGenero, parametros.get("genero"));
    elegir(selectPlataforma, parametros.get("plataforma"));
    elegir(selectOrden, parametros.get("orden"));
  }

  // ---------- Pantalla ----------
  function mostrarMensaje(texto) {
    lista.replaceChildren(crear("p", "catalogo-estado", texto));
    if (contador) contador.textContent = "";
  }

  function mostrarCatalogo() {
    // Si juegos.js no cargó, avisamos en lugar de dejar la página vacía
    if (typeof juegos === "undefined" || !Array.isArray(juegos)) {
      mostrarMensaje("No se pudo cargar el catálogo. Intenta recargar la página.");
      return;
    }
    if (juegos.length === 0) {
      mostrarMensaje("Aún no hay videojuegos en el catálogo.");
      return;
    }

    const fragmento = document.createDocumentFragment();
    juegos.forEach(function (juego, indice) {
      const tarjeta = crearTarjeta(juego);
      items.push({ juego: juego, tarjeta: tarjeta, nombreNormalizado: normalizar(juego.nombre), indice: indice });
      fragmento.appendChild(tarjeta);
    });
    lista.replaceChildren(fragmento);

    prepararFiltros();

    if (buscador) {
      buscador.addEventListener("input", filtrarConTransicion);
      // Evita que Enter recargue la página si algún día el buscador queda dentro de un formulario
      buscador.addEventListener("keydown", function (evento) {
        if (evento.key === "Enter") evento.preventDefault();
      });
    }
    if (selectGenero) selectGenero.addEventListener("change", filtrarConTransicion);
    if (selectPlataforma) selectPlataforma.addEventListener("change", filtrarConTransicion);
    if (selectOrden) {
      selectOrden.addEventListener("change", function () {
        conTransicion(function () {
          ordenar(selectOrden.value);
          actualizar();
        });
      });
    }
    if (botonRestablecer) botonRestablecer.addEventListener("click", restablecer);
    if (botonRestablecerVacio) botonRestablecerVacio.addEventListener("click", restablecer);

    aplicarParametrosUrl();
    if (selectOrden) ordenar(selectOrden.value);
    actualizar();

    // Cada tarjeta aparece una sola vez, al llegar a ella
    if (window.Animaciones) window.Animaciones.revelar(lista.children);
  }

  mostrarCatalogo();
})();