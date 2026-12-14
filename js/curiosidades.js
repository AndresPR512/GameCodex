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
      { threshold: 0.15 }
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

  function crearTarjetaCuriosidad(item, alHacerScroll) {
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
             onerror="const p=this.src.replace(/\\.(jpg|jpeg|png|webp)$/i,'');if(!this.dataset.ext){this.dataset.ext='1';this.src=p+'.png';}else if(this.dataset.ext==='1'){this.dataset.ext='2';this.src=p+'.webp';}else if(this.dataset.ext==='2'){this.dataset.ext='3';this.src=p+'.jpg';}else{this.closest('.curiosidad-media').remove();}"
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

    if (alHacerScroll) {
      // Primera carga: aparece al hacer scroll
      revelar(article);
    } else if (observador) {
      // Buscar o filtrar: aparece de inmediato con una animación corta
      article.classList.add("revelar", "visible", "aparecer");
    }

    return article;
  }

  function renderizarNavCategorias() {
    if (!curioNav) return;

    const botones = [
      `<button type="button" class="chip ${categoriaSeleccionada === "todas" ? "activo" : ""}" data-cat="todas">Todas (${CURIOSIDADES_DATOS.length})</button>`,
      ...CATEGORIAS.map((cat) => {
        const totalCat = CURIOSIDADES_DATOS.filter((c) => c.categoria === cat.nombre).length;
        const activa = categoriaSeleccionada === cat.id ? "activo" : "";
        return `<a href="#${cat.id}" class="chip ${activa}" data-cat="${cat.id}">${cat.nombre} (${totalCat})</a>`;
      })
    ];

    curioNav.innerHTML = botones.join("");
  }

  function renderizarSecciones(alHacerScroll = false) {
    const termino = textoBusqueda.trim().toLowerCase();

    const coincideItem = (item) => {
      if (!termino) return true;
      return (
        item.titulo.toLowerCase().includes(termino) ||
        item.descripcion.toLowerCase().includes(termino) ||
        item.categoria.toLowerCase().includes(termino)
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
      if (alHacerScroll) revelar(encabezado);
      contenedor.appendChild(encabezado);

      const cuadricula = document.createElement("div");
      cuadricula.className = "cuadricula grid-curiosidades";

      const fragmento = document.createDocumentFragment();
      itemsCat.forEach((item) => fragmento.appendChild(crearTarjetaCuriosidad(item, alHacerScroll)));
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

      categoriaSeleccionada = trigger.dataset.cat;
      renderizarNavCategorias();
      renderizarSecciones();
    });
  }

  if (buscador) {
    buscador.addEventListener("input", (e) => {
      textoBusqueda = e.target.value;
      renderizarSecciones();
    });
  }

  renderizarNavCategorias();
  renderizarSecciones(true);
});
