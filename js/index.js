// GameCodex, HU-03: página de inicio.
// Estadísticas, videojuegos destacados, descubrimiento aleatorio y animaciones.
// Requiere js/juegos.js cargado antes. No hace peticiones a ningún servicio.

(function () {
  "use strict";

  // Selección inicial de destacados (ids de js/juegos.js), en este orden.
  const IDS_DESTACADOS = [48, 74, 159, 165, 3, 4];
  const CANTIDAD = IDS_DESTACADOS.length;
  const DURACION_CAMBIO = 260;   // igual que la transición de .inicio-lista en index.css
  const ESPERA_IMAGENES = 700;   // máximo que se esperan las portadas nuevas

  const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- 1. Datos ----------

  // Juegos con id y nombre, sin repetidos (ni por id ni por nombre).
  function juegosValidos() {
    if (typeof juegos === "undefined" || !Array.isArray(juegos)) return [];
    const ids = new Set();
    const nombres = new Set();
    return juegos.filter(function (juego) {
      if (!juego || !Number.isInteger(juego.id) || !juego.nombre) return false;
      const nombre = String(juego.nombre).trim().toLowerCase();
      if (ids.has(juego.id) || nombres.has(nombre)) return false;
      ids.add(juego.id);
      nombres.add(nombre);
      return true;
    });
  }

  const catalogo = juegosValidos();

  // Copia desordenada (Fisher-Yates)
  function mezclar(lista) {
    const copia = lista.slice();
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temporal = copia[i];
      copia[i] = copia[j];
      copia[j] = temporal;
    }
    return copia;
  }

  // Los elegidos; si alguno ya no existe, se completa al azar.
  function seleccionInicial() {
    const elegidos = IDS_DESTACADOS
      .map(function (id) { return catalogo.find(function (juego) { return juego.id === id; }); })
      .filter(Boolean);
    const resto = mezclar(catalogo.filter(function (juego) { return !elegidos.includes(juego); }));
    return elegidos.concat(resto).slice(0, CANTIDAD);
  }

  // Otros juegos distintos a los visibles; solo se repiten si no hay suficientes.
  function otraSeleccion(visibles) {
    const nuevos = mezclar(catalogo.filter(function (juego) { return !visibles.includes(juego); }));
    return nuevos.concat(mezclar(visibles)).slice(0, CANTIDAD);
  }

  // ---------- 2. Tarjetas de destacados ----------

  // Crea un elemento usando textContent (los datos nunca se insertan como HTML).
  function crear(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  }

  // Los juegos sin lanzar tienen valoracion -1 o 0: se muestra "Próximamente".
  function crearValoracion(juego) {
    const nota = Number(juego.valoracion);
    const bloque = crear("p", "inicio-juego-nota");
    if (!(nota > 0)) {
      bloque.appendChild(crear("span", "inicio-pronto", "Próximamente"));
      return bloque;
    }
    const llenas = Math.max(0, Math.min(5, Math.round(nota)));
    const estrellas = crear("span", "valoracion", "★".repeat(llenas) + "☆".repeat(5 - llenas));
    estrellas.setAttribute("aria-hidden", "true");
    bloque.appendChild(estrellas);
    bloque.appendChild(crear("span", "sr-only", "Valoración:"));
    bloque.appendChild(crear("span", "", nota.toFixed(1) + " / 5"));
    return bloque;
  }

  function crearPortada(juego) {
    const marco = crear("div", "inicio-juego-marco");
    const sinImagen = function () {
      marco.replaceChildren(crear("span", "inicio-juego-sin-imagen", "Imagen no disponible"));
    };
    if (!juego.imagen) {
      sinImagen();
      return marco;
    }
    const img = crear("img");
    img.alt = "Portada de " + juego.nombre;
    img.width = 640;
    img.height = 360;
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", sinImagen);
    img.src = juego.imagen;
    marco.appendChild(img);
    return marco;
  }

  function crearTarjeta(juego, posicion) {
    const item = crear("li", "inicio-item");
    item.style.setProperty("--orden", posicion);

    const tarjeta = crear("article", "tarjeta inicio-juego");
    tarjeta.appendChild(crearPortada(juego));

    const cuerpo = crear("div", "tarjeta-cuerpo inicio-juego-cuerpo");

    const titulo = crear("h3");
    const enlace = crear("a", "", juego.nombre);
    enlace.href = "ficha.html?id=" + encodeURIComponent(juego.id);
    titulo.appendChild(enlace);
    cuerpo.appendChild(titulo);

    const etiquetas = crear("div", "etiquetas");
    (juego.genero || []).slice(0, 2).forEach(function (genero) {
      etiquetas.appendChild(crear("span", "etiqueta", genero));
    });
    cuerpo.appendChild(etiquetas);

    const datos = [juego.anio].concat((juego.plataformas || []).slice(0, 3)).filter(Boolean);
    const extra = (juego.plataformas || []).length - 3;
    cuerpo.appendChild(crear("p", "inicio-juego-datos", datos.join(" · ") + (extra > 0 ? " +" + extra : "")));

    cuerpo.appendChild(crearValoracion(juego));
    tarjeta.appendChild(cuerpo);
    item.appendChild(tarjeta);
    return item;
  }

  function pintar(lista, seleccion) {
    lista.replaceChildren.apply(lista, seleccion.map(crearTarjeta));
  }

  // Descarga las portadas antes de mostrarlas para que no aparezcan en blanco.
  function precargar(seleccion) {
    const cargas = seleccion.map(function (juego) {
      const img = new Image();
      img.src = juego.imagen || "";
      return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
    });
    return Promise.race([Promise.all(cargas), esperar(ESPERA_IMAGENES)]);
  }

  function esperar(ms) {
    return new Promise(function (resolver) { setTimeout(resolver, ms); });
  }

  function iniciarDestacados() {
    const lista = document.getElementById("inicio-lista");
    const boton = document.getElementById("inicio-renovar");
    const anuncio = document.getElementById("inicio-anuncio");
    if (!lista || catalogo.length === 0) return;

    let visibles = seleccionInicial();
    let cambiando = false;
    pintar(lista, visibles);

    if (!boton || catalogo.length <= CANTIDAD) return;
    boton.hidden = false;

    boton.addEventListener("click", function () {
      // No se usa "disabled" para que el botón conserve el foco del teclado
      if (cambiando) return;
      cambiando = true;
      boton.setAttribute("aria-busy", "true");

      const siguientes = otraSeleccion(visibles);
      const animar = !reducirMovimiento.matches;
      if (animar) lista.classList.add("inicio-saliendo");

      Promise.all([precargar(siguientes), esperar(animar ? DURACION_CAMBIO : 0)]).then(function () {
        visibles = siguientes;
        pintar(lista, visibles);
        lista.classList.remove("inicio-saliendo");
        lista.classList.toggle("inicio-renovada", animar);
        if (anuncio) {
          anuncio.textContent = "Nueva selección: " +
            visibles.map(function (juego) { return juego.nombre; }).join(", ") + ".";
        }
        boton.removeAttribute("aria-busy");
        cambiando = false;
      });
    });
  }

  // ---------- 3. Descubrimiento aleatorio ----------

  function iniciarSorpresa() {
    const boton = document.getElementById("inicio-sorpresa");
    const alterna = document.getElementById("inicio-sorpresa-alterna");
    if (!boton || catalogo.length === 0) return;

    boton.hidden = false;
    if (alterna) alterna.hidden = true;

    boton.addEventListener("click", function () {
      const juego = catalogo[Math.floor(Math.random() * catalogo.length)];
      window.location.assign("ficha.html?id=" + encodeURIComponent(juego.id));
    });
  }

  // ---------- 4. Estadísticas ----------

  function contarDistintos(campo) {
    const valores = new Set();
    catalogo.forEach(function (juego) {
      (juego[campo] || []).forEach(function (valor) {
        const limpio = String(valor).trim().toLowerCase();
        if (limpio) valores.add(limpio);
      });
    });
    return valores.size;
  }

  function animarCifra(elemento, total) {
    const duracion = 1400;
    let inicio = null;
    function paso(ahora) {
      if (inicio === null) inicio = ahora;
      const avance = Math.min(1, (ahora - inicio) / duracion);
      elemento.textContent = Math.round(total * (1 - Math.pow(1 - avance, 3)));
      if (avance < 1) requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
  }

  function iniciarCifras() {
    const bloque = document.getElementById("inicio-cifras");
    if (!bloque || catalogo.length === 0) return;

    const totales = {
      juegos: catalogo.length,
      generos: contarDistintos("genero"),
      plataformas: contarDistintos("plataformas")
    };
    const animar = !reducirMovimiento.matches && "IntersectionObserver" in window;
    const contadores = [];

    bloque.querySelectorAll("[data-cifra]").forEach(function (dato) {
      const total = totales[dato.dataset.cifra];
      // El lector de pantalla recibe el total; el conteo es solo visual
      const visible = crear("span", "", animar ? "0" : String(total));
      visible.setAttribute("aria-hidden", "true");
      dato.replaceChildren(visible, crear("span", "sr-only", String(total)));
      contadores.push({ elemento: visible, total: total });
    });
    bloque.hidden = false;

    if (!animar) return;
    const observador = new IntersectionObserver(function (entradas) {
      if (!entradas.some(function (entrada) { return entrada.isIntersecting; })) return;
      observador.disconnect();
      contadores.forEach(function (c) { animarCifra(c.elemento, c.total); });
    }, { threshold: 0.4 });
    observador.observe(bloque);
  }

  // ---------- 5. Animaciones ----------

  // Aparición al hacer scroll. Sin JavaScript o con movimiento reducido todo se ve.
  function iniciarRevelado() {
    if (reducirMovimiento.matches || !("IntersectionObserver" in window)) return;

    const observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add("inicio-visible");
        observador.unobserve(entrada.target);
      });
    }, { threshold: 0.12 });

    const elementos = Array.from(document.querySelectorAll("[data-revelar], .inicio-item"));
    elementos.forEach(function (elemento) {
      elemento.classList.add("inicio-revelar");
      observador.observe(elemento);
    });
  }

  // Parallax del hero siguiendo el cursor (solo con mouse) y pausa fuera de pantalla.
  function iniciarHero() {
    const hero = document.querySelector(".inicio-hero");
    if (!hero) return;

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        hero.classList.toggle("inicio-pausado", !entradas[0].isIntersecting);
      }).observe(hero);
    }

    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const capas = hero.querySelectorAll("[data-profundidad]");
    let x = 0;
    let y = 0;
    let pendiente = false;

    function mover() {
      pendiente = false;
      capas.forEach(function (capa) {
        const fuerza = Number(capa.dataset.profundidad);
        capa.style.translate = (x * fuerza).toFixed(1) + "px " + (y * fuerza).toFixed(1) + "px";
      });
    }

    function pedir(nuevoX, nuevoY) {
      x = nuevoX;
      y = nuevoY;
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(mover);
    }

    hero.addEventListener("pointermove", function (evento) {
      if (reducirMovimiento.matches) return;
      const caja = hero.getBoundingClientRect();
      // De -1 a 1 respecto al centro del hero
      pedir(((evento.clientX - caja.left) / caja.width) * 2 - 1,
            ((evento.clientY - caja.top) / caja.height) * 2 - 1);
    });
    hero.addEventListener("pointerleave", function () { pedir(0, 0); });
  }

  // ---------- 6. Cuadrícula del hero ----------

  // Se dibuja en un <canvas>: animar con CSS un plano en perspectiva hacía
  // parpadear sus líneas. Aquí cada una conserva un grosor visible en pantalla.
  function iniciarRejilla() {
    const marco = document.querySelector(".inicio-rejilla");
    if (!marco) return;
    const lienzo = document.createElement("canvas");
    const ctx = lienzo.getContext("2d");
    if (!ctx) return;   // queda la cuadrícula estática de index.css
    const hero = marco.closest(".inicio-hero");

    // Las mismas medidas que la cuadrícula de index.css
    const CELDA = 56;
    const PERSPECTIVA = 420;
    const ANGULO = 58 * Math.PI / 180;
    const SEGUNDOS_POR_CELDA = 3.5;

    const estilo = getComputedStyle(document.documentElement);
    const colorHorizontal = estilo.getPropertyValue("--color-secondary").trim();
    const colorVertical = estilo.getPropertyValue("--color-primary").trim();

    let ancho = 0;
    let alto = 0;
    let largo = 0;      // profundidad del suelo antes de proyectarlo
    let visible = true;
    let cuadro = 0;

    // Cuánto se reduce un punto según su distancia al borde inferior
    function escala(distancia) {
      return PERSPECTIVA / (PERSPECTIVA + distancia * Math.sin(ANGULO));
    }
    function alturaEnPantalla(distancia) {
      return distancia * Math.cos(ANGULO) * escala(distancia);
    }

    function linea(x1, y1, x2, y2) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    function dibujar(tiempo) {
      const avance = reducirMovimiento.matches
        ? 0
        : ((tiempo / 1000 / SEGUNDOS_POR_CELDA) % 1) * CELDA;

      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, ancho, alto);

      // Verticales: convergen hacia el centro
      const centro = ancho / 2;
      const reduccion = escala(largo);
      ctx.strokeStyle = colorVertical;
      ctx.lineWidth = 1.25;
      ctx.globalAlpha = 0.5;
      for (let x = -ancho; x <= ancho; x += CELDA) {
        linea(centro + x, alto, centro + x * reduccion, 0);
      }

      // Horizontales: se acercan al espectador y se atenúan con la distancia
      ctx.strokeStyle = colorHorizontal;
      ctx.lineWidth = 1.5;
      // Empieza bajo el borde para que ninguna línea desaparezca de golpe
      for (let d = -avance; d < largo; d += CELDA) {
        const y = alto - alturaEnPantalla(d);
        ctx.globalAlpha = 0.16 * escala(d);
        linea(0, y, ancho, y);
      }

      // Desvanecido hacia el fondo (equivale a la máscara de la versión CSS)
      const degradado = ctx.createLinearGradient(0, 0, 0, alto - alturaEnPantalla(largo * 0.3));
      degradado.addColorStop(0, "transparent");
      degradado.addColorStop(1, "#000");
      ctx.globalCompositeOperation = "destination-in";
      ctx.globalAlpha = 1;
      ctx.fillStyle = degradado;
      ctx.fillRect(0, 0, ancho, alto);
    }

    function animar(tiempo) {
      dibujar(tiempo);
      cuadro = requestAnimationFrame(animar);
    }

    // Solo se anima si el hero está a la vista y no se pidió reducir movimiento
    function actualizar() {
      cancelAnimationFrame(cuadro);
      if (reducirMovimiento.matches) dibujar(0);
      else if (visible) cuadro = requestAnimationFrame(animar);
    }

    function medir() {
      const densidad = Math.min(window.devicePixelRatio || 1, 2);
      ancho = hero.clientWidth;
      largo = hero.clientHeight * 0.55;
      alto = Math.ceil(alturaEnPantalla(largo));
      lienzo.width = Math.round(ancho * densidad);
      lienzo.height = Math.round(alto * densidad);
      lienzo.style.height = alto + "px";
      ctx.setTransform(densidad, 0, 0, densidad, 0, 0);
      dibujar(performance.now());   // cambiar el tamaño borra el lienzo
    }

    marco.classList.add("inicio-rejilla-viva");
    marco.appendChild(lienzo);
    medir();
    actualizar();

    if ("ResizeObserver" in window) new ResizeObserver(medir).observe(hero);
    else window.addEventListener("resize", medir);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        visible = entradas[0].isIntersecting;
        actualizar();
      }).observe(hero);
    }
    reducirMovimiento.addEventListener("change", actualizar);
  }

  // ---------- 7. Inicio ----------
  iniciarCifras();
  iniciarDestacados();
  iniciarSorpresa();
  iniciarRevelado();
  iniciarHero();
  iniciarRejilla();
})();
