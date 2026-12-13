/* ==========================================================================
   GameCodex | trivia-preguntas.js (HU-19)
   Banco de preguntas de la trivia. Solo datos, sin lógica.
   Guía para agregar o editar preguntas: docs/TRIVIA.md

   Reglas de cada registro:
   - id: único y permanente, formato TR-001 (nunca se reutiliza ni se cambia).
   - categoria: texto libre (Nintendo, PlayStation, Xbox, PC, Retro...).
   - dificultad: "facil", "media" o "dificil".
   - opciones: exactamente 4 textos distintos y no vacíos.
   - correcta: posición de la opción correcta (0, 1, 2 o 3).
   - explicacion: opcional, una frase breve.
   ========================================================================== */

window.GameCodexTriviaPreguntas = [
  {
    id: "TR-001", categoria: "Nintendo", dificultad: "facil",
    pregunta: "¿Cómo se llama el hermano de Mario?",
    opciones: ["Wario", "Luigi", "Toad", "Yoshi"], correcta: 1,
    explicacion: "Luigi es el hermano menor de Mario y su compañero en muchas aventuras."
  },
  {
    id: "TR-002", categoria: "Nintendo", dificultad: "facil",
    pregunta: "¿Qué princesa suele rescatar Link en la saga The Legend of Zelda?",
    opciones: ["Peach", "Daisy", "Zelda", "Samus"], correcta: 2,
    explicacion: "La princesa Zelda da nombre a la saga, aunque el protagonista es Link."
  },
  {
    id: "TR-003", categoria: "Minecraft", dificultad: "facil",
    pregunta: "¿Qué material se necesita para construir un portal al Nether en Minecraft?",
    opciones: ["Piedra", "Hierro", "Diamante", "Obsidiana"], correcta: 3,
    explicacion: "El marco del portal se arma con bloques de obsidiana y se enciende con pedernal y acero."
  },
  {
    id: "TR-004", categoria: "Minecraft", dificultad: "facil",
    pregunta: "¿Qué criatura de Minecraft explota cuando se acerca al jugador?",
    opciones: ["Creeper", "Esqueleto", "Zombi", "Enderman"], correcta: 0,
    explicacion: "El Creeper se acerca en silencio, silba y explota."
  },
  {
    id: "TR-005", categoria: "Pokémon", dificultad: "facil",
    pregunta: "¿De qué tipo es Pikachu?",
    opciones: ["Fuego", "Agua", "Eléctrico", "Planta"], correcta: 2,
    explicacion: "Pikachu es un Pokémon de tipo eléctrico."
  },
  {
    id: "TR-006", categoria: "Pokémon", dificultad: "facil",
    pregunta: "¿Cuál de estos Pokémon iniciales de Kanto es de tipo planta?",
    opciones: ["Charmander", "Squirtle", "Pikachu", "Bulbasaur"], correcta: 3,
    explicacion: "Bulbasaur es de tipo planta y veneno."
  },
  {
    id: "TR-007", categoria: "Sega", dificultad: "facil",
    pregunta: "¿Cómo se llama la mascota de Sega, un erizo azul muy veloz?",
    opciones: ["Sonic", "Knuckles", "Crash", "Spyro"], correcta: 0,
    explicacion: "Sonic the Hedgehog debutó en 1991 en Sega Genesis (Mega Drive)."
  },
  {
    id: "TR-008", categoria: "Retro", dificultad: "facil",
    pregunta: "¿Qué personaje clásico recorre laberintos comiendo pastillas mientras huye de fantasmas?",
    opciones: ["Q*bert", "Pac-Man", "Frogger", "Dig Dug"], correcta: 1,
    explicacion: "Pac-Man salió en 1980 y es uno de los videojuegos más famosos de la historia."
  },
  {
    id: "TR-009", categoria: "PlayStation", dificultad: "facil",
    pregunta: "¿Qué empresa creó la consola PlayStation?",
    opciones: ["Nintendo", "Microsoft", "Sony", "Sega"], correcta: 2,
    explicacion: "PlayStation es una consola de Sony, lanzada por primera vez en 1994."
  },
  {
    id: "TR-010", categoria: "Xbox", dificultad: "facil",
    pregunta: "¿Cómo se llama el soldado protagonista de la saga Halo?",
    opciones: ["Marcus Fenix", "Gordon Freeman", "Nathan Drake", "Jefe Maestro"], correcta: 3,
    explicacion: "El Jefe Maestro (Master Chief) es la cara de Halo y de Xbox."
  },
  {
    id: "TR-011", categoria: "Aventura", dificultad: "facil",
    pregunta: "¿Cómo se llama la arqueóloga protagonista de la saga Tomb Raider?",
    opciones: ["Lara Croft", "Aloy", "Ellie", "Samus Aran"], correcta: 0,
    explicacion: "Lara Croft debutó en 1996 y es un icono de los videojuegos de aventura."
  },
  {
    id: "TR-012", categoria: "Sega", dificultad: "facil",
    pregunta: "¿Cómo se llama el zorro de dos colas que acompaña a Sonic?",
    opciones: ["Amy", "Tails", "Shadow", "Knuckles"], correcta: 1,
    explicacion: "Tails puede volar girando sus dos colas."
  },
  {
    id: "TR-013", categoria: "Cultura gamer", dificultad: "facil",
    pregunta: "¿En qué juego los jugadores deben descubrir quién es el impostor a bordo de una nave?",
    opciones: ["Fall Guys", "Fortnite", "Among Us", "Rocket League"], correcta: 2,
    explicacion: "Among Us se hizo muy popular en 2020."
  },
  {
    id: "TR-014", categoria: "Nintendo", dificultad: "media",
    pregunta: "¿Cómo se llama la espada legendaria que Link utiliza para vencer al mal?",
    opciones: ["Excalibur", "Espada Maestra", "Espada de Plata", "Hoja Carmesí"], correcta: 1,
    explicacion: "La Espada Maestra (Master Sword) es el arma emblemática de la saga."
  },
  {
    id: "TR-015", categoria: "Nintendo", dificultad: "media",
    pregunta: "¿En qué año salió The Legend of Zelda: Ocarina of Time?",
    opciones: ["1996", "1998", "2000", "2002"], correcta: 1,
    explicacion: "Ocarina of Time llegó a Nintendo 64 en 1998."
  },
  {
    id: "TR-016", categoria: "Nintendo", dificultad: "media",
    pregunta: "¿Qué consola de Nintendo, lanzada en 2006, popularizó el control por movimiento?",
    opciones: ["GameCube", "Wii", "Nintendo DS", "Wii U"], correcta: 1,
    explicacion: "Wii se jugaba moviendo el Wii Remote."
  },
  {
    id: "TR-017", categoria: "Nintendo", dificultad: "media",
    pregunta: "En Mario Kart, ¿qué objeto persigue al jugador que va en primer lugar?",
    opciones: ["Plátano", "Bomba", "Rayo", "Caparazón azul"], correcta: 3,
    explicacion: "El caparazón azul va directo al líder de la carrera."
  },
  {
    id: "TR-018", categoria: "Nintendo", dificultad: "media",
    pregunta: "¿Qué personaje de Animal Crossing es el tanuki que ofrece préstamos para la casa?",
    opciones: ["Tom Nook", "Canela", "Mabel", "Pablo"], correcta: 0,
    explicacion: "Tom Nook es el dueño de la tienda del pueblo y el encargado de las hipotecas."
  },
  {
    id: "TR-019", categoria: "PlayStation", dificultad: "media",
    pregunta: "¿Cómo se llama el protagonista de la saga God of War?",
    opciones: ["Kratos", "Atreus", "Zeus", "Ares"], correcta: 0,
    explicacion: "Kratos es un guerrero espartano que se enfrenta a los dioses."
  },
  {
    id: "TR-020", categoria: "PlayStation", dificultad: "media",
    pregunta: "¿Cómo se llama la joven a la que Joel acompaña en The Last of Us?",
    opciones: ["Tess", "Maria", "Ellie", "Abby"], correcta: 2,
    explicacion: "Ellie es la joven inmune a la infección que Joel debe llevar de un lado a otro."
  },
  {
    id: "TR-021", categoria: "PlayStation", dificultad: "media",
    pregunta: "¿Cómo se llama el cazador de tesoros protagonista de la saga Uncharted?",
    opciones: ["Indiana Jones", "Nathan Drake", "Joel Miller", "Sam Fisher"], correcta: 1,
    explicacion: "Nathan Drake es el protagonista de Uncharted, creada por Naughty Dog."
  },
  {
    id: "TR-022", categoria: "Terror", dificultad: "media",
    pregunta: "¿Cómo se llama la ciudad que cae ante el virus en Resident Evil 2?",
    opciones: ["Silent Hill", "Raccoon City", "Los Santos", "Rapture"], correcta: 1,
    explicacion: "Raccoon City es la ciudad ficticia que cae por el virus T."
  },
  {
    id: "TR-023", categoria: "PC", dificultad: "media",
    pregunta: "¿Qué estudio desarrolló Half-Life?",
    opciones: ["Valve", "id Software", "Blizzard", "Epic Games"], correcta: 0,
    explicacion: "Valve lanzó Half-Life en 1998 y años después creó Steam."
  },
  {
    id: "TR-024", categoria: "PC", dificultad: "media",
    pregunta: "¿En qué año salió World of Warcraft?",
    opciones: ["2002", "2006", "2008", "2004"], correcta: 3,
    explicacion: "World of Warcraft se lanzó en noviembre de 2004."
  },
  {
    id: "TR-025", categoria: "PC", dificultad: "media",
    pregunta: "¿Qué juego de estrategia de Blizzard enfrenta a las razas Terran, Zerg y Protoss?",
    opciones: ["Warcraft III", "StarCraft", "Age of Empires", "Command & Conquer"], correcta: 1,
    explicacion: "StarCraft salió en 1998 y fue muy popular en los esports."
  },
  {
    id: "TR-026", categoria: "Shooters", dificultad: "media",
    pregunta: "¿En qué juego aparece el famoso mapa Dust II?",
    opciones: ["Call of Duty", "Counter-Strike", "Valorant", "Overwatch"], correcta: 1,
    explicacion: "Dust II es uno de los mapas más conocidos de Counter-Strike."
  },
  {
    id: "TR-027", categoria: "Shooters", dificultad: "media",
    pregunta: "¿Cuál de estos juegos battle royale fue creado por Epic Games?",
    opciones: ["Apex Legends", "PUBG", "Fortnite", "Free Fire"], correcta: 2,
    explicacion: "Fortnite es obra de Epic Games, que también desarrolla Unreal Engine."
  },
  {
    id: "TR-028", categoria: "RPG", dificultad: "media",
    pregunta: "¿Cómo se llama el brujo protagonista de The Witcher 3: Wild Hunt?",
    opciones: ["Geralt de Rivia", "Aiden Pearce", "Ezio Auditore", "Dante"], correcta: 0,
    explicacion: "Geralt es un brujo que caza monstruos a cambio de monedas."
  },
  {
    id: "TR-029", categoria: "RPG", dificultad: "media",
    pregunta: "¿Cómo se llama el protagonista de Final Fantasy VII?",
    opciones: ["Squall Leonhart", "Tidus", "Cloud Strife", "Sora"], correcta: 2,
    explicacion: "Cloud Strife es un exmiembro de SOLDIER que se une a la lucha contra Shinra."
  },
  {
    id: "TR-030", categoria: "Indie", dificultad: "media",
    pregunta: "¿Qué juego indie de plataformas de 2018 trata de Madeline y su ascenso a una montaña?",
    opciones: ["Hollow Knight", "Celeste", "Cuphead", "Undertale"], correcta: 1,
    explicacion: "Celeste combina plataformas muy precisas con una historia sobre superarse a uno mismo."
  },
  {
    id: "TR-031", categoria: "Indie", dificultad: "media",
    pregunta: "¿En qué reino subterráneo transcurre la aventura de Hollow Knight?",
    opciones: ["Hallownest", "Hyrule", "Azeroth", "Tamriel"], correcta: 0,
    explicacion: "Hallownest es el reino en ruinas donde explora el caballero sin nombre."
  },
  {
    id: "TR-032", categoria: "Retro", dificultad: "dificil",
    pregunta: "¿En qué videojuego apareció Mario por primera vez?",
    opciones: ["Mario Bros.", "Super Mario Bros.", "Donkey Kong", "Popeye"], correcta: 2,
    explicacion: "Mario debutó en Donkey Kong (1981) con el nombre de Jumpman."
  },
  {
    id: "TR-033", categoria: "Retro", dificultad: "dificil",
    pregunta: "¿Qué empresa lanzó el videojuego Pong en 1972?",
    opciones: ["Atari", "Nintendo", "Sega", "Namco"], correcta: 0,
    explicacion: "Pong, de Atari, fue uno de los primeros videojuegos comerciales de éxito."
  },
  {
    id: "TR-034", categoria: "Retro", dificultad: "dificil",
    pregunta: "¿Quién creó el videojuego Tetris?",
    opciones: ["Shigeru Miyamoto", "Satoru Iwata", "Alexey Pajitnov", "Gunpei Yokoi"], correcta: 2,
    explicacion: "Alexey Pajitnov lo creó en 1984, en la Unión Soviética."
  },
  {
    id: "TR-035", categoria: "Sega", dificultad: "dificil",
    pregunta: "¿Cuál fue la última consola de sobremesa que fabricó Sega?",
    opciones: ["Saturn", "Mega Drive", "Master System", "Dreamcast"], correcta: 3,
    explicacion: "Tras el final de Dreamcast en 2001, Sega dejó de fabricar consolas."
  },
  {
    id: "TR-036", categoria: "Cultura gamer", dificultad: "dificil",
    pregunta: "¿En qué ciudad japonesa está la sede central de Nintendo?",
    opciones: ["Tokio", "Osaka", "Nagoya", "Kioto"], correcta: 3,
    explicacion: "Nintendo nació en Kioto en 1889 como fabricante de cartas."
  },
  {
    id: "TR-037", categoria: "Cultura gamer", dificultad: "dificil",
    pregunta: "¿Qué estudio compró Microsoft en 2014 por unos 2.500 millones de dólares?",
    opciones: ["Rare", "Mojang", "Bungie", "Bethesda"], correcta: 1,
    explicacion: "Mojang es el estudio sueco creador de Minecraft."
  },
  {
    id: "TR-038", categoria: "RPG", dificultad: "dificil",
    pregunta: "¿Qué autor de Juego de Tronos colaboró en el mundo de Elden Ring?",
    opciones: ["J. R. R. Tolkien", "Brandon Sanderson", "Andrzej Sapkowski", "George R. R. Martin"], correcta: 3,
    explicacion: "Martin escribió el trasfondo del juego y FromSoftware se encargó del diseño."
  },
  {
    id: "TR-039", categoria: "Indie", dificultad: "dificil",
    pregunta: "¿Quién desarrolló prácticamente en solitario Stardew Valley?",
    opciones: ["Eric Barone", "Toby Fox", "Jonathan Blow", "Edmund McMillen"], correcta: 0,
    explicacion: "Eric Barone, conocido como ConcernedApe, lo creó durante varios años."
  }
];
