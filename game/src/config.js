// GLOWTIDE: Lantern Run — config.js
// One job: every tunable number, colour and named wave in one place.
// The game is an original arcade game: steer a paper-lantern boat down a
// glowing night river, gather fireflies, dodge rocks, whirlpools and mines.
// Nothing here copies any commercial game.

export const VIEW = { width: 1280, height: 800 };

export const PALETTE = {
  skyTop: '#06121f',
  skyMid: '#0a2436',
  waterDeep: '#06222e',
  waterMid: '#0a3a44',
  waterGlow: '#0e5a58',
  gold: '#ffc845',
  goldSoft: '#ffd97a',
  ember: '#ff7a3c',
  teal: '#35e0c8',
  tealDim: '#1b8f84',
  foam: '#cfeee8',
  danger: '#ff4d6d',
  ink: '#04141c',
};

export const PLAYER = {
  startX: 640,
  startY: 620,
  radius: 26,
  accel: 2600,
  maxSpeed: 460,
  friction: 3.2,
  dashSpeed: 900,
  dashTime: 0.22,
  dashCooldown: 3.0,
  invulnAfterHit: 1.6,
  lives: 3,
};

export const SCORING = {
  firefly: 10,
  koi: 50,
  pearl: 100,
  nearMiss: 25,
  comboWindow: 2.5,
  comboMax: 8,
  waveBonus: 150,
  tideMasterScore: 5000,
};

// Named reaches: one per wave. The wave banner names the reach so every
// screenshot carries a place name, not a generic "Level 2".
export const WAVES = [
  { name: 'FIREFLY BEND', speed: 150, density: 0.55, rocks: 1, whirlpools: 0, mines: 0, logs: 0 },
  { name: 'ROCK GARDEN', speed: 175, density: 0.7, rocks: 2, whirlpools: 0, mines: 0, logs: 1 },
  { name: 'WHIRLPOOL NARROWS', speed: 200, density: 0.85, rocks: 2, whirlpools: 1, mines: 0, logs: 1 },
  { name: 'MOONFALL RAPIDS', speed: 230, density: 1.0, rocks: 3, whirlpools: 1, mines: 1, logs: 1 },
  { name: 'LANTERN DELTA', speed: 260, density: 1.15, rocks: 3, whirlpools: 2, mines: 1, logs: 2 },
  { name: 'STORM REACH', speed: 295, density: 1.3, rocks: 4, whirlpools: 2, mines: 2, logs: 2 },
  { name: 'EMBER STRAITS', speed: 330, density: 1.45, rocks: 4, whirlpools: 3, mines: 2, logs: 2 },
  { name: 'THE LAST LIGHT', speed: 370, density: 1.6, rocks: 5, whirlpools: 3, mines: 3, logs: 3 },
];

export const GOALS = [
  { id: 'fireflies', label: 'Gather 30 fireflies', target: 30 },
  { id: 'tide3', label: 'Reach Tide 3', target: 3 },
  { id: 'combo8', label: 'Chain a x8 combo', target: 8 },
  { id: 'score2500', label: 'Score 2,500', target: 2500 },
];

export const SPAWN = {
  fireflyEvery: 0.55,
  koiEvery: 7.0,
  pearlEvery: 16.0,
  obstacleEvery: 1.05,
  riverMargin: 90,
};

export const KEYS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  dash: ['Space'],
  restart: ['KeyR'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  start: ['Enter', 'Space'],
};
