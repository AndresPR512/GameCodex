/* ==========================================================================
   GameCodex — animaciones.js
   Animaciones compartidas por el Catálogo, Favoritos y las fichas.
   Cargar antes del script de la página. Expone "Animaciones":
     Animaciones.revelar(elementos)            -> aparecen al llegar a la pantalla (una sola vez)
     Animaciones.reacomodar(contenedor, cambio) -> suaviza un filtrado, un orden o un borrado
     Animaciones.despedir(elemento)            -> desvanece una copia del elemento que se va
   Nada queda oculto si este archivo no carga, si no hay IntersectionObserver
   o si el usuario pide menos movimiento.
   ========================================================================== */

(function () {
  "use strict";

  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");
  let observador = null;

  /* ---------- Aparición al desplazarse ---------- */
  // Al terminar la entrada se quita la clase, para no interferir con el hover
  function terminar(evento) {
    if (evento.target !== evento.currentTarget) return; // animación de un hijo
    evento.currentTarget.classList.remove("anim-entra");
  }

  function crearObservador() {
    return new IntersectionObserver(function (entradas) {
      let orden = 0;
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) return;
        const elemento = entrada.target;
        observador.unobserve(elemento);
        // Entrada escalonada, con un máximo para que ninguna se haga esperar
        elemento.style.setProperty("--retraso", Math.min(orden++, 7) * 60 + "ms");
        elemento.addEventListener("animationend", terminar);
        elemento.addEventListener("animationcancel", terminar);
        elemento.classList.add("anim-entra", "anim-visto");
        elemento.classList.remove("anim-espera");
      });
    }, { rootMargin: "0px 0px -40px 0px" });
  }

  function revelar(elementos) {
    if (!("IntersectionObserver" in window) || reducir.matches) return;
    if (!observador) observador = crearObservador();
    Array.from(elementos).forEach(function (elemento) {
      elemento.classList.add("anim-espera");
      observador.observe(elemento);
    });
  }

  // Muestra ya un elemento pendiente (lo usa reacomodar, que trae su propia entrada)
  function mostrar(elemento) {
    if (!elemento.classList.contains("anim-espera")) return;
    observador.unobserve(elemento);
    elemento.classList.remove("anim-espera");
  }

  /* ---------- Cambios en una cuadrícula ---------- */
  // Posición del elemento, o null si no se ve en pantalla
  function enPantalla(elemento) {
    const caja = elemento.getBoundingClientRect();
    return caja.height > 0 && caja.bottom > 0 && caja.top < window.innerHeight ? caja : null;
  }

  // "cambio" modifica el contenedor. Las tarjetas que siguen a la vista se deslizan
  // a su nuevo sitio y las que aparecen entran con un fundido. Las que no se mueven
  // no se animan, y las de fuera de la pantalla no se tocan (hay cientos).
  function reacomodar(contenedor, cambio) {
    if (reducir.matches || !contenedor.animate) {
      cambio();
      return;
    }

    const antes = new Map();
    Array.from(contenedor.children).forEach(function (elemento) {
      const caja = enPantalla(elemento);
      if (caja) antes.set(elemento, caja);
    });

    cambio();

    const hijos = Array.from(contenedor.children);
    hijos.forEach(function (elemento) {
      elemento.getAnimations().forEach(function (animacion) {
        if (animacion.id === "anim-mover") animacion.cancel();
      });
    });
    hijos.forEach(function (elemento) {
      const caja = enPantalla(elemento);
      if (!caja) return;
      mostrar(elemento);

      const previa = antes.get(elemento);
      let inicio = { opacity: 0, transform: "scale(0.97)" };
      if (previa) {
        const x = previa.left - caja.left;
        const y = previa.top - caja.top;
        if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
        inicio = { transform: "translate(" + x + "px, " + y + "px)" };
      }
      elemento.animate([inicio, { opacity: 1, transform: "none" }],
        { duration: 280, easing: "ease-out", id: "anim-mover" });
    });
  }

  /* ---------- Elemento que se elimina ---------- */
  // El elemento real se quita al instante; lo que se desvanece es una copia
  // inerte encima de la página, así el funcionamiento no espera a la animación.
  function despedir(elemento) {
    if (reducir.matches || !elemento.animate) return;
    const caja = enPantalla(elemento);
    if (!caja) return;

    const copia = elemento.cloneNode(true);
    copia.classList.remove("anim-espera", "anim-entra");
    copia.classList.add("anim-fantasma");
    copia.setAttribute("aria-hidden", "true");
    copia.inert = true;
    copia.style.left = caja.left + window.scrollX + "px";
    copia.style.top = caja.top + window.scrollY + "px";
    copia.style.width = caja.width + "px";
    copia.style.height = caja.height + "px";
    document.body.appendChild(copia);

    function quitar() { copia.remove(); }
    copia.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.9)" }],
      { duration: 250, easing: "ease-in", fill: "forwards" }).onfinish = quitar;
    setTimeout(quitar, 600); // por si la animación no llega a terminar
  }

  window.Animaciones = { revelar: revelar, reacomodar: reacomodar, despedir: despedir };
})();
