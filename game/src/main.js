// GLOWTIDE — main.js
// One job: the game loop and the rules. States: title → playing →
// gameover, plus pause. Scoring, combos, tides, lives, dash and the goals
// checklist all live here; drawing lives in render.js, entities in
// entities.js.

import { VIEW, PLAYER, SCORING, WAVES, GOALS, KEYS } from './config.js';
import { makeRng, seedForShot } from './random.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createEntities } from './entities.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || '1');

const rng = makeRng(shotName
  ? seedForShot(`${shotName}:${shotSeed}`)
  : (Date.now() ^ 0x9e3779b9) >>> 0);
const entities = createEntities(rng);

const game = {
  mode: 'title', // 'title' | 'playing' | 'gameover'
  paused: false,
  time: 0,
  score: 0,
  best: 0,
  lives: PLAYER.lives,
  waveIndex: 0,
  waveTime: 0,
  waveProgress: 0,
  combo: 0,
  comboTimer: 0,
  dashFrac: 1,
  riverSpeed: WAVES[0].speed,
  banner: null,
  deathReason: '',
  stats: { fireflies: 0, nearMisses: 0, bestCombo: 0, distance: 0 },
  goalsDone: {},
  player: {
    x: PLAYER.startX, y: PLAYER.startY,
    vx: 0, vy: 0, radius: PLAYER.radius,
    dashTime: 0, dashCooldown: 0, invuln: 0,
  },
};

try {
  game.best = Number(localStorage.getItem('glowtide-best') || '0') || 0;
} catch {
  game.best = 0;
}

function saveBest() {
  try {
    localStorage.setItem('glowtide-best', String(game.best));
  } catch {
    /* hosted pages may block storage; the score still shows */
  }
}

function resetRun() {
  game.score = 0;
  game.lives = PLAYER.lives;
  game.waveIndex = 0;
  game.waveTime = 0;
  game.waveProgress = 0;
  game.combo = 0;
  game.comboTimer = 0;
  game.dashFrac = 1;
  game.riverSpeed = WAVES[0].speed;
  game.banner = null;
  game.deathReason = '';
  game.stats = { fireflies: 0, nearMisses: 0, bestCombo: 0, distance: 0 };
  game.goalsDone = {};
  const p = game.player;
  p.x = PLAYER.startX;
  p.y = PLAYER.startY;
  p.vx = 0;
  p.vy = 0;
  p.dashTime = 0;
  p.dashCooldown = 0;
  p.invuln = 0;
  entities.reset();
}

function checkGoals() {
  const g = game.goalsDone;
  if (!g.fireflies && game.stats.fireflies >= 30) g.fireflies = true;
  if (!g.tide3 && game.waveIndex + 1 >= 3) g.tide3 = true;
  if (!g.combo8 && game.stats.bestCombo >= 8) g.combo8 = true;
  if (!g.score2500 && game.score >= 2500) g.score2500 = true;
}

function addScore(base, x, y, label) {
  const mult = Math.max(1, game.combo);
  const gained = base * mult;
  game.score += gained;
  game.combo = Math.min(game.combo + 1, SCORING.comboMax);
  game.comboTimer = SCORING.comboWindow;
  game.stats.bestCombo = Math.max(game.stats.bestCombo, game.combo);
  entities.floater(x, y, `${label} +${gained}`, '#ffd97a', game.combo >= 5 ? 26 : 20);
  checkGoals();
}

function startRun() {
  resetRun();
  game.mode = 'playing';
  game.banner = { title: 'TIDE 1 — FIREFLY BEND', sub: 'Gather the light. Mind the rocks.', life: 2.2 };
  audio.unlock();
  audio.startDrone();
  audio.tideUp();
}

function endRun(reason) {
  game.mode = 'gameover';
  game.deathReason = reason;
  if (game.score > game.best) {
    game.best = game.score;
    saveBest();
  }
  audio.gameOver();
  audio.stopDrone();
}

