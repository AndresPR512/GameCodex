// HU-16 — Tops y recomendaciones editoriales de GameCodex.
//
// Cada juego se guarda con su "juegoId" y su nombre exacto del catálogo
// (js/juegos.js). El nombre, la imagen, los géneros y el enlace a la ficha
// salen de allí. recomendaciones.js comprueba que el id y el nombre coincidan;
// si el catálogo cambia de ids, busca el juego por nombre.
//
// Para agregar un juego a un top: { juegoId, juego, firma, motivo }
//   - juegoId: el "id" del juego en juegos.js.
//   - juego:   el nombre tal como aparece en juegos.js.
//   - firma:   opcional; quién lo recomienda (si se omite se muestra
//              "Recomendación del equipo GameCodex").
//   - motivo:  la opinión del equipo.
// Si "ranking" es true la lista va numerada; si es false es una selección
// sin posiciones.

const tops = [
  {
    id: "favoritos-del-equipo",
    titulo: "Favoritos del equipo de GameCodex",
    descripcion: "Los juegos que más nos gustan: tres favoritos de todo el equipo y la elección personal de cada integrante.",
    ranking: true,
    items: [
      {
        juegoId: 1,
        juego: "Minecraft",
        firma: "Favorito general del equipo",
        motivo: "Un juego que destaca por la libertad que ofrece. Construir, explorar, sobrevivir o crear cualquier cosa que imagines hace que cada partida sea diferente. Su versatilidad permite que todos encuentren su propia forma de disfrutarlo."
      },
      {
        juegoId: 84,
        juego: "Super Smash Bros. Ultimate",
        firma: "Favorito general del equipo",
        motivo: "Una celebración de los videojuegos que reúne personajes de numerosas franquicias. Su variedad de luchadores, escenarios y modos de juego lo convierte en una experiencia ideal tanto para competir como para compartir con amigos."
      },
      {
        juegoId: 72,
        juego: "The Legend of Zelda: Breath of the Wild",
        firma: "Favorito general del equipo",
        motivo: "Una aventura que destaca por la libertad de exploración y la creatividad. Su enorme mundo permite descubrir secretos, resolver desafíos y experimentar con diferentes maneras de superar los obstáculos."
      },
      {
        juegoId: 88,
        juego: "Xenoblade Chronicles 2",
        firma: "Favorito de Andrés",
        motivo: "Una aventura de rol que destaca por su mundo de titanes, sus personajes y una historia llena de momentos memorables. Su sistema de combate y exploración ofrecen una experiencia extensa para quienes disfrutan de los RPG."
      },
      {
        juegoId: 2,
        juego: "Hollow Knight",
        firma: "Favorito de Adrián",
        motivo: "Un metroidvania que combina exploración, combates exigentes y una ambientación misteriosa. Su mundo interconectado, sus jefes y su dirección artística hacen que descubrir cada rincón sea una experiencia especial."
      },
      {
        juegoId: 3,
        juego: "Hollow Knight: Silksong",
        firma: "Favorito de Juan",
        motivo: "La continuación de la aventura en el universo de Hollow Knight, esta vez siguiendo a Hornet. Presenta nuevos escenarios, enemigos y desafíos que amplían la experiencia de exploración y combate."
      },
      {
        juegoId: 196,
        juego: "Brawl Stars",
        firma: "Favorito de Eric",
        motivo: "Un juego multijugador que destaca por sus partidas rápidas y variedad de modos. Su amplio catálogo de personajes y habilidades permite experimentar diferentes estilos de juego y competir con amigos."
      },
      {
        juegoId: 94,
        juego: "Splatoon 3",
        firma: "Favorito de Mario",
        motivo: "Un shooter multijugador que cambia las reglas del género al utilizar tinta para combatir y controlar territorio. Sus partidas dinámicas, variedad de armas y modos competitivos ofrecen una experiencia muy divertida."
      }
    ]
  },
  {
    id: "jugar-con-amigos",
    titulo: "Mejores juegos para jugar con amigos",
    descripcion: "Juegos ideales para compartir con otras personas, ya sea cooperando, compitiendo o simplemente pasando un buen rato. Incluye experiencias locales y multijugador en línea.",
    ranking: false,
    items: [
      {
        juegoId: 40,
        juego: "It Takes Two",
        motivo: "Se juega obligatoriamente entre dos y cada nivel cambia de mecánica. Es una aventura cooperativa muy ingeniosa que fue premiada como Juego del Año en 2021."
      },
      {
        juegoId: 54,
        juego: "Mario Kart 8 Deluxe",
        motivo: "Fácil de aprender para cualquiera, con ayudas de conducción para quienes no tienen experiencia. Sus carreras siempre terminan en risas, adelantamientos inesperados y reclamos por los objetos."
      },
      {
        juegoId: 84,
        juego: "Super Smash Bros. Ultimate",
        motivo: "Reúne personajes de muchas franquicias en un mismo ring. Es perfecto para organizar torneos entre amigos, incluso si no todos conocen los juegos de origen."
      },
      {
        juegoId: 56,
        juego: "Super Mario Party Jamboree",
        motivo: "Reúne a tus amigos para competir en tableros y decenas de minijuegos. Sus partidas están llenas de giros inesperados que pueden cambiar al ganador en cualquier momento."
      },
      {
        juegoId: 10,
        juego: "Among Us",
        motivo: "Deducción social en una nave espacial: acusaciones, mentiras y discusiones para descubrir quiénes son los impostores. Es especialmente divertido cuando todos participan en las reuniones."
      },
      {
        juegoId: 44,
        juego: "Fall Guys",
        motivo: "Compite contra decenas de jugadores en carreras de obstáculos y desafíos disparatados. Sus pruebas son fáciles de entender y generan momentos muy divertidos."
      },
      {
        juegoId: 42,
        juego: "PEAK",
        motivo: "Escala una montaña generada de forma procedural junto a tus amigos. Tendrán que administrar su resistencia, compartir suministros y coordinarse para alcanzar la cima."
      },
      {
        juegoId: 43,
        juego: "R.E.P.O.",
        motivo: "Forma un equipo para explorar lugares abandonados, recolectar objetos valiosos y escapar de criaturas peligrosas. Combina cooperación, tensión y situaciones bastante cómicas."
      }
    ]
  },
  {
    id: "buenas-historias",
    titulo: "Videojuegos con buenas historias",
    descripcion: "Hay videojuegos que van más allá de su jugabilidad y consiguen contar historias capaces de emocionar, sorprender y dejar huella. Esta selección reúne aventuras con personajes memorables, conflictos interesantes y mundos cuya narrativa hace que cada momento tenga un significado.",
    ranking: false,
    items: [
      {
        juegoId: 119,
        juego: "The Last of Us Part I",
        motivo: "En un mundo devastado por una infección que ha transformado a gran parte de la humanidad, Joel recibe la misión de escoltar a Ellie, una adolescente que podría tener una importancia enorme para el futuro de la humanidad. Lo que comienza como un trabajo de supervivencia termina convirtiéndose en un viaje que desarrolla una relación muy particular entre ambos personajes. Uno de sus mayores aciertos es mostrar cómo las experiencias compartidas, las pérdidas y las decisiones difíciles pueden cambiar profundamente a una persona. Es una historia que explora el afecto, la confianza, el miedo y hasta dónde alguien estaría dispuesto a llegar por otra persona."
      },
      {
        juegoId: 148,
        juego: "Detroit: Become Human",
        motivo: "En un futuro donde los androides forman parte de la vida cotidiana, tres de ellos comienzan a desarrollar comportamientos y emociones que los llevan a cuestionar el propósito para el que fueron creados. La historia sigue a Connor, Kara y Markus, cada uno con circunstancias, objetivos y conflictos muy diferentes. Lo interesante es que el jugador no se limita a observar sus historias: debe tomar decisiones que pueden cambiar las relaciones entre los personajes, provocar consecuencias inesperadas e incluso determinar quién sobrevive. Además, plantea preguntas sobre la libertad, la identidad, la discriminación y lo que realmente significa ser humano. Es especialmente recomendable para quienes disfrutan de historias interactivas donde sus decisiones importan."
      },
      {
        juegoId: 116,
        juego: "God of War (2018)",
        motivo: "Después de dejar atrás su pasado en la mitología griega, Kratos vive en las tierras de la mitología nórdica junto a su hijo Atreus. Tras la muerte de Faye, ambos emprenden un viaje para cumplir su último deseo: esparcir sus cenizas desde la montaña más alta de los reinos. Sin embargo, el verdadero centro de la historia no es solamente la aventura, sino la relación entre un padre que intenta controlar su ira y un hijo que busca comprender quién es y ganarse su respeto. A medida que avanzan, ambos deben aprender a confiar el uno en el otro mientras enfrentan amenazas y descubren más sobre su propio pasado. La evolución de Kratos es uno de sus mayores atractivos, pues muestra una faceta mucho más humana y vulnerable de un personaje que anteriormente era conocido principalmente por su violencia."
      },
      {
        juegoId: 149,
        juego: "Final Fantasy VII Remake",
        motivo: "La historia nos lleva a Midgar, una enorme ciudad controlada por Shinra, una corporación que utiliza la energía vital del planeta para mantener su poder. Allí conocemos a Cloud Strife, un antiguo miembro de una unidad militar de élite que trabaja como mercenario y termina colaborando con Avalancha, un grupo que busca detener la explotación de los recursos del planeta. A través de Cloud y sus compañeros, la historia desarrolla temas como la amistad, la identidad, los recuerdos y las consecuencias de las acciones de una sociedad que prioriza el progreso sobre el bienestar de los demás. Uno de sus puntos más fuertes es la construcción de sus personajes y las relaciones que se desarrollan entre ellos. También destaca por ampliar considerablemente los acontecimientos de Midgar respecto al juego original, dando más espacio para conocer a sus habitantes y comprender sus conflictos."
      },
      {
        juegoId: 127,
        juego: "Ghost of Tsushima",
        motivo: "Ambientado durante la invasión mongola de la isla de Tsushima, el juego sigue a Jin Sakai, un samurái que debe enfrentarse a una amenaza que supera las fuerzas de los guerreros tradicionales. Ante la posibilidad de perder su hogar y a su gente, Jin comienza a cuestionar las enseñanzas bajo las que fue criado y los principios que siempre ha defendido. Su conflicto principal gira alrededor del honor, la tradición y la necesidad de adaptarse para proteger aquello que considera importante. También desarrolla su relación con su tío, Shimura, quien representa los valores tradicionales del samurái y sirve como contraste frente a la transformación de Jin. Es una historia que muestra cómo las circunstancias pueden obligar a una persona a replantearse sus propias convicciones."
      },
      {
        juegoId: 160,
        juego: "Red Dead Redemption 2",
        motivo: "Ambientado en 1899, durante los últimos años del Viejo Oeste, seguimos a Arthur Morgan, uno de los miembros más importantes de la banda de forajidos liderada por Dutch van der Linde. Después de un robo fallido, el grupo se ve obligado a escapar constantemente mientras las autoridades y sus propios conflictos internos amenazan con destruirlo. Lo que hace especial a esta historia es que no se centra únicamente en los delitos y las aventuras de una banda, sino en las relaciones entre sus integrantes, sus ideales y la manera en que cada uno enfrenta un mundo que está cambiando. Arthur comienza a cuestionar su propia forma de vivir y la lealtad que siente hacia las personas que considera su familia. Es una narrativa que aborda temas como la redención, la lealtad, la libertad y las consecuencias de nuestras decisiones, con un desarrollo de personajes que se construye a lo largo de toda la aventura."
      },
      {
        juegoId: 33,
        juego: "Disco Elysium: The Final Cut",
        motivo: "En esta aventura interpretas a un detective que despierta en una habitación de hotel sin recordar prácticamente nada de su pasado y que debe investigar un asesinato en la ciudad de Revachol. A medida que avanza la investigación, también comienza a reconstruir su identidad, sus relaciones y las decisiones que lo llevaron hasta esa situación. Su narrativa destaca por la enorme importancia de los diálogos y las decisiones, ya que el jugador puede desarrollar la personalidad del protagonista de distintas maneras. Incluso sus propios pensamientos y habilidades intervienen en las conversaciones, creando conflictos internos que pueden resultar tan interesantes como la investigación principal. Aborda temas como la identidad, los errores personales, la política, la sociedad y la posibilidad de cambiar después de haber tocado fondo. Es una propuesta especialmente recomendable para quienes disfrutan de historias profundas y diálogos bien desarrollados."
      },
      {
        juegoId: 9,
        juego: "Clair Obscur: Expedition 33",
        motivo: "En un mundo de fantasía inspirado en la Francia de la Belle Époque, la humanidad vive bajo una amenaza constante: cada año, una misteriosa figura conocida como la Pintora escribe un número en un monolito y todas las personas que tienen esa edad desaparecen. Cuando llega el turno del número 33, un grupo de expedicionarios emprende una última misión para intentar detenerla y acabar con ese ciclo. La historia no solamente gira alrededor de salvar a la humanidad, sino también de los vínculos que se forman entre los integrantes del grupo, sus motivaciones y la manera en que enfrentan un destino aparentemente inevitable. Uno de sus elementos más interesantes es cómo utiliza el misterio de su mundo para generar preguntas sobre la vida, la pérdida, la esperanza y el significado de seguir adelante cuando el tiempo parece estar en contra. Su presentación artística y su banda sonora también contribuyen enormemente a transmitir las emociones de la historia."
      }
    ]
  },
  {
    id: "principiantes",
    titulo: "Recomendados para principiantes",
    descripcion: "Juegos accesibles, fáciles de comprender y divertidos para quienes están comenzando en el mundo de los videojuegos o buscan experiencias que no requieran demasiada experiencia previa.",
    ranking: false,
    items: [
      {
        juegoId: 52,
        juego: "Super Mario Bros. Wonder",
        motivo: "Un plataformas lleno de color y de ideas ingeniosas que fue premiado como uno de los mejores juegos de 2023. Sus controles son sencillos y cada nivel introduce sorpresas."
      },
      {
        juegoId: 121,
        juego: "Astro Bot",
        motivo: "Una aventura de plataformas llena de creatividad, color y referencias a la historia de PlayStation. Sus controles intuitivos y niveles variados lo convierten en una excelente opción para principiantes. Fue premiado como Juego del Año en 2024."
      },
      {
        juegoId: 101,
        juego: "Animal Crossing: New Horizons",
        motivo: "Sin presión ni objetivos obligatorios: puedes decorar tu isla, pescar, recolectar objetos y conocer a tus vecinos a tu propio ritmo."
      },
      {
        juegoId: 1,
        juego: "Minecraft",
        motivo: "Cada jugador decide qué hacer: construir, explorar o sobrevivir. Su libertad y variedad de actividades permiten disfrutarlo de muchas maneras diferentes."
      },
      {
        juegoId: 38,
        juego: "Slime Rancher",
        motivo: "Cría slimes de colores en un planeta lejano mientras exploras y amplías tu rancho. Es relajado y encantador, con un ritmo tranquilo que permite aprender poco a poco."
      },
      {
        juegoId: 4,
        juego: "Stardew Valley",
        motivo: "Administra tu propia granja, cultiva alimentos, pesca y conoce a los habitantes del pueblo. Es una experiencia tranquila que permite avanzar sin prisas."
      },
      {
        juegoId: 44,
        juego: "Fall Guys",
        motivo: "Participa en competencias de obstáculos con controles sencillos y pruebas fáciles de entender. No necesitas experiencia previa para comenzar a divertirte."
      },
      {
        juegoId: 54,
        juego: "Mario Kart 8 Deluxe",
        motivo: "Un juego de carreras accesible para jugadores de cualquier edad. Sus controles sencillos y opciones de asistencia permiten disfrutarlo incluso sin experiencia en juegos de conducción."
      }
    ]
  },
  {
    id: "mundo-abierto",
    titulo: "Mejores juegos de mundo abierto",
    descripcion: "Aventuras que ofrecen grandes mundos para explorar libremente, descubrir secretos, completar actividades secundarias y perderse durante horas sin necesidad de seguir siempre la historia principal.",
    ranking: false,
    items: [
      {
        juegoId: 72,
        juego: "The Legend of Zelda: Breath of the Wild",
        motivo: "Hyrule se puede recorrer con una libertad enorme y cada colina invita a descubrir algo nuevo. Su exploración y sus posibilidades redefinieron lo que podía ofrecer un mundo abierto."
      },
      {
        juegoId: 73,
        juego: "The Legend of Zelda: Tears of the Kingdom",
        motivo: "Retoma el mundo de la entrega anterior y añade el cielo y el subsuelo, además de herramientas para construir tus propios inventos. Es una experiencia que recompensa constantemente la creatividad."
      },
      {
        juegoId: 158,
        juego: "Grand Theft Auto V",
        motivo: "Los Santos es una ciudad llena de vida, con tres protagonistas muy distintos y una enorme cantidad de actividades para realizar más allá de la historia principal."
      },
      {
        juegoId: 122,
        juego: "Marvel's Spider-Man",
        motivo: "Balancearse por Nueva York es una de las mejores sensaciones de movimiento que ofrece un videojuego. Su mundo permite explorar la ciudad, detener crímenes y descubrir actividades por todas partes."
      },
      {
        juegoId: 126,
        juego: "Horizon Forbidden West",
        motivo: "Aloy recorre un oeste lleno de máquinas gigantes y paisajes espectaculares. Su mundo ofrece una gran variedad de escenarios, secretos y actividades para descubrir."
      },
      {
        juegoId: 160,
        juego: "Red Dead Redemption 2",
        motivo: "Su enorme mundo representa el viejo oeste con un nivel impresionante de detalle. Puedes explorar pueblos, bosques y montañas, además de encontrar personajes y acontecimientos inesperados."
      },
      {
        juegoId: 178,
        juego: "The Elder Scrolls V: Skyrim",
        motivo: "Un mundo de fantasía repleto de ciudades, mazmorras, criaturas y misiones. Puedes desarrollar a tu personaje como quieras y explorar prácticamente a tu propio ritmo."
      },
      {
        juegoId: 186,
        juego: "Cyberpunk 2077",
        motivo: "Explora Night City, una enorme metrópolis futurista llena de distritos, personajes y actividades. Sus misiones, posibilidades de personalización y ambiente hacen que sea fácil perderse durante horas."
      }
    ]
  }
];