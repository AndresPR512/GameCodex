document.addEventListener("DOMContentLoaded", () => {
  const SECUENCIA_KONAMI = [
    "UP",
    "UP",
    "DOWN",
    "DOWN",
    "LEFT",
    "RIGHT",
    "LEFT",
    "RIGHT",
    "B",
    "A"
  ];

  const SIMBOLOS = {
    UP: "↑",
    DOWN: "↓",
    LEFT: "←",
    RIGHT: "→",
    B: "B",
    A: "A",
    START: "START"
  };

  const ledEstado = document.getElementById("led-estado");
  const estadoSecuencia = document.getElementById("estado-secuencia");
  const mandoVirtual = document.getElementById("mando-virtual");
  const btnReiniciar = document.getElementById("btn-reiniciar-mando");
  const salaTrucos = document.getElementById("sala-trucos");
  const gridTrucos = document.getElementById("grid-trucos");

  if (!mandoVirtual || !ledEstado || !estadoSecuencia) return;

  const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");

  let indiceActual = 0;
  let desbloqueado = false;
  let trucosRenderizados = false;

  function actualizarLed(estado) {
    ledEstado.classList.remove("error", "exito");
    if (estado === "error") {
      ledEstado.classList.add("error");
      ledEstado.setAttribute("aria-label", "Luz roja activada");
    } else if (estado === "exito") {
      ledEstado.classList.add("exito");
      ledEstado.setAttribute("aria-label", "Código Konami correcto");
    } else {
      ledEstado.removeAttribute("aria-label");
    }
  }

  function renderizarSalaTrucos() {
    if (!salaTrucos || !gridTrucos || typeof TRUCOS_DATOS === "undefined") return;

    if (!trucosRenderizados) {
      const fragmento = document.createDocumentFragment();
      TRUCOS_DATOS.forEach((truco, indice) => {
        const card = document.createElement("article");
        card.className = "tarjeta-truco";
        card.style.setProperty("--orden", indice); // entrada escalonada (curiosidades.css)
        const tieneImagen = typeof truco.imagen === "string" && truco.imagen.trim() !== "";
        const mediaHtml = tieneImagen
          ? `<div class="truco-media">
               <img
                 src="${truco.imagen}"
                 alt="Referencia visual de ${truco.juego}"
                 class="truco-imagen"
                 loading="lazy"
                 onerror="this.closest('.truco-media').remove()"
               />
             </div>`
          : "";

        card.innerHTML = `
          ${mediaHtml}
          <div class="truco-cuerpo">
            <div class="truco-cabecera">
              <span class="truco-numero">#${String(truco.id).padStart(2, "0")}</span>
              <span class="truco-plataforma">${truco.plataforma}</span>
            </div>
            <h3>${truco.juego}</h3>
            <div class="truco-codigo">${truco.codigo}</div>
            <p class="truco-efecto">${truco.efecto}</p>
            ${truco.nota ? `<p class="truco-nota">Nota: ${truco.nota}</p>` : ""}
          </div>
        `;
        fragmento.appendChild(card);
      });
      gridTrucos.appendChild(fragmento);
      trucosRenderizados = true;
    }

    salaTrucos.hidden = false;
    salaTrucos.classList.remove("oculta");
    salaTrucos.scrollIntoView({ behavior: reducirMovimiento.matches ? "auto" : "smooth", block: "start" });
  }

  function reiniciarSecuencia(mensaje = "Esperando entrada...", limpiarLed = true) {
    indiceActual = 0;
    estadoSecuencia.textContent = mensaje;
    if (limpiarLed) {
      actualizarLed("neutro");
    }
  }

  function animarBoton(entrada) {
    const btn = mandoVirtual.querySelector(`[data-input="${entrada}"]`);
    if (!btn) return;
    btn.classList.add("pulsado");
    setTimeout(() => btn.classList.remove("pulsado"), 140);
  }

  function procesarEntrada(entrada) {
    if (!SIMBOLOS[entrada]) return;
    animarBoton(entrada);

    if (desbloqueado) {
      if (entrada === "START") {
        renderizarSalaTrucos();
      }
      return;
    }

    const esperado = SECUENCIA_KONAMI[indiceActual];

    if (entrada === esperado) {
      indiceActual += 1;
      actualizarLed("neutro");

      if (indiceActual === SECUENCIA_KONAMI.length) {
        desbloqueado = true;
        actualizarLed("exito");
        estadoSecuencia.textContent = "¡Correcto! Sala de trucos desbloqueada.";
        renderizarSalaTrucos();
      } else {
        const ingresados = SECUENCIA_KONAMI.slice(0, indiceActual)
          .map((paso) => SIMBOLOS[paso])
          .join(" ");
        estadoSecuencia.textContent = `Progreso (${indiceActual}/${SECUENCIA_KONAMI.length}): ${ingresados}`;
      }
    } else {
      indiceActual = 0;
      actualizarLed("error");
      estadoSecuencia.textContent = "Reiniciado · Progreso (0/10)";
    }
  }

  mandoVirtual.addEventListener("click", (e) => {
    const boton = e.target.closest("[data-input]");
    if (!boton) return;
    procesarEntrada(boton.dataset.input);
  });

  if (btnReiniciar) {
    btnReiniciar.addEventListener("click", () => {
      desbloqueado = false;
      if (salaTrucos) {
        salaTrucos.hidden = true;
        salaTrucos.classList.add("oculta");
      }
      reiniciarSecuencia();
    });
  }

  const MAPA_TECLAS = {
    ArrowUp: "UP",
    ArrowDown: "DOWN",
    ArrowLeft: "LEFT",
    ArrowRight: "RIGHT",
    b: "B",
    B: "B",
    a: "A",
    A: "A"
  };

  // El código también se puede teclear en cualquier parte de la página, sin
  // quitarle las teclas al buscador ni impedir el desplazamiento con las flechas.
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;

    const entrada = MAPA_TECLAS[e.key];
    if (!entrada) return;

    // Las flechas solo dejan de desplazar la página con el foco en el control
    const enElMando = mandoVirtual.contains(document.activeElement);
    if (enElMando && !desbloqueado && e.key.startsWith("Arrow")) {
      e.preventDefault();
    }

    // Mantener una tecla pulsada cuenta una sola vez
    if (e.repeat) return;
    // Fuera del control, una flecha suelta al leer no enciende la luz roja
    if (!enElMando && indiceActual === 0 && entrada !== SECUENCIA_KONAMI[0]) return;

    procesarEntrada(entrada);
  });
});
