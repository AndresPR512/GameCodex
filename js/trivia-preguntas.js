/* ==========================================================================
   GameCodex | trivia-preguntas.js (HU-19)
   Banco de 60 preguntas, separado de la lógica de la trivia.
   Guía de edición: docs/TRIVIA.md

   18 fáciles | 24 medias | 18 difíciles
   Partidas de 10: 3 fáciles, 4 medias y 3 difíciles.

   Campos: id (único y permanente), categoria, dificultad, pregunta,
   opciones (4 únicas), correcta (índice 0–3), explicacion.
   Al eliminar una pregunta, NO reutilices su ID en otras preguntas.
   ========================================================================== */

window.GameCodexTriviaPreguntas = [
  {
    id: "TR-003", categoria: "Minecraft", dificultad: "facil",
    pregunta: "¿Qué bloque forma el marco de un portal al Nether en Minecraft?",
    opciones: ["Piedra", "Hierro", "Diamante", "Obsidiana"], correcta: 3,
    explicacion: "Un portal convencional se construye con obsidiana y se enciende con fuego."
  },
  {
    id: "TR-014", categoria: "Nintendo", dificultad: "facil",
    pregunta: "¿Qué arma legendaria está asociada con Link en numerosas entregas de Zelda?",
    opciones: ["Excalibur", "Espada Maestra", "Espada de Plata", "Hoja Carmesí"], correcta: 1,
    explicacion: "La Espada Maestra es conocida como la espada que sella la oscuridad."
  },
  {
    id: "TR-015", categoria: "Nintendo", dificultad: "media",
    pregunta: "¿En qué año salió The Legend of Zelda: Ocarina of Time?",
    opciones: ["1996", "1998", "2000", "2002"], correcta: 1,
    explicacion: "Ocarina of Time llegó a Nintendo 64 en 1998."
  },
  {
    id: "TR-017", categoria: "Nintendo", dificultad: "facil",
    pregunta: "En Mario Kart, ¿qué objeto persigue al jugador que va en primer lugar?",
    opciones: ["Plátano", "Bomba", "Rayo", "Caparazón azul"], correcta: 3,
    explicacion: "El caparazón azul va directo al líder de la carrera."
  },
  {
    id: "TR-018", categoria: "Nintendo", dificultad: "facil",
    pregunta: "En Animal Crossing, ¿quién se encarga de ampliar tu vivienda a cambio de bayas?",
    opciones: ["Tom Nook", "Canela", "Mabel", "Pablo"], correcta: 0,
    explicacion: "Tom Nook gestiona las ampliaciones de vivienda y sus correspondientes préstamos."
  },
  {
    id: "TR-022", categoria: "Terror", dificultad: "facil",
    pregunta: "¿En qué ciudad transcurre gran parte de Resident Evil 2?",
    opciones: ["Silent Hill", "Raccoon City", "Los Santos", "Rapture"], correcta: 1,
    explicacion: "Leon y Claire intentan sobrevivir al brote de Raccoon City."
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
    id: "TR-026", categoria: "Disparos", dificultad: "media",
    pregunta: "¿En qué juego aparece el famoso mapa Dust II?",
    opciones: ["Call of Duty", "Counter-Strike", "Valorant", "Overwatch"], correcta: 1,
    explicacion: "Dust II es uno de los mapas más conocidos de Counter-Strike."
  },
  {
    id: "TR-028", categoria: "Rol", dificultad: "facil",
    pregunta: "¿Qué brujo protagoniza The Witcher 3: Wild Hunt?",
    opciones: ["Geralt de Rivia", "Aiden Pearce", "Ezio Auditore", "Dante"], correcta: 0,
    explicacion: "Geralt de Rivia es el brujo protagonista de la saga."
  },
  {
    id: "TR-029", categoria: "Rol", dificultad: "facil",
    pregunta: "¿Quién utiliza la Buster Sword al comienzo de Final Fantasy VII?",
    opciones: ["Squall Leonhart", "Tidus", "Cloud Strife", "Sora"], correcta: 2,
    explicacion: "Cloud Strife utiliza la Buster Sword al comienzo de Final Fantasy VII."
  },
  {
    id: "TR-030", categoria: "Indies", dificultad: "facil",
    pregunta: "¿Qué juego de plataformas se centra en ascender una montaña y dominar un impulso aéreo?",
    opciones: ["Hollow Knight", "Celeste", "Cuphead", "Undertale"], correcta: 1,
    explicacion: "Celeste combina saltos precisos y un impulso aéreo con la historia de Madeline."
  },
  {
    id: "TR-031", categoria: "Indies", dificultad: "media",
    pregunta: "¿En qué reino subterráneo transcurre la aventura de Hollow Knight?",
    opciones: ["Hallownest", "Hyrule", "Azeroth", "Tamriel"], correcta: 0,
    explicacion: "Hallownest es el reino en ruinas donde explora el caballero sin nombre."
  },
  {
    id: "TR-032", categoria: "Retro", dificultad: "media",
    pregunta: "¿En qué videojuego apareció Mario por primera vez?",
    opciones: ["Mario Bros.", "Super Mario Bros.", "Donkey Kong", "Popeye"], correcta: 2,
    explicacion: "Mario debutó en Donkey Kong (1981) con el nombre de Jumpman."
  },
  {
    id: "TR-033", categoria: "Retro", dificultad: "media",
    pregunta: "¿Qué empresa lanzó el videojuego Pong en 1972?",
    opciones: ["Atari", "Nintendo", "Sega", "Namco"], correcta: 0,
    explicacion: "Pong, de Atari, fue uno de los primeros videojuegos comerciales de éxito."
  },
  {
    id: "TR-034", categoria: "Retro", dificultad: "dificil",
    pregunta: "¿Qué desarrollador creó Tetris en 1984?",
    opciones: ["Shigeru Miyamoto", "Satoru Iwata", "Alexey Pajitnov", "Gunpei Yokoi"], correcta: 2,
    explicacion: "Alexey Pajitnov diseñó Tetris mientras trabajaba en la Unión Soviética."
  },
  {
    id: "TR-035", categoria: "Sega", dificultad: "media",
    pregunta: "¿Cuál fue la última consola de sobremesa que fabricó Sega?",
    opciones: ["Saturn", "Mega Drive", "Master System", "Dreamcast"], correcta: 3,
    explicacion: "Tras el final de Dreamcast en 2001, Sega dejó de fabricar consolas."
  },
  {
    id: "TR-036", categoria: "Cultura gamer", dificultad: "media",
    pregunta: "¿En qué ciudad japonesa está la sede central de Nintendo?",
    opciones: ["Tokio", "Osaka", "Nagoya", "Kioto"], correcta: 3,
    explicacion: "Nintendo nació en Kioto en 1889 como fabricante de cartas."
  },
  {
    id: "TR-037", categoria: "Cultura gamer", dificultad: "media",
    pregunta: "¿Qué estudio compró Microsoft en 2014 por unos 2.500 millones de dólares?",
    opciones: ["Rare", "Mojang", "Bungie", "Bethesda"], correcta: 1,
    explicacion: "Mojang es el estudio sueco creador de Minecraft."
  },
  {
    id: "TR-038", categoria: "Rol", dificultad: "media",
    pregunta: "¿Qué autor de Juego de Tronos colaboró en el mundo de Elden Ring?",
    opciones: ["J. R. R. Tolkien", "Brandon Sanderson", "Andrzej Sapkowski", "George R. R. Martin"], correcta: 3,
    explicacion: "Martin escribió el trasfondo del juego y FromSoftware se encargó del diseño."
  },
  {
    id: "TR-039", categoria: "Indies", dificultad: "dificil",
    pregunta: "¿Qué desarrollador, conocido como ConcernedApe, creó Stardew Valley?",
    opciones: ["Eric Barone", "Toby Fox", "Jonathan Blow", "Edmund McMillen"], correcta: 0,
    explicacion: "Eric Barone desarrolla Stardew Valley bajo el seudónimo ConcernedApe."
  },
  {
    id: "TR-040", categoria: "Pokémon", dificultad: "facil",
    pregunta: "¿En qué región transcurren Pokémon Rubí y Zafiro?",
    opciones: ["Kanto", "Sinnoh", "Hoenn", "Galar"], correcta: 2,
    explicacion: "Hoenn es la región introducida en la tercera generación de Pokémon."
  },
  {
    id: "TR-041", categoria: "Nintendo", dificultad: "facil",
    pregunta: "¿Qué estudio desarrolla principalmente la saga Xenoblade Chronicles?",
    opciones: ["HAL Laboratory", "Game Freak", "Monolith Soft", "Retro Studios"], correcta: 2,
    explicacion: "Monolith Soft es el estudio responsable de la serie Xenoblade Chronicles."
  },
  {
    id: "TR-042", categoria: "Nintendo", dificultad: "facil",
    pregunta: "¿Qué personaje puede montar Mario para superar niveles de Super Mario Galaxy 2?",
    opciones: ["Diddy Kong", "Plessie", "Yoshi", "Epona"], correcta: 2,
    explicacion: "Yoshi aparece como montura en Super Mario Galaxy 2 y aporta habilidades especiales."
  },
  {
    id: "TR-043", categoria: "PlayStation", dificultad: "facil",
    pregunta: "¿Qué arma hereda Kratos de Faye y puede lanzar para que regrese a su mano en God of War (2018)?",
    opciones: ["Espadas del Caos", "Lanza Draupnir", "Espada del Olimpo", "Hacha Leviatán"], correcta: 3,
    explicacion: "El Hacha Leviatán fue originalmente un arma de Faye."
  },
  {
    id: "TR-044", categoria: "Xbox", dificultad: "facil",
    pregunta: "¿Qué inteligencia artificial acompaña al Jefe Maestro en gran parte de Halo?",
    opciones: ["Cortana", "GAIA", "EDI", "GLaDOS"], correcta: 0,
    explicacion: "Cortana acompaña a John-117 en varias entregas de Halo."
  },
  {
    id: "TR-045", categoria: "PC", dificultad: "facil",
    pregunta: "¿Qué compañía ficticia administra las instalaciones de pruebas de Portal?",
    opciones: ["Black Mesa", "Abstergo", "Aperture Science", "Shinra"], correcta: 2,
    explicacion: "Aperture Science es la empresa detrás de las pruebas de los portales."
  },
  {
    id: "TR-046", categoria: "Indies", dificultad: "facil",
    pregunta: "¿Qué personaje controlas en Hollow Knight: Silksong?",
    opciones: ["The Knight", "Quirrel", "Hornet", "Zote"], correcta: 2,
    explicacion: "Hornet es la protagonista jugable de Silksong."
  },
  {
    id: "TR-047", categoria: "Indies", dificultad: "facil",
    pregunta: "¿Qué tipo de carta modifica las reglas y multiplicadores de las manos en Balatro?",
    opciones: ["Cartas de terreno", "Cartas de evolución", "Cartas de energía", "Comodines (Jokers)"], correcta: 3,
    explicacion: "Los comodines generan efectos que transforman la puntuación de las manos."
  },
  {
    id: "TR-048", categoria: "Terror", dificultad: "facil",
    pregunta: "¿Qué animatrónico es la principal amenaza física en Five Nights at Freddy’s 3?",
    opciones: ["Springtrap", "Circus Baby", "Glamrock Freddy", "The Puppet"], correcta: 0,
    explicacion: "Springtrap acecha al jugador durante las noches de FNAF 3."
  },
  {
    id: "TR-049", categoria: "Sega", dificultad: "facil",
    pregunta: "¿A qué saga pertenece Kazuma Kiryu?",
    opciones: ["Persona", "Yakuza / Like a Dragon", "Shenmue", "Judgment"], correcta: 1,
    explicacion: "Kazuma Kiryu protagoniza varias entregas de Yakuza, hoy conocida como Like a Dragon."
  },
  {
    id: "TR-050", categoria: "Nintendo", dificultad: "media",
    pregunta: "En Majora’s Mask, ¿cuántos días dura el ciclo antes de que caiga la Luna?",
    opciones: ["Uno", "Cinco", "Tres", "Siete"], correcta: 2,
    explicacion: "La aventura gira en torno a un ciclo de tres días que Link puede reiniciar."
  },
  {
    id: "TR-051", categoria: "Nintendo", dificultad: "media",
    pregunta: "¿Quién acompaña a Link y lo guía en The Legend of Zelda: Twilight Princess?",
    opciones: ["Fi", "Navi", "Tatl", "Midna"], correcta: 3,
    explicacion: "Midna acompaña a Link durante buena parte de Twilight Princess."
  },
  {
    id: "TR-052", categoria: "Pokémon", dificultad: "media",
    pregunta: "¿Qué Pokémon legendario representa el tiempo en la mitología de Sinnoh?",
    opciones: ["Dialga", "Palkia", "Giratina", "Heatran"], correcta: 0,
    explicacion: "Dialga está asociado con el tiempo; Palkia, con el espacio."
  },
  {
    id: "TR-053", categoria: "PlayStation", dificultad: "media",
    pregunta: "¿Qué estudio desarrolló Ghost of Tsushima?",
    opciones: ["Naughty Dog", "Sucker Punch Productions", "Guerrilla Games", "Santa Monica Studio"], correcta: 1,
    explicacion: "Sucker Punch es el estudio detrás de Ghost of Tsushima."
  },
  {
    id: "TR-054", categoria: "Xbox", dificultad: "media",
    pregunta: "¿Qué escuadrón protagoniza la campaña de Halo: Reach?",
    opciones: ["Equipo Azul", "Escuadrón Delta", "Equipo Noble", "Equipo Osiris"], correcta: 2,
    explicacion: "En Halo: Reach controlas a Noble Six, integrante del Equipo Noble."
  },
  {
    id: "TR-055", categoria: "Xbox", dificultad: "media",
    pregunta: "¿Cómo se llama el planeta en el que transcurre la saga Gears of War?",
    opciones: ["Reach", "Pandora", "Eos", "Sera"], correcta: 3,
    explicacion: "Los conflictos entre humanos y Locust ocurren en el planeta Sera."
  },
  {
    id: "TR-056", categoria: "PC", dificultad: "media",
    pregunta: "¿En qué ciudad se desarrolla gran parte de Half-Life 2?",
    opciones: ["Ciudad 17", "Rapture", "Night City", "Ciudad 6"], correcta: 0,
    explicacion: "Ciudad 17 es uno de los principales escenarios de Half-Life 2."
  },
  {
    id: "TR-057", categoria: "Indies", dificultad: "media",
    pregunta: "¿Quién es la protagonista jugable de Hades II?",
    opciones: ["Megera", "Melínoe", "Perséfone", "Nyx"], correcta: 1,
    explicacion: "Melínoe es hermana de Zagreus y protagonista de Hades II."
  },
  {
    id: "TR-058", categoria: "Terror", dificultad: "media",
    pregunta: "¿Cómo se apellida la aristócrata que habita el castillo de Resident Evil Village?",
    opciones: ["Beneviento", "Birkin", "Dimitrescu", "Ashford"], correcta: 2,
    explicacion: "Alcina Dimitrescu reside en el castillo del pueblo de Resident Evil Village."
  },
  {
    id: "TR-059", categoria: "Rol", dificultad: "media",
    pregunta: "¿Qué torre aparece durante la Hora Oscura en Persona 3?",
    opciones: ["Palacio de Kamoshida", "Torre de Latria", "Templo del Tiempo", "Tártaro"], correcta: 3,
    explicacion: "El Tártaro aparece durante la Hora Oscura y contiene múltiples pisos."
  },
  {
    id: "TR-060", categoria: "Retro", dificultad: "media",
    pregunta: "¿Qué consola de Nintendo lanzada en 1996 seguía utilizando cartuchos?",
    opciones: ["Nintendo 64", "GameCube", "Wii", "Nintendo DS"], correcta: 0,
    explicacion: "Nintendo 64 se lanzó en Japón en 1996 y utilizaba cartuchos."
  },
  {
    id: "TR-061", categoria: "Disparos", dificultad: "media",
    pregunta: "¿Qué estudio creó el DOOM original de 1993?",
    opciones: ["Valve", "id Software", "Bungie", "Raven Software"], correcta: 1,
    explicacion: "id Software desarrolló DOOM, uno de los grandes referentes del FPS."
  },
  {
    id: "TR-062", categoria: "Nintendo", dificultad: "dificil",
    pregunta: "¿Qué planeta explora Samus Aran en Metroid Prime?",
    opciones: ["Zebes", "ZDR", "Tallon IV", "SR388"], correcta: 2,
    explicacion: "Tallon IV es el planeta que Samus investiga en el primer Metroid Prime."
  },
  {
    id: "TR-063", categoria: "Nintendo", dificultad: "dificil",
    pregunta: "¿Cómo se llama la región explorada en el modo historia de Splatoon 3?",
    opciones: ["Octo Valley", "Isla Delfino", "Términa", "Alterna"], correcta: 3,
    explicacion: "Alterna es una región clave del modo historia Return of the Mammalians."
  },
  {
    id: "TR-064", categoria: "Nintendo", dificultad: "dificil",
    pregunta: "¿Cómo se llama el mundo donde luchan Keves y Agnus en Xenoblade Chronicles 3?",
    opciones: ["Aionios", "Alrest", "Mira", "Bionis"], correcta: 0,
    explicacion: "Aionios es el mundo en el que transcurre Xenoblade Chronicles 3."
  },
  {
    id: "TR-065", categoria: "Pokémon", dificultad: "dificil",
    pregunta: "¿Qué habilidad de Shedinja evita recibir daño de ataques que no sean supereficaces?",
    opciones: ["Levitación", "Superguarda", "Espejo Mágico", "Robustez"], correcta: 1,
    explicacion: "La habilidad Superguarda protege a Shedinja contra ataques que no sean supereficaces."
  },
  {
    id: "TR-066", categoria: "PlayStation", dificultad: "dificil",
    pregunta: "¿Qué equipo interno de Sony desarrolló el Shadow of the Colossus original?",
    opciones: ["Team Asobi", "Polyphony Digital", "Team Ico", "Japan Studio XDev"], correcta: 2,
    explicacion: "Team Ico, dirigido por Fumito Ueda, creó Shadow of the Colossus."
  },
  {
    id: "TR-067", categoria: "PlayStation", dificultad: "dificil",
    pregunta: "¿Cómo se llama la IA que dirige el sistema de terraformación en Horizon Zero Dawn?",
    opciones: ["HADES", "HEPHAESTUS", "MINERVA", "GAIA"], correcta: 3,
    explicacion: "GAIA supervisaba varias subfunciones dentro del proyecto Zero Dawn."
  },
  {
    id: "TR-068", categoria: "Xbox", dificultad: "dificil",
    pregunta: "¿Qué nave de la UNSC aparece al comienzo de Halo: Combat Evolved?",
    opciones: ["Pillar of Autumn", "Forward Unto Dawn", "Infinity", "Spirit of Fire"], correcta: 0,
    explicacion: "La Pillar of Autumn transporta al Jefe Maestro hasta la Instalación 04."
  },
  {
    id: "TR-069", categoria: "Xbox", dificultad: "dificil",
    pregunta: "¿Cómo se llama el monitor de la Instalación 04 en Halo: Combat Evolved?",
    opciones: ["2401 Penitent Tangent", "343 Guilty Spark", "032 Mendicant Bias", "117 Submonitor"], correcta: 1,
    explicacion: "343 Guilty Spark custodia el primer anillo Halo visitado por el Jefe Maestro."
  },
  {
    id: "TR-070", categoria: "PC", dificultad: "dificil",
    pregunta: "¿Cuál es el nombre del detective protagonista de Disco Elysium?",
    opciones: ["Kim Kitsuragi", "Jean Vicquemare", "Harrier Du Bois", "Trant Heidelstam"], correcta: 2,
    explicacion: "Harrier «Harry» Du Bois es el detective jugable de Disco Elysium."
  },
  {
    id: "TR-071", categoria: "Indies", dificultad: "dificil",
    pregunta: "En Return of the Obra Dinn, ¿para qué organización trabaja el investigador?",
    opciones: ["Marina Real británica", "Compañía Holandesa de las Indias Orientales", "Lloyd’s Register", "Compañía de las Indias Orientales"], correcta: 3,
    explicacion: "El protagonista investiga el barco en nombre de la oficina londinense de la Compañía de las Indias Orientales."
  },
  {
    id: "TR-072", categoria: "Indies", dificultad: "dificil",
    pregunta: "¿Cuál es el número de la oficina de Stanley en The Stanley Parable?",
    opciones: ["427", "314", "221", "404"], correcta: 0,
    explicacion: "La aventura de Stanley comienza en la oficina número 427."
  },
  {
    id: "TR-073", categoria: "Indies", dificultad: "dificil",
    pregunta: "¿En qué país ficticio trabajas como inspector fronterizo en Papers, Please?",
    opciones: ["Kolechia", "Arstotzka", "Obristan", "Republia"], correcta: 1,
    explicacion: "El jugador revisa documentos en el puesto fronterizo de Arstotzka."
  },
  {
    id: "TR-074", categoria: "Terror", dificultad: "dificil",
    pregunta: "¿Cómo se llama el complejo comercial de Five Nights at Freddy’s: Security Breach?",
    opciones: ["Circus Baby’s Entertainment and Rental", "Fazbear’s Fright", "Freddy Fazbear’s Mega Pizzaplex", "Freddy Fazbear’s Pizza Place"], correcta: 2,
    explicacion: "Security Breach transcurre en el Freddy Fazbear’s Mega Pizzaplex."
  },
  {
    id: "TR-075", categoria: "Rol", dificultad: "dificil",
    pregunta: "¿Qué dragón vive en la Garganta del Mundo y ayuda al Sangre de Dragón en Skyrim?",
    opciones: ["Alduin", "Odahviing", "Durnehviir", "Paarthurnax"], correcta: 3,
    explicacion: "Paarthurnax enseña al protagonista y vive en la cima de la Garganta del Mundo."
  },
  {
    id: "TR-076", categoria: "Rol", dificultad: "dificil",
    pregunta: "¿Quién custodia la Runa de la Muerte en Elden Ring?",
    opciones: ["Maliketh, la Hoja Negra", "Morgott, rey de los Augurios", "Radahn, Azote de las Estrellas", "Godrick el Injertado"], correcta: 0,
    explicacion: "Maliketh es el guardián de la Muerte Destinada en Elden Ring."
  },
  {
    id: "TR-077", categoria: "Sega", dificultad: "dificil",
    pregunta: "¿En qué videojuego debutó Shadow the Hedgehog?",
    opciones: ["Sonic Heroes", "Sonic Adventure 2", "Shadow the Hedgehog", "Sonic Adventure"], correcta: 1,
    explicacion: "Shadow apareció por primera vez en Sonic Adventure 2 (2001)."
  }
];
