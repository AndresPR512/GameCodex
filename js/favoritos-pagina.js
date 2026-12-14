// HU-12 — Juan: página de favoritos.
// Dibuja los videojuegos guardados con js/favoritos.js, buscándolos por id en js/juegos.js.
// Cargar después de js/juegos.js y js/favoritos.js.

(function () {
  "use strict";

  const lista = document.getElementById("favoritos-lista");
  const contador = document.getElementById("favoritos-contador");
  if (!lista) return;

  // Tarjetas en pantalla por id: al cambiar los favoritos se reutilizan, sin volver a cargar portadas
  const tarjetasPorId = new Map();
  let primeraVez = true;

  // ---------- Utilidades ----------
  // Crea un elemento usando textContent (los datos nunca se insertan como HTML).
  function crear(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  // Videojuegos guardados, del más reciente al más antiguo.
  // Los id que ya no existan en juegos.js se ignoran. Devuelve null si faltan los datos.
  function obtenerFavoritos() {
    if (typeof juegos === "undefined" || !Array.isArray(juegos) || !window.Favoritos) return null;

    const porId = new Map();
    juegos.forEach(function (juego) { porId.set(Number(juego.id), juego); });

    return window.Favoritos.obtener()
      .slice()
      .reverse()
      .map(function (id) { return porId.get(id); })
      .filter(Boolean);
  }

  // ---------- Tarjeta ----------
  function crearTarjeta(juego) {
    const tarjeta = crear("article", "tarjeta favorito-tarjeta anim-tarjeta");

    const imagen = crear("img", "tarjeta-imagen");
    // Miniatura de 640 px: la tarjeta nunca se muestra mucho más ancha
    imagen.src = juego.imagen.replace("img/juegos/", "img/juegos/mini/");
    imagen.alt = "Portada de " + juego.nombre;
    imagen.width = 640;
    imagen.height = 360;
    imagen.loading = "lazy";
    imagen.addEventListener("error", function () {
      imagen.replaceWith(crear("div", "favorito-sin-imagen", "Imagen no disponible"));
    });
    const portada = crear("div", "anim-portada"); // recorta el zoom y el destello
    portada.appendChild(imagen);
    tarjeta.appendChild(portada);

    const cuerpo = crear("div", "tarjeta-cuerpo favorito-cuerpo");

    // Título (su enlace cubre toda la tarjeta) y botón para quitar de favoritos
    const fila = crear("div", "favorito-fila");
    const titulo = crear("h3", "favorito-titulo");
    const enlace = crear("a", "", juego.nombre);
    enlace.href = "ficha.html?id=" + encodeURIComponent(juego.id);
    titulo.appendChild(enlace);
    fila.appendChild(titulo);
    fila.appendChild(window.Favoritos.crearBoton(juego));
    cuerpo.appendChild(fila);

    // Géneros (máximo 3)
    const generos = crear("div", "etiquetas");
    generos.setAttribute("aria-label", "Géneros");
    (Array.isArray(juego.genero) ? juego.genero : []).slice(0, 3).forEach(function (genero) {
      generos.appendChild(crear("span", "etiqueta", genero));
    });
    cuerpo.appendChild(generos);

    tarjeta.appendChild(cuerpo);
    return tarjeta;
  }

  // ---------- Pantalla ----------
  function mostrarMensaje(texto) {
    lista.replaceChildren(crear("p", "favoritos-estado", texto));
    if (contador) contador.textContent = "";
  }

  // Las tarjetas que se van se desvanecen y las que quedan se deslizan a su sitio
  function aplicarCambio(favoritos, cambio) {
    const siguen = new Set(favoritos.map(function (juego) { return juego.id; }));
    tarjetasPorId.forEach(function (tarjeta, id) {
      if (siguen.has(id)) return;
      if (window.Animaciones) window.Animaciones.despedir(tarjeta);
      tarjetasPorId.delete(id);
    });

    if (window.Animaciones && !primeraVez) window.Animaciones.reacomodar(lista, cambio);
    else cambio();
  }

  function mostrarVacio(enfocar) {
    const vacio = crear("div", "favoritos-vacio");
    vacio.tabIndex = -1;
    vacio.appendChild(crear("h3", "", "Aún no tienes videojuegos favoritos"));
    vacio.appendChild(crear("p", "", "Abre la ficha de un juego y pulsa el corazón para guardarlo aquí."));
    const enlace = crear("a", "btn btn-primario", "Explorar el catálogo");
    enlace.href = "catalogo.html";
    vacio.appendChild(enlace);

    aplicarCambio([], function () { lista.replaceChildren(vacio); });
    primeraVez = false;
    if (contador) contador.textContent = "No hay videojuegos guardados";
    if (enfocar) vacio.focus();
  }

  // Posición de la tarjeta que tiene el foco ahora (-1 si ninguna)
  function indiceConFoco() {
    const tarjetas = Array.from(lista.querySelectorAll(".favorito-tarjeta"));
    return tarjetas.findIndex(function (tarjeta) { return tarjeta.contains(document.activeElement); });
  }

  function dibujar() {
    // Si el visitante acaba de quitar un favorito, el foco debe quedarse en la lista
    const indiceFoco = indiceConFoco();
    const favoritos = obtenerFavoritos();

    if (favoritos === null) {
      mostrarMensaje("No se pudieron cargar los favoritos. Intenta recargar la página.");
      return;
    }
    if (favoritos.length === 0) {
      mostrarVacio(indiceFoco !== -1);
      return;
    }

    aplicarCambio(favoritos, function () {
      lista.replaceChildren.apply(lista, favoritos.map(function (juego) {
        if (!tarjetasPorId.has(juego.id)) tarjetasPorId.set(juego.id, crearTarjeta(juego));
        return tarjetasPorId.get(juego.id);
      }));
    });
    // Entrada escalonada solo al abrir la página
    if (primeraVez && window.Animaciones) window.Animaciones.revelar(lista.children);
    primeraVez = false;

    if (contador) {
      contador.textContent = favoritos.length === 1 ? "1 videojuego guardado" : favoritos.length + " videojuegos guardados";
    }

    if (indiceFoco !== -1) {
      const botones = lista.querySelectorAll(".btn-favorito");
      botones[Math.min(indiceFoco, botones.length - 1)].focus();
    }
  }

  // ---------- Inicio ----------
  if (window.Favoritos) window.Favoritos.alCambiar(dibujar);
  dibujar();
})();
