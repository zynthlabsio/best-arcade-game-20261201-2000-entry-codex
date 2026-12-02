// GLOWTIDE — entities.js
// One job: everything that lives on the river — spawning, movement,
// collisions, particles and floating score text. The game loop owns the
// player and the score; this file owns the crowd.

import { SPAWN, VIEW } from './config.js';

export function createEntities(rng) {
  const state = {
    obstacles: [], // {kind:'rock'|'whirlpool'|'mine'|'log', x,y,r, vx,vy, seed, rot, rotV, blink}
    pickups: [], // {kind:'firefly'|'koi'|'pearl', x,y,r, vx,vy, seed, phase}
    particles: [], // {x,y,vx,vy,life,maxLife,size,color}
    floaters: [], // {x,y,text,life,color,size}
    spawnT: { firefly: 0, koi: 0, pearl: 0, obstacle: 0 },
    time: 0,
  };

  function riverX() {
    return rng.range(SPAWN.riverMargin, VIEW.width - SPAWN.riverMargin);
  }

  function spawnFirefly() {
    state.pickups.push({
      kind: 'firefly', x: riverX(), y: -20, r: 12,
      vx: rng.range(-14, 14), vy: rng.range(28, 52),
      seed: rng.range(0, Math.PI * 2), phase: rng.range(0, Math.PI * 2),
    });
  }

  function spawnKoi() {
    state.pickups.push({
      kind: 'koi', x: riverX(), y: -30, r: 20,
      vx: rng.range(-30, 30), vy: rng.range(45, 70),
      seed: rng.range(0, Math.PI * 2), phase: 0,
    });
  }

  function spawnPearl() {
    state.pickups.push({
      kind: 'pearl', x: riverX(), y: -24, r: 16,
      vx: 0, vy: 40, seed: rng.range(0, Math.PI * 2), phase: 0,
    });
  }

  function spawnObstacle(wave) {
    const roll = rng.next();
    let kind = 'rock';
    if (roll < 0.45) kind = 'rock';
    else if (roll < 0.62 && wave.whirlpools > 0) kind = 'whirlpool';
    else if (roll < 0.78 && wave.mines > 0) kind = 'mine';
    else if (roll < 0.9 && wave.logs > 0) kind = 'log';
    const x = riverX();
    const base = { kind, x, y: -50, seed: rng.range(0, Math.PI * 2), rot: rng.range(0, Math.PI * 2), rotV: rng.range(-0.4, 0.4) };
    if (kind === 'rock') Object.assign(base, { r: rng.range(26, 46), vx: rng.range(-12, 12), vy: 0 });
    if (kind === 'whirlpool') Object.assign(base, { r: rng.range(40, 56), vx: rng.range(-8, 8), vy: 0 });
    if (kind === 'mine') Object.assign(base, { r: 22, vx: rng.range(-20, 20), vy: 0, blink: 0 });
    if (kind === 'log') Object.assign(base, { r: 30, vx: rng.range(-25, 25), vy: 0 });
    state.obstacles.push(base);
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, Math.PI * 2);
      const s = rng.range(speed * 0.3, speed);
      state.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: rng.range(0.4, 0.9), maxLife: 0.9, size: rng.range(2, 5), color,
      });
    }
  }

  function floater(x, y, text, color, size = 22) {
    state.floaters.push({ x, y, text, life: 1.1, color, size });
  }

  function update(dt, riverSpeed, wave, player) {
    state.time += dt;
    const w = wave;

    // Spawning, scaled by the wave's density.
    state.spawnT.firefly += dt;
    if (state.spawnT.firefly >= SPAWN.fireflyEvery / Math.max(w.density, 0.4)) {
      state.spawnT.firefly = 0;
      spawnFirefly();
    }
    state.spawnT.koi += dt;
    if (state.spawnT.koi >= SPAWN.koiEvery) {
      state.spawnT.koi = 0;
      spawnKoi();
    }
    state.spawnT.pearl += dt;
    if (state.spawnT.pearl >= SPAWN.pearlEvery) {
      state.spawnT.pearl = 0;
      spawnPearl();
    }
    state.spawnT.obstacle += dt;
    if (state.spawnT.obstacle >= SPAWN.obstacleEvery / Math.max(w.density, 0.4)) {
      state.spawnT.obstacle = 0;
      for (let i = 0; i < w.rocks; i++) spawnObstacle(w);
    }

    const pull = 260; // whirlpool pull strength
    for (const o of state.obstacles) {
      o.y += (riverSpeed + o.vy) * dt;
      o.x += o.vx * dt;
      o.rot += o.rotV * dt;
      if (o.kind === 'mine') o.blink += dt;
      if (o.kind === 'whirlpool' && player) {
        const dx = o.x - player.x;
        const dy = o.y - player.y;
        const d = Math.hypot(dx, dy);
        if (d < 190 && d > 1) {
          player.x += (dx / d) * pull * dt * (1 - d / 190);
          player.y += (dy / d) * pull * dt * (1 - d / 190);
        }
      }
    }
    for (const p of state.pickups) {
      p.y += (riverSpeed * 0.55 + p.vy) * dt;
      p.x += p.vx * dt + Math.sin(state.time * 2 + p.phase) * 18 * dt;
      p.phase += dt;
    }
    state.obstacles = state.obstacles.filter((o) => o.y < VIEW.height + 90 && o.x > -80 && o.x < VIEW.width + 80);
    state.pickups = state.pickups.filter((p) => p.y < VIEW.height + 60);

    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 30 * dt;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const f of state.floaters) {
      f.y -= 42 * dt;
      f.life -= dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);
  }

  // Circle collision against the player. Returns the first hit obstacle, if any.
  function hitObstacle(player) {
    for (const o of state.obstacles) {
      const rr = o.r * 0.82 + player.radius * 0.8;
      const dx = o.x - player.x;
      const dy = o.y - player.y;
      if (dx * dx + dy * dy < rr * rr) return o;
    }
    return null;
  }

  // Pickups within reach. Returns the list collected this frame.
  function collect(player) {
    const got = [];
    state.pickups = state.pickups.filter((p) => {
      const dx = p.x - player.x;
      const dy = p.y - player.y;
      const rr = p.r + player.radius + 6;
      if (dx * dx + dy * dy < rr * rr) {
        got.push(p);
        return false;
      }
      return true;
    });
    return got;
  }

  // A near miss: an obstacle that just passed the player's row without a hit.
  // Call every frame; it remembers which obstacles already paid out.
  const nearMissed = new Set();
  function nearMisses(player) {
    const out = [];
    for (const o of state.obstacles) {
      if (nearMissed.has(o)) continue;
      if (o.y > player.y + 30) {
        nearMissed.add(o);
        const d = Math.abs(o.x - player.x);
        if (d < o.r + player.radius + 46) out.push(o);
      }
    }
    return out;
  }

  function reset() {
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.floaters = [];
    state.spawnT = { firefly: 0, koi: 0, pearl: 0, obstacle: 0 };
    nearMissed.clear();
  }

  return {
    state, spawnFirefly, spawnKoi, spawnPearl, spawnObstacle,
    burst, floater, update, hitObstacle, collect, nearMisses, reset,
  };
}
