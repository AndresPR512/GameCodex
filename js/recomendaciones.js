// HU-16 — Mario: tops y recomendaciones editoriales.
// Lee el arreglo "tops" (js/recomendaciones-datos.js) y el arreglo "juegos"
// (js/juegos.js) y dibuja las categorías en recomendaciones.html.
// Cada juego enlaza a ficha.html?id=<id> (HU-09).

(function () {
  "use strict";

  const navegacion = document.getElementById("reco-nav");
  const lista = document.getElementById("reco-lista");
  if (!lista) return;

  const FIRMA_POR_DEFECTO = "Recomendación del equipo GameCodex";
  // Las opiniones más largas se muestran recortadas con un botón "Leer más"
  const LARGO_MAXIMO = 260;

  // ---------- Utilidades ----------
  // Crea un elemento usando textContent (los datos nunca se insertan como HTML).
  function crear(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function normalizar(texto) {
    return String(texto || "").trim().toLowerCase();
  }

  // Busca el juego por id y comprueba que el nombre coincida. Si el catálogo
  // cambió de ids, lo busca por nombre para no mostrar un juego equivocado.
  function buscarJuego(item) {
    const porId = juegos.find(function (j) { return j.id === item.juegoId; });
    if (porId && (!item.juego || normalizar(porId.nombre) === normalizar(item.juego))) {
      return porId;
    }
    if (item.juego) {
      const porNombre = juegos.find(function (j) { return normalizar(j.nombre) === normalizar(item.juego); });
      if (porNombre) {
        console.warn("Recomendaciones: \"" + item.juego + "\" cambió de id en juegos.js (ahora es " + porNombre.id + "). Actualiza juegoId en recomendaciones-datos.js.");
        return porNombre;
      }
    }
    return null;
  }

  // ---------- Opinión del equipo (con "Leer más" si es larga) ----------
  function crearOpinion(texto) {
    const contenedor = crear("div", "reco-opinion");
    const parrafo = crear("p", "reco-motivo", texto);
    contenedor.appendChild(parrafo);

    if (texto.length > LARGO_MAXIMO) {
      parrafo.classList.add("reco-motivo-corto");
      const boton = crear("button", "reco-leer-mas", "Leer más");
      boton.type = "button";
      boton.setAttribute("aria-expanded", "false");
      boton.addEventListener("click", function () {
        const abierto = parrafo.classList.toggle("reco-motivo-corto") === false;
        boton.textContent = abierto ? "Leer menos" : "Leer más";
        boton.setAttribute("aria-expanded", abierto ? "true" : "false");
      });
      contenedor.appendChild(boton);
    }
    return contenedor;
  }

  // ---------- Tarjeta de un juego recomendado ----------
  function crearTarjeta(juego, item, posicion) {
    const tarjeta = crear("article", "tarjeta reco-tarjeta");

    // Portada 16:9 (la proporción la fija .tarjeta-imagen en base.css)
    const portada = crear("div", "reco-portada");
    const imagen = crear("img", "tarjeta-imagen");
    // Miniatura de 640 px: la tarjeta nunca se muestra mucho más ancha
    imagen.src = juego.imagen.replace("img/juegos/", "img/juegos/mini/");
    imagen.alt = "Portada de " + juego.nombre;
    imagen.width = 640;
    imagen.height = 360;
    imagen.loading = "lazy";
    imagen.addEventListener("error", function () {
      portada.replaceChildren(crear("div", "reco-sin-imagen", "Imagen no disponible"));
    });
    portada.appendChild(imagen);

    // Número de posición (solo en los tops con ranking)
    if (posicion) {
      const numero = crear("span", "reco-posicion", String(posicion));
      numero.setAttribute("aria-hidden", "true");
      portada.appendChild(numero);
    }
    tarjeta.appendChild(portada);

    const cuerpo = crear("div", "tarjeta-cuerpo reco-cuerpo");

    // Título con el enlace a la ficha (cubre toda la tarjeta)
    const titulo = crear("h3", "reco-titulo");
    const enlace = crear("a", "", juego.nombre);
    enlace.href = "ficha.html?id=" + encodeURIComponent(juego.id);
    titulo.appendChild(enlace);
    cuerpo.appendChild(titulo);

    // Géneros (máximo 3)
    const generos = crear("div", "etiquetas");
    generos.setAttribute("aria-label", "Géneros");
    juego.genero.slice(0, 3).forEach(function (genero) {
      generos.appendChild(crear("span", "etiqueta", genero));
    });
    cuerpo.appendChild(generos);

    // Opinión del equipo y quién la firma
    cuerpo.appendChild(crearOpinion(item.motivo));
    cuerpo.appendChild(crear("p", "reco-autor", item.firma || FIRMA_POR_DEFECTO));

    tarjeta.appendChild(cuerpo);
    return tarjeta;
  }

  // ---------- Sección de un top ----------
  function crearSeccion(top) {
    const seccion = crear("section", "seccion reco-seccion");
    seccion.id = top.id;
    seccion.setAttribute("aria-labelledby", top.id + "-titulo");

    const contenedor = crear("div", "contenedor");

    // <ol> si es un top con posiciones; <ul> si es una selección
    const grupo = crear(top.ranking ? "ol" : "ul", "cuadricula reco-grupo");
    let posicion = 0;

    top.items.forEach(function (item) {
      const juego = buscarJuego(item);
      if (!juego) {
        // Si el juego no existe en el catálogo se omite sin romper la página
        console.warn("Recomendaciones: no se encontró \"" + (item.juego || item.juegoId) + "\" en juegos.js");
        return;
      }
      posicion += 1;
      const elemento = crear("li", "reco-item");
      elemento.appendChild(crearTarjeta(juego, item, top.ranking ? posicion : 0));
      grupo.appendChild(elemento);
    });

    const encabezado = crear("div", "encabezado-seccion");
    const titulo = crear("h2", "", top.titulo);
    titulo.id = top.id + "-titulo";
    encabezado.appendChild(titulo);
    if (top.descripcion) encabezado.appendChild(crear("p", "", top.descripcion));
    // "8 juegos · Selección sin orden" (o "Lista numerada" en los tops)
    encabezado.appendChild(crear(
      "p",
      "reco-meta",
      posicion + (posicion === 1 ? " juego" : " juegos") + " · " + (top.ranking ? "Lista numerada" : "Selección sin orden")
    ));

    contenedor.appendChild(encabezado);
    contenedor.appendChild(grupo);
    seccion.appendChild(contenedor);
    return seccion;
  }

  // ---------- Entrada al hacer scroll ----------
  // Igual que en Géneros. Las clases se ponen aquí: sin IntersectionObserver o
  // con movimiento reducido, todo se ve desde el principio.
  function animarEntradas() {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observador = new IntersectionObserver(function (entradas) {
      let orden = 0;
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) return;
        // Las que aparecen a la vez entran una tras otra
        entrada.target.style.setProperty("--retraso", (orden++ * 0.08) + "s");
        entrada.target.classList.add("visible");
        observador.unobserve(entrada.target);
      });
    }, { threshold: 0, rootMargin: "0px 0px -40px 0px" });

    lista.querySelectorAll(".encabezado-seccion, .reco-item").forEach(function (elemento) {
      elemento.classList.add("revelar");
      observador.observe(elemento);
    });
  }

  // ---------- Pantalla ----------
  function mostrarMensaje(texto) {
    lista.replaceChildren(crear("p", "reco-estado", texto));
    if (navegacion) navegacion.hidden = true;
  }

  function mostrarRecomendaciones() {
    // Si algún script no cargó, avisamos en lugar de dejar la página vacía
    if (typeof juegos === "undefined" || !Array.isArray(juegos) ||
        typeof tops === "undefined" || !Array.isArray(tops)) {
      mostrarMensaje("No se pudieron cargar las recomendaciones. Intenta recargar la página.");
      return;
    }
    if (tops.length === 0) {
      mostrarMensaje("Pronto habrá recomendaciones del equipo.");
      return;
    }

    // Chips de acceso rápido a cada categoría
    if (navegacion) {
      const chips = crear("div", "chips");
      tops.forEach(function (top) {
        const chip = crear("a", "chip reco-chip", top.titulo);
        chip.href = "#" + top.id;
        chips.appendChild(chip);
      });
      navegacion.replaceChildren(chips);
    }

    const fragmento = document.createDocumentFragment();
    tops.forEach(function (top) {
      fragmento.appendChild(crearSeccion(top));
    });
    lista.replaceChildren(fragmento);
    animarEntradas();
  }

  mostrarRecomendaciones();
})();