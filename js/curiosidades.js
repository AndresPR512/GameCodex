document.addEventListener("DOMContentLoaded", () => {
  const curioNav = document.getElementById("curio-nav");
  const curioLista = document.getElementById("curio-lista");
  const buscador = document.getElementById("buscador-curiosidades");
  const contador = document.getElementById("contador-resultados");

  if (!curioLista || typeof CURIOSIDADES_DATOS === "undefined") return;

  const CATEGORIAS = [
    {
      id: "terminos-y-jerga",
      nombre: "Términos y jerga",
      descripcion: "Vocabulario habitual, géneros y conceptos nacidos en la comunidad gamer."
    },
    {
      id: "historia-de-la-industria",
      nombre: "Historia de la industria",
      descripcion: "Hitos, consolas pioneras, arcades y momentos clave que moldearon el sector."
    },
    {
      id: "personajes-y-franquicias",
      nombre: "Personajes y franquicias",
      descripcion: "Nombres originales, limitaciones técnicas y el origen de íconos del medio."
    },
    {
      id: "desarrollo-y-secretos",
      nombre: "Desarrollo y secretos",
      descripcion: "Easter eggs, errores memorables, game jams y proyectos creados en solitario."
    },
    {
      id: "records-y-cultura",
      nombre: "Récords y cultura",
      descripcion: "Ventas históricas, eventos masivos, hazañas y fenómenos culturales."
    }
  ];

  let categoriaSeleccionada = "todas";
  let textoBusqueda = "";

  /* ---------- Animación de entrada con IntersectionObserver ----------
     Mismo efecto que la sección de géneros: los elementos aparecen al hacer
     scroll con un pequeño retraso progresivo entre ellos. */
  const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let observador = null;

  if ("IntersectionObserver" in window && !reducirMovimiento) {
    observador = new IntersectionObserver(
      (entradas) => {
        let orden = 0;
        entradas.forEach((entrada) => {
          if (!entrada.isIntersecting) return;
          const elemento = entrada.target;
          // Retraso progresivo: cada elemento entra un poco después
          elemento.style.transitionDelay = `${orden * 0.08}s`;
          elemento.classList.add("visible");
          observador.unobserve(elemento);
          orden += 1;
          // Quitamos el retraso para que el hover no se sienta lento
          setTimeout(() => {
            elemento.style.transitionDelay = "";
          }, 700 + orden * 80);
        });
      },
      // threshold 0: un bloque más alto que la pantalla también se revela
      { threshold: 0, rootMargin: "0px 0px -40px 0px" }
    );
  }

  // Marca un elemento para que aparezca al llegar a la pantalla.
  // Sin observador (o con movimiento reducido) se muestra directamente.
  function revelar(elemento) {
    if (!observador) return;
    elemento.classList.add("revelar");
    observador.observe(elemento);
  }

  // Elementos fijos del HTML que también aparecen al hacer scroll
  document.querySelectorAll(".konami-bonus").forEach(revelar);

  // Minúsculas y sin tildes, como en el catálogo: "Pokémon" -> "pokemon"
  function normalizar(texto) {
    return String(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }

  // "modo": "scroll" (primera carga), "filtro" (chip) o "busqueda" (sin animación)
  function crearTarjetaCuriosidad(item, modo) {
    const article = document.createElement("article");
    article.className = "tarjeta tarjeta-curiosidad";

    const numeroFormateado = `#${String(item.id).padStart(2, "0")}`;
    const tieneImagen = typeof item.imagen === "string" && item.imagen.trim() !== "";
    const altTexto = item.alt || `Ilustración o referencia visual de ${item.titulo}`;

    const mediaHtml = tieneImagen
      ? `<div class="curiosidad-media">
           <img
             src="${item.imagen}"
             alt="${altTexto}"
             class="tarjeta-imagen curiosidad-imagen"
             loading="lazy"
             onerror="this.closest('.curiosidad-media').remove()"
           />
         </div>`
      : "";

    article.innerHTML = `
      ${mediaHtml}
      <div class="tarjeta-cuerpo curiosidad-cuerpo">
        <div class="etiquetas">
          <span class="etiqueta">${numeroFormateado}</span>
          <span class="etiqueta">${item.categoria}</span>
        </div>
        <h3 class="curiosidad-titulo">${item.titulo}</h3>
        <p class="curiosidad-texto">${item.descripcion}</p>
      </div>
    `;

    if (modo === "scroll") {
      // Primera carga: aparece al hacer scroll
      revelar(article);
    } else if (modo === "filtro" && observador) {
      // Al filtrar aparece de inmediato con una animación corta
      article.classList.add("aparecer");
    }

    return article;
  }

  // Los chips se crean una sola vez: así el que tiene el foco no desaparece
  function renderizarNavCategorias() {
    if (!curioNav) return;

    const botones = [
      `<button type="button" class="chip" data-cat="todas">Todas (${CURIOSIDADES_DATOS.length})</button>`,
      ...CATEGORIAS.map((cat) => {
        const totalCat = CURIOSIDADES_DATOS.filter((c) => c.categoria === cat.nombre).length;
        return `<a href="#${cat.id}" class="chip" data-cat="${cat.id}">${cat.nombre} (${totalCat})</a>`;
      })
    ];

    curioNav.innerHTML = botones.join("");
    marcarCategoria();
  }

  function marcarCategoria() {
    if (!curioNav) return;
    curioNav.querySelectorAll("[data-cat]").forEach((chip) => {
      const activo = chip.dataset.cat === categoriaSeleccionada;
      chip.classList.toggle("activo", activo);
      if (activo) chip.setAttribute("aria-current", "true");
      else chip.removeAttribute("aria-current");
    });
  }

  function renderizarSecciones(modo) {
    const termino = normalizar(textoBusqueda);

    const coincideItem = (item) => {
      if (!termino) return true;
      return [item.titulo, item.descripcion, item.categoria].some((texto) =>
        normalizar(texto).includes(termino)
      );
    };

    const categoriasVisibles =
      categoriaSeleccionada === "todas"
        ? CATEGORIAS
        : CATEGORIAS.filter((c) => c.id === categoriaSeleccionada);

    curioLista.innerHTML = "";
    let totalMostradas = 0;

    categoriasVisibles.forEach((cat, indice) => {
      const itemsCat = CURIOSIDADES_DATOS.filter(
        (item) => item.categoria === cat.nombre && coincideItem(item)
      );

      if (itemsCat.length === 0) return;
      totalMostradas += itemsCat.length;

      const section = document.createElement("section");
      section.id = cat.id;
      section.className = `seccion ${indice % 2 === 1 ? "seccion-alterna" : ""}`;
      section.setAttribute("aria-labelledby", `titulo-${cat.id}`);

      const contenedor = document.createElement("div");
      contenedor.className = "contenedor";

      const encabezado = document.createElement("div");
      encabezado.className = "encabezado-seccion";
      encabezado.innerHTML = `
        <h2 id="titulo-${cat.id}">${cat.nombre}</h2>
        <p>${cat.descripcion}</p>
      `;
      if (modo === "scroll") revelar(encabezado);
      contenedor.appendChild(encabezado);

      const cuadricula = document.createElement("div");
      cuadricula.className = "cuadricula grid-curiosidades";

      const fragmento = document.createDocumentFragment();
      itemsCat.forEach((item) => fragmento.appendChild(crearTarjetaCuriosidad(item, modo)));
      cuadricula.appendChild(fragmento);

      contenedor.appendChild(cuadricula);
      section.appendChild(contenedor);
      curioLista.appendChild(section);
    });

    if (totalMostradas === 0) {
      curioLista.innerHTML = `
        <section class="seccion">
          <div class="contenedor">
            <div class="estado-vacio">
              No se encontraron curiosidades con ese filtro. Prueba con otro término o selecciona "Todas (${CURIOSIDADES_DATOS.length})".
            </div>
          </div>
        </section>
      `;
    }

    if (contador) {
      contador.textContent =
        totalMostradas === 1
          ? "Mostrando 1 curiosidad"
          : `Mostrando ${totalMostradas} curiosidades`;
    }
  }

  if (curioNav) {
    curioNav.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-cat]");
      if (!trigger) return;

      // Con Ctrl, Cmd o Mayús el enlace se abre como siempre
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();

      categoriaSeleccionada = trigger.dataset.cat;
      marcarCategoria();
      renderizarSecciones("filtro");

      const enlace = trigger.getAttribute("href");
      if (!enlace) return;
      history.replaceState(null, "", enlace);
      // e.detail es 0 con teclado: no se desplaza, para que el foco siga a la vista
      if (e.detail > 0) {
        document.getElementById(categoriaSeleccionada)?.scrollIntoView({
          behavior: reducirMovimiento ? "auto" : "smooth",
          block: "start"
        });
      }
    });
  }

  if (buscador) {
    buscador.addEventListener("input", (e) => {
      textoBusqueda = e.target.value;
      renderizarSecciones("busqueda");
    });
  }

  renderizarNavCategorias();
  renderizarSecciones("scroll");
});
