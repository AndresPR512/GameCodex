/* ==========================================================================
   GameCodex | trivia-preguntas.js (HU-19 / Modo práctica)
   120 preguntas: 36 fáciles, 48 medias, 36 difíciles.
   8 categorías de 15 preguntas cada una.

   Duraciones previstas: 10 (3/4/3), 20 (6/8/6), 30 (9/12/9).
   El selector de duración se implementa por separado en la lógica de trivia.

   Banco de datos únicamente. Los IDs TR- existentes son permanentes;
   los IDs retirados en versiones anteriores no se reutilizan.
   ========================================================================== */

window.GameCodexTriviaPreguntas = [
  {
    "id": "TR-003",
    "categoria": "PC",
    "dificultad": "facil",
    "pregunta": "¿Qué bloque forma el marco de un portal al Nether en Minecraft?",
    "opciones": [
      "Piedra",
      "Hierro",
      "Diamante",
      "Obsidiana"
    ],
    "correcta": 3,
    "explicacion": "Un portal convencional se construye con obsidiana y se enciende con fuego."
  },
  {
    "id": "TR-014",
    "categoria": "Nintendo",
    "dificultad": "facil",
    "pregunta": "¿Qué arma legendaria está asociada con Link en numerosas entregas de Zelda?",
    "opciones": [
      "Excalibur",
      "Espada Maestra",
      "Espada de Plata",
      "Hoja Carmesí"
    ],
    "correcta": 1,
    "explicacion": "La Espada Maestra es conocida como la espada que sella la oscuridad."
  },
  {
    "id": "TR-015",
    "categoria": "Nintendo",
    "dificultad": "media",
    "pregunta": "¿En qué año salió The Legend of Zelda: Ocarina of Time?",
    "opciones": [
      "1996",
      "1998",
      "2000",
      "2002"
    ],
    "correcta": 1,
    "explicacion": "Ocarina of Time llegó a Nintendo 64 en 1998."
  },
  {
    "id": "TR-017",
    "categoria": "Nintendo",
    "dificultad": "facil",
    "pregunta": "En Mario Kart, ¿qué objeto persigue al jugador que va en primer lugar?",
    "opciones": [
      "Plátano",
      "Bomba",
      "Rayo",
      "Caparazón azul"
    ],
    "correcta": 3,
    "explicacion": "El caparazón azul va directo al líder de la carrera."
  },
  {
    "id": "TR-018",
    "categoria": "Nintendo",
    "dificultad": "facil",
    "pregunta": "En Animal Crossing, ¿quién se encarga de ampliar tu vivienda a cambio de bayas?",
    "opciones": [
      "Tom Nook",
      "Canela",
      "Mabel",
      "Pablo"
    ],
    "correcta": 0,
    "explicacion": "Tom Nook gestiona las ampliaciones de vivienda y sus correspondientes préstamos."
  },
  {
    "id": "TR-022",
    "categoria": "General",
    "dificultad": "facil",
    "pregunta": "¿En qué ciudad transcurre gran parte de Resident Evil 2?",
    "opciones": [
      "Silent Hill",
      "Raccoon City",
      "Los Santos",
      "Rapture"
    ],
    "correcta": 1,
    "explicacion": "Leon y Claire intentan sobrevivir al brote de Raccoon City."
  },
  {
    "id": "TR-023",
    "categoria": "PC",
    "dificultad": "media",
    "pregunta": "¿Qué estudio desarrolló Half-Life?",
    "opciones": [
      "Valve",
      "id Software",
      "Blizzard",
      "Epic Games"
    ],
    "correcta": 0,
    "explicacion": "Valve lanzó Half-Life en 1998 y años después creó Steam."
  },
  {
    "id": "TR-024",
    "categoria": "PC",
    "dificultad": "media",
    "pregunta": "¿En qué año salió World of Warcraft?",
    "opciones": [
      "2002",
      "2006",
      "2008",
      "2004"
    ],
    "correcta": 3,
    "explicacion": "World of Warcraft se lanzó en noviembre de 2004."
  },
  {
    "id": "TR-025",
    "categoria": "PC",
    "dificultad": "media",
    "pregunta": "¿Qué juego de estrategia de Blizzard enfrenta a las razas Terran, Zerg y Protoss?",
    "opciones": [
      "Warcraft III",
      "StarCraft",
      "Age of Empires",
      "Command & Conquer"
    ],
    "correcta": 1,
    "explicacion": "StarCraft salió en 1998 y fue muy popular en los esports."
  },
  {
    "id": "TR-026",
    "categoria": "PC",
    "dificultad": "media",
    "pregunta": "¿En qué juego aparece el famoso mapa Dust II?",
    "opciones": [
      "Call of Duty",
      "Counter-Strike",
      "Valorant",
      "Overwatch"
    ],
    "correcta": 1,
    "explicacion": "Dust II es uno de los mapas más conocidos de Counter-Strike."
  },
  {
    "id": "TR-028",
    "categoria": "General",
    "dificultad": "facil",
    "pregunta": "¿Qué brujo protagoniza The Witcher 3: Wild Hunt?",
    "opciones": [
      "Geralt de Rivia",
      "Aiden Pearce",
      "Ezio Auditore",
      "Dante"
    ],
    "correcta": 0,
    "explicacion": "Geralt de Rivia es el brujo protagonista de la saga."
  },
  {
    "id": "TR-029",
    "categoria": "General",
    "dificultad": "facil",
    "pregunta": "¿Quién utiliza la Buster Sword al comienzo de Final Fantasy VII?",
    "opciones": [
      "Squall Leonhart",
      "Tidus",
      "Cloud Strife",
      "Sora"
    ],
    "correcta": 2,
    "explicacion": "Cloud Strife utiliza la Buster Sword al comienzo de Final Fantasy VII."
  },
  {
    "id": "TR-030",
    "categoria": "Indies",
    "dificultad": "facil",
    "pregunta": "¿Qué juego de plataformas se centra en ascender una montaña y dominar un impulso aéreo?",
    "opciones": [
      "Hollow Knight",
      "Celeste",
      "Cuphead",
      "Undertale"
    ],
    "correcta": 1,
    "explicacion": "Celeste combina saltos precisos y un impulso aéreo con la historia de Madeline."
  },
  {
    "id": "TR-031",
    "categoria": "Indies",
    "dificultad": "media",
    "pregunta": "¿En qué reino subterráneo transcurre la aventura de Hollow Knight?",
    "opciones": [
      "Hallownest",
      "Hyrule",
      "Azeroth",
      "Tamriel"
    ],
    "correcta": 0,
    "explicacion": "Hallownest es el reino en ruinas donde explora el caballero sin nombre."
  },
  {
    "id": "TR-032",
    "categoria": "Retro y Sega",
    "dificultad": "media",
    "pregunta": "¿En qué videojuego apareció Mario por primera vez?",
    "opciones": [
      "Mario Bros.",
      "Super Mario Bros.",
      "Donkey Kong",
      "Popeye"
    ],
    "correcta": 2,
    "explicacion": "Mario debutó en Donkey Kong (1981) con el nombre de Jumpman."
  },
  {
    "id": "TR-033",
    "categoria": "Retro y Sega",
    "dificultad": "media",
    "pregunta": "¿Qué empresa lanzó el videojuego Pong en 1972?",
    "opciones": [
      "Atari",
      "Nintendo",
      "Sega",
      "Namco"
    ],
    "correcta": 0,
    "explicacion": "Pong, de Atari, fue uno de los primeros videojuegos comerciales de éxito."
  },
  {
    "id": "TR-034",
    "categoria": "Retro y Sega",
    "dificultad": "dificil",
    "pregunta": "¿Qué desarrollador creó Tetris en 1984?",
    "opciones": [
      "Shigeru Miyamoto",
      "Satoru Iwata",
      "Alexey Pajitnov",
      "Gunpei Yokoi"
    ],
    "correcta": 2,
    "explicacion": "Alexey Pajitnov diseñó Tetris mientras trabajaba en la Unión Soviética."
  },
  {
    "id": "TR-035",
    "categoria": "Retro y Sega",
    "dificultad": "media",
    "pregunta": "¿Cuál fue la última consola de sobremesa que fabricó Sega?",
    "opciones": [
      "Saturn",
      "Mega Drive",
      "Master System",
      "Dreamcast"
    ],
    "correcta": 3,
    "explicacion": "Tras el final de Dreamcast en 2001, Sega dejó de fabricar consolas."
  },
  {
    "id": "TR-036",
    "categoria": "General",
    "dificultad": "media",
    "pregunta": "¿En qué ciudad japonesa está la sede central de Nintendo?",
    "opciones": [
      "Tokio",
      "Osaka",
      "Nagoya",
      "Kioto"
    ],
    "correcta": 3,
    "explicacion": "Nintendo nació en Kioto en 1889 como fabricante de cartas."
  },
  {
    "id": "TR-037",
    "categoria": "General",
    "dificultad": "media",
    "pregunta": "¿Qué estudio compró Microsoft en 2014 por unos 2.500 millones de dólares?",
    "opciones": [
      "Rare",
      "Mojang",
      "Bungie",
      "Bethesda"
    ],
    "correcta": 1,
    "explicacion": "Mojang es el estudio sueco creador de Minecraft."
  },
  {
    "id": "TR-038",
    "categoria": "General",
    "dificultad": "media",
    "pregunta": "¿Qué autor de Juego de Tronos colaboró en el mundo de Elden Ring?",
    "opciones": [
      "J. R. R. Tolkien",
      "Brandon Sanderson",
      "Andrzej Sapkowski",
      "George R. R. Martin"
    ],
    "correcta": 3,
    "explicacion": "Martin escribió el trasfondo del juego y FromSoftware se encargó del diseño."
  },
  {
    "id": "TR-039",
    "categoria": "Indies",
    "dificultad": "dificil",
    "pregunta": "¿Qué desarrollador, conocido como ConcernedApe, creó Stardew Valley?",
    "opciones": [
      "Eric Barone",
      "Toby Fox",
      "Jonathan Blow",
      "Edmund McMillen"
    ],
    "correcta": 0,
    "explicacion": "Eric Barone desarrolla Stardew Valley bajo el seudónimo ConcernedApe."
  },
  {
    "id": "TR-040",
    "categoria": "Pokémon",
    "dificultad": "facil",
    "pregunta": "¿En qué región transcurren Pokémon Rubí y Zafiro?",
    "opciones": [
      "Kanto",
      "Sinnoh",
      "Hoenn",
      "Galar"
    ],
    "correcta": 2,
    "explicacion": "Hoenn es la región introducida en la tercera generación de Pokémon."
  },
  {
    "id": "TR-041",
    "categoria": "Nintendo",
    "dificultad": "facil",
    "pregunta": "¿Qué estudio desarrolla principalmente la saga Xenoblade Chronicles?",
    "opciones": [
      "HAL Laboratory",
      "Game Freak",
      "Monolith Soft",
      "Retro Studios"
    ],
    "correcta": 2,
    "explicacion": "Monolith Soft es el estudio responsable de la serie Xenoblade Chronicles."
  },
  {
    "id": "TR-042",
    "categoria": "Nintendo",
    "dificultad": "facil",
    "pregunta": "¿Qué personaje puede montar Mario para superar niveles de Super Mario Galaxy 2?",
    "opciones": [
      "Diddy Kong",
      "Plessie",
      "Yoshi",
      "Epona"
    ],
    "correcta": 2,
    "explicacion": "Yoshi aparece como montura en Super Mario Galaxy 2 y aporta habilidades especiales."
  },
  {
    "id": "TR-043",
    "categoria": "PlayStation",
    "dificultad": "facil",
    "pregunta": "¿Qué arma hereda Kratos de Faye y puede lanzar para que regrese a su mano en God of War (2018)?",
    "opciones": [
      "Espadas del Caos",
      "Lanza Draupnir",
      "Espada del Olimpo",
      "Hacha Leviatán"
    ],
    "correcta": 3,
    "explicacion": "El Hacha Leviatán fue originalmente un arma de Faye."
  },
  {
    "id": "TR-044",
    "categoria": "Xbox",
    "dificultad": "facil",
    "pregunta": "¿Qué inteligencia artificial acompaña al Jefe Maestro en gran parte de Halo?",
    "opciones": [
      "Cortana",
      "GAIA",
      "EDI",
      "GLaDOS"
    ],
    "correcta": 0,
    "explicacion": "Cortana acompaña a John-117 en varias entregas de Halo."
  },
  {
    "id": "TR-045",
    "categoria": "PC",
    "dificultad": "facil",
    "pregunta": "¿Qué compañía ficticia administra las instalaciones de pruebas de Portal?",
    "opciones": [
      "Black Mesa",
      "Abstergo",
      "Aperture Science",
      "Shinra"
    ],
    "correcta": 2,
    "explicacion": "Aperture Science es la empresa detrás de las pruebas de los portales."
  },
  {
    "id": "TR-046",
    "categoria": "Indies",
    "dificultad": "facil",
    "pregunta": "¿Qué personaje controlas en Hollow Knight: Silksong?",
    "opciones": [
      "The Knight",
      "Quirrel",
      "Hornet",
      "Zote"
    ],
    "correcta": 2,
    "explicacion": "Hornet es la protagonista jugable de Silksong."
  },
  {
    "id": "TR-047",
    "categoria": "Indies",
    "dificultad": "facil",
    "pregunta": "¿Qué tipo de carta modifica las reglas y multiplicadores de las manos en Balatro?",
    "opciones": [
      "Cartas de terreno",
      "Cartas de evolución",
      "Cartas de energía",
      "Comodines (Jokers)"
    ],
    "correcta": 3,
    "explicacion": "Los comodines generan efectos que transforman la puntuación de las manos."
  },
  {
    "id": "TR-048",
    "categoria": "General",
    "dificultad": "facil",
    "pregunta": "¿Qué animatrónico es la principal amenaza física en Five Nights at Freddy’s 3?",
    "opciones": [
      "Springtrap",
      "Circus Baby",
      "Glamrock Freddy",
      "The Puppet"
    ],
    "correcta": 0,
    "explicacion": "Springtrap acecha al jugador durante las noches de FNAF 3."
  },
  {
    "id": "TR-049",
    "categoria": "Retro y Sega",
    "dificultad": "facil",
    "pregunta": "¿A qué saga pertenece Kazuma Kiryu?",
    "opciones": [
      "Persona",
      "Yakuza / Like a Dragon",
      "Shenmue",
      "Judgment"
    ],
    "correcta": 1,
    "explicacion": "Kazuma Kiryu protagoniza varias entregas de Yakuza, hoy conocida como Like a Dragon."
  },
  {
    "id": "TR-050",
    "categoria": "Nintendo",
    "dificultad": "media",
    "pregunta": "En Majora’s Mask, ¿cuántos días dura el ciclo antes de que caiga la Luna?",
    "opciones": [
      "Uno",
      "Cinco",
      "Tres",
      "Siete"
    ],
    "correcta": 2,
    "explicacion": "La aventura gira en torno a un ciclo de tres días que Link puede reiniciar."
  },
  {
    "id": "TR-051",
    "categoria": "Nintendo",
    "dificultad": "media",
    "pregunta": "¿Quién acompaña a Link y lo guía en The Legend of Zelda: Twilight Princess?",
    "opciones": [
      "Fi",
      "Navi",
      "Tatl",
      "Midna"
    ],
    "correcta": 3,
    "explicacion": "Midna acompaña a Link durante buena parte de Twilight Princess."
  },
  {
    "id": "TR-052",
    "categoria": "Pokémon",
    "dificultad": "media",
    "pregunta": "¿Qué Pokémon legendario representa el tiempo en la mitología de Sinnoh?",
    "opciones": [
      "Dialga",
      "Palkia",
      "Giratina",
      "Heatran"
    ],
    "correcta": 0,
    "explicacion": "Dialga está asociado con el tiempo; Palkia, con el espacio."
  },
  {
    "id": "TR-053",
    "categoria": "PlayStation",
    "dificultad": "media",
    "pregunta": "¿Qué estudio desarrolló Ghost of Tsushima?",
    "opciones": [
      "Naughty Dog",
      "Sucker Punch Productions",
      "Guerrilla Games",
      "Santa Monica Studio"
    ],
    "correcta": 1,
    "explicacion": "Sucker Punch es el estudio detrás de Ghost of Tsushima."
  },
  {
    "id": "TR-054",
    "categoria": "Xbox",
    "dificultad": "media",
    "pregunta": "¿Qué escuadrón protagoniza la campaña de Halo: Reach?",
    "opciones": [
      "Equipo Azul",
      "Escuadrón Delta",
      "Equipo Noble",
      "Equipo Osiris"
    ],
    "correcta": 2,
    "explicacion": "En Halo: Reach controlas a Noble Six, integrante del Equipo Noble."
  },
  {
    "id": "TR-055",
    "categoria": "Xbox",
    "dificultad": "media",
    "pregunta": "¿Cómo se llama el planeta en el que transcurre la saga Gears of War?",
    "opciones": [
      "Reach",
      "Pandora",
      "Eos",
      "Sera"
    ],
    "correcta": 3,
    "explicacion": "Los conflictos entre humanos y Locust ocurren en el planeta Sera."
  },
  {
    "id": "TR-056",
    "categoria": "PC",
    "dificultad": "media",
    "pregunta": "¿En qué ciudad se desarrolla gran parte de Half-Life 2?",
    "opciones": [
      "Ciudad 17",
      "Rapture",
      "Night City",
      "Ciudad 6"
    ],
    "correcta": 0,
    "explicacion": "Ciudad 17 es uno de los principales escenarios de Half-Life 2."
  },
  {
    "id": "TR-057",
    "categoria": "Indies",
    "dificultad": "media",
    "pregunta": "¿Quién es la protagonista jugable de Hades II?",
    "opciones": [
      "Megera",
      "Melínoe",
      "Perséfone",
      "Nyx"
    ],
    "correcta": 1,
    "explicacion": "Melínoe es hermana de Zagreus y protagonista de Hades II."
  },
  {
    "id": "TR-058",
    "categoria": "General",
    "dificultad": "media",
    "pregunta": "¿Cómo se apellida la aristócrata que habita el castillo de Resident Evil Village?",
    "opciones": [
      "Beneviento",
      "Birkin",
      "Dimitrescu",
      "Ashford"
    ],
    "correcta": 2,
    "explicacion": "Alcina Dimitrescu reside en el castillo del pueblo de Resident Evil Village."
  },
  {
    "id": "TR-059",
    "categoria": "General",
    "dificultad": "media",
    "pregunta": "¿Qué torre aparece durante la Hora Oscura en Persona 3?",
    "opciones": [
      "Palacio de Kamoshida",
      "Torre de Latria",
      "Templo del Tiempo",
      "Tártaro"
    ],
    "correcta": 3,
    "explicacion": "El Tártaro aparece durante la Hora Oscura y contiene múltiples pisos."
  },
  {
    "id": "TR-060",
    "categoria": "Retro y Sega",
    "dificultad": "media",
    "pregunta": "¿Qué consola de Nintendo lanzada en 1996 seguía utilizando cartuchos?",
    "opciones": [
      "Nintendo 64",
      "GameCube",
      "Wii",
      "Nintendo DS"
    ],
    "correcta": 0,
    "explicacion": "Nintendo 64 se lanzó en Japón en 1996 y utilizaba cartuchos."
  },
  {
    "id": "TR-061",
    "categoria": "PC",
    "dificultad": "media",
    "pregunta": "¿Qué estudio creó el DOOM original de 1993?",
    "opciones": [
      "Valve",
      "id Software",
      "Bungie",
      "Raven Software"
    ],
    "correcta": 1,
    "explicacion": "id Software desarrolló DOOM, uno de los grandes referentes del FPS."
  },
  {
    "id": "TR-062",
    "categoria": "Nintendo",
    "dificultad": "dificil",
    "pregunta": "¿Qué planeta explora Samus Aran en Metroid Prime?",
    "opciones": [
      "Zebes",
      "ZDR",
      "Tallon IV",
      "SR388"
    ],
    "correcta": 2,
    "explicacion": "Tallon IV es el planeta que Samus investiga en el primer Metroid Prime."
  },
  {
    "id": "TR-063",
    "categoria": "Nintendo",
    "dificultad": "dificil",
    "pregunta": "¿Cómo se llama la región explorada en el modo historia de Splatoon 3?",
    "opciones": [
      "Octo Valley",
      "Isla Delfino",
      "Términa",
      "Alterna"
    ],
    "correcta": 3,
    "explicacion": "Alterna es una región clave del modo historia Return of the Mammalians."
  },
  {
    "id": "TR-064",
    "categoria": "Nintendo",
    "dificultad": "dificil",
    "pregunta": "¿Cómo se llama el mundo donde luchan Keves y Agnus en Xenoblade Chronicles 3?",
    "opciones": [
      "Aionios",
      "Alrest",
      "Mira",
      "Bionis"
    ],
    "correcta": 0,
    "explicacion": "Aionios es el mundo en el que transcurre Xenoblade Chronicles 3."
  },
  {
    "id": "TR-065",
    "categoria": "Pokémon",
    "dificultad": "dificil",
    "pregunta": "¿Qué habilidad de Shedinja evita recibir daño de ataques que no sean supereficaces?",
    "opciones": [
      "Levitación",
      "Superguarda",
      "Espejo Mágico",
      "Robustez"
    ],
    "correcta": 1,
    "explicacion": "La habilidad Superguarda protege a Shedinja contra ataques que no sean supereficaces."
  },
  {
    "id": "TR-066",
    "categoria": "PlayStation",
    "dificultad": "dificil",
    "pregunta": "¿Qué equipo interno de Sony desarrolló el Shadow of the Colossus original?",
    "opciones": [
      "Team Asobi",
      "Polyphony Digital",
      "Team Ico",
      "Japan Studio XDev"
    ],
    "correcta": 2,
    "explicacion": "Team Ico, dirigido por Fumito Ueda, creó Shadow of the Colossus."
  },
  {
    "id": "TR-067",
    "categoria": "PlayStation",
    "dificultad": "dificil",
    "pregunta": "¿Cómo se llama la IA que dirige el sistema de terraformación en Horizon Zero Dawn?",
    "opciones": [
      "HADES",
      "HEPHAESTUS",
      "MINERVA",
      "GAIA"
    ],
    "correcta": 3,
    "explicacion": "GAIA supervisaba varias subfunciones dentro del proyecto Zero Dawn."
  },
  {
    "id": "TR-068",
    "categoria": "Xbox",
    "dificultad": "dificil",
    "pregunta": "¿Qué nave de la UNSC aparece al comienzo de Halo: Combat Evolved?",
    "opciones": [
      "Pillar of Autumn",
      "Forward Unto Dawn",
      "Infinity",
      "Spirit of Fire"
    ],
    "correcta": 0,
    "explicacion": "La Pillar of Autumn transporta al Jefe Maestro hasta la Instalación 04."
  },
  {
    "id": "TR-069",
    "categoria": "Xbox",
    "dificultad": "dificil",
    "pregunta": "¿Cómo se llama el monitor de la Instalación 04 en Halo: Combat Evolved?",
    "opciones": [
      "2401 Penitent Tangent",
      "343 Guilty Spark",
      "032 Mendicant Bias",
      "117 Submonitor"
    ],
    "correcta": 1,
    "explicacion": "343 Guilty Spark custodia el primer anillo Halo visitado por el Jefe Maestro."
  },
  {
    "id": "TR-070",
    "categoria": "PC",
    "dificultad": "dificil",
    "pregunta": "¿Cuál es el nombre del detective protagonista de Disco Elysium?",
    "opciones": [
      "Kim Kitsuragi",
      "Jean Vicquemare",
      "Harrier Du Bois",
      "Trant Heidelstam"
    ],
    "correcta": 2,
    "explicacion": "Harrier «Harry» Du Bois es el detective jugable de Disco Elysium."
  },
  {
    "id": "TR-071",
    "categoria": "Indies",
    "dificultad": "dificil",
    "pregunta": "En Return of the Obra Dinn, ¿para qué organización trabaja el investigador?",
    "opciones": [
      "Marina Real británica",
      "Compañía Holandesa de las Indias Orientales",
      "Lloyd’s Register",
      "Compañía de las Indias Orientales"
    ],
    "correcta": 3,
    "explicacion": "El protagonista investiga el barco en nombre de la oficina londinense de la Compañía de las Indias Orientales."
  },
  {
    "id": "TR-072",
    "categoria": "Indies",
    "dificultad": "dificil",
    "pregunta": "¿Cuál es el número de la oficina de Stanley en The Stanley Parable?",
    "opciones": [
      "427",
      "314",
      "221",
      "404"
    ],
    "correcta": 0,
    "explicacion": "La aventura de Stanley comienza en la oficina número 427."
  },
  {
    "id": "TR-073",
    "categoria": "Indies",
    "dificultad": "dificil",
    "pregunta": "¿En qué país ficticio trabajas como inspector fronterizo en Papers, Please?",
    "opciones": [
      "Kolechia",
      "Arstotzka",
      "Obristan",
      "Republia"
    ],
    "correcta": 1,
    "explicacion": "El jugador revisa documentos en el puesto fronterizo de Arstotzka."
  },
  {
    "id": "TR-074",
    "categoria": "General",
    "dificultad": "dificil",
    "pregunta": "¿Cómo se llama el complejo comercial de Five Nights at Freddy’s: Security Breach?",
    "opciones": [
      "Circus Baby’s Entertainment and Rental",
      "Fazbear’s Fright",
      "Freddy Fazbear’s Mega Pizzaplex",
      "Freddy Fazbear’s Pizza Place"
    ],
    "correcta": 2,
    "explicacion": "Security Breach transcurre en el Freddy Fazbear’s Mega Pizzaplex."
  },
  {
    "id": "TR-075",
    "categoria": "General",
    "dificultad": "dificil",
    "pregunta": "¿Qué dragón vive en la Garganta del Mundo y ayuda al Sangre de Dragón en Skyrim?",
    "opciones": [
      "Alduin",
      "Odahviing",
      "Durnehviir",
      "Paarthurnax"
    ],
    "correcta": 3,
    "explicacion": "Paarthurnax enseña al protagonista y vive en la cima de la Garganta del Mundo."
  },
  {
    "id": "TR-076",
    "categoria": "General",
    "dificultad": "dificil",
    "pregunta": "¿Quién custodia la Runa de la Muerte en Elden Ring?",
    "opciones": [
      "Maliketh, la Hoja Negra",
      "Morgott, rey de los Augurios",
      "Radahn, Azote de las Estrellas",
      "Godrick el Injertado"
    ],
    "correcta": 0,
    "explicacion": "Maliketh es el guardián de la Muerte Destinada en Elden Ring."
  },
  {
    "id": "TR-077",
    "categoria": "Retro y Sega",
    "dificultad": "dificil",
    "pregunta": "¿En qué videojuego debutó Shadow the Hedgehog?",
    "opciones": [
      "Sonic Heroes",
      "Sonic Adventure 2",
      "Shadow the Hedgehog",
      "Sonic Adventure"
    ],
    "correcta": 1,
    "explicacion": "Shadow apareció por primera vez en Sonic Adventure 2 (2001)."
  },
  {
    "id": "TR-078",
    "categoria": "Nintendo",
    "dificultad": "facil",
    "pregunta": "En Super Mario Sunshine, ¿qué dispositivo lleva Mario en la espalda para lanzar agua?",
    "opciones": [
      "Poltergust 3000",
      "ACUAC (F.L.U.D.D.)",
      "R.O.B.",
      "Gust Bellows"
    ],
    "correcta": 1,
    "explicacion": "La mochila de agua se llama ACUAC en España y F.L.U.D.D. en inglés y otras localizaciones; sirve para limpiar Isla Delfino."
  },
  {
    "id": "TR-079",
    "categoria": "Nintendo",
    "dificultad": "media",
    "pregunta": "En The Legend of Zelda: A Link Between Worlds, ¿qué objeto permite a Link convertirse en un dibujo sobre las paredes?",
    "opciones": [
      "El brazalete de Ravio",
      "El brazalete Goron",
      "El espejo mágico",
      "La Máscara de la Verdad"
    ],
    "correcta": 0,
    "explicacion": "El brazalete de Ravio permite que Link se fusione con las paredes como una pintura."
  },
  {
    "id": "TR-080",
    "categoria": "Nintendo",
    "dificultad": "media",
    "pregunta": "¿Qué estudio desarrolló el Metroid Prime original para Nintendo GameCube?",
    "opciones": [
      "HAL Laboratory",
      "Camelot",
      "Intelligent Systems",
      "Retro Studios"
    ],
    "correcta": 3,
    "explicacion": "Retro Studios desarrolló Metroid Prime para Nintendo GameCube."
  },
  {
    "id": "TR-081",
    "categoria": "Nintendo",
    "dificultad": "dificil",
    "pregunta": "En Pikmin 2, ¿cómo se llama el compañero de Olimar que también puede controlar el jugador?",
    "opciones": [
      "Alph",
      "Charlie",
      "Louie",
      "Brittany"
    ],
    "correcta": 2,
    "explicacion": "Louie acompaña a Olimar en Pikmin 2 y se convierte en su segundo capitán jugable."
  },
  {
    "id": "TR-082",
    "categoria": "PlayStation",
    "dificultad": "facil",
    "pregunta": "En Horizon Zero Dawn, ¿qué máquina alta permite revelar zonas del mapa cuando Aloy la escala?",
    "opciones": [
      "Vigía (Watcher)",
      "Cuellilargo (Tallneck)",
      "Acechador (Stalker)",
      "Atronador (Thunderjaw)"
    ],
    "correcta": 1,
    "explicacion": "Los Cuellilargos recorren rutas y permiten obtener información cartográfica."
  },
  {
    "id": "TR-083",
    "categoria": "PlayStation",
    "dificultad": "facil",
    "pregunta": "En God of War (2018), ¿cómo se llama el hijo que acompaña a Kratos?",
    "opciones": [
      "Atreus",
      "Baldur",
      "Magni",
      "Mímir"
    ],
    "correcta": 0,
    "explicacion": "Atreus acompaña a su padre Kratos durante su viaje por los reinos nórdicos."
  },
  {
    "id": "TR-084",
    "categoria": "PlayStation",
    "dificultad": "facil",
    "pregunta": "¿Cómo se llama el muñeco de tela que protagoniza LittleBigPlanet?",
    "opciones": [
      "Astro",
      "PaRappa",
      "Toro",
      "Sackboy"
    ],
    "correcta": 3,
    "explicacion": "Sackboy es el pequeño muñeco personalizable que protagoniza LittleBigPlanet."
  },
  {
    "id": "TR-085",
    "categoria": "PlayStation",
    "dificultad": "facil",
    "pregunta": "En The Last of Us, ¿qué autoridad administra muchas de las zonas de cuarentena?",
    "opciones": [
      "WLF",
      "Los Luciérnagas",
      "FEDRA",
      "Los Serafitas"
    ],
    "correcta": 2,
    "explicacion": "FEDRA mantiene el control militar de numerosas zonas de cuarentena."
  },
  {
    "id": "TR-086",
    "categoria": "PlayStation",
    "dificultad": "media",
    "pregunta": "¿Quién es el protagonista original de inFAMOUS (2009) y puede controlar la electricidad?",
    "opciones": [
      "Delsin Rowe",
      "Cole MacGrath",
      "Alex Mercer",
      "Nathan Hale"
    ],
    "correcta": 1,
    "explicacion": "Cole MacGrath adquiere poderes eléctricos tras la explosión de Empire City."
  },
  {
    "id": "TR-087",
    "categoria": "PlayStation",
    "dificultad": "media",
    "pregunta": "En Ghost of Tsushima, ¿qué nombre recibe la identidad furtiva que adopta Jin Sakai?",
    "opciones": [
      "El Fantasma",
      "El Ronin Blanco",
      "El Shogun",
      "El Lobo de Tsushima"
    ],
    "correcta": 0,
    "explicacion": "Jin adopta tácticas clandestinas y termina siendo conocido como el Fantasma."
  },
  {
    "id": "TR-088",
    "categoria": "PlayStation",
    "dificultad": "media",
    "pregunta": "En Ratchet & Clank, ¿qué arma obliga a muchos enemigos a bailar al activarse?",
    "opciones": [
      "R.Y.N.O.",
      "Combustor",
      "Mr. Zurkon",
      "Groovitron"
    ],
    "correcta": 3,
    "explicacion": "El Groovitron crea una esfera de música y baile que distrae a numerosos enemigos."
  },
  {
    "id": "TR-089",
    "categoria": "PlayStation",
    "dificultad": "media",
    "pregunta": "¿Cómo se llama la criatura que acompaña al niño protagonista de The Last Guardian?",
    "opciones": [
      "Agro",
      "Mono",
      "Trico",
      "Taro"
    ],
    "correcta": 2,
    "explicacion": "Trico es la enorme criatura con plumas que crea un vínculo con el niño."
  },
  {
    "id": "TR-090",
    "categoria": "PlayStation",
    "dificultad": "dificil",
    "pregunta": "¿Qué personaje espera al cazador en el Sueño del Cazador y actúa como su mentor en Bloodborne?",
    "opciones": [
      "Laurence",
      "Gehrman",
      "Ludwig",
      "Micolash"
    ],
    "correcta": 1,
    "explicacion": "Gehrman, el Primer Cazador, recibe al personaje en el Sueño del Cazador."
  },
  {
    "id": "TR-091",
    "categoria": "PlayStation",
    "dificultad": "dificil",
    "pregunta": "¿Cuál es el nombre de la astronauta protagonista de Returnal?",
    "opciones": [
      "Selene Vassos",
      "Jesse Faden",
      "Amicia de Rune",
      "Kara"
    ],
    "correcta": 0,
    "explicacion": "Selene Vassos queda atrapada en un ciclo de muerte y regreso en el planeta Átropos."
  },
  {
    "id": "TR-092",
    "categoria": "PlayStation",
    "dificultad": "dificil",
    "pregunta": "¿Quién compuso la música de la versión original de Shadow of the Colossus (2005)?",
    "opciones": [
      "Nobuo Uematsu",
      "Yasunori Mitsuda",
      "Akira Yamaoka",
      "Kow Otani"
    ],
    "correcta": 3,
    "explicacion": "Kow Otani compuso la banda sonora orquestal de Shadow of the Colossus."
  },
  {
    "id": "TR-093",
    "categoria": "Xbox",
    "dificultad": "facil",
    "pregunta": "¿Qué alianza religiosa de especies alienígenas es una de las principales enemigas de la humanidad en Halo?",
    "opciones": [
      "Los Locust",
      "La Alianza Combine",
      "El Covenant",
      "Los Reapers"
    ],
    "correcta": 2,
    "explicacion": "El Covenant es una coalición de especies alienígenas en el universo de Halo."
  },
  {
    "id": "TR-094",
    "categoria": "Xbox",
    "dificultad": "facil",
    "pregunta": "¿Qué videojuego de Xbox permite formar una tripulación pirata y buscar tesoros en un mar compartido?",
    "opciones": [
      "The Secret of Monkey Island",
      "Sea of Thieves",
      "Assassin’s Creed IV: Black Flag",
      "Sid Meier’s Pirates!"
    ],
    "correcta": 1,
    "explicacion": "Sea of Thieves es una aventura pirata multijugador desarrollada por Rare."
  },
  {
    "id": "TR-095",
    "categoria": "Xbox",
    "dificultad": "facil",
    "pregunta": "En Gears of War, ¿qué rifle emblemático incorpora una motosierra como arma cuerpo a cuerpo?",
    "opciones": [
      "Lancer",
      "Hammerburst",
      "Longshot",
      "Retro Lancer"
    ],
    "correcta": 0,
    "explicacion": "El Lancer incluye una bayoneta con motosierra característica de Gears of War."
  },
  {
    "id": "TR-096",
    "categoria": "Xbox",
    "dificultad": "facil",
    "pregunta": "¿Cómo se llama el accesorio que Microsoft lanzó en 2010 para jugar en Xbox 360 sin usar un mando?",
    "opciones": [
      "Zune",
      "HoloLens",
      "SideWinder",
      "Kinect"
    ],
    "correcta": 3,
    "explicacion": "Kinect detectaba los movimientos del cuerpo y la voz para controlar los juegos."
  },
  {
    "id": "TR-097",
    "categoria": "Xbox",
    "dificultad": "media",
    "pregunta": "¿Qué estudio británico desarrolló Sea of Thieves?",
    "opciones": [
      "Turn 10 Studios",
      "Playground Games",
      "Rare",
      "Obsidian Entertainment"
    ],
    "correcta": 2,
    "explicacion": "Rare desarrolló Sea of Thieves, una aventura de piratas publicada por Xbox Game Studios."
  },
  {
    "id": "TR-098",
    "categoria": "Xbox",
    "dificultad": "media",
    "pregunta": "En Fable II, ¿qué animal acompaña al héroe y puede ayudar a encontrar tesoros?",
    "opciones": [
      "Un cuervo",
      "Un perro",
      "Un caballo",
      "Un gato"
    ],
    "correcta": 1,
    "explicacion": "El perro de Fable II puede seguir rastros, encontrar objetos y acompañar al héroe."
  },
  {
    "id": "TR-099",
    "categoria": "Xbox",
    "dificultad": "media",
    "pregunta": "¿Qué estudio desarrolló Psychonauts 2?",
    "opciones": [
      "Double Fine Productions",
      "Obsidian Entertainment",
      "Ninja Theory",
      "Compulsion Games"
    ],
    "correcta": 0,
    "explicacion": "Double Fine, dirigido por Tim Schafer, desarrolló Psychonauts 2, publicado por Xbox Game Studios en 2021."
  },
  {
    "id": "TR-100",
    "categoria": "Xbox",
    "dificultad": "dificil",
    "pregunta": "En Halo 2, ¿cómo se llama el Sangheili que el jugador controla como el Inquisidor (Arbiter)?",
    "opciones": [
      "Rtas ’Vadum",
      "Tartarus",
      "Jul ’Mdama",
      "Thel ’Vadamee"
    ],
    "correcta": 3,
    "explicacion": "Thel ’Vadamee es el Inquisidor jugable de Halo 2, conocido después como Thel ’Vadam."
  },
  {
    "id": "TR-101",
    "categoria": "Xbox",
    "dificultad": "dificil",
    "pregunta": "En Perfect Dark, ¿qué empresa rival del Instituto Carrington desarrolla tecnología alienígena?",
    "opciones": [
      "Ultratech",
      "Aperture Science",
      "dataDyne",
      "Armacham Technology"
    ],
    "correcta": 2,
    "explicacion": "dataDyne es una poderosa corporación antagonista de Perfect Dark."
  },
  {
    "id": "TR-102",
    "categoria": "Xbox",
    "dificultad": "dificil",
    "pregunta": "¿Qué corporación ficticia organiza el torneo de la saga Killer Instinct?",
    "opciones": [
      "dataDyne",
      "Ultratech",
      "Abstergo Industries",
      "Shinra"
    ],
    "correcta": 1,
    "explicacion": "Ultratech utiliza el torneo de Killer Instinct para sus propios experimentos y planes."
  },
  {
    "id": "TR-103",
    "categoria": "PC",
    "dificultad": "facil",
    "pregunta": "En League of Legends, ¿qué estructura de la base rival hay que destruir para ganar una partida tradicional?",
    "opciones": [
      "El Nexo",
      "El inhibidor",
      "La torreta del nexo",
      "El Heraldo"
    ],
    "correcta": 0,
    "explicacion": "La victoria se obtiene destruyendo el Nexo enemigo."
  },
  {
    "id": "TR-104",
    "categoria": "PC",
    "dificultad": "facil",
    "pregunta": "¿Qué simulador de construcción de ciudades permite diseñar carreteras, zonas y servicios públicos?",
    "opciones": [
      "Euro Truck Simulator 2",
      "Planet Coaster",
      "Farming Simulator",
      "Cities: Skylines"
    ],
    "correcta": 3,
    "explicacion": "Cities: Skylines ofrece herramientas para planificar y administrar una ciudad."
  },
  {
    "id": "TR-105",
    "categoria": "PC",
    "dificultad": "media",
    "pregunta": "¿Qué expansión de StarCraft II se centra en la historia de Sarah Kerrigan y los zerg?",
    "opciones": [
      "Wings of Liberty",
      "Legacy of the Void",
      "Heart of the Swarm",
      "Brood War"
    ],
    "correcta": 2,
    "explicacion": "Heart of the Swarm continúa la historia de Kerrigan tras Wings of Liberty."
  },
  {
    "id": "TR-106",
    "categoria": "PC",
    "dificultad": "dificil",
    "pregunta": "En Portal 2, ¿qué nombre tenía la antigua asistente de Aperture Science cuya personalidad se relaciona con GLaDOS?",
    "opciones": [
      "Cave Johnson",
      "Caroline",
      "Chell",
      "Atlas"
    ],
    "correcta": 1,
    "explicacion": "Caroline trabajó con Cave Johnson y su historia se vincula con el origen de GLaDOS."
  },
  {
    "id": "TR-107",
    "categoria": "PC",
    "dificultad": "dificil",
    "pregunta": "En StarCraft II: Wings of Liberty, ¿cómo se llama la nave que sirve de base de operaciones a Jim Raynor?",
    "opciones": [
      "Hyperion",
      "Speartip",
      "Leviathan",
      "Gantrithor"
    ],
    "correcta": 0,
    "explicacion": "La Hyperion es el crucero de batalla desde el que Jim Raynor dirige a sus Rebeldes."
  },
  {
    "id": "TR-108",
    "categoria": "PC",
    "dificultad": "dificil",
    "pregunta": "En Dota 2, ¿qué criatura neutral deja caer la Égida del Inmortal cuando es derrotada?",
    "opciones": [
      "Tormentor",
      "Ancient Apparition",
      "Rikimaru",
      "Roshan"
    ],
    "correcta": 3,
    "explicacion": "Roshan protege la Égida del Inmortal y constituye un objetivo estratégico."
  },
  {
    "id": "TR-109",
    "categoria": "Indies",
    "dificultad": "facil",
    "pregunta": "En Stardew Valley, ¿qué edificio de granja sirve para alojar gallinas?",
    "opciones": [
      "Establo",
      "Silo",
      "Gallinero",
      "Cobertizo"
    ],
    "correcta": 2,
    "explicacion": "El gallinero permite criar gallinas y otros animales pequeños en Stardew Valley."
  },
  {
    "id": "TR-110",
    "categoria": "Indies",
    "dificultad": "media",
    "pregunta": "¿Qué moneda se usa principalmente en Hollow Knight para comprar mapas y objetos?",
    "opciones": [
      "Esencias",
      "Geo",
      "Almas",
      "Rosas"
    ],
    "correcta": 1,
    "explicacion": "Los enemigos y tesoros de Hallownest proporcionan Geo, la moneda del reino."
  },
  {
    "id": "TR-111",
    "categoria": "Indies",
    "dificultad": "media",
    "pregunta": "¿Cómo se llama la protagonista que asciende la montaña en Celeste?",
    "opciones": [
      "Madeline",
      "Theo",
      "Badeline",
      "Granny"
    ],
    "correcta": 0,
    "explicacion": "Madeline es el personaje jugable de Celeste y afronta el ascenso de la montaña."
  },
  {
    "id": "TR-112",
    "categoria": "Indies",
    "dificultad": "media",
    "pregunta": "¿Qué videojuego independiente te pone al mando de un barco que acompaña a espíritus al más allá?",
    "opciones": [
      "Dredge",
      "A Short Hike",
      "Moonlighter",
      "Spiritfarer"
    ],
    "correcta": 3,
    "explicacion": "Spiritfarer consiste en cuidar a espíritus y despedirse de ellos desde un barco."
  },
  {
    "id": "TR-113",
    "categoria": "Indies",
    "dificultad": "dificil",
    "pregunta": "En FEZ, ¿cómo se llama el personaje que descubre la posibilidad de rotar la perspectiva del mundo?",
    "opciones": [
      "Niko",
      "The Kid",
      "Gomez",
      "Hat Kid"
    ],
    "correcta": 2,
    "explicacion": "Gomez recibe un fez y descubre que puede girar la perspectiva del escenario."
  },
  {
    "id": "TR-114",
    "categoria": "Indies",
    "dificultad": "dificil",
    "pregunta": "¿Qué jefe espera al final de la Torre del Reloj en Dead Cells?",
    "opciones": [
      "La Mano del Rey",
      "La Guardiana del Tiempo",
      "El Conserje",
      "El Gigante"
    ],
    "correcta": 1,
    "explicacion": "La Guardiana del Tiempo (Time Keeper) es la jefa vinculada a la Torre del Reloj."
  },
  {
    "id": "TR-115",
    "categoria": "Pokémon",
    "dificultad": "facil",
    "pregunta": "¿Qué piedra permite evolucionar a Pikachu en Raichu en los juegos principales?",
    "opciones": [
      "Piedra Trueno",
      "Piedra Agua",
      "Piedra Fuego",
      "Piedra Lunar"
    ],
    "correcta": 0,
    "explicacion": "Pikachu evoluciona a Raichu mediante una Piedra Trueno en la mayoría de juegos de la serie."
  },
  {
    "id": "TR-116",
    "categoria": "Pokémon",
    "dificultad": "facil",
    "pregunta": "¿Qué tipo de Pokémon es inmune a los ataques de tipo Eléctrico?",
    "opciones": [
      "Volador",
      "Agua",
      "Acero",
      "Tierra"
    ],
    "correcta": 3,
    "explicacion": "Los Pokémon de tipo Tierra son inmunes a los movimientos Eléctricos, salvo excepciones que alteran la inmunidad."
  },
  {
    "id": "TR-117",
    "categoria": "Pokémon",
    "dificultad": "facil",
    "pregunta": "¿En qué Pokémon evoluciona Magikarp al alcanzar el nivel necesario?",
    "opciones": [
      "Milotic",
      "Lapras",
      "Gyarados",
      "Seaking"
    ],
    "correcta": 2,
    "explicacion": "Magikarp evoluciona a Gyarados a partir del nivel 20."
  },
  {
    "id": "TR-118",
    "categoria": "Pokémon",
    "dificultad": "facil",
    "pregunta": "¿Cuál de estos Pokémon iniciales de Johto es de tipo Fuego?",
    "opciones": [
      "Totodile",
      "Cyndaquil",
      "Chikorita",
      "Treecko"
    ],
    "correcta": 1,
    "explicacion": "Cyndaquil es el inicial de tipo Fuego de la región Johto."
  },
  {
    "id": "TR-119",
    "categoria": "Pokémon",
    "dificultad": "media",
    "pregunta": "¿Qué objeto debe llevar Scyther al ser intercambiado para evolucionar a Scizor en generaciones clásicas?",
    "opciones": [
      "Revestimiento Metálico",
      "Piedra Día",
      "Colmillo Agudo",
      "Piedra Oval"
    ],
    "correcta": 0,
    "explicacion": "Scyther evoluciona a Scizor al intercambiarlo con un Revestimiento Metálico en los juegos tradicionales."
  },
  {
    "id": "TR-120",
    "categoria": "Pokémon",
    "dificultad": "media",
    "pregunta": "¿Qué Pokémon legendario de Sinnoh está asociado con el espacio?",
    "opciones": [
      "Dialga",
      "Giratina",
      "Heatran",
      "Palkia"
    ],
    "correcta": 3,
    "explicacion": "Palkia representa el espacio; Dialga está ligado al tiempo."
  },
  {
    "id": "TR-121",
    "categoria": "Pokémon",
    "dificultad": "media",
    "pregunta": "¿Qué región se presentó por primera vez en Pokémon Negro y Blanco?",
    "opciones": [
      "Kalos",
      "Sinnoh",
      "Teselia (Unova)",
      "Alola"
    ],
    "correcta": 2,
    "explicacion": "Pokémon Negro y Blanco transcurren en Teselia, llamada Unova en inglés."
  },
  {
    "id": "TR-122",
    "categoria": "Pokémon",
    "dificultad": "media",
    "pregunta": "¿En qué Pokémon evoluciona Ralts al alcanzar el nivel 20?",
    "opciones": [
      "Gardevoir",
      "Kirlia",
      "Gallade",
      "Gothorita"
    ],
    "correcta": 1,
    "explicacion": "Ralts evoluciona a Kirlia en el nivel 20; desde ahí puede alcanzar otras evoluciones."
  },
  {
    "id": "TR-123",
    "categoria": "Pokémon",
    "dificultad": "media",
    "pregunta": "¿Qué Poké Ball mejora la captura de especies de tipo Agua o Bicho?",
    "opciones": [
      "Malla Ball",
      "Nido Ball",
      "Turno Ball",
      "Ocaso Ball"
    ],
    "correcta": 0,
    "explicacion": "La Malla Ball (Net Ball) facilita la captura de Pokémon de tipo Agua o Bicho."
  },
  {
    "id": "TR-124",
    "categoria": "Pokémon",
    "dificultad": "media",
    "pregunta": "En Pokémon Rubí y Zafiro, ¿qué organización intenta ampliar los océanos?",
    "opciones": [
      "Equipo Magma",
      "Equipo Galaxia",
      "Equipo Plasma",
      "Equipo Aqua"
    ],
    "correcta": 3,
    "explicacion": "El Equipo Aqua busca expandir los océanos, mientras que Magma pretende aumentar las tierras."
  },
  {
    "id": "TR-125",
    "categoria": "Pokémon",
    "dificultad": "dificil",
    "pregunta": "¿Qué habilidad permite a Aegislash alternar entre Forma Escudo y Forma Filo?",
    "opciones": [
      "Potencia Bruta",
      "Multitipo",
      "Cambio Táctico",
      "Ráfaga Delta"
    ],
    "correcta": 2,
    "explicacion": "Cambio Táctico (Stance Change) permite a Aegislash cambiar de forma según su movimiento."
  },
  {
    "id": "TR-126",
    "categoria": "Pokémon",
    "dificultad": "dificil",
    "pregunta": "¿Qué objeto permite a Giratina mantener la Forma Origen fuera del Mundo Distorsión en Pokémon Platino?",
    "opciones": [
      "Lustresfera",
      "Griseosfera",
      "Diamansfera",
      "Rocío Bondad"
    ],
    "correcta": 1,
    "explicacion": "En Pokémon Platino, la Griseosfera permite a Giratina conservar su Forma Origen."
  },
  {
    "id": "TR-127",
    "categoria": "Retro y Sega",
    "dificultad": "facil",
    "pregunta": "¿Qué equidna rojo de la saga Sonic protege la Esmeralda Maestra?",
    "opciones": [
      "Knuckles",
      "Vector",
      "Espio",
      "Charmy"
    ],
    "correcta": 0,
    "explicacion": "Knuckles custodia la Esmeralda Maestra en Angel Island."
  },
  {
    "id": "TR-128",
    "categoria": "Retro y Sega",
    "dificultad": "media",
    "pregunta": "¿Qué consola portátil de Sega competía con Game Boy y ofrecía una pantalla a color?",
    "opciones": [
      "Atari Lynx",
      "Neo Geo Pocket",
      "WonderSwan",
      "Game Gear"
    ],
    "correcta": 3,
    "explicacion": "Game Gear fue la portátil de Sega con pantalla LCD a color lanzada en 1990."
  },
  {
    "id": "TR-129",
    "categoria": "Retro y Sega",
    "dificultad": "media",
    "pregunta": "¿Qué arcade de Sega de 1986 permitía conducir un Ferrari Testarossa por carreteras costeras?",
    "opciones": [
      "Hang-On",
      "Power Drift",
      "Out Run",
      "Virtua Racing"
    ],
    "correcta": 2,
    "explicacion": "Out Run, dirigido por Yu Suzuki, popularizó los juegos de conducción arcade con rutas ramificadas."
  },
  {
    "id": "TR-130",
    "categoria": "Retro y Sega",
    "dificultad": "media",
    "pregunta": "¿Cómo se llama la presentadora espacial protagonista de Space Channel 5?",
    "opciones": [
      "NiGHTS",
      "Ulala",
      "AiAi",
      "Blaze"
    ],
    "correcta": 1,
    "explicacion": "Ulala es la reportera que baila y combate a los Morolians en Space Channel 5."
  },
  {
    "id": "TR-131",
    "categoria": "Retro y Sega",
    "dificultad": "dificil",
    "pregunta": "¿Qué diseñador japonés creó Space Invaders (1978)?",
    "opciones": [
      "Tomohiro Nishikado",
      "Toru Iwatani",
      "Yu Suzuki",
      "Gunpei Yokoi"
    ],
    "correcta": 0,
    "explicacion": "Tomohiro Nishikado diseñó Space Invaders en Taito, que lo lanzó en 1978."
  },
  {
    "id": "TR-132",
    "categoria": "Retro y Sega",
    "dificultad": "dificil",
    "pregunta": "¿Qué consola de Sega recibió el nombre en clave Katana durante su desarrollo?",
    "opciones": [
      "Saturn",
      "Mega Drive",
      "Master System",
      "Dreamcast"
    ],
    "correcta": 3,
    "explicacion": "Katana fue uno de los nombres de proyecto asociados con Sega Dreamcast."
  },
  {
    "id": "TR-133",
    "categoria": "Retro y Sega",
    "dificultad": "dificil",
    "pregunta": "¿Qué consola de NEC utilizó tarjetas HuCard como soporte de juegos?",
    "opciones": [
      "Neo Geo CD",
      "3DO",
      "PC Engine",
      "Atari Jaguar"
    ],
    "correcta": 2,
    "explicacion": "La PC Engine, conocida en Norteamérica como TurboGrafx-16, utilizaba tarjetas HuCard."
  },
  {
    "id": "TR-134",
    "categoria": "Retro y Sega",
    "dificultad": "dificil",
    "pregunta": "¿Qué arcade de Sega lanzado en 1985 permitía inclinar una motocicleta física para conducir?",
    "opciones": [
      "Out Run",
      "Hang-On",
      "Space Harrier",
      "After Burner"
    ],
    "correcta": 1,
    "explicacion": "Hang-On utilizó gabinetes de motocicleta que respondían al movimiento del jugador."
  },
  {
    "id": "TR-135",
    "categoria": "General",
    "dificultad": "facil",
    "pregunta": "En muchos Resident Evil clásicos, ¿qué objeto permite guardar el progreso de la partida?",
    "opciones": [
      "Una máquina de escribir",
      "Una cabina telefónica",
      "Un televisor",
      "Una radio"
    ],
    "correcta": 0,
    "explicacion": "En entregas clásicas de Resident Evil se guarda la partida utilizando máquinas de escribir."
  },
  {
    "id": "TR-136",
    "categoria": "General",
    "dificultad": "media",
    "pregunta": "En Resident Evil (1996), ¿qué personaje dispone de una ganzúa para abrir ciertas cerraduras?",
    "opciones": [
      "Chris Redfield",
      "Albert Wesker",
      "Barry Burton",
      "Jill Valentine"
    ],
    "correcta": 3,
    "explicacion": "Jill Valentine puede utilizar una ganzúa para abrir puertas y cajones específicos."
  },
  {
    "id": "TR-137",
    "categoria": "General",
    "dificultad": "media",
    "pregunta": "En The Witcher 3, ¿cómo se llama el juego de cartas que Geralt puede disputar en tabernas?",
    "opciones": [
      "Triple Triad",
      "Arcomago",
      "Gwynt (Gwent)",
      "Hearthstone"
    ],
    "correcta": 2,
    "explicacion": "Gwynt, llamado Gwent en inglés, es el juego de cartas coleccionables dentro de The Witcher 3."
  }
];
