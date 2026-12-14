// HU-09 — Juan: ficha reutilizable de videojuego.
// Se abre como ficha.html?id=3 y busca ese id en el arreglo "juegos" de js/juegos.js.
// HU-11 — Juan: sección de videojuegos similares (por géneros compartidos).
// HU-12 — Juan: botón de favorito (usa js/favoritos.js, que debe cargarse antes).

(function () {
  "use strict";

  const contenedor = document.getElementById("ficha-contenido");
  if (!contenedor) return;

  // HU-11: cuántos juegos similares se muestran y cuánto pesa cada criterio.
  // El peso de un género es mayor que la suma de todos los demás criterios,
  // así que siempre manda el número de géneros compartidos.
  const MAX_SIMILARES = 4;
  const PESO_GENERO = 20;
  const PESO_DESARROLLADORA = 5;
  const PESO_PLATAFORMA = 1;

  // ---------- Utilidades ----------
  // Crea un elemento usando textContent (los datos nunca se insertan como HTML).
  function crear(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function crearEtiquetas(lista) {
    const grupo = crear("div", "etiquetas");
    lista.forEach(function (texto) {
      grupo.appendChild(crear("span", "etiqueta", texto));
    });
    return grupo;
  }

  function crearDato(titulo, contenido) {
    const dato = crear("div", "ficha-dato");
    dato.appendChild(crear("dt", null, titulo));
    const dd = crear("dd");
    dd.appendChild(typeof contenido === "string" ? document.createTextNode(contenido) : contenido);
    dato.appendChild(dd);
    return dato;
  }

  function crearEstrellas(valoracion) {
    const llenas = Math.max(0, Math.min(5, Math.round(valoracion)));
    const estrellas = crear("span", "valoracion", "★".repeat(llenas) + "☆".repeat(5 - llenas));
    estrellas.setAttribute("aria-hidden", "true");
    return estrellas;
  }

  // ---------- Juegos similares (HU-11) ----------
  // Elementos que aparecen en las dos listas.
  function comunes(a, b) {
    const otra = Array.isArray(b) ? b : [];
    return (Array.isArray(a) ? a : []).filter(function (elemento) {
      return otra.includes(elemento);
    });
  }

  // "MercurySteam;Nintendo EPD" cuenta como dos desarrolladoras.
  function desarrolladoras(juego) {
    return String(juego.desarrolladora || "")
      .split(";")
      .map(function (nombre) { return nombre.trim().toLowerCase(); })
      .filter(Boolean);
  }

  // Devuelve { juego, puntos, generos } o null si no comparten ningún género.
  function puntuar(base, otro) {
    const generos = comunes(base.genero, otro.genero);
    if (generos.length === 0) return null;

    let puntos = generos.length * PESO_GENERO;
    if (comunes(desarrolladoras(base), desarrolladoras(otro)).length > 0) puntos += PESO_DESARROLLADORA;
    puntos += comunes(base.plataformas, otro.plataformas).length * PESO_PLATAFORMA;
    // La valoración solo desempata (suma como máximo 1 punto).
    puntos += Math.max(0, Number(otro.valoracion) || 0) / 5;

    return { juego: otro, puntos: puntos, generos: generos };
  }

  function buscarSimilares(juego) {
    // Sin repetidos y sin el propio juego (se compara por id y por nombre).
    const vistos = new Set([String(juego.id), String(juego.nombre).toLowerCase()]);
    const candidatos = [];

    juegos.forEach(function (otro) {
      const idOtro = String(otro.id);
      const nombreOtro = String(otro.nombre).toLowerCase();
      if (vistos.has(idOtro) || vistos.has(nombreOtro)) return;

      const resultado = puntuar(juego, otro);
      if (!resultado) return;

      vistos.add(idOtro);
      vistos.add(nombreOtro);
      candidatos.push(resultado);
    });

    candidatos.sort(function (a, b) {
      return (b.puntos - a.puntos) || (a.juego.id - b.juego.id);
    });
    return candidatos.slice(0, MAX_SIMILARES);
  }

  function crearTarjetaSimilar(similar) {
    const juego = similar.juego;
    const tarjeta = crear("article", "tarjeta similar-tarjeta anim-tarjeta");

    const img = crear("img", "tarjeta-imagen");
    // Miniatura de 640 px: la tarjeta nunca se muestra mucho más ancha
    img.src = juego.imagen.replace("img/juegos/", "img/juegos/mini/");
    img.alt = "Portada de " + juego.nombre;
    img.width = 640;
    img.height = 360;
    img.loading = "lazy";
    img.addEventListener("error", function () {
      img.replaceWith(crear("div", "ficha-sin-imagen", "Imagen no disponible"));
    });
    const portada = crear("div", "anim-portada"); // recorta el zoom y el destello
    portada.appendChild(img);
    tarjeta.appendChild(portada);

    const cuerpo = crear("div", "tarjeta-cuerpo similar-cuerpo");

    const titulo = crear("h3", "similar-titulo");
    const enlace = crear("a", "", juego.nombre);
    enlace.href = "ficha.html?id=" + encodeURIComponent(juego.id);
    titulo.appendChild(enlace);
    cuerpo.appendChild(titulo);

    // Géneros que comparte con el juego que se está viendo (máximo 2)
    const etiquetas = crear("div", "etiquetas");
    etiquetas.setAttribute("aria-label", "Géneros en común");
    similar.generos.slice(0, 2).forEach(function (genero) {
      etiquetas.appendChild(crear("span", "etiqueta", genero));
    });
    cuerpo.appendChild(etiquetas);

    tarjeta.appendChild(cuerpo);
    return tarjeta;
  }

  function mostrarSimilares(juego) {
    const seccion = document.getElementById("ficha-similares");
    const lista = document.getElementById("similares-lista");
    if (!seccion || !lista) return;

    const similares = buscarSimilares(juego);

    if (similares.length === 0) {
      lista.replaceChildren(crear("p", "similares-vacio", "Todavía no hay videojuegos similares a este título."));
    } else {
      const fragmento = document.createDocumentFragment();
      similares.forEach(function (similar) {
        fragmento.appendChild(crearTarjetaSimilar(similar));
      });
      lista.replaceChildren(fragmento);
    }
    seccion.hidden = false;
  }

  // ---------- Pantallas ----------
  function mostrarNoEncontrado() {
    document.title = "Videojuego no encontrado | GameCodex";

    const tarjeta = crear("section", "tarjeta tarjeta-fija ficha-vacia");
    tarjeta.appendChild(crear("h1", null, "Videojuego no encontrado"));
    tarjeta.appendChild(crear("p", null, "No existe un videojuego con ese identificador. Vuelve al catálogo y elige uno de la lista."));
    const enlace = crear("a", "btn btn-primario", "Ir al catálogo");
    enlace.href = "catalogo.html";
    tarjeta.appendChild(enlace);

    contenedor.replaceChildren(tarjeta);
  }

  function mostrarFicha(juego) {
    document.title = juego.nombre + " | GameCodex";

    const ficha = crear("article", "ficha");

    // Portada
    const portada = crear("div", "ficha-portada");
    const img = document.createElement("img");
    img.width = 1280;
    img.height = 720;
    img.fetchPriority = "high"; // es la imagen principal de la página
    img.src = juego.imagen;
    img.alt = "Portada de " + juego.nombre;
    img.addEventListener("error", function () {
      portada.replaceChildren(crear("div", "ficha-sin-imagen", "Imagen no disponible"));
    });
    portada.appendChild(img);

    // Información
    const info = crear("div", "ficha-info");
    // Título y botón de favorito (si js/favoritos.js no cargó, la ficha funciona sin el botón)
    const filaTitulo = crear("div", "ficha-titulo-fila");
    filaTitulo.appendChild(crear("h1", null, juego.nombre));
    if (window.Favoritos) filaTitulo.appendChild(window.Favoritos.crearBoton(juego));
    info.appendChild(filaTitulo);

    // Los juegos sin lanzar tienen valoracion -1 (o 0) en juegos.js: se muestra "Próximamente"
    const valoracion = crear("div", "ficha-valoracion");
    if (Number(juego.valoracion) > 0) {
      valoracion.appendChild(crearEstrellas(juego.valoracion));
      valoracion.appendChild(crear("span", "ficha-valoracion-numero", Number(juego.valoracion).toFixed(1) + " / 5"));
    } else {
      valoracion.appendChild(crear("span", "ficha-proximamente", "Próximamente"));
    }
    info.appendChild(valoracion);

    info.appendChild(crear("p", "ficha-descripcion", juego.descripcion));

    const datos = crear("dl", "ficha-datos");
    datos.appendChild(crearDato("Género", crearEtiquetas(juego.genero)));
    datos.appendChild(crearDato("Plataformas", crearEtiquetas(juego.plataformas)));
    datos.appendChild(crearDato("Año de lanzamiento", String(juego.anio)));
    datos.appendChild(crearDato("Desarrolladora", juego.desarrolladora || "No disponible"));
    info.appendChild(datos);

    ficha.appendChild(portada);
    ficha.appendChild(info);
    contenedor.replaceChildren(ficha);
  }

  // ---------- Inicio ----------
  if (typeof juegos === "undefined") {
    mostrarNoEncontrado();
    return;
  }

  const id = Number(new URLSearchParams(window.location.search).get("id"));
  const juego = juegos.find(function (j) { return j.id === id; });

  if (juego) {
    mostrarFicha(juego);
    mostrarSimilares(juego);
    // Los datos y los similares aparecen al llegar a ellos
    if (window.Animaciones) {
      window.Animaciones.revelar(document.querySelectorAll(".ficha-dato, .ficha-similares .encabezado-seccion, .similar-tarjeta"));
    }
  } else {
    mostrarNoEncontrado();
  }
})();