function loseLife(obstacle) {
  const p = game.player;
  if (p.invuln > 0 || p.dashTime > 0) return;
  game.lives -= 1;
  game.combo = 0;
  game.comboTimer = 0;
  p.invuln = PLAYER.invulnAfterHit;
  entities.burst(p.x, p.y, '#ff4d6d', 26, 260);
  entities.burst(p.x, p.y, '#ffc845', 16, 180);
  audio.hit();
  const reason = obstacle.kind === 'whirlpool'
    ? 'SWALLOWED BY THE WHIRLPOOL'
    : obstacle.kind === 'mine'
      ? 'THE MINE FOUND YOUR LIGHT'
      : obstacle.kind === 'log'
        ? 'SWEPT SIDEWAYS BY A DRIFTING LOG'
        : 'SMASHED ON THE ROCKS';
  if (game.lives <= 0) {
    endRun(reason);
  } else {
    game.banner = { title: reason, sub: `${game.lives} lantern${game.lives === 1 ? '' : 's'} left — drift on!`, life: 1.6 };
  }
}

function nextWave() {
  if (game.waveIndex + 1 >= WAVES.length) {
    game.score += SCORING.waveBonus;
    game.banner = { title: 'THE LAST LIGHT HOLDS', sub: `+${SCORING.waveBonus} — the river is yours`, life: 2.2 };
    audio.tideUp();
    return;
  }
  game.waveIndex += 1;
  game.waveTime = 0;
  game.score += SCORING.waveBonus;
  const w = WAVES[game.waveIndex];
  game.banner = { title: `TIDE ${game.waveIndex + 1} — ${w.name}`, sub: `+${SCORING.waveBonus} tide bonus · the river runs faster`, life: 2.4 };
  audio.tideUp();
  checkGoals();
}

function stepPlaying(dt) {
  const p = game.player;
  const wave = WAVES[game.waveIndex];
  game.time += dt;
  game.waveTime += dt;
  game.riverSpeed = wave.speed;
  game.waveProgress = Math.min(game.waveTime / 25, 1);
  if (game.waveTime >= 25) nextWave();
  game.stats.distance += (game.riverSpeed * dt) / 10;

  // Steering: keys, or the mouse guiding the lantern.
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (ax === 0 && ay === 0 && input.mouse.active && !input.mouse.down) {
    const dx = input.mouse.x - p.x;
    const dy = input.mouse.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) {
      ax = dx / d;
      ay = dy / d;
    }
  }
  const len = Math.hypot(ax, ay);
  if (len > 0) {
    p.vx += (ax / len) * PLAYER.accel * dt;
    p.vy += (ay / len) * PLAYER.accel * dt;
  }
  p.vx -= p.vx * PLAYER.friction * dt;
  p.vy -= p.vy * PLAYER.friction * dt;
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > PLAYER.maxSpeed) {
    p.vx = (p.vx / sp) * PLAYER.maxSpeed;
    p.vy = (p.vy / sp) * PLAYER.maxSpeed;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  // River banks: soft walls.
  p.x = Math.max(84, Math.min(VIEW.width - 84, p.x));
  p.y = Math.max(150, Math.min(VIEW.height - 70, p.y));

  // Dash: a burst with a short invulnerability, on a 3-second cooldown.
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  game.dashFrac = 1 - Math.max(p.dashCooldown, 0) / PLAYER.dashCooldown;
  const dashPressed = input.wasPressed(KEYS.dash) || input.wasPressed(['MouseDown']);
  if (dashPressed && p.dashCooldown <= 0 && p.dashTime <= 0) {
    p.dashTime = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    const dx = p.vx;
    const dy = p.vy - 60;
    const d = Math.hypot(dx, dy) || 1;
    p.vx = (dx / d) * PLAYER.dashSpeed;
    p.vy = (dy / d) * PLAYER.dashSpeed;
    entities.burst(p.x, p.y, '#35e0c8', 14, 200);
    audio.dash();
  }
  if (p.dashTime > 0) {
    p.dashTime -= dt;
    entities.burst(p.x, p.y + 20, '#35e0c8', 1, 40);
  }
  if (p.invuln > 0) p.invuln -= dt;

  // Combo decay.
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }

  entities.update(dt, game.riverSpeed, wave, p);

  // Pickups.
  for (const got of entities.collect(p)) {
    if (got.kind === 'firefly') {
      game.stats.fireflies += 1;
      addScore(SCORING.firefly, got.x, got.y, 'Firefly');
      entities.burst(got.x, got.y, '#ffe98a', 8, 120);
      audio.pickup(game.combo);
    } else if (got.kind === 'koi') {
      addScore(SCORING.koi, got.x, got.y, 'Golden Koi');
      entities.burst(got.x, got.y, '#ffc845', 14, 160);
      audio.koi();
    } else {
      addScore(SCORING.pearl, got.x, got.y, 'Moon Pearl');
      entities.burst(got.x, got.y, '#bfe9ff', 18, 180);
      audio.pearl();
    }
  }

  // Near misses pay for risk.
  for (const o of entities.nearMisses(p)) {
    game.stats.nearMisses += 1;
    game.score += SCORING.nearMiss;
    game.combo = Math.min(game.combo + 1, SCORING.comboMax);
    game.comboTimer = SCORING.comboWindow;
    game.stats.bestCombo = Math.max(game.stats.bestCombo, game.combo);
    entities.floater(p.x, p.y - 44, `NEAR MISS +${SCORING.nearMiss}`, '#35e0c8', 20);
    audio.nearMiss();
  }

  // Hits.
  const hit = entities.hitObstacle(p);
  if (hit) loseLife(hit);

  if (game.banner) {
    game.banner.life -= dt;
    if (game.banner.life <= 0) game.banner = null;
  }
}

