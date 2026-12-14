# GameCodex

**Tu enciclopedia gamer**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-663399?logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![Versión 1.0.0](https://img.shields.io/badge/versi%C3%B3n-1.0.0-7C3AED)
![Pruebas 243 de 243](https://img.shields.io/badge/pruebas-243%2F243%20aprobadas-34D399)

GameCodex es un sitio web sobre videojuegos para descubrir títulos, aprender sobre géneros y consolas, seguir recomendaciones y poner a prueba lo que sabes con una trivia. Es el proyecto semestral de la asignatura **Sistemas Colaborativos** de la **Universidad Tecnológica de Panamá**.

**Sitio publicado:** <https://andrespr512.github.io/GameCodex/>

## Contenido

- [Funcionalidades](#funcionalidades)
- [El catálogo en cifras](#el-catálogo-en-cifras)
- [Trivia](#trivia)
- [Tecnologías y arquitectura](#tecnologías-y-arquitectura)
- [Ejecución local](#ejecución-local)
- [Pruebas](#pruebas)
- [Rendimiento](#rendimiento)
- [Metodología de trabajo](#metodología-de-trabajo)
- [Equipo](#equipo)
- [Estado del proyecto](#estado-del-proyecto)

## Funcionalidades

| Sección | Qué ofrece |
|---|---|
| **Inicio** | Presentación, videojuegos destacados que se pueden renovar, accesos a las secciones y el botón «Sorpréndeme» para descubrir un título al azar. |
| **Catálogo** | Búsqueda, filtros por género y plataforma, ordenamiento por nombre, año o valoración y franja animada de portadas que se puede pausar. |
| **Ficha** | Datos del videojuego, valoración, botón de favorito y juegos similares. |
| **Favoritos** | Lista personal guardada en el navegador. |
| **Géneros** | Tarjetas por género con filtros, ejemplos del catálogo y portadas rotativas. |
| **Consolas y plataformas** | Introducción 3D que avanza con el desplazamiento, fichas de cinco plataformas y comparador lado a lado. |
| **Tops y recomendaciones** | Cinco listas editoriales del equipo. |
| **Curiosidades** | 40 curiosidades en cinco categorías, con buscador, y una sala de 20 trucos que se abre con el código Konami. |
| **Trivia** | Modo práctica y modo competitivo con ranking global. |

El sitio se adapta a móvil y escritorio, puede recorrerse con teclado y reduce las animaciones si el sistema lo pide.

## El catálogo en cifras

| Videojuegos | Géneros | Plataformas | Desarrolladoras | Años |
|:---:|:---:|:---:|:---:|:---:|
| 220 | 52 | 15 | 119 | 1996–2027 |

Seis de los títulos aparecen como «Próximamente».

## Trivia

| | Práctica | Competitivo |
|---|---|---|
| Preguntas por partida | 10, 20 o 30 | 20 (6 fáciles, 8 medias y 6 difíciles) |
| Banco | 120 preguntas (36 / 48 / 36) | Banco privado de 120 preguntas (36 / 48 / 36) |
| Corrección | En el navegador | En el servidor |
| Tiempo | Cronómetro informativo | Tiempo oficial medido por la base de datos |
| Conexión | Funciona sin red | Requiere Supabase |

- **Resultados:** puntuación, porcentaje, valoración y revisión de cada respuesta.
- **Ranking global:** TOP 10, clasificación general paginada y búsqueda por apodo.
- **Récord personal:** cada apodo conserva su mejor partida (más aciertos y, a igualdad, menos tiempo).

Más detalle en [docs/TRIVIA.md](docs/TRIVIA.md).

## Tecnologías y arquitectura

- **Frontend:** HTML5, CSS3 y JavaScript sin frameworks ni proceso de compilación. [Three.js](https://threejs.org/) para la escena 3D y Google Fonts para la tipografía.
- **Backend de la trivia competitiva:** Supabase, con PostgreSQL y una Edge Function en TypeScript sobre Deno.
- **Pruebas:** `node:test`, PGlite (PostgreSQL en memoria) y Chrome o Edge sin interfaz.
- **Publicación:** GitHub Pages.

El navegador solo usa la clave **publicable** de Supabase, que es pública por diseño. Las claves secretas y el banco competitivo no se guardan en el repositorio. Las reglas de la partida se ejecutan en el servidor ([SQL](supabase/sql/README.md) y [Edge Function](supabase/functions/README.md)).

```text
GameCodex/
├── *.html           Una página por sección
├── css/             variables.css y base.css compartidos, y un archivo por sección
├── js/              menu.js compartido, datos y lógica por sección
│   └── juegos.js    Catálogo de videojuegos
├── img/
│   ├── juegos/      Portadas WebP (1280 px) y miniaturas en mini/ (640 px)
│   └── curiosidades/
├── audio/           Música y efectos de la trivia
├── modelos/         Modelos 3D y sus créditos
├── supabase/        SQL, Edge Function y pruebas del backend
├── pruebas/         Pruebas del frontend
└── docs/            Documentación de la trivia
```

Para añadir un videojuego, agrega su registro en `js/juegos.js` y dos imágenes WebP con el mismo nombre: la portada (hasta 1280 px de ancho) en `img/juegos/` y su miniatura (640 px) en `img/juegos/mini/`.

## Ejecución local

No hace falta instalar dependencias para ver el sitio. Clona el repositorio y sírvelo con cualquier servidor estático:

```bash
git clone https://github.com/AndresPR512/GameCodex.git
cd GameCodex
python -m http.server 8000
```

Después abre <http://localhost:8000>. También sirve la extensión Live Server de Visual Studio Code. Si abres los archivos directamente, la escena 3D de Consolas no se carga.

## Pruebas

**Requisitos:** Node.js 22.18 o superior (verificado con Node.js 26) y, para las pruebas de navegador, Google Chrome o Microsoft Edge. Si el navegador está en otra ruta, indícala en `CHROME_PATH`; si no hay ninguno, esas pruebas se omiten.

```bash
npm ci
npm test               # todas
npm run test:front     # solo frontend
npm run test:sql       # solo SQL
npm run test:edge      # solo Edge Function
```

**Resultado de la versión 1.0.0: 243 pruebas aprobadas en 30 suites.** No se conectan con el proyecto real de Supabase y usan preguntas ficticias.

- **SQL y Edge Function:** el ejecutor de Node.js (`node:test`) prueba el SQL y el código reales sobre PGlite.
- **Frontend:** el mismo ejecutor, con Chrome o Edge sin interfaz para las pruebas de navegador. Las del modo competitivo usan además el backend local sobre PGlite.

## Rendimiento

### Imágenes

| Conjunto | Antes | Después | Reducción |
|---|---|---|---|
| Curiosidades (56 imágenes) | 49,48 MiB | 4,72 MiB | 90,5 % |
| Portadas completas (220) | 63,14 MiB | 23,05 MiB | 63,5 % |
| Portadas y miniaturas (440 archivos) | 63,14 MiB | 31,09 MiB | 50,8 % |

Las tarjetas cargan miniaturas; la ficha usa la portada completa y la escena de Inicio elige según la pantalla.

### Lighthouse, antes y después de optimizar el catálogo

| Página | Puntuación | FCP (s) | LCP (s) | CLS | Peso (MiB) |
|---|---|---|---|---|---|
| Inicio, móvil | 65 → **90** | 1,9 → 1,9 | 7,9 → 3,3 | 0,18 → 0,00 | 3,20 → 0,60 |
| Catálogo, móvil | 50 → **91** | 1,7 → 1,9 | 16,8 → 3,2 | 0,66 → 0,00 | 10,36 → 1,65 |
| Géneros, móvil | 86 → **99** | 1,7 → 1,7 | 1,7 → 1,7 | 0,25 → 0,00 | 1,46 → 0,42 |
| Inicio, escritorio | 85 → **99** | 0,7 → 0,7 | 1,5 → 0,9 | 0,21 → 0,00 | 3,20 → 0,60 |
| Catálogo, escritorio | 60 → **98** | 0,6 → 0,6 | 2,9 → 1,0 | 0,93 → 0,01 | 13,34 → 1,95 |
| Géneros, escritorio | 73 → **100** | 0,6 → 0,6 | 1,2 → 0,6 | 0,85 → 0,01 | 5,95 → 0,89 |

<sub>Lighthouse 13.8, mediana de tres ejecuciones, servidor local sin compresión. Son mediciones de laboratorio de la carga inicial; en el sitio publicado los valores pueden variar.</sub>

## Metodología de trabajo

- **Planificación:** mapa de historias de usuario (*User Story Mapping*) en Miro y priorización **MoSCoW**.
- **Seguimiento:** tablero de Trello con tareas y responsables.
- **Control de versiones:** Git y GitHub, con una rama por tarea, commits descriptivos e integración en `main` mediante Pull Requests revisados.

La guía de trabajo del equipo está en [CONTRIBUTING.md](CONTRIBUTING.md).

## Equipo

| Integrante | Responsabilidades |
|---|---|
| Andrés Paredes | Líder. Inicio, navegación, trivia y backend, pruebas e integración final. |
| Adrian Rosales | Catálogo, búsqueda, filtros y ordenamiento. |
| Juan Jaramillo | Fichas, juegos similares y favoritos. |
| Eric Núñez | Géneros, consolas, comparador y portadas en movimiento. |
| Mario González | Tops y recomendaciones, curiosidades y estilos base. |

## Estado del proyecto

**Versión 1.0.0: proyecto finalizado.** Las funcionalidades comprometidas están implementadas. Las historias opcionales (*Could Have*) que quedaron pendientes están fuera del alcance de esta versión.

## Créditos

Los modelos 3D se usan bajo licencia CC BY 4.0; sus autores figuran en [modelos/CREDITOS.md](modelos/CREDITOS.md). Las portadas, nombres y marcas de los videojuegos y plataformas pertenecen a sus respectivos propietarios y se muestran con fines académicos.
