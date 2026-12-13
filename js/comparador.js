/* ==========================================================================
   GameCodex — comparador.js (HU-15)
   Compara dos plataformas de consolas.html, lado a lado.
   - Siempre hay dos plataformas elegidas y nunca la misma en las dos listas.
   - Marca las filas iguales, permite ver solo las diferencias y cambiar el orden.
   - Cada tarjeta de plataforma tiene un botón que la manda al comparador.
   Todo va dentro de una función para no chocar con los nombres de consolas.js.
   ========================================================================== */

(function () {

  /* ---------- 1. Datos ----------
     Los valores se contrastaron con los sitios oficiales de cada plataforma
     (ver "Fuentes de los datos" en la sección del comparador). No se incluyen
     precios porque cambian por país y por fecha. */
  const FILAS = [
    ["fabricante", "Fabricante"],
    ["equipo", "Equipo actual"],
    ["lanzamiento", "Lanzamiento"],
    ["tipo", "Tipo de equipo"],
    ["control", "Cómo se controla"],
    ["portatil", "¿Se puede jugar de forma portátil?"],
    ["online", "¿Necesita suscripción para jugar en línea?"],
    ["suscripcion", "Servicio de suscripción"],
    ["tienda", "Tienda de juegos"],
    ["anteriores", "Juegos de generaciones anteriores"],
    ["ampliar", "¿Se puede ampliar?"],
    ["ejemplos", "Juegos representativos"],
    ["ideal", "Ideal para"]
  ];

  /* "id" es el mismo de la tarjeta en consolas.html; "color" es una variable de variables.css */
  const PLATAFORMAS = [
    {
      id: "pc", nombre: "PC", icono: "🖥️", color: "--color-secondary",
      valores: {
        fabricante: "Varios fabricantes; el sistema es Windows, macOS o Linux",
        equipo: "Computadoras de escritorio y portátiles",
        lanzamiento: "No hay una fecha única: cambia con cada componente nuevo",
        tipo: "Computadora personalizable",
        control: "Teclado y mouse, o control",
        portatil: "Sí, en laptops y PC portátiles",
        online: "No, en general es gratuito",
        suscripcion: "Opcional: PC Game Pass, entre otras",
        tienda: "Steam, Epic Games Store, GOG y otras",
        anteriores: "Depende del juego y del sistema operativo",
        ampliar: "Sí, se pueden cambiar o añadir piezas",
        ejemplos: "Counter-Strike 2, Half-Life: Alyx, Stardew Valley, Minecraft",
        ideal: "Quienes buscan libertad, rendimiento y variedad"
      }
    },
    {
      id: "playstation", nombre: "PlayStation", icono: "🎮", color: "--epic-2",
      valores: {
        fabricante: "Sony Interactive Entertainment",
        equipo: "PlayStation 5 y PlayStation 5 Pro",
        lanzamiento: "PS5: noviembre de 2020. PS5 Pro: noviembre de 2024",
        tipo: "Consola de sobremesa",
        control: "Control DualSense, con vibración háptica y gatillos adaptativos",
        portatil: "No; con PlayStation Portal se juega a distancia desde la consola",
        online: "Sí, en la mayoría de los juegos",
        suscripcion: "PlayStation Plus (Essential, Extra y Premium)",
        tienda: "PlayStation Store",
        anteriores: "Compatible con la gran mayoría de los juegos de PS4",
        ampliar: "Solo el almacenamiento",
        ejemplos: "God of War Ragnarök, Marvel's Spider-Man 2, The Last of Us Part II, Astro Bot",
        ideal: "Quienes disfrutan de aventuras narrativas y gráficos de alto nivel"
      }
    },
    {
      id: "xbox", nombre: "Xbox", icono: "🟢", color: "--color-success",
      valores: {
        fabricante: "Microsoft",
        equipo: "Xbox Series X y Xbox Series S",
        lanzamiento: "Noviembre de 2020",
        tipo: "Consola de sobremesa",
        control: "Control inalámbrico de Xbox",
        portatil: "No; con Game Pass se puede jugar en la nube en otros dispositivos",
        online: "Sí, en la mayoría de los juegos",
        suscripcion: "Xbox Game Pass (Essential, Premium y Ultimate)",
        tienda: "Tienda de Xbox (Microsoft Store)",
        anteriores: "La mayoría de los juegos de Xbox One y juegos seleccionados de Xbox 360",
        ampliar: "Solo el almacenamiento",
        ejemplos: "Halo Infinite, Forza Horizon 5, Gears 5, Starfield",
        ideal: "Quienes quieren probar muchos juegos sin comprarlos uno por uno"
      }
    },
    {
      id: "nintendo", nombre: "Nintendo", icono: "🕹️", color: "--color-danger",
      valores: {
        fabricante: "Nintendo",
        equipo: "Nintendo Switch 2",
        lanzamiento: "Junio de 2025",
        tipo: "Consola híbrida: se juega en la TV o como portátil",
        control: "Joy-Con 2 desmontables o control Pro",
        portatil: "Sí; la consola es híbrida",
        online: "Sí, en la mayoría de los juegos",
        suscripcion: "Nintendo Switch Online",
        tienda: "Nintendo eShop",
        anteriores: "La mayoría de los juegos de Nintendo Switch; algunos pueden no ser compatibles",
        ampliar: "Solo el almacenamiento",
        ejemplos: "The Legend of Zelda: Tears of the Kingdom, Super Mario Odyssey, Mario Kart 8 Deluxe, Animal Crossing: New Horizons",
        ideal: "Quienes buscan diversión en familia y juegos para llevar a todas partes"
      }
    },
    {
      id: "moviles", nombre: "Dispositivos móviles", icono: "📱", color: "--epic-5",
      valores: {
        fabricante: "Muchas marcas; sistemas de Google (Android) y de Apple (iOS)",
        equipo: "Celulares y tabletas",
        lanzamiento: "No hay una fecha única: salen modelos nuevos cada año",
        tipo: "Dispositivo portátil de uso diario",
        control: "Pantalla táctil; algunos juegos aceptan un control externo",
        portatil: "Sí; son dispositivos portátiles",
        online: "No, en general es gratuito",
        suscripcion: "Opcional: Apple Arcade y Google Play Pass",
        tienda: "Google Play y App Store",
        anteriores: "Depende de la app y de la versión del sistema",
        ampliar: "No, se cambia el dispositivo completo",
        ejemplos: "Clash Royale, Among Us, Pokémon GO, Genshin Impact",
        ideal: "Quienes quieren jugar rápido y en cualquier lugar"
      }
    }
  ];

  /* ---------- 2. Referencias al HTML ---------- */
  const seccion = document.getElementById("comparar");
  const selectA = document.getElementById("comparar-a");
  const selectB = document.getElementById("comparar-b");
  const botonCambiar = document.getElementById("comparar-cambiar");
  const casillaDiferencias = document.getElementById("comparar-solo-dif");
  const resumen = document.getElementById("comparar-estado");
  const resultado = document.getElementById("comparar-resultado");

  // Si falta algo del HTML, no se hace nada
  if (!seccion || !selectA || !selectB || !botonCambiar || !casillaDiferencias || !resumen || !resultado) return;

  /* ¿El usuario prefiere menos movimiento? */
  const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 3. Funciones de ayuda ---------- */

  /* Crea un elemento con clase y texto en una sola línea */
  function crear(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto) elemento.textContent = texto;
    return elemento;
  }

  /* Texto sin tildes, mayúsculas ni espacios de más, para saber si dos datos son iguales */
  function normalizar(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function buscar(id) {
    return PLATAFORMAS.find(function (plataforma) { return plataforma.id === id; });
  }

  /* ---------- 4. Selectores ---------- */
  function llenarSelect(select) {
    PLATAFORMAS.forEach(function (plataforma) {
      const opcion = crear("option", "", plataforma.nombre);
      opcion.value = plataforma.id;
      select.appendChild(opcion);
    });
  }

  /* La plataforma elegida en un selector se desactiva en el otro: no se puede comparar una consigo misma */
  function actualizarOpciones() {
    selectA.querySelectorAll("option").forEach(function (opcion) {
      opcion.disabled = opcion.value === selectB.value;
    });
    selectB.querySelectorAll("option").forEach(function (opcion) {
      opcion.disabled = opcion.value === selectA.value;
    });
  }

  /* Garantiza dos plataformas válidas y distintas. "cambiado" es el selector que el usuario tocó. */
  function asegurarValidas(cambiado) {
    if (!buscar(selectA.value)) selectA.value = "playstation";
    if (!buscar(selectB.value)) selectB.value = "xbox";

    if (selectA.value === selectB.value) {
      const otro = cambiado === selectA ? selectB : selectA;
      const alternativa = PLATAFORMAS.find(function (p) { return p.id !== cambiado.value; });
      otro.value = alternativa.id;
    }
  }

  /* ---------- 5. Dibujar la comparación ---------- */
  function mostrar() {
    const a = buscar(selectA.value);
    const b = buscar(selectB.value);

    const tabla = crear("table", "comparador-tabla");
    tabla.setAttribute("role", "table");
    tabla.appendChild(crear("caption", "sr-only", "Comparación entre " + a.nombre + " y " + b.nombre));

    // Encabezado: una columna por plataforma, con su color
    const encabezado = crear("thead");
    const filaEncabezado = crear("tr");
    filaEncabezado.setAttribute("role", "row");
    const vacio = crear("th", "comparador-esquina", "Característica");
    vacio.scope = "col";
    vacio.setAttribute("role", "columnheader");
    filaEncabezado.appendChild(vacio);

    [a, b].forEach(function (plataforma) {
      const columna = crear("th", "comparador-columna");
      columna.scope = "col";
      columna.setAttribute("role", "columnheader");
      columna.style.setProperty("--acento", "var(" + plataforma.color + ")");
      const icono = crear("span", "comparador-icono", plataforma.icono);
      icono.setAttribute("aria-hidden", "true");
      columna.appendChild(icono);
      columna.appendChild(crear("span", "comparador-nombre", plataforma.nombre));
      filaEncabezado.appendChild(columna);
    });
    encabezado.appendChild(filaEncabezado);
    tabla.appendChild(encabezado);

    // Filas de características
    const cuerpo = crear("tbody");
    let iguales = 0;

    FILAS.forEach(function (fila) {
      const clave = fila[0];
      const valorA = a.valores[clave];
      const valorB = b.valores[clave];
      const igual = normalizar(valorA) === normalizar(valorB);
      if (igual) iguales++;

      const tr = crear("tr", igual ? "igual" : "");
      tr.setAttribute("role", "row");

      const etiqueta = crear("th", "comparador-etiqueta", fila[1]);
      etiqueta.scope = "row";
      etiqueta.setAttribute("role", "rowheader");
      if (igual) etiqueta.appendChild(crear("span", "comparador-igual", "Igual"));
      tr.appendChild(etiqueta);

      [[a, valorA], [b, valorB]].forEach(function (par) {
        const celda = crear("td", "", par[1]);
        celda.setAttribute("role", "cell");
        celda.dataset.etiqueta = par[0].nombre;   // se ve como título de cada dato en celular
        celda.style.setProperty("--acento", "var(" + par[0].color + ")");
        tr.appendChild(celda);
      });
      cuerpo.appendChild(tr);
    });
    tabla.appendChild(cuerpo);

    resultado.replaceChildren(tabla);

    // Aparición suave (se reinicia cada vez que cambia la comparación)
    resultado.classList.remove("actualizado");
    if (!reducirMovimiento) {
      void resultado.offsetWidth;
      resultado.classList.add("actualizado");
    }

    // Resumen para todos, también anunciado por lectores de pantalla
    const diferencias = FILAS.length - iguales;
    resumen.textContent =
      "Comparando " + a.nombre + " con " + b.nombre + ": " +
      iguales + (iguales === 1 ? " coincidencia" : " coincidencias") + " y " +
      diferencias + (diferencias === 1 ? " diferencia." : " diferencias.");
  }

  /* Un solo punto de entrada para actualizar todo */
  function actualizar(cambiado) {
    asegurarValidas(cambiado);
    actualizarOpciones();
    mostrar();
  }

  /* ---------- 6. Botones de las tarjetas ---------- */

  /* Pone la plataforma de una tarjeta como "A" y lleva al comparador */
  function elegirDesdeTarjeta(id) {
    // Si ya estaba como "B", se intercambian para no repetirla
    if (selectB.value === id) selectB.value = selectA.value;
    selectA.value = id;
    actualizar(selectA);
    seccion.scrollIntoView({ behavior: reducirMovimiento ? "auto" : "smooth", block: "start" });
  }

  function agregarBotonesEnTarjetas() {
    document.querySelectorAll(".plataforma-card").forEach(function (tarjeta) {
      const cuerpo = tarjeta.querySelector(".tarjeta-cuerpo");
      if (!cuerpo || !buscar(tarjeta.id)) return;

      const boton = crear("button", "plataforma-comparar", "Comparar con otra plataforma");
      boton.type = "button";
      boton.addEventListener("click", function () { elegirDesdeTarjeta(tarjeta.id); });
      cuerpo.appendChild(boton);
    });
  }

  /* ---------- 7. Iniciar ---------- */
  function iniciar() {
    llenarSelect(selectA);
    llenarSelect(selectB);
    selectA.value = "playstation";   // Por defecto nunca queda vacío
    selectB.value = "xbox";

    selectA.addEventListener("change", function () { actualizar(selectA); });
    selectB.addEventListener("change", function () { actualizar(selectB); });

    botonCambiar.addEventListener("click", function () {
      const guardado = selectA.value;
      selectA.value = selectB.value;
      selectB.value = guardado;
      actualizar(selectA);
    });

    casillaDiferencias.addEventListener("change", function () {
      resultado.classList.toggle("solo-diferencias", casillaDiferencias.checked);
    });

    agregarBotonesEnTarjetas();
    actualizar(selectA);
  }

  iniciar();

})();
