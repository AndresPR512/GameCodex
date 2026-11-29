// HU-04 y HU-05 — Adrián: catálogo de videojuegos con buscador por nombre.
// Dibuja una tarjeta por cada elemento del arreglo "juegos" de js/juegos.js.
// Cada juego nuevo que se agregue a juegos.js aparece solo.
// Cada tarjeta enlaza a ficha.html?id=<id> (HU-09).
// Las tarjetas se crean una sola vez; el buscador solo muestra u oculta las que coinciden.

(function () {
  "use strict";

  const lista = document.getElementById("catalogo-lista");
  const contador = document.getElementById("catalogo-contador");
  const buscador = document.getElementById("catalogo-buscador");
  const sinResultados = document.getElementById("catalogo-sin-resultados");
  const sinResultadosTexto = document.getElementById("catalogo-sin-resultados-texto");
  const botonLimpiar = document.getElementById("catalogo-limpiar");
  if (!lista) return;

  // Una entrada por juego: { juego, tarjeta, nombreNormalizado }
  const items = [];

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
    const tarjeta = crear("article", "tarjeta tarjeta-juego");

    // Portada 16:9 (la proporción la fija .tarjeta-imagen en base.css)
    const imagen = crear("img", "tarjeta-imagen");
    imagen.src = juego.imagen;
    imagen.alt = "Portada de " + juego.nombre;
    imagen.width = 640;
    imagen.height = 360;
    imagen.loading = "lazy";
    tarjeta.appendChild(imagen);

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

    // Valoración
    const valoracion = crear("div", "juego-valoracion");
    valoracion.appendChild(crearEstrellas(juego.valoracion));
    valoracion.appendChild(crear("span", "", Number(juego.valoracion).toFixed(1) + " / 5"));
    cuerpo.appendChild(valoracion);

    tarjeta.appendChild(cuerpo);
    return tarjeta;
  }

  // ---------- Búsqueda (HU-05) ----------
  // Cuando lleguen los filtros (HU-06 a HU-08), basta con añadir más condiciones aquí.
  function coincide(item, texto) {
    return item.nombreNormalizado.includes(texto);
  }

  function textoContador(visibles, consulta) {
    if (!consulta) {
      return items.length === 1 ? "1 videojuego" : items.length + " videojuegos";
    }
    const palabra = visibles === 1 ? "resultado" : "resultados";
    return visibles + " " + palabra + " para «" + consulta + "»";
  }

  // Muestra u oculta las tarjetas según lo escrito en el buscador
  function actualizar() {
    const consulta = buscador ? buscador.value.trim() : "";
    const texto = normalizar(consulta);
    let visibles = 0;

    items.forEach(function (item) {
      const mostrar = !texto || coincide(item, texto);
      item.tarjeta.classList.toggle("oculto", !mostrar);
      if (mostrar) visibles++;
    });

    if (contador) contador.textContent = textoContador(visibles, consulta);

    if (sinResultados) {
      const vacio = visibles === 0;
      sinResultados.classList.toggle("oculto", !vacio);
      if (vacio && sinResultadosTexto) {
        sinResultadosTexto.textContent =
          "No encontramos videojuegos que coincidan con «" + consulta + "». Revisa la ortografía o prueba con otro nombre.";
      }
    }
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
    juegos.forEach(function (juego) {
      const tarjeta = crearTarjeta(juego);
      items.push({ juego: juego, tarjeta: tarjeta, nombreNormalizado: normalizar(juego.nombre) });
      fragmento.appendChild(tarjeta);
    });
    lista.replaceChildren(fragmento);

    if (buscador) {
      buscador.addEventListener("input", actualizar);
      // Evita que Enter recargue la página si algún día el buscador queda dentro de un formulario
      buscador.addEventListener("keydown", function (evento) {
        if (evento.key === "Enter") evento.preventDefault();
      });
    }
    if (botonLimpiar && buscador) {
      botonLimpiar.addEventListener("click", function () {
        buscador.value = "";
        actualizar();
        buscador.focus();
      });
    }
    actualizar();
  }

  mostrarCatalogo();
})();