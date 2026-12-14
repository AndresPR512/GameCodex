const TRUCOS_DATOS = [
  {
    id: 1,
    juego: "Doom — modo Dios",
    codigo: "IDDQD",
    efecto: "Activa el modo Dios y otorga invulnerabilidad.",
    plataforma: "PC",
    imagen: "img/curiosidades/doom.webp"
  },
  {
    id: 2,
    juego: "Contra — 30 vidas",
    codigo: "↑ ↑ ↓ ↓ ← → ← → B A",
    efecto: "Otorga 30 vidas adicionales al comenzar la partida.",
    plataforma: "NES",
    imagen: "img/curiosidades/contra.webp"
  },
  {
    id: 3,
    juego: "Duke Nukem 3D — invulnerabilidad",
    codigo: "DNKROZ",
    efecto: "Activa invulnerabilidad y permite utilizar el jetpack.",
    plataforma: "PC",
    imagen: "img/curiosidades/dukenukem.webp"
  },
  {
    id: 4,
    juego: "StarCraft — recursos",
    codigo: "SHOW ME THE MONEY",
    efecto: "Añade 10.000 minerales y 10.000 unidades de gas.",
    plataforma: "PC",
    imagen: "img/curiosidades/starcraft.webp"
  },
  {
    id: 5,
    juego: "Warcraft III — modo Dios",
    codigo: "WHOSYOURDADDY",
    efecto: "Activa el modo Dios: tus unidades son invulnerables y eliminan enemigos de un golpe.",
    plataforma: "PC",
    imagen: "img/curiosidades/warcraft3.webp"
  },
  {
    id: 6,
    juego: "Age of Empires II — automóvil Cobra",
    codigo: "HOW DO YOU TURN THIS ON",
    efecto: "Genera un automóvil Cobra en el centro urbano.",
    plataforma: "PC",
    imagen: "img/curiosidades/ageofempires2.webp"
  },
  {
    id: 7,
    juego: "The Sims 4 — dinero",
    codigo: "MOTHERLODE",
    efecto: "Añade 50.000 simoleones a la familia.",
    plataforma: "PC",
    nota: "Puede requerir abrir primero la consola de trucos.",
    imagen: "img/curiosidades/sims4.webp"
  },
  {
    id: 8,
    juego: "GTA: Vice City — salud",
    codigo: "ASPIRINE",
    efecto: "Restaura completamente la salud de Tommy.",
    plataforma: "PC",
    imagen: "img/curiosidades/vicecity.webp"
  },
  {
    id: 9,
    juego: "GTA: San Andreas — salud, blindaje y dinero",
    codigo: "HESOYAM",
    efecto: "Restaura salud y blindaje, repara el vehículo y añade $250.000.",
    plataforma: "PC",
    imagen: "img/curiosidades/sanandreas.webp"
  },
  {
    id: 10,
    juego: "GTA V — invulnerabilidad",
    codigo: "→ X → ← → R1 → ← X △",
    efecto: "Activa invulnerabilidad durante cinco minutos.",
    plataforma: "PlayStation 3, PlayStation 4 y PlayStation 5",
    nota: "Funciona en el modo historia, no en GTA Online.",
    imagen: "img/curiosidades/gtav.webp"
  },
  {
    id: 11,
    juego: "The Elder Scrolls V: Skyrim — atravesar objetos",
    codigo: "TCL",
    efecto: "Activa o desactiva la ausencia de colisiones, permitiendo atravesar paredes y objetos.",
    plataforma: "PC",
    nota: "Se introduce en la consola de comandos.",
    imagen: "img/curiosidades/skyrim.webp"
  },
  {
    id: 12,
    juego: "Fallout 3 — modo Dios",
    codigo: "TGM",
    efecto: "Activa el modo Dios, con invulnerabilidad y munición ilimitada.",
    plataforma: "PC",
    nota: "Se introduce en la consola de comandos.",
    imagen: "img/curiosidades/fallout3.webp"
  },
  {
    id: 13,
    juego: "Mortal Kombat — activar sangre",
    codigo: "A, B, A, C, A, B, B",
    efecto: "Activa la sangre, deshabilitada inicialmente en esta versión.",
    plataforma: "Mega Drive/Genesis",
    imagen: "img/curiosidades/mortalkombat.webp"
  },
  {
    id: 14,
    juego: "Sonic the Hedgehog 2 — selección de niveles",
    codigo: "↑ ↑ ↑ ↓ ↓ ↓ ← → ← →; luego mantener A y pulsar Start",
    efecto: "Permite acceder a una pantalla de selección de niveles.",
    plataforma: "Mega Drive/Genesis",
    nota: "La secuencia corresponde a la versión original de Mega Drive/Genesis.",
    imagen: "img/curiosidades/sonic2.webp"
  },
  {
    id: 15,
    juego: "GTA: San Andreas — salud, blindaje y dinero",
    codigo: "R1 R2 L1 X ← ↓ → ↑ ← ↓ → ↑",
    efecto: "Recupera salud, llena el blindaje, repara el vehículo actual y añade $250.000.",
    plataforma: "PlayStation 2",
    imagen: "img/curiosidades/sanandreas.webp"
  },
  {
    id: 16,
    juego: "Sonic the Hedgehog 2 — modo Debug",
    codigo: "En Sound Test: 01, 09, 09, 02, 01, 01, 02, 04",
    efecto: "Permite transformar a Sonic en objetos del escenario y colocarlos durante el nivel.",
    plataforma: "Mega Drive/Genesis",
    nota: "Primero hay que desbloquear la selección de niveles; después se introduce la secuencia en Sound Test.",
    imagen: "img/curiosidades/sonic2.webp"
  },
  {
    id: 17,
    juego: "GTA: Vice City — armas avanzadas",
    codigo: "R1 R2 L1 R2 ← ↓ → ↑ ← ↓ → ↑",
    efecto: "Desbloquea un conjunto de armas avanzadas.",
    plataforma: "PlayStation 2",
    imagen: "img/curiosidades/vicecity.webp"
  },
  {
    id: 18,
    juego: "GTA III — salud completa",
    codigo: "R2 R2 L1 R1 ← ↓ → ↑ ← ↓ → ↑",
    efecto: "Recupera completamente la salud del personaje.",
    plataforma: "PlayStation 2",
    imagen: "img/curiosidades/gta3.webp"
  },
  {
    id: 19,
    juego: "GTA: San Andreas — Jetpack",
    codigo: "← → L1 L2 R1 R2 ↑ ↓ ← →",
    efecto: "Genera un Jetpack que permite volar y desplazarse por el mapa.",
    plataforma: "PlayStation 2",
    imagen: "img/curiosidades/sanandreas.webp"
  },
  {
    id: 20,
    juego: "GTA: Vice City — salud completa",
    codigo: "R1 R2 L1 O ← ↓ → ↑ ← ↓ → ↑",
    efecto: "Restaura toda la salud de Tommy y también repara el vehículo si está conduciendo.",
    plataforma: "PlayStation 2",
    imagen: "img/curiosidades/vicecity.webp"
  }
];