function render() {
  const t = game.time;
  if (game.mode === 'title') {
    renderer.drawTitle(game, t);
    return;
  }
  if (game.mode === 'gameover') {
    renderer.drawGameOver(game, t);
    return;
  }
  renderer.drawSkyAndRiver(t, game.waveIndex);
  const es = entities.state;
  for (const p of es.pickups) {
    if (p.kind === 'firefly') renderer.drawFirefly(p, t);
    else if (p.kind === 'koi') renderer.drawKoi(p, t);
    else renderer.drawPearl(p, t);
  }
  for (const o of es.obstacles) {
    if (o.kind === 'rock') renderer.drawRock(o, t);
    else if (o.kind === 'whirlpool') renderer.drawWhirlpool(o, t);
    else if (o.kind === 'mine') renderer.drawMine(o, t);
    else renderer.drawLog(o, t);
  }
  renderer.drawParticles(es.particles);
  renderer.drawLanternBoat(game.player, t, game.player.invuln > 0);
  renderer.drawFloaters(es.floaters);
  renderer.drawHud(game);
  if (game.paused) renderer.drawPause();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (input.wasPressed(KEYS.mute)) {
    const muted = audio.toggleMute();
    document.getElementById('mute-note').textContent = muted ? 'MUTED (M)' : '';
  }

  if (game.mode === 'title') {
    game.time += dt;
    if (input.wasPressed(KEYS.start) || input.wasPressed(['MouseDown'])) startRun();
  } else if (game.mode === 'playing') {
    if (input.wasPressed(KEYS.pause)) {
      game.paused = !game.paused;
      if (game.paused) audio.stopDrone();
      else audio.startDrone();
    }
    if (!game.paused) stepPlaying(dt);
    if (input.wasPressed(KEYS.restart)) startRun();
  } else if (game.mode === 'gameover') {
    game.time += dt;
    if (input.wasPressed(KEYS.restart) || input.wasPressed(KEYS.start)) startRun();
  }

  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Staged screenshots: ?shot=start|play|surge|end&seed=N renders a real,
// deterministic gameplay moment through the same update + render code.
if (shotName) {
  stageShot(shotName, shotSeed, game, entities, { startRun, stepPlaying, render, endRun, input });
} else {
  requestAnimationFrame(frame);
}

// Debug hook for playtests: window.__game exposes live state, no network.
window.__game = game;
window.__entities = entities;
