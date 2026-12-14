// GameCodex, HU-02: header, menú móvil y pie de página compartidos.
// Se carga con defer en todas las páginas. Todo va dentro de una función
// para no chocar con las variables globales de otros archivos (generos.js, etc.).

(function () {
  "use strict";

  // ---------- 1. Datos de la navegación ----------
  // De aquí salen el header, el menú móvil y los enlaces del pie.
  // "pagina" coincide con el data-pagina del <body>.
  // "tambien": otras páginas que marcan este enlace como sección actual.
  // "disponible: false" oculta el enlace en los tres sitios.
  const inicio = { pagina: "index", texto: "Inicio", archivo: "index.html", icono: "inicio" };
  const catalogo = { pagina: "catalogo", texto: "Catálogo", archivo: "catalogo.html", icono: "catalogo", tambien: ["ficha"] };
  const favoritos = { pagina: "favoritos", texto: "Favoritos", archivo: "favoritos.html", icono: "corazon" };
  const trivia = { pagina: "trivia", texto: "Jugar trivia", textoPie: "Trivia gamer", archivo: "trivia.html", icono: "mando" };

  // Un grupo se ve como desplegable en el header y como bloque en el menú móvil
  const aprender = {
    texto: "Aprender",
    enlaces: [
      { pagina: "generos", texto: "Géneros de videojuegos", corto: "Géneros", archivo: "generos.html",
        icono: "generos", descripcion: "Acción, aventura, rol y más." },
      { pagina: "consolas", texto: "Consolas y plataformas", corto: "Consolas", archivo: "consolas.html",
        icono: "consolas", descripcion: "Dónde jugar y qué ofrece cada una." }
    ]
  };
  const descubrir = {
    texto: "Descubrir",
    enlaces: [
      { pagina: "recomendaciones", texto: "Tops y recomendaciones", archivo: "recomendaciones.html",
        icono: "trofeo", descripcion: "Encuentra tu próximo juego." },
      // HU-18: cuando curiosidades.html tenga contenido, cambiar a "disponible: true"
      { pagina: "curiosidades", texto: "Curiosidades", archivo: "curiosidades.html",
        icono: "bombilla", descripcion: "Historias y datos del mundo gamer.", disponible: false }
    ]
  };

  const eslogan = "Tu enciclopedia gamer";
  const integrantes = ["Andrés Paredes", "Adrian Rosales", "Juan Jaramillo", "Eric Núñez", "Mario González"];

  // Desde este ancho se muestra el header completo (el mismo corte que usa menu.css)
  const consultaEscritorio = window.matchMedia("(min-width: 960px)");

  // data-pagina del <body> indica en qué sección estamos
  const paginaActual = document.body.dataset.pagina || "";

  // ---------- 2. Funciones de ayuda ----------

  // Crea un elemento con clase y texto (textContent, nunca HTML)
  function crear(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  }

  // Trazos de los iconos (cuadrícula de 24x24, mismo estilo que los de Inicio)
  const trazos = {
    inicio: "M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10",
    catalogo: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    generos: "M12 3 3 8l9 5 9-5-9-5ZM3 13l9 5 9-5",
    consolas: "M3 4h18v12H3zM8 20h8M12 16v4",
    trofeo: "M8 4h8v6a4 4 0 0 1-8 0V4ZM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 20h8M10 18h4",
    bombilla: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z",
    corazon: "M12 20s-8-4.6-8-10.5A4.5 4.5 0 0 1 12 6.6a4.5 4.5 0 0 1 8 2.9C20 15.4 12 20 12 20Z",
    mando: "M7 7h10a5 5 0 0 1 5 5v1a5 5 0 0 1-8.5 3.5h-3A5 5 0 0 1 2 13v-1a5 5 0 0 1 5-5ZM7 10.5v4M5 12.5h4M16 11.500h.01M18.5 14h.01",
    flecha: "m6 9 6 6 6-6"
  };

  // Icono SVG decorativo (los lectores de pantalla lo ignoran)
  function crearIcono(nombre) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "nav-icono nav-icono-" + nombre);
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const trazo = document.createElementNS(ns, "path");
    trazo.setAttribute("d", trazos[nombre]);
    svg.appendChild(trazo);
    return svg;
  }

  // Logotipo "GameCodex" con "Codex" resaltado, enlazado al inicio
  function crearLogo(clase, conMarca) {
    const logo = crear("a", clase);
    logo.href = "index.html";
    logo.setAttribute("aria-label", "GameCodex, ir al inicio");
    const nombre = crear("span", "logo-nombre", "Game");
    nombre.appendChild(crear("span", "logo-resalte", "Codex"));
    if (conMarca) {
      const marca = crear("span", "logo-marca", "G");
      marca.setAttribute("aria-hidden", "true");
      logo.appendChild(marca);
    }
    logo.appendChild(nombre);
    return logo;
  }

  // Enlaces de un grupo que se pueden mostrar
  function disponibles(grupo) {
    return grupo.enlaces.filter(function (item) { return item.disponible !== false; });
  }

  // ¿El enlace corresponde a la página abierta o a su sección?
  function esSeccionActual(item) {
    return item.pagina === paginaActual || Boolean(item.tambien && item.tambien.indexOf(paginaActual) !== -1);
  }

  // Enlace con el estado activo ya puesto
  function crearEnlace(item, clase, texto) {
    const enlace = crear("a", clase, texto);
    enlace.href = item.archivo;
    if (esSeccionActual(item)) {
      enlace.classList.add("activo");
      // "page" solo si es exactamente esta página; en una ficha, Catálogo es la sección
      enlace.setAttribute("aria-current", item.pagina === paginaActual ? "page" : "true");
    }
    return enlace;
  }

  function enElemento(etiqueta, clase, hijo) {
    const elemento = crear(etiqueta, clase);
    elemento.appendChild(hijo);
    return elemento;
  }

  // Botones y enlaces del panel que pueden recibir foco en este momento
  function enfocables(panel) {
    return Array.from(panel.querySelectorAll("a[href], button")).filter(function (el) {
      return getComputedStyle(el).visibility !== "hidden";
    });
  }

  // ---------- 3. Header de escritorio ----------

  const desplegables = [];

  function ponerDesplegable(desplegable, abierto) {
    desplegable.item.classList.toggle("abierto", abierto);
    desplegable.boton.setAttribute("aria-expanded", abierto ? "true" : "false");
  }

  function cerrarDesplegables() {
    desplegables.forEach(function (desplegable) { ponerDesplegable(desplegable, false); });
  }

  // Tarjeta con icono, título y descripción dentro de un desplegable
  function crearOpcion(item) {
    const enlace = crearEnlace(item, "barra-opcion barra-opcion-" + item.pagina);
    enlace.appendChild(enElemento("span", "barra-opcion-icono", crearIcono(item.icono)));
    const texto = crear("span", "barra-opcion-texto");
    texto.appendChild(crear("span", "barra-opcion-titulo", item.texto));
    texto.appendChild(crear("span", "barra-opcion-descripcion", item.descripcion));
    enlace.appendChild(texto);
    return enElemento("li", "", enlace);
  }

  function crearDesplegable(grupo, numero) {
    const idPanel = "barra-grupo-" + numero;
    const item = crear("li", "barra-grupo");

    const boton = crear("button", "barra-enlace barra-grupo-boton");
    boton.type = "button";
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-controls", idPanel);
    boton.appendChild(crear("span", "", grupo.texto));
    if (disponibles(grupo).some(esSeccionActual)) {
      boton.classList.add("activo");
      boton.appendChild(crear("span", "sr-only", "(sección actual)"));
    }
    boton.appendChild(crearIcono("flecha"));

    const lista = crear("ul", "barra-opciones");
    disponibles(grupo).forEach(function (enlace) { lista.appendChild(crearOpcion(enlace)); });
    const panel = enElemento("div", "barra-desplegable", lista);
    panel.id = idPanel;

    const desplegable = { item: item, boton: boton };
    desplegables.push(desplegable);

    boton.addEventListener("click", function () {
      const abrirlo = !item.classList.contains("abierto");
      cerrarDesplegables();
      ponerDesplegable(desplegable, abrirlo);
    });
    // Se cierra al salir con Tab. Sin relatedTarget no se cierra: Safari no enfoca
    // los enlaces al hacer clic y el desplegable desaparecería antes de navegar.
    item.addEventListener("focusout", function (evento) {
      if (evento.relatedTarget && !item.contains(evento.relatedTarget)) ponerDesplegable(desplegable, false);
    });

    item.appendChild(boton);
    item.appendChild(panel);
    return item;
  }

  // Header: logo, enlaces principales, favoritos, trivia y botón del menú móvil
  function construirBarra() {
    const nav = crear("nav", "barra-nav");
    nav.setAttribute("aria-label", "Navegación principal");
    const lista = crear("ul", "barra-lista");
    [inicio, catalogo].forEach(function (item) {
      lista.appendChild(enElemento("li", "", crearEnlace(item, "barra-enlace", item.texto)));
    });
    [aprender, descubrir].forEach(function (grupo, i) {
      if (disponibles(grupo).length) lista.appendChild(crearDesplegable(grupo, i + 1));
    });
    nav.appendChild(lista);

    const acciones = crear("div", "barra-acciones");
    const enlaceFavoritos = crearEnlace(favoritos, "barra-enlace barra-favoritos");
    enlaceFavoritos.appendChild(crearIcono(favoritos.icono));
    enlaceFavoritos.appendChild(crear("span", "", favoritos.texto));
    const enlaceTrivia = crearEnlace(trivia, "boton-trivia");
    enlaceTrivia.appendChild(crearIcono(trivia.icono));
    enlaceTrivia.appendChild(crear("span", "", trivia.texto));
    acciones.appendChild(enlaceFavoritos);
    acciones.appendChild(enlaceTrivia);

    const boton = crear("button", "menu-boton");
    boton.type = "button";
    boton.setAttribute("aria-label", "Menú de navegación");
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-controls", "menu-lateral");
    for (let i = 0; i < 3; i++) boton.appendChild(crear("span", "menu-boton-linea"));

    const contenido = crear("div", "barra-contenido");
    contenido.appendChild(boton);
    contenido.appendChild(crearLogo("menu-logo", true));
    contenido.appendChild(nav);
    contenido.appendChild(acciones);

    document.body.prepend(enElemento("header", "barra-superior", contenido));
    return boton;
  }

  // ---------- 4. Menú móvil ----------

  function crearFilaPanel(item) {
    const enlace = crearEnlace(item, "panel-enlace");
    enlace.appendChild(crearIcono(item.icono));
    enlace.appendChild(crear("span", "", item.corto || item.texto));
    return enElemento("li", "", enlace);
  }

  function crearListaPanel(items) {
    const lista = crear("ul", "panel-lista");
    items.forEach(function (item) { lista.appendChild(crearFilaPanel(item)); });
    return lista;
  }

  // Rellena el <nav id="menu-lateral"> y devuelve su botón de cerrar
  function construirPanel(panel) {
    panel.classList.add("menu-panel");

    const botonCerrar = crear("button", "menu-cerrar");
    botonCerrar.type = "button";
    botonCerrar.setAttribute("aria-label", "Cerrar menú");

    const cabecera = crear("div", "menu-cabecera");
    cabecera.appendChild(crearLogo("menu-logo", true));
    cabecera.appendChild(botonCerrar);
    panel.appendChild(cabecera);
    panel.appendChild(crearListaPanel([inicio, catalogo, favoritos]));

    // Los grupos se muestran abiertos, con su título
    [aprender, descubrir].forEach(function (grupo, i) {
      if (!disponibles(grupo).length) return;
      const titulo = crear("p", "panel-titulo", grupo.texto);
      titulo.id = "panel-grupo-" + (i + 1);
      const lista = crearListaPanel(disponibles(grupo));
      lista.setAttribute("aria-labelledby", titulo.id);
      panel.appendChild(titulo);
      panel.appendChild(lista);
    });

    const enlaceTrivia = crearEnlace(trivia, "boton-trivia panel-trivia");
    enlaceTrivia.appendChild(crearIcono(trivia.icono));
    enlaceTrivia.appendChild(crear("span", "", trivia.texto));
    panel.appendChild(enlaceTrivia);
    return botonCerrar;
  }

  // ---------- 5. Comportamiento: abrir, cerrar y teclado ----------
  function iniciarMenu() {
    const panel = document.getElementById("menu-lateral");
    if (!panel) return;

    const botonCerrar = construirPanel(panel);
    const botonAbrir = construirBarra();
    const fondo = crear("div", "menu-fondo");
    panel.before(fondo);

    let abierto = false;

    // Muestra el panel y lleva el foco adentro
    function abrir() {
      abierto = true;
      panel.classList.add("abierto");
      fondo.classList.add("visible");
      document.documentElement.classList.add("menu-abierto");
      botonAbrir.setAttribute("aria-expanded", "true");
      botonCerrar.focus();
    }

    // Oculta el panel; devolverFoco regresa el foco a la hamburguesa
    function cerrar(devolverFoco) {
      if (!abierto) return;
      abierto = false;
      panel.classList.remove("abierto");
      fondo.classList.remove("visible");
      document.documentElement.classList.remove("menu-abierto");
      botonAbrir.setAttribute("aria-expanded", "false");
      // preventScroll: sin esto el navegador sube la página al enfocar la barra pegajosa
      if (devolverFoco) botonAbrir.focus({ preventScroll: true });
    }

    botonAbrir.addEventListener("click", abrir);
    botonCerrar.addEventListener("click", function () { cerrar(true); });
    fondo.addEventListener("click", function () { cerrar(true); });

    // Clic fuera de un desplegable: se cierra
    document.addEventListener("click", function (evento) {
      desplegables.forEach(function (desplegable) {
        if (!desplegable.item.contains(evento.target)) ponerDesplegable(desplegable, false);
      });
    });

    // Escape cierra; Tab y Shift+Tab se quedan dentro del panel mientras está abierto
    document.addEventListener("keydown", function (evento) {
      if (evento.key === "Escape") {
        desplegables.forEach(function (desplegable) {
          if (!desplegable.item.classList.contains("abierto")) return;
          if (desplegable.item.contains(document.activeElement)) desplegable.boton.focus({ preventScroll: true });
          ponerDesplegable(desplegable, false);
        });
        cerrar(true);
        return;
      }
      if (!abierto || evento.key !== "Tab") return;

      const lista = enfocables(panel);
      const primero = lista[0];
      const ultimo = lista[lista.length - 1];
      const dentro = panel.contains(document.activeElement);

      if (!dentro || (evento.shiftKey && document.activeElement === primero)) {
        evento.preventDefault();
        (evento.shiftKey ? ultimo : primero).focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    });

    // Al cruzar entre móvil y escritorio no debe quedar nada abierto ni bloqueado
    consultaEscritorio.addEventListener("change", function () {
      cerrar(false);
      cerrarDesplegables();
    });

    // Al volver con "Atrás" el navegador puede restaurar la página con el menú abierto
    window.addEventListener("pageshow", function (evento) {
      if (!evento.persisted) return;
      cerrar(false);
      cerrarDesplegables();
    });
  }

  // ---------- 6. Pie de página ----------

  // Columna del pie con título y una lista
  function crearColumna(titulo, lista) {
    const columna = crear("div");
    columna.appendChild(crear("h2", "pie-titulo", titulo));
    columna.appendChild(lista);
    return columna;
  }

  // Rellena el <footer id="pie-pagina">
  function iniciarPie() {
    const pie = document.getElementById("pie-pagina");
    if (!pie) return;
    pie.classList.add("pie");

    const marca = crear("div", "pie-marca");
    marca.appendChild(crearLogo("pie-logo", false));
    marca.appendChild(crear("p", "pie-eslogan", eslogan));

    // Enlaces rápidos: salen de los mismos datos que el header
    const enlaces = crear("ul", "pie-lista");
    [inicio, catalogo].concat(disponibles(aprender), disponibles(descubrir), [favoritos, trivia])
      .forEach(function (item) {
        enlaces.appendChild(enElemento("li", "", crearEnlace(item, "", item.textoPie || item.texto)));
      });

    const equipo = crear("ul", "pie-lista");
    integrantes.forEach(function (nombre) { equipo.appendChild(crear("li", "", nombre)); });

    const creditos = crear("div");
    creditos.appendChild(crear("h2", "pie-titulo", "Créditos"));
    creditos.appendChild(crear("p", "pie-curso", "Proyecto final de Sistemas Colaborativos, Universidad Tecnológica de Panamá."));
    creditos.appendChild(equipo);

    const contenido = crear("div", "pie-contenido");
    contenido.appendChild(marca);
    contenido.appendChild(crearColumna("Enlaces rápidos", enlaces));
    contenido.appendChild(creditos);

    const contenedor = crear("div", "contenedor");
    contenedor.appendChild(contenido);
    contenedor.appendChild(crear("p", "pie-copia", "© 2026 GameCodex. Proyecto académico."));
    pie.appendChild(contenedor);
  }

  // ---------- 7. Inicio ----------
  iniciarMenu();
  iniciarPie();
})();
