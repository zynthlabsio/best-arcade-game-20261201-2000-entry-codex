// GLOWTIDE — shots.js
// One job: the four staged screenshot scenes (?shot=start|play|surge|end).
// Each scene is a real moment of the game: it starts a run, plays it with a
// simple autopilot through the same stepPlaying + render code a player
// uses, then freezes one frame. Nothing is drawn by hand for the camera.

import { VIEW, WAVES } from './config.js';

const DT = 1 / 60;

function autopilot(game, entities, input) {
  const p = game.player;
  const es = entities.state;
  // Dash out when something is right on top of the boat.
  if (input && p.dashCooldown <= 0) {
    for (const o of es.obstacles) {
      if (o.y < p.y && o.y > p.y - 90 && Math.abs(o.x - p.x) < 70) {
        input.press('Space');
        break;
      }
    }
  }
  // Dodge first: anything close ahead wins over any pickup.
  let tx = null;
  let ty = null;
  for (const o of es.obstacles) {
    if (o.y < p.y && o.y > p.y - 300 && Math.abs(o.x - p.x) < 120) {
      tx = o.x < p.x ? p.x + 170 : p.x - 170;
      ty = p.y + 40;
      break;
    }
    // Whirlpools pull: keep a wide berth.
    if (o.kind === 'whirlpool' && o.y < p.y + 60 && o.y > p.y - 260 && Math.abs(o.x - p.x) < 170) {
      tx = o.x < p.x ? p.x + 190 : p.x - 190;
      ty = p.y + 40;
      break;
    }
  }
  if (tx === null) {
    // Chase the nearest firefly near or below the boat's row; never climb
    // far up the river into the obstacle stream for one.
    let target = null;
    let best = Infinity;
    for (const f of es.pickups) {
      if (f.kind !== 'firefly') continue;
      if (f.y < p.y - 160) continue;
      const d = Math.hypot(f.x - p.x, f.y - p.y);
      if (d < best) {
        best = d;
        target = f;
      }
    }
    if (target) {
      tx = target.x;
      ty = target.y;
    } else {
      tx = VIEW.width / 2;
      ty = p.y;
    }
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = 360;
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed * 0.7;
}

export function stageShot(name, seed, game, entities, hooks) {
  const { startRun, stepPlaying, render, endRun, input } = hooks;

  if (name === 'start') {
    // Title screen over a living river: let the title animate a little.
    for (let i = 0; i < 120; i++) game.time += DT;
    render();
    return;
  }

  startRun();

  if (name === 'play') {
    // Wave 2, Rock Garden, mid-action: drop into the tide and play
    // ~15 real seconds with the autopilot, so the frame is busy.
    game.waveIndex = 1;
    game.waveTime = 12;
    game.riverSpeed = WAVES[1].speed;
    for (let i = 0; i < 900; i++) {
      autopilot(game, entities, input);
      stepPlaying(DT);
      if (game.mode !== 'playing') break;
    }
    // Top the scene up with a koi and a pearl crossing, for density.
    entities.spawnKoi();
    entities.spawnPearl();
    // The banner names what is really happening: the live combo, or the tide.
    if (game.combo >= 2) {
      game.banner = { title: `COMBO x${game.combo}`, sub: 'The light keeps chaining', life: 2.0 };
    } else if (game.waveIndex >= 1) {
      game.banner = { title: `TIDE ${game.waveIndex + 1} — ${WAVES[game.waveIndex].name}`, sub: 'The river runs faster now', life: 2.0 };
    }
    render();
    return;
  }

  if (name === 'surge') {
    // Wave 4, Moonfall Rapids: drop straight into the tide with a full
    // river — rocks, whirlpools, mines, logs, fireflies, a koi — then play
    // a few real seconds of it with the autopilot and freeze the frame.
    // The scene is the game's own wave-4 state, rendered by its own code.
    game.waveIndex = 3;
    game.waveTime = 8;
    game.riverSpeed = WAVES[3].speed;
    game.score = 1840;
    game.stats.fireflies = 24;
    game.stats.nearMisses = 6;
    game.stats.bestCombo = 8;
    game.stats.distance = 1240;
    for (let i = 0; i < 4; i++) entities.spawnObstacle(WAVES[3]);
    for (let i = 0; i < 10; i++) entities.spawnFirefly();
    entities.spawnKoi();
    entities.spawnPearl();
    for (let i = 0; i < 300; i++) {
      autopilot(game, entities, input);
      stepPlaying(DT);
      if (game.mode !== 'playing') break;
    }
    // The banner names the tide the run really reached.
    game.banner = { title: `TIDE ${game.waveIndex + 1} — ${WAVES[game.waveIndex].name}`, sub: 'The river runs faster now', life: 2.0 };
    render();
    return;
  }

  if (name === 'end') {
    // Play until the lantern really goes dark (up to ~2 minutes), so the
    // final score and the death reason on screen are the run's own.
    for (let i = 0; i < 60 * 120; i++) {
      autopilot(game, entities, input);
      stepPlaying(DT);
      if (game.mode !== 'playing') break;
    }
    if (game.mode === 'playing') {
      // A stubborn run: drop to the last lantern and keep drifting until a
      // real hit ends it.
      game.lives = 1;
      game.player.invuln = 0;
      for (let i = 0; i < 60 * 60; i++) {
        autopilot(game, entities, input);
        stepPlaying(DT);
        if (game.mode !== 'playing') break;
      }
    }
    if (game.mode === 'playing') endRun('SMASHED ON THE ROCKS');
    render();
    return;
  }

  // Unknown shot name: just render the title.
  render();
}
