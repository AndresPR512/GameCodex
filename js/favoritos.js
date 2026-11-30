// HU-12 — Juan: sistema de favoritos compartido.
// Guarda en el navegador (localStorage) la lista de id de js/juegos.js que el visitante marcó.
// Se carga ANTES del script de cada página que lo use y expone el objeto global "Favoritos":
//   Favoritos.obtener()          -> lista de id guardados (más antiguos primero)
//   Favoritos.existe(id)         -> true si el juego es favorito
//   Favoritos.agregar(id)        -> lo guarda (nunca duplica)
//   Favoritos.quitar(id)         -> lo elimina
//   Favoritos.alternar(id)       -> lo agrega o lo quita; devuelve el nuevo estado
//   Favoritos.alCambiar(fn)      -> ejecuta fn cada vez que cambian los favoritos (también desde otra pestaña)
//   Favoritos.crearBoton(juego)  -> botón de corazón listo para insertar en una página

(function () {
  "use strict";

  const CLAVE = "gamecodex-favoritos";

  // Si el navegador bloquea localStorage, los favoritos viven en memoria mientras la página esté abierta.
  let respaldo = [];
  const oyentes = [];

  // ---------- Lectura y escritura ----------
  // Convierte un valor en un id entero (3 o "3"). Devuelve null si no es un id válido.
  function aId(valor) {
    const valido = typeof valor === "number" || (typeof valor === "string" && valor.trim() !== "");
    const id = valido ? Number(valor) : NaN;
    return Number.isInteger(id) ? id : null;
  }

  // Deja solo id válidos y sin repetir, aunque el dato guardado esté dañado.
  function normalizar(lista) {
    const vistos = new Set();
    const limpia = [];
    if (Array.isArray(lista)) {
      lista.forEach(function (valor) {
        const id = aId(valor);
        if (id !== null && !vistos.has(id)) {
          vistos.add(id);
          limpia.push(id);
        }
      });
    }
    return limpia;
  }

  function leer() {
    try {
      const texto = window.localStorage.getItem(CLAVE);
      return texto === null ? respaldo.slice() : normalizar(JSON.parse(texto));
    } catch (error) {
      return respaldo.slice();
    }
  }

  function guardar(lista) {
    respaldo = lista.slice();
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(lista));
    } catch (error) {
      // Sin almacenamiento disponible: se mantiene solo en memoria.
    }
    notificar();
  }

  // ---------- Operaciones ----------
  function existe(id) {
    const numero = aId(id);
    return numero !== null && leer().includes(numero);
  }

  function agregar(id) {
    const numero = aId(id);
    if (numero === null) return false;

    const lista = leer();
    if (!lista.includes(numero)) {
      lista.push(numero);
      guardar(lista);
    }
    return true;
  }

  function quitar(id) {
    const numero = aId(id);
    if (numero === null) return;
    const lista = leer();
    if (lista.includes(numero)) {
      guardar(lista.filter(function (otro) { return otro !== numero; }));
    }
  }

  function alternar(id) {
    if (existe(id)) {
      quitar(id);
      return false;
    }
    agregar(id);
    return true;
  }

  // ---------- Avisos de cambios ----------
  function alCambiar(funcion) {
    if (typeof funcion === "function") oyentes.push(funcion);
  }

  function notificar() {
    // Primero se repintan todos los botones de la página y luego se avisa a cada página.
    pintarTodos();
    oyentes.forEach(function (funcion) {
      try {
        funcion();
      } catch (error) {
        console.error("Error al actualizar favoritos:", error);
      }
    });
  }

  // Si se cambia un favorito en otra pestaña, esta pestaña se actualiza sola.
  window.addEventListener("storage", function (evento) {
    if (evento.key === CLAVE || evento.key === null) notificar();
  });

  // ---------- Botón de corazón ----------
  function crearIcono() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const camino = document.createElementNS(ns, "path");
    camino.setAttribute("d", "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z");
    svg.appendChild(camino);
    return svg;
  }

  // Ajusta el aspecto y los atributos de accesibilidad según el estado actual.
  function pintar(boton) {
    const activo = existe(boton.dataset.favoritoId);
    boton.classList.toggle("activo", activo);
    boton.setAttribute("aria-pressed", activo ? "true" : "false");
    boton.title = activo ? "Quitar de favoritos" : "Añadir a favoritos";
  }

  function pintarTodos() {
    document.querySelectorAll(".btn-favorito[data-favorito-id]").forEach(pintar);
  }

  function crearBoton(juego) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "btn-favorito btn-favorito-caja";
    boton.dataset.favoritoId = String(juego.id);
    boton.setAttribute("aria-label", "Guardar " + juego.nombre + " en favoritos");
    boton.appendChild(crearIcono());
    boton.addEventListener("click", function () { alternar(juego.id); });
    pintar(boton);
    return boton;
  }

  window.Favoritos = {
    obtener: leer,
    existe: existe,
    agregar: agregar,
    quitar: quitar,
    alternar: alternar,
    alCambiar: alCambiar,
    crearBoton: crearBoton
  };
})();
