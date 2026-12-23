const SPECIAL_POWER_COOLDOWN = 15; // Platform hero special recharge, in seconds.
// Canvas and viewport setup.
const canvas = document.querySelector('#game'),
  context = canvas.getContext('2d'),
  overlay = document.querySelector('#overlay');
const VIEWPORT_WIDTH = 960,
  VIEWPORT_HEIGHT = 540,
  FLOOR_Y = 460,
  heldKeys = new Set(),
  pressedKeys = new Set();

// Level definitions and display names.
const levels = [
  [
    'Houston, on a perdu le chat',
    'alex',
    ['alien', 'mower', 'drone'],
    'Alex : Moka ? Pourquoi la tondeuse me poursuit ?',
  ],
  [
    'La révolte de l\'électroménager',
    'coline',
    ['vacuum', 'toaster', 'fridge'],
    'Coline : Même le grille-pain a décidé de me faire chier.',
  ],
  [
    'Les zombies du Wi-Fi',
    'alex',
    ['zombie', 'scooter', 'vr'],
    'Alex : Ils ont tous installé la dernière mise à jour…',
  ],
  [
    'Erreur 404 : chat introuvable',
    'coline',
    ['hacker', 'printer', 'toilet'],
    'Coline : Un WC connecté. Évidemment.',
  ],
  [
    'Moka, descends de là !',
    'alex',
    ['miaougpt', 'lord'],
    'Lord Moka : À GENOUX, MISÉRABLES TERRIENS !',
  ],
];
// Platform indexes in enemyPlatforms place ranged guards on ledges; -1 keeps them on the floor.
const levelLayouts = [
  {
    enemyOrder: ['alien', 'drone', 'mower', 'mower', 'alien', 'drone', 'drone', 'mower', 'alien', 'mower', 'drone', 'alien'],
    enemyPlatforms: [-1, -1, -1, -1, 4, -1, -1, -1, 8, -1, -1, -1],
    platforms: [[370,165],[320,125],[350,180],[300,115],[360,175],[330,135],[380,160],[320,120],[350,190],[300,130],[360,170],[330,150]],
  },
  {
    enemyOrder: ['vacuum','toaster','fridge','toaster','fridge','vacuum','fridge','toaster','vacuum','toaster','vacuum','fridge'],
    enemyPlatforms: [-1, 1, 2, -1, 4, -1, -1, 7, -1, 9, -1, -1],
    platforms: [[390,130],[350,180],[400,120],[340,170],[390,125],[330,190],[400,135],[360,180],[410,115],[340,175],[390,130],[350,165]],
  },
  {
    enemyOrder: ['zombie','vr','scooter','vr','zombie','scooter','scooter','vr','zombie','zombie','scooter','vr'],
    enemyPlatforms: [-1, 1, -1, 3, -1, -1, -1, 7, -1, -1, -1, 11],
    platforms: [[360,160],[410,125],[350,185],[390,120],[330,170],[400,130],[350,180],[410,115],[340,170],[390,145],[330,185],[380,140]],
  },
  {
    enemyOrder: ['hacker','toilet','printer','printer','hacker','toilet','toilet','printer','hacker','hacker','toilet','printer'],
    enemyPlatforms: [-1, -1, -1, 3, -1, -1, -1, 7, -1, -1, 10, -1],
    platforms: [[400,125],[340,180],[390,130],[320,185],[380,120],[350,175],[410,130],[350,190],[400,120],[330,180],[390,135],[350,165]],
  },
];
const levelMechanicTips = [
  'Rayon OVNI : saute quand le faisceau clignote !',
  'Plaques électriques : saute quand elles clignotent !',
  'Onde Wi-Fi : accroupis-toi avec S ou ↓ !',
  'Saute les barrières 404 et quitte les plateformes roses !',
];
const levelHazards = [
  [
    { type: 'ufo-beam', positionX: 880, positionY: 360, width: 56, height: 100, period: 5.2, warning: 1.15, active: 0.7, offset: 0 },
    { type: 'ufo-beam', positionX: 1840, positionY: 360, width: 56, height: 100, period: 5.2, warning: 1.15, active: 0.7, offset: 1.8 },
    { type: 'ufo-beam', positionX: 2780, positionY: 360, width: 56, height: 100, period: 5.2, warning: 1.15, active: 0.7, offset: 3.4 },
  ],
  [
    { type: 'electric-floor', positionX: 820, positionY: FLOOR_Y - 12, width: 130, height: 12, period: 4.8, warning: 1.1, active: 0.9, offset: 0.5 },
    { type: 'electric-floor', positionX: 1780, positionY: FLOOR_Y - 12, width: 130, height: 12, period: 4.8, warning: 1.1, active: 0.9, offset: 2.1 },
    { type: 'electric-floor', positionX: 2740, positionY: FLOOR_Y - 12, width: 130, height: 12, period: 4.8, warning: 1.1, active: 0.9, offset: 3.7 },
  ],
  [
    { type: 'wifi-pulse', positionX: 900, positionY: 400, width: 190, height: 10, period: 4.6, warning: 0.9, active: 0.65, offset: 0.3 },
    { type: 'wifi-pulse', positionX: 1850, positionY: 400, width: 190, height: 10, period: 4.6, warning: 0.9, active: 0.65, offset: 1.8 },
    { type: 'wifi-pulse', positionX: 2800, positionY: 400, width: 190, height: 10, period: 4.6, warning: 0.9, active: 0.65, offset: 3.2 },
  ],
  [
    { type: 'glitch-column', positionX: 880, positionY: 360, width: 50, height: 100, period: 5, warning: 1, active: 0.7, offset: 0.2 },
    { type: 'glitch-column', positionX: 1840, positionY: 360, width: 50, height: 100, period: 5, warning: 1, active: 0.7, offset: 2 },
    { type: 'glitch-column', positionX: 2780, positionY: 360, width: 50, height: 100, period: 5, warning: 1, active: 0.7, offset: 3.5 },
  ],
];
const names = {
  alien: 'Extraterrestre',
  mower: 'Tondeuse 3000',
  drone: 'Drone',
  vacuum: 'Roomba 666',
  toaster: 'Toastinator',
  fridge: 'Frigo.exe',
  zombie: 'Zombie 5G',
  scooter: 'Zombie trottinette',
  vr: 'Zombie VR',
  hacker: 'Alien IT',
  printer: 'HPocalypse',
  toilet: 'WC-GPT',
  lord: 'Lord Moka',
  miaougpt: 'MiaouGPT',
};

// Shared game state.
let currentLevelIndex = 0,
  activePlayer,
  partner,
  enemies = [],
  heartPickups = [],
  projectiles = [],
  platforms = [],
  particles = [],
  cameraOffset = 0,
  gameTime = 0,
  levelElapsed = 0,
  mode = 'menu',
  previousTimestamp = 0,
  notice = '',
  noticeUntil = 0,
  checkpoint = 80,
  levelSnapshot = null,
  bossShieldActive = true,
  worldWidth = 0,
  bossPhase = 1,
  battleState = null,
  audio;

