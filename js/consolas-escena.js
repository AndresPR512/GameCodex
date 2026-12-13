/* ==========================================================================
   GameCodex — consolas-escena.js (HU-14)
   Introducción con parallax: la cámara avanza mientras haces scroll y pasan
   los modelos 3D de cada plataforma, dibujados con Three.js.
   - Los modelos .glb están en la carpeta modelos/ (ver modelos/CREDITOS.md).
   - Si un modelo no carga, se arma una versión con piezas (cajas) en su lugar.
   - Si Three.js no carga o hay movimiento reducido, queda el banner normal.
   Se carga como módulo (type="module"), así no choca con consolas.js.
   ========================================================================== */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/* ---------- 1. Referencias y ajustes ---------- */
const escena = document.getElementById("escena");
const mundo = document.getElementById("escena-mundo");
const datos = document.getElementById("escena-datos");
const puntos = document.getElementById("escena-puntos");
const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (escena && mundo && datos && puntos && !reducir) iniciarEscena();

function iniciarEscena() {
  const camaraCaja = mundo.parentElement;   // .escena-camara
  const nombreDato = datos.querySelector(".escena-dato-nombre");
  const fraseDato = datos.querySelector(".escena-dato-frase");

  const INICIO = 1000;            // distancia del primer objeto a la cámara
  const SEPARACION = 750;         // distancia entre un objeto y el siguiente
  const FOCO = -150;              // profundidad donde el objeto queda al centro
  const RECORRIDO_TOTAL = 4500;   // cuánto avanza la cámara en todo el scroll
  const PERSPECTIVA = 900;        // distancia de la cámara (1 unidad = 1 píxel en z = 0)

  /* Colores de variables.css */
  const css = getComputedStyle(document.documentElement);
  const color = function (nombre) { return new THREE.Color(css.getPropertyValue(nombre).trim() || "#888"); };

  /* ---------- 2. Las plataformas ----------
     modelos: archivos .glb con su tamaño (lado más largo, en px), posición y giro.
     respaldo: piezas que se arman si ese modelo no carga.
     partes: piezas que siempre se arman (para lo que no tiene modelo libre).
     Cada pieza es [ancho, alto, fondo, x, y, z, material, giro], y hacia abajo como en CSS. */
  const OBJETOS = [
    {
      id: "pc", nombre: "PC", color: "--color-secondary", lado: -1, y: 10,
      frase: "Libertad total: tú eliges el hardware, la tienda y los controles.",
      modelos: [
        { src: "modelos/pc.glb", tamano: 380, pos: [0, 0, 0], giro: [0, 0, 0], respaldo: [
          [140, 260, 120, -120, 0, 0, "torre"],
          [270, 165, 14, 60, -40, 0, "pantalla"],
          [16, 80, 16, 60, 70, 0, "chasis"],
          [100, 8, 70, 60, 114, 0, "chasis"],
          [220, 8, 76, 50, 150, 90, "teclado"]
        ] }
      ]
    },
    {
      id: "playstation", nombre: "PlayStation", color: "--epic-2", lado: 1, y: 0,
      frase: "Grandes aventuras para un jugador, con historias de cine.",
      modelos: [
        { src: "modelos/ps5.glb", tamano: 340, pos: [0, 0, 0], giro: [0, 0, 0], respaldo: [
          [64, 270, 190, 0, 0, 0, "blanca"],
          [10, 278, 198, 0, 0, 0, "negra"],
          [96, 8, 130, 0, 139, 0, "chasis"]
        ] }
      ]
    },
    {
      id: "xbox", nombre: "Xbox", color: "--color-success", lado: -1, y: 10,
      frase: "Muchos juegos por suscripción y conexión con el mundo de PC.",
      modelos: [
        { src: "modelos/xbox.glb", tamano: 320, pos: [0, 0, 0], giro: [0, 0, 0], respaldo: [
          [150, 250, 150, 0, 0, 0, "negra"]
        ] }
      ]
    },
    {
      id: "nintendo", nombre: "Nintendo", color: "--color-danger", lado: 1, y: 0,
      frase: "Diversión para todos, en la TV o en la palma de tu mano.",
      modelos: [
        { src: "modelos/nintendo_switch.glb", tamano: 400, pos: [0, 0, 0], giro: [0, 0, 0], respaldo: [
          [300, 168, 16, 0, 0, 0, "pantalla"],
          [38, 168, 18, -170, 0, 0, "azul"],
          [38, 168, 18, 170, 0, 0, "roja"]
        ] }
      ]
    },
    {
      id: "moviles", nombre: "Dispositivos móviles", color: "--epic-5", lado: -1, y: 0,
      frase: "Juegos en tu bolsillo, listos para cualquier momento.",
      modelos: [
        { src: "modelos/iphone_17_pro.glb", tamano: 300, pos: [0, 0, 0], giro: [0, 0, 0], respaldo: [
          [236, 106, 10, 0, 0, 0, "pantalla"]
        ] }
      ]
    }
  ];

  /* ---------- 3. Three.js: lienzo, cámara y luces ---------- */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (error) {
    return; // sin WebGL: queda el banner normal
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.className = "escena-lienzo";
  camaraCaja.appendChild(renderer.domElement);

  const escena3d = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena3d.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camara = new THREE.PerspectiveCamera(50, 1, 1, 6000);
  camara.position.set(0, 0, PERSPECTIVA);

  const luzClave = new THREE.DirectionalLight(0xffffff, 2.2);
  luzClave.position.set(300, 500, 900);
  escena3d.add(luzClave, new THREE.HemisphereLight(color("--color-secondary"), color("--color-bg"), 0.8));
  const luzAcento = new THREE.PointLight(color("--epic-4"), 3, 0, 0);
  luzAcento.position.set(-400, -100, 300);
  escena3d.add(luzAcento);

  /* ---------- 4. Materiales y piezas ---------- */
  function texturaPantalla() {
    const lienzo = document.createElement("canvas");
    lienzo.width = 256; lienzo.height = 144;
    const c = lienzo.getContext("2d");
    const degradado = c.createLinearGradient(0, 0, 0, 144);
    degradado.addColorStop(0, css.getPropertyValue("--epic-4").trim());
    degradado.addColorStop(0.7, css.getPropertyValue("--color-secondary").trim());
    degradado.addColorStop(1, css.getPropertyValue("--color-bg").trim());
    c.fillStyle = degradado; c.fillRect(0, 0, 256, 144);
    c.fillStyle = css.getPropertyValue("--color-accent").trim();
    c.beginPath(); c.arc(190, 46, 12, 0, Math.PI * 2); c.fill();
    const textura = new THREE.CanvasTexture(lienzo);
    textura.colorSpace = THREE.SRGBColorSpace;
    return textura;
  }
  const PANTALLA = texturaPantalla();

  function material(tipo) {
    const base = { roughness: 0.45, metalness: 0.2 };
    switch (tipo) {
      case "blanca": return new THREE.MeshStandardMaterial({ ...base, color: color("--color-text"), roughness: 0.35 });
      case "negra": return new THREE.MeshStandardMaterial({ ...base, color: color("--color-surface"), roughness: 0.3 });
      case "azul": return new THREE.MeshStandardMaterial({ ...base, color: color("--color-secondary") });
      case "roja": return new THREE.MeshStandardMaterial({ ...base, color: color("--color-danger") });
      case "torre": return new THREE.MeshStandardMaterial({ ...base, color: color("--color-bg"), emissive: color("--color-secondary"), emissiveIntensity: 0.12, metalness: 0.6 });
      case "teclado": return new THREE.MeshStandardMaterial({ ...base, color: color("--color-primary"), emissive: color("--color-primary"), emissiveIntensity: 0.4 });
      default: return new THREE.MeshStandardMaterial({ ...base, color: color("--color-surface-2"), metalness: 0.5 });
    }
  }

  function crearPieza(p) {
    let mats;
    if (p[6] === "pantalla") {
      const marco = material("negra");
      const frente = new THREE.MeshBasicMaterial({ map: PANTALLA });
      mats = [marco, marco, marco, marco, frente, marco];   // la cara 4 es el frente (+z)
    } else {
      mats = material(p[6]);
    }
    const pieza = new THREE.Mesh(new THREE.BoxGeometry(p[0], p[1], p[2]), mats);
    pieza.position.set(p[3], -p[4], p[5]);
    pieza.rotation.z = -THREE.MathUtils.degToRad(p[7] || 0);
    return pieza;
  }

  /* ---------- 5. Cargar modelos ---------- */
  const cargador = new GLTFLoader();
  cargador.setMeshoptDecoder(MeshoptDecoder);
  const cache = {};   // un archivo se descarga una sola vez aunque se use dos veces
  function cargar(src) {
    if (!cache[src]) cache[src] = cargador.loadAsync(src);
    return cache[src];
  }

  /* Ajusta un modelo: tamaño en px por su lado más largo y centrado en su posición */
  /* Caja que encierra el modelo, sin contar piezas sueltas enormes (suelos, fondos,
     cajas invisibles) que algunos archivos traen y que harían ver el modelo diminuto */
  function cajaDelModelo(modelo, def) {
    modelo.updateMatrixWorld(true);
    const piezas = [];
    modelo.traverse(function (nodo) {
      if (!nodo.isMesh || !nodo.visible) return;
      if ((def.ignorar || []).includes(nodo.name)) { nodo.visible = false; return; }
      const caja = new THREE.Box3().setFromObject(nodo, true);
      if (!caja.isEmpty()) piezas.push({ nodo: nodo, caja: caja, lado: caja.getSize(new THREE.Vector3()).length() });
    });
    if (piezas.length === 0) return new THREE.Box3().setFromObject(modelo);
    const lados = piezas.map(function (p) { return p.lado; }).sort(function (a, b) { return a - b; });
    const mediana = lados[Math.floor(lados.length / 2)];
    const total = new THREE.Box3();
    piezas.forEach(function (p) {
      // Una pieza 20 veces más grande que la mayoría no es parte de la consola: se oculta
      if (piezas.length > 3 && p.lado > mediana * 20) { p.nodo.visible = false; return; }
      total.union(p.caja);
    });
    return total;
  }

  function ajustar(modelo, def) {
    const caja = cajaDelModelo(modelo, def);
    const medida = caja.getSize(new THREE.Vector3());
    modelo.scale.setScalar(def.tamano / Math.max(medida.x, medida.y, medida.z));
    caja.copy(cajaDelModelo(modelo, def));
    const centro = caja.getCenter(new THREE.Vector3());
    modelo.position.sub(centro);
    const pivote = new THREE.Group();
    pivote.add(modelo);
    pivote.position.set(def.pos[0], -def.pos[1], def.pos[2]);
    pivote.rotation.set(def.giro[0], def.giro[1], def.giro[2]);
    return pivote;
  }

  /* Cada material propio, para cambiar la transparencia de un objeto sin tocar los demás */
  function prepararMateriales(grupo) {
    grupo.traverse(function (nodo) {
      if (!nodo.isMesh) return;
      nodo.material = Array.isArray(nodo.material)
        ? nodo.material.map(function (m) { return m.clone(); })
        : nodo.material.clone();
    });
  }

  let pendientes = 0;
  const objetos = OBJETOS.map(function (def, indice) {
    const raiz = new THREE.Group();
    const flota = new THREE.Group();
    raiz.add(flota);
    escena3d.add(raiz);

    (def.partes || []).forEach(function (p) { flota.add(crearPieza(p)); });
    (def.modelos || []).forEach(function (m) {
      pendientes++;
      cargar(m.src).then(function (gltf) {
        const copia = gltf.scene.clone(true);
        flota.add(ajustar(copia, m));
      }).catch(function () {
        console.warn("No se pudo cargar " + m.src + "; se usan piezas en su lugar.");
        m.respaldo.forEach(function (p) { flota.add(crearPieza(p)); });
      }).finally(function () {
        prepararMateriales(flota);
        if (--pendientes === 0) {
          pedirDibujo();
          escena.setAttribute("data-modelos-listos", "");
        }
      });
    });
    if (!def.modelos) prepararMateriales(flota);

    return { datos: def, z: -(INICIO + indice * SEPARACION), raiz: raiz, flota: flota, fase: indice * 1.1 };
  });

  // Puntos de progreso (uno por plataforma)
  const listaPuntos = OBJETOS.map(function () {
    const punto = document.createElement("span");
    punto.className = "escena-punto";
    puntos.appendChild(punto);
    return punto;
  });

  /* ---------- 6. Actualizar según el scroll ---------- */
  let activo = -1;
  let ancho = 0, alto = 0;

  function limitar(valor, minimo, maximo) {
    return Math.min(maximo, Math.max(minimo, valor));
  }

  function ajustarTamano() {
    const w = camaraCaja.clientWidth, h = camaraCaja.clientHeight;
    if (w === ancho && h === alto) return;
    ancho = w; alto = h;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    // Con este ángulo, 1 unidad en z = 0 mide 1 píxel (igual que la perspectiva CSS de antes)
    camara.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / PERSPECTIVA));
    camara.updateProjectionMatrix();
  }

  function ponerOpacidad(grupo, op) {
    grupo.traverse(function (nodo) {
      if (!nodo.isMesh) return;
      (Array.isArray(nodo.material) ? nodo.material : [nodo.material]).forEach(function (m) {
        // Solo es transparente mientras aparece o desaparece; así no se ven caras de adentro
        m.transparent = op < 0.99;
        m.opacity = op;
        m.depthWrite = true;
      });
    });
  }

  function actualizar(tiempo) {
    ajustarTamano();

    // Progreso del scroll dentro de la escena: 0 al inicio, 1 al final
    const total = escena.offsetHeight - window.innerHeight;
    const recorrido = -escena.getBoundingClientRect().top;
    const p = total > 0 ? limitar(recorrido / total, 0, 1) : 0;
    escena.style.setProperty("--p", p.toFixed(4));

    const avance = p * RECORRIDO_TOTAL;
    const escala = window.innerWidth < 600 ? 0.72 : 1.3;
    const lateral = ancho * 0.4;   // separación lateral: 40 % del ancho
    const grado = Math.PI / 180;

    let cercano = 0;
    let menorDistancia = Infinity;

    objetos.forEach(function (obj, i) {
      const rel = obj.z + avance;          // profundidad respecto a la cámara
      const d = rel - FOCO;                // 0 cuando está justo al centro
      const lejos = Math.min(1, Math.abs(d) / 800);

      // Entra desde un lado, se centra y sale girando
      const x = obj.datos.lado * lateral * lejos * ((PERSPECTIVA - rel) / PERSPECTIVA);
      const giroY = 28 + d * 0.09;
      const giroX = -14 + d * 0.01;
      const opacidad = Math.min(limitar((rel + 1700) / 600, 0, 1), limitar((520 - rel) / 270, 0, 1));

      obj.raiz.position.set(x, -obj.datos.y, rel);
      obj.raiz.rotation.set(-giroX * grado, -giroY * grado, 0);
      obj.raiz.scale.setScalar(escala);
      obj.raiz.visible = opacidad > 0.01;
      ponerOpacidad(obj.flota, opacidad);

      // Flotar suave (5 s por ciclo)
      const t = tiempo / 1000 * (Math.PI * 2 / 5) + obj.fase;
      obj.flota.position.y = Math.sin(t) * 8;
      obj.flota.rotation.z = Math.sin(t) * grado;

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
      listaPuntos.forEach(function (punto, j) { punto.classList.toggle("activo", j === cercano); });
    }
    datos.style.setProperty("--dato", visibilidad.toFixed(3));

    renderer.render(escena3d, camara);
  }

  /* ---------- 7. Bucle: solo dibuja mientras la escena se ve ---------- */
  let enPantalla = true;
  let animando = false;
  function bucle(tiempo) {
    if (!enPantalla || document.hidden) { animando = false; return; }
    actualizar(tiempo);
    window.requestAnimationFrame(bucle);
  }
  function pedirDibujo() {
    if (animando) return;
    animando = true;
    window.requestAnimationFrame(bucle);
  }
  new IntersectionObserver(function (entradas) {
    enPantalla = entradas[0].isIntersecting;
    if (enPantalla) pedirDibujo();
  }).observe(escena);
  document.addEventListener("visibilitychange", pedirDibujo);

  /* ---------- 8. Iniciar ---------- */
  escena.classList.add("activa");   // desde aquí la escena ocupa varias pantallas de alto
  pedirDibujo();
}
