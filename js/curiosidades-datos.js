const CURIOSIDADES_DATOS = [
  // A. Términos y jerga (8)
  {
    id: 1,
    categoria: "Términos y jerga",
    titulo: "Metroidvania",
    imagen: "img/curiosidades/metroidvania.webp",
    descripcion:
      "El término combina los nombres de Metroid y Castlevania. Describe juegos de exploración en los que se desbloquean nuevas zonas al conseguir habilidades u objetos. Koji Igarashi explicó que Zelda también fue una de sus inspiraciones para el diseño de Castlevania."
  },
  {
    id: 2,
    categoria: "Términos y jerga",
    titulo: "Roguelike",
    imagen: "img/curiosidades/roguelike.webp",
    descripcion:
      "El nombre proviene de Rogue (1980), un juego de exploración de mazmorras. Entre sus características tradicionales están los mapas generados aleatoriamente, la muerte permanente y las partidas diferentes. El término roguelite se usa para juegos que conservan parte de esa fórmula, pero incorporan mejoras permanentes."
  },
  {
    id: 3,
    categoria: "Términos y jerga",
    titulo: "Soulslike",
    imagen: "img/curiosidades/soulslike.webp",
    descripcion:
      "El término surgió de la popularidad de Demon's Souls y Dark Souls. Se utiliza para juegos con combates exigentes, enemigos peligrosos, jefes difíciles y sistemas de progresión basados en puntos de control."
  },
  {
    id: 4,
    categoria: "Términos y jerga",
    titulo: "NPC",
    imagen: "img/curiosidades/npc.webp",
    descripcion:
      "Las siglas NPC significan Non-Player Character, o personaje no jugable. El concepto viene de los juegos de rol de mesa, donde el director de juego controla a los personajes que no pertenecen a los jugadores. Después se convirtió en un término habitual de los videojuegos."
  },
  {
    id: 5,
    categoria: "Términos y jerga",
    titulo: "Speedrun",
    imagen: "img/curiosidades/speedrun.webp",
    descripcion:
      "Consiste en completar un videojuego en el menor tiempo posible. La práctica ganó popularidad en comunidades de juegos como Doom y Quake, donde los jugadores compartían grabaciones y competían por conseguir mejores tiempos."
  },
  {
    id: 6,
    categoria: "Términos y jerga",
    titulo: "Quick Time Event (QTE)",
    imagen: "img/curiosidades/qte.webp",
    descripcion:
      "Son secuencias en las que el juego indica qué botón debes pulsar rápidamente para realizar una acción. Se popularizaron con juegos como Shenmue."
  },
  {
    id: 7,
    categoria: "Términos y jerga",
    titulo: "Modding",
    imagen: "img/curiosidades/modding.webp",
    descripcion:
      "Es la práctica de modificar videojuegos mediante contenido creado por los jugadores, como nuevos personajes, mapas, gráficos, sonidos o mecánicas."
  },
  {
    id: 8,
    categoria: "Términos y jerga",
    titulo: "DLC",
    imagen: "img/curiosidades/dlc.webp",
    descripcion:
      "Significa Downloadable Content o contenido descargable. Son expansiones, personajes, misiones, mapas u otros contenidos que se agregan a un juego después de su lanzamiento."
  },

  // B. Historia de la industria (8)
  {
    id: 9,
    categoria: "Historia de la industria",
    titulo: "Nintendo nació fabricando cartas",
    imagen: "img/curiosidades/nitendocards.webp",
    descripcion:
      "Nintendo fue fundada en 1889 por Fusajiro Yamauchi en Kioto, Japón. Originalmente fabricaba cartas tradicionales japonesas llamadas hanafuda, mucho antes de convertirse en una compañía de videojuegos."
  },
  {
    id: 10,
    categoria: "Historia de la industria",
    titulo: "Tennis for Two: uno de los primeros videojuegos",
    imagen: "img/curiosidades/tennisfortwo.webp",
    descripcion:
      "Creado en 1958 por William Higinbotham, simulaba un partido de tenis utilizando un osciloscopio como pantalla. Fue desarrollado para entretener a los visitantes de un laboratorio científico y es considerado uno de los primeros videojuegos interactivos."
  },
  {
    id: 11,
    categoria: "Historia de la industria",
    titulo: "Spacewar! y los primeros videojuegos de computadora",
    imagen: "img/curiosidades/spacewar.webp",
    descripcion:
      "En 1962, Steve Russell y otros investigadores del MIT desarrollaron Spacewar!, un juego donde dos naves espaciales combatían alrededor de una estrella. Fue uno de los primeros videojuegos que se difundió entre distintas computadoras universitarias."
  },
  {
    id: 12,
    categoria: "Historia de la industria",
    titulo: "Los cartuchos enterrados de Atari",
    imagen: "img/curiosidades/ataricartridges.webp",
    descripcion:
      "Durante la crisis de los videojuegos de los años ochenta, Atari enterró cartuchos y otros materiales en un vertedero de Alamogordo, Nuevo México. Entre ellos había copias de E.T. the Extra-Terrestrial. En 2014 se realizó una excavación que confirmó la historia."
  },
  {
    id: 13,
    categoria: "Historia de la industria",
    titulo: "Tetris ayudó a popularizar el Game Boy",
    imagen: "img/curiosidades/tetris.webp",
    descripcion:
      "Cuando Nintendo lanzó el Game Boy en 1989, incluyó Tetris como uno de sus juegos principales. La combinación de un juego sencillo de aprender y una consola portátil contribuyó enormemente a su éxito."
  },
  {
    id: 14,
    categoria: "Historia de la industria",
    titulo: "PlayStation nació de una colaboración fallida",
    imagen: "img/curiosidades/playstation.webp",
    descripcion:
      "Sony y Nintendo trabajaron inicialmente en un proyecto conjunto para desarrollar un complemento de CD para Super Nintendo. La colaboración terminó rompiéndose y Sony decidió desarrollar su propia consola: PlayStation."
  },
  {
    id: 15,
    categoria: "Historia de la industria",
    titulo: "Computer Space fue uno de los primeros arcades comerciales",
    imagen: "img/curiosidades/computerspace.webp",
    descripcion:
      "Lanzado en 1971, fue diseñado por Nolan Bushnell y Ted Dabney. Estaba inspirado en el videojuego Spacewar!."
  },
  {
    id: 16,
    categoria: "Historia de la industria",
    titulo: "Magnavox Odyssey fue la primera consola doméstica",
    imagen: "img/curiosidades/magnavox.webp",
    descripcion:
      "Lanzada en 1972, permitía jugar videojuegos en el televisor. Algunos juegos utilizaban láminas transparentes colocadas sobre la pantalla para completar los gráficos."
  },

  // C. Personajes y franquicias (8)
  {
    id: 17,
    categoria: "Personajes y franquicias",
    titulo: "Pac-Man originalmente se llamaba Puck-Man",
    imagen: "img/curiosidades/puckman.webp",
    descripcion:
      "El nombre viene de la expresión japonesa paku paku, relacionada con el movimiento de abrir y cerrar la boca al comer. Para su lanzamiento internacional se cambió de Puck-Man a Pac-Man, por temor a que alguien alterara la primera letra de su nombre en las máquinas recreativas."
  },
  {
    id: 18,
    categoria: "Personajes y franquicias",
    titulo: "Mario originalmente era Jumpman",
    imagen: "img/curiosidades/jumpman.webp",
    descripcion:
      "Antes de convertirse en Mario, el personaje apareció en Donkey Kong (1981) bajo el nombre de Jumpman. Su objetivo era rescatar a Pauline mientras esquivaba obstáculos lanzados por Donkey Kong."
  },
  {
    id: 19,
    categoria: "Personajes y franquicias",
    titulo: "Mario tiene bigote y gorra por limitaciones técnicas",
    imagen: "img/curiosidades/mario.webp",
    descripcion:
      "En sus primeras apariciones, los gráficos tenían muy pocos píxeles disponibles. El bigote permitía distinguir la nariz y la boca, mientras que la gorra evitaba tener que animar el cabello y la frente."
  },
  {
    id: 20,
    categoria: "Personajes y franquicias",
    titulo: "Zelda recibió su nombre por una escritora",
    imagen: "img/curiosidades/zelda.webp",
    descripcion:
      "Shigeru Miyamoto explicó que el nombre de la princesa Zelda se inspiró en Zelda Fitzgerald, escritora y esposa del novelista F. Scott Fitzgerald. Le pareció un nombre agradable y memorable."
  },
  {
    id: 21,
    categoria: "Personajes y franquicias",
    titulo: "Pokémon nació de coleccionar insectos",
    imagen: "img/curiosidades/pokemon.webp",
    descripcion:
      "Satoshi Tajiri se inspiró en su afición infantil por capturar y coleccionar insectos. Quería crear una experiencia que permitiera a los niños explorar, descubrir criaturas y compartirlas con otros jugadores."
  },
  {
    id: 22,
    categoria: "Personajes y franquicias",
    titulo: "Samus Aran era una mujer",
    imagen: "img/curiosidades/samus.webp",
    descripcion:
      "En Metroid (1986), el protagonista parecía ser un soldado espacial masculino. Sin embargo, al completar el juego bajo determinadas condiciones, se revelaba que Samus era una mujer. Fue una sorpresa importante para los jugadores de aquella época."
  },
  {
    id: 23,
    categoria: "Personajes y franquicias",
    titulo: "El Creeper nació de un error",
    imagen: "img/curiosidades/creeper.webp",
    descripcion:
      "Durante el desarrollo de Minecraft, Markus Persson intentó crear un modelo de cerdo, pero intercambió accidentalmente las dimensiones de su cuerpo. El resultado fue una criatura alta y extraña que terminó convirtiéndose en uno de los enemigos más reconocidos del juego."
  },
  {
    id: 24,
    categoria: "Personajes y franquicias",
    titulo: "Kirby casi tuvo otro nombre",
    imagen: "img/curiosidades/popopo.webp",
    descripcion:
      "Durante el desarrollo de su primer videojuego, el personaje fue conocido provisionalmente como Popopo y Twinkle Popo antes de recibir el nombre Kirby."
  },

  // D. Desarrollo y secretos (8)
  {
    id: 25,
    categoria: "Desarrollo y secretos",
    titulo: "El primer Easter egg de Adventure",
    imagen: "img/curiosidades/adventure.webp",
    descripcion:
      "Warren Robinett escondió una habitación secreta en Adventure para Atari 2600 que mostraba el mensaje «Created by Warren Robinett». Lo hizo porque Atari no acostumbraba dar crédito a sus programadores. Es uno de los Easter eggs más famosos, aunque existen debates sobre secretos anteriores en otros juegos."
  },
  {
    id: 26,
    categoria: "Desarrollo y secretos",
    titulo: "MissingNo: el Pokémon que no debía existir",
    imagen: "img/curiosidades/missingno.webp",
    descripcion:
      "En Pokémon Rojo y Azul existe un error de programación que puede provocar la aparición de MissingNo, una criatura que no pertenece a la Pokédex normal. Encontrarlo puede producir efectos inesperados, como alterar la cantidad de ciertos objetos del inventario."
  },
  {
    id: 27,
    categoria: "Desarrollo y secretos",
    titulo: "Stardew Valley fue desarrollado por una sola persona",
    imagen: "img/curiosidades/stardewdev.webp",
    descripcion:
      "Eric Barone, conocido como ConcernedApe, desarrolló prácticamente todo Stardew Valley: programación, música, gráficos y diseño. Trabajó durante varios años antes de publicar el juego en 2016."
  },
  {
    id: 28,
    categoria: "Desarrollo y secretos",
    titulo: "Undertale fue financiado por sus seguidores",
    imagen: "img/curiosidades/undertale.webp",
    descripcion:
      "Toby Fox utilizó Kickstarter para financiar Undertale. La campaña superó ampliamente su objetivo inicial y permitió desarrollar un juego que posteriormente se hizo famoso por sus personajes, música y decisiones morales."
  },
  {
    id: 29,
    categoria: "Desarrollo y secretos",
    titulo: "Cuphead parece una caricatura antigua",
    imagen: "img/curiosidades/cuphead.webp",
    descripcion:
      "Su estilo visual está inspirado en las animaciones de los años treinta. Sus personajes y escenarios fueron dibujados y animados a mano, utilizando técnicas tradicionales de ilustración y animación."
  },
  {
    id: 30,
    categoria: "Desarrollo y secretos",
    titulo: "Celeste nació en una Game Jam",
    imagen: "img/curiosidades/celeste.webp",
    descripcion:
      "La primera versión de Celeste fue desarrollada por Maddy Thorson y Noel Berry durante una Game Jam. Era un pequeño juego de plataformas que posteriormente se amplió hasta convertirse en el título completo publicado en 2018."
  },
  {
    id: 31,
    categoria: "Desarrollo y secretos",
    titulo: "El Mundo Menos de Super Mario Bros.",
    imagen: "img/curiosidades/minuslevel.webp",
    descripcion:
      "En Super Mario Bros. existe un mundo conocido como World -1, al que se puede acceder mediante un error de programación relacionado con las tuberías del juego. Su característica más curiosa es que funciona como una fase acuática que se repite indefinidamente."
  },
  {
    id: 32,
    categoria: "Desarrollo y secretos",
    titulo: "Tetris fue creado en una computadora soviética",
    imagen: "img/curiosidades/tetrisdev.webp",
    descripcion:
      "Alexey Pajitnov desarrolló la primera versión de Tetris en 1984 mientras trabajaba en el Centro de Computación de la Academia de Ciencias de Moscú."
  },

  // E. Récords y cultura (8)
  {
    id: 33,
    categoria: "Récords y cultura",
    titulo: "Minecraft es uno de los videojuegos más vendidos de la historia",
    imagen: "img/curiosidades/minecraft.webp",
    descripcion:
      "Minecraft superó los 300 millones de copias vendidas, convirtiéndose en uno de los mayores éxitos comerciales de la industria. Su popularidad se debe en gran parte a la libertad que ofrece para construir, explorar y crear mundos."
  },
  {
    id: 34,
    categoria: "Récords y cultura",
    titulo: "Un Game Boy sobrevivió a una explosión durante la Guerra del Golfo",
    imagen: "img/curiosidades/gameboygulf.webp",
    descripcion:
      "Un Game Boy que pertenecía a un soldado estadounidense resultó dañado durante la Guerra del Golfo. Aunque su carcasa quedó quemada y deformada, la consola todavía podía funcionar. Actualmente se exhibe en Nintendo World Store, en Nueva York."
  },
  {
    id: 35,
    categoria: "Récords y cultura",
    titulo: "Travis Scott realizó un concierto dentro de Fortnite",
    imagen: "img/curiosidades/travis.webp",
    descripcion:
      "En 2020, Fortnite organizó un evento virtual llamado Astronomical, protagonizado por el rapero Travis Scott. Los jugadores podían asistir dentro del propio videojuego y observar un espectáculo con escenarios y efectos visuales gigantescos."
  },
  {
    id: 36,
    categoria: "Récords y cultura",
    titulo: "Gran Turismo ayudó a convertir jugadores en pilotos profesionales",
    imagen: "img/curiosidades/granturismo.webp",
    descripcion:
      "GT Academy fue una competición que buscaba descubrir talentos utilizando Gran Turismo. Algunos participantes consiguieron pasar del simulador a las competiciones automovilísticas reales, como ocurrió con el piloto Jann Mardenborough."
  },
  {
    id: 37,
    categoria: "Récords y cultura",
    titulo: "El efecto Tetris puede aparecer en los sueños",
    imagen: "img/curiosidades/tetriseffect.webp",
    descripcion:
      "El llamado efecto Tetris ocurre cuando una actividad repetitiva influye en la manera en que pensamos o soñamos. Algunas personas que juegan durante mucho tiempo pueden visualizar piezas de Tetris al cerrar los ojos o incluso soñar con ellas."
  },
  {
    id: 38,
    categoria: "Récords y cultura",
    titulo: "Tetris llegó al espacio",
    imagen: "img/curiosidades/tetrisspace.webp",
    descripcion:
      "En 1993, el cosmonauta Aleksandr Serebrov llevó una Game Boy con Tetris a la estación espacial Mir. Se reconoce como uno de los primeros videojuegos jugados en el espacio."
  },
  {
    id: 39,
    categoria: "Récords y cultura",
    titulo: "The International 2021 tuvo un premio millonario",
    imagen: "img/curiosidades/dota2.webp",
    descripcion:
      "El campeonato de Dota 2 alcanzó una bolsa de premios de aproximadamente 40 millones de dólares, financiada en gran parte por aportes de la comunidad."
  },
  {
    id: 40,
    categoria: "Récords y cultura",
    titulo: "Una maratón de videojuegos duró seis días",
    imagen: "img/curiosidades/maraton.webp",
    descripcion:
      "En 2024, Szabolcs Csépe estableció un récord Guinness al jugar Dance Dance Revolution durante 144 horas."
  }
];
