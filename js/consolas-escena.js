/* ==========================================================================
   GameCodex — consolas-escena.js (HU-14)
   Introducción con parallax: la "cámara" avanza por un túnel mientras haces
   scroll y pasan objetos 3D de cada plataforma (PC, consola tipo PlayStation,
   consola tipo Xbox, portátil tipo Switch y celular con control).
   Los objetos se arman solo con CSS 3D (cajas con seis caras), sin librerías
   ni logos de marcas. Las tarjetas siguen más abajo, en consolas.js.
   Todo va dentro de una función para no chocar con los nombres de consolas.js.
   ========================================================================== */

(function () {

  /* ---------- 1. Referencias y ajustes ---------- */
  const escena = document.getElementById("escena");
  const mundo = document.getElementById("escena-mundo");
  const datos = document.getElementById("escena-datos");
  const puntos = document.getElementById("escena-puntos");

  // Si falta algo del HTML, la página queda como un banner normal
  if (!escena || !mundo || !datos || !puntos) return;

  // Con movimiento reducido no hay parallax: se deja el banner simple
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const nombreDato = datos.querySelector(".escena-dato-nombre");
  const fraseDato = datos.querySelector(".escena-dato-frase");

  const INICIO = 1000;            // distancia del primer objeto a la cámara
  const SEPARACION = 750;         // distancia entre un objeto y el siguiente
  const FOCO = -150;              // profundidad donde el objeto queda al centro
  const RECORRIDO_TOTAL = 4500;   // cuánto avanza la cámara en todo el scroll
  const PERSPECTIVA = 900;        // debe ser igual a "perspective" de .escena-camara en consolas.css

  /* ---------- 2. Los objetos 3D ----------
     Cada pieza es [ancho, alto, fondo, x, y, z, clases, giro] en píxeles (giro es opcional).
     Las clases (chasis, blanca, negra, pantalla, torre...) dan el aspecto en consolas.css. */
  const OBJETOS = [
    {
      id: "pc", nombre: "PC", color: "--color-secondary", lado: -1, y: 10,
      frase: "Libertad total: tú eliges el hardware, la tienda y los controles.",
      partes: [
        [140, 260, 120, -120, 0, 0, "chasis torre"],
        [270, 165, 14, 60, -40, 0, "chasis pantalla"],
        [16, 80, 16, 60, 70, 0, "chasis"],
        [100, 8, 70, 60, 114, 0, "chasis"],
        [220, 8, 76, 50, 150, 90, "chasis teclado"]
      ]
    },
    {
      id: "playstation", nombre: "PlayStation", color: "--epic-2", lado: 1, y: 0,
      frase: "Grandes aventuras para un jugador, con historias de cine.",
      partes: [
        [64, 270, 190, 0, 0, 0, "blanca"],
        [10, 278, 198, 0, 0, 0, "negra"],
        [96, 8, 130, 0, 139, 0, "chasis"],
        [128, 18, 80, 0, 158, 150, "blanca mando"],
        [32, 46, 72, -54, 180, 150, "blanca mando", "12deg"],
        [32, 46, 72, 54, 180, 150, "blanca mando", "-12deg"],
        [14, 7, 14, -30, 145, 150, "negra"],
        [14, 7, 14, 26, 145, 150, "negra"]
      ]
    },
    {
      id: "xbox", nombre: "Xbox", color: "--color-success", lado: -1, y: 10,
      frase: "Muchos juegos por suscripción y conexión con el mundo de PC.",
      partes: [
        [150, 250, 150, 0, 0, 0, "negra ventila"],
        [128, 18, 80, 0, 160, 150, "negra mando"],
        [32, 46, 72, -54, 182, 150, "negra mando", "12deg"],
        [32, 46, 72, 54, 182, 150, "negra mando", "-12deg"],
        [14, 7, 14, -30, 147, 150, "chasis"],
        [14, 7, 14, 26, 147, 150, "chasis"]
      ]
    },
    {
      id: "nintendo", nombre: "Nintendo", color: "--color-danger", lado: 1, y: 0,
      frase: "Diversión para todos, en la TV o en la palma de tu mano.",
      partes: [
        [300, 168, 16, 0, 0, 0, "negra pantalla"],
        [38, 168, 18, -170, 0, 0, "azul"],
        [38, 168, 18, 170, 0, 0, "roja"],
        [390, 12, 120, 0, 104, -50, "chasis"]
      ]
    },
    {
      id: "moviles", nombre: "Dispositivos móviles", color: "--epic-5", lado: -1, y: 0,
      frase: "Juegos en tu bolsillo, listos para cualquier momento.",
      partes: [
        [236, 106, 10, 0, 0, 0, "negra pantalla"],
        [60, 106, 22, -148, 0, 0, "negra mando"],
        [60, 106, 22, 148, 0, 0, "negra mando"]
      ]
    }
  ];

  /* ---------- 3. Construir los objetos ---------- */

  /* Una caja 3D: un contenedor con sus seis caras */
  function crearCaja(parte) {
    const caja = document.createElement("div");
    caja.className = "caja " + parte[6];
    caja.style.cssText =
      "--w:" + parte[0] + ";--h:" + parte[1] + ";--d:" + parte[2] +
      ";--x:" + parte[3] + ";--y:" + parte[4] + ";--z:" + parte[5] +
      ";--giro:" + (parte[7] || "0deg") + ";";
    ["frente", "atras", "izq", "der", "arriba", "abajo"].forEach(function (nombre) {
      const cara = document.createElement("div");
      cara.className = "cara " + nombre;
      caja.appendChild(cara);
    });
    return caja;
  }

  /* Un objeto completo: varias cajas, con una capa extra que lo hace flotar */
  function crearObjeto(definicion, indice) {
    const objeto = document.createElement("div");
    objeto.className = "objeto";

    const flota = document.createElement("div");
    flota.className = "objeto-flota";
    flota.style.animationDelay = (indice * -1.1) + "s";

    definicion.partes.forEach(function (parte) {
      flota.appendChild(crearCaja(parte));
    });
    objeto.appendChild(flota);
    mundo.appendChild(objeto);
    return objeto;
  }

  const objetos = OBJETOS.map(function (definicion, indice) {
    return { datos: definicion, z: -(INICIO + indice * SEPARACION), elemento: crearObjeto(definicion, indice) };
  });

  // Puntos de progreso (uno por plataforma)
  const listaPuntos = OBJETOS.map(function () {
    const punto = document.createElement("span");
    punto.className = "escena-punto";
    puntos.appendChild(punto);
    return punto;
  });

  /* ---------- 4. Actualizar la escena según el scroll ---------- */
  let pendiente = false;
  let activo = -1;

  function limitar(valor, minimo, maximo) {
    return Math.min(maximo, Math.max(minimo, valor));
  }

  function actualizar() {
    pendiente = false;

    // Progreso del scroll dentro de la escena: 0 al inicio, 1 al final
    const total = escena.offsetHeight - window.innerHeight;
    const recorrido = -escena.getBoundingClientRect().top;
    const p = total > 0 ? limitar(recorrido / total, 0, 1) : 0;
    escena.style.setProperty("--p", p.toFixed(4));

    const camara = p * RECORRIDO_TOTAL;
    const movil = window.innerWidth < 600;
    const escala = movil ? 0.72 : 1.3;
    // Separación lateral medida en pantalla: 40 % del ancho de la escena
    const lateral = mundo.parentElement.clientWidth * 0.4;

    let cercano = 0;
    let menorDistancia = Infinity;

    objetos.forEach(function (obj, i) {
      const rel = obj.z + camara;          // profundidad actual respecto a la cámara
      const d = rel - FOCO;                // 0 cuando está justo al centro
      const lejos = Math.min(1, Math.abs(d) / 800);

      // Entra desde un lado, se centra y sale girando
      // El factor compensa la perspectiva: lo lejano se ve más pequeño y se acercaría al centro
      const x = obj.datos.lado * lateral * lejos * ((PERSPECTIVA - rel) / PERSPECTIVA);
      const y = obj.datos.y;
      const giroY = 28 + d * 0.09;
      const giroX = -14 + d * 0.01;

      // Aparece de lejos y se desvanece al pasar junto a la cámara
      const opacidad = Math.min(limitar((rel + 1700) / 600, 0, 1), limitar((520 - rel) / 270, 0, 1));

      const el = obj.elemento;
      el.style.transform =
        "translate3d(" + x.toFixed(1) + "px," + y + "px," + rel.toFixed(1) + "px) " +
        "rotateX(" + giroX.toFixed(2) + "deg) rotateY(" + giroY.toFixed(2) + "deg) scale(" + escala + ")";
      el.style.setProperty("--op", opacidad.toFixed(3));
      el.style.visibility = opacidad < 0.01 ? "hidden" : "visible";

      if (Math.abs(d) < menorDistancia) {
        menorDistancia = Math.abs(d);
        cercano = i;
      }
    });

    // Texto de la plataforma que está al centro
    const visibilidad = limitar(1 - menorDistancia / 380, 0, 1);
    if (cercano !== activo) {
      activo = cercano;
      nombreDato.textContent = OBJETOS[cercano].nombre;
      fraseDato.textContent = OBJETOS[cercano].frase;
      escena.style.setProperty("--acento", "var(" + OBJETOS[cercano].color + ")");
      listaPuntos.forEach(function (punto, j) {
        punto.classList.toggle("activo", j === cercano);
      });
    }
    datos.style.setProperty("--dato", visibilidad.toFixed(3));
  }

  /* Pide una sola actualización por cuadro, para que el scroll sea fluido */
  function pedirActualizacion() {
    if (pendiente) return;
    pendiente = true;
    window.requestAnimationFrame(actualizar);
  }

  /* ---------- 5. Iniciar ---------- */
  escena.classList.add("activa");   // desde aquí la escena ocupa varias pantallas de alto
  actualizar();
  window.addEventListener("scroll", pedirActualizacion, { passive: true });
  window.addEventListener("resize", pedirActualizacion);

})();
