// GLOWTIDE — render.js
// One job: everything the eye sees. Canvas 2D, all art drawn in code —
// no image files. The river at night, the lantern boat, the hazards, the
// HUD, the title and game-over screens. Bold gold-on-teal, high contrast,
// the nearest threat always the brightest thing on screen.

import { PALETTE, VIEW, WAVES, GOALS, SCORING } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowDot(ctx, x, y, r, color, alpha = 0.9) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, color);
  g.addColorStop(0.35, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSkyAndRiver(t, waveIndex) {
    // Night sky with stars and a low moon.
    const sky = ctx.createLinearGradient(0, 0, 0, 300);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyMid);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, 300);
    ctx.fillStyle = '#e8f4ff';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173.3) % VIEW.width;
      const sy = (i * 97.7) % 210;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Moon with halo — left of the score, clear of the side panels.
    glowDot(ctx, 330, 100, 26, 'rgba(255, 240, 200, 0.55)', 0.8);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(330, 100, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d9a8';
    ctx.beginPath();
    ctx.arc(322, 94, 6, 0, Math.PI * 2);
    ctx.arc(338, 108, 4, 0, Math.PI * 2);
    ctx.fill();

    // The river: deep teal with moving light streaks.
    const water = ctx.createLinearGradient(0, 180, 0, VIEW.height);
    water.addColorStop(0, PALETTE.waterMid);
    water.addColorStop(0.5, PALETTE.waterDeep);
    water.addColorStop(1, '#04161f');
    ctx.fillStyle = water;
    ctx.fillRect(0, 180, VIEW.width, VIEW.height - 180);
    ctx.strokeStyle = 'rgba(53, 224, 200, 0.20)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const y = 210 + ((i * 47 + t * (30 + i * 6)) % 580);
      const x0 = (i * 211) % VIEW.width;
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t + i);
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.bezierCurveTo(x0 + 90, y + 8, x0 + 180, y - 8, x0 + 300, y + 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Banks: dark reeds on both sides with paper lanterns strung along them.
    for (const side of [0, 1]) {
      const bx = side === 0 ? 0 : VIEW.width;
      ctx.fillStyle = '#03141a';
      ctx.beginPath();
      ctx.moveTo(bx, 180);
      ctx.lineTo(side === 0 ? 74 : VIEW.width - 74, 180);
      ctx.lineTo(side === 0 ? 96 : VIEW.width - 96, VIEW.height);
      ctx.lineTo(bx, VIEW.height);
      ctx.closePath();
      ctx.fill();
      // Reeds.
      ctx.strokeStyle = '#0d3a2e';
      ctx.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        const rx = side === 0 ? 18 + i * 8 : VIEW.width - 18 - i * 8;
        const ry = 260 + i * 62;
        const sway = Math.sin(t * 1.2 + i * 1.7) * 7;
        ctx.beginPath();
        ctx.moveTo(rx, ry + 46);
        ctx.quadraticCurveTo(rx + sway, ry + 10, rx + sway * 1.6, ry - 22);
        ctx.stroke();
      }
      // Strung lanterns on the bank, warm gold dots.
      for (let i = 0; i < 6; i++) {
        const ly = 230 + i * 96;
        const lx = side === 0 ? 44 : VIEW.width - 44;
        glowDot(ctx, lx, ly, 7, 'rgba(255, 200, 69, 0.9)', 0.75);
        ctx.fillStyle = PALETTE.gold;
        ctx.beginPath();
        ctx.arc(lx, ly, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Wave name painted faintly on the water, low in the frame.
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = '#cfeee8';
    ctx.font = 'bold 92px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(WAVES[waveIndex].name, VIEW.width / 2, 760);
    ctx.restore();
  }

  function drawLanternBoat(p, t, invulnBlink) {
    const { x, y } = p;
    // The boat never blinks out: while invulnerable it wears a pulsing
    // teal shield ring, so the player always sees exactly where they are.
    ctx.save();
    ctx.translate(x, y);
    if (invulnBlink) {
      ctx.strokeStyle = `rgba(53, 224, 200, ${0.5 + 0.3 * Math.sin(t * 10)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -8, 44, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Water reflection.
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.ellipse(0, 34, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Wake.
    ctx.strokeStyle = 'rgba(207, 238, 232, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, 26);
    ctx.quadraticCurveTo(-34, 44, -52, 52);
    ctx.moveTo(18, 26);
    ctx.quadraticCurveTo(34, 44, 52, 52);
    ctx.stroke();
    // Hull: a small wooden boat.
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.moveTo(-30, 8);
    ctx.quadraticCurveTo(0, 30, 30, 8);
    ctx.lineTo(22, 20);
    ctx.quadraticCurveTo(0, 38, -22, 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3717';
    ctx.fillRect(-26, 10, 52, 5);
    // The paper lantern: the glow the whole game is named for.
    const flicker = 0.85 + 0.15 * Math.sin(t * 9 + x * 0.02);
    glowDot(ctx, 0, -18, 26 * flicker, 'rgba(255, 200, 69, 0.85)', 0.9);
    const lg = ctx.createLinearGradient(0, -44, 0, 4);
    lg.addColorStop(0, '#ffe9a8');
    lg.addColorStop(0.55, PALETTE.gold);
    lg.addColorStop(1, '#ff9a3c');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(0, -20, 17, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lantern ribs.
    ctx.strokeStyle = 'rgba(122, 74, 34, 0.85)';
    ctx.lineWidth = 2;
    for (const dy of [-32, -20, -8]) {
      ctx.beginPath();
      ctx.ellipse(0, dy, 15 - Math.abs(dy + 20) * 0.25, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Flame dot inside.
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(0, -18, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Mast + flag.
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(0, -58);
    ctx.stroke();
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.lineTo(16, -53);
    ctx.lineTo(0, -48);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawRock(o, t) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot);
    // Slate blue-grey with a pale top: the nearest threat must read at a
    // glance against dark water — the old near-black fill vanished.
    const body = ctx.createLinearGradient(0, -o.r, 0, o.r);
    body.addColorStop(0, '#7d99a8');
    body.addColorStop(0.55, '#4a6675');
    body.addColorStop(1, '#2c3f4a');
    ctx.fillStyle = body;
    ctx.beginPath();
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = o.r * (0.82 + 0.18 * Math.sin(o.seed * 7 + i * 2.4));
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr * 0.85;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    // Bright rim so the silhouette holds even at speed.
    ctx.strokeStyle = 'rgba(207, 238, 232, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#9db8c4';
    ctx.beginPath();
    ctx.ellipse(-o.r * 0.25, -o.r * 0.3, o.r * 0.4, o.r * 0.22, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Foam ring where it meets the water — the readable warning.
    ctx.strokeStyle = 'rgba(207, 238, 232, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, o.r * 0.55, o.r * 0.95, o.r * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawWhirlpool(o, t) {
    ctx.save();
    ctx.translate(o.x, o.y);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, o.r * 1.25);
    g.addColorStop(0, '#02141c');
    g.addColorStop(0.6, '#0a4a52');
    g.addColorStop(1, 'rgba(10, 74, 82, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, o.r * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(207, 238, 232, 0.9)';
    ctx.lineWidth = 3;
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      for (let s = 0; s <= 20; s++) {
        const f = s / 20;
        const a = t * 2.4 + arm * (Math.PI * 2 / 3) + f * 4.2;
        const rr = 8 + f * (o.r - 8);
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr * 0.9;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#04141c';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMine(o, t) {
    const blink = 0.5 + 0.5 * Math.sin(o.blink * 6);
    ctx.save();
    ctx.translate(o.x, o.y + Math.sin(t * 2 + o.seed) * 4);
    glowDot(ctx, 0, 0, 20, `rgba(255, 77, 109, ${0.35 + blink * 0.4})`, 0.8);
    ctx.fillStyle = '#2a2f38';
    ctx.beginPath();
    ctx.arc(0, 0, o.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff4d6d';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + o.rot;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * o.r * 0.8, Math.sin(a) * o.r * 0.8);
      ctx.lineTo(Math.cos(a) * (o.r + 8), Math.sin(a) * (o.r + 8));
      ctx.stroke();
    }
    ctx.fillStyle = blink > 0.6 ? '#ff4d6d' : '#7a2436';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLog(o, t) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(Math.sin(t * 0.8 + o.seed) * 0.12);
    ctx.fillStyle = '#6b4a26';
    roundRect(ctx, -44, -13, 88, 26, 12);
    ctx.fill();
    ctx.fillStyle = '#8a6234';
    roundRect(ctx, -44, -13, 88, 10, 8);
    ctx.fill();
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-44, 0, 13, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(44, 0, 13, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawFirefly(p, t) {
    const pulse = 0.6 + 0.4 * Math.sin(t * 5 + p.phase * 3);
    glowDot(ctx, p.x, p.y, 9, 'rgba(255, 220, 110, 0.9)', 0.55 + pulse * 0.45);
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 233, 138, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - 8, p.y + 10);
    ctx.stroke();
  }

  function drawKoi(p, t) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const wiggle = Math.sin(t * 6 + p.phase) * 0.25;
    ctx.rotate(wiggle);
    const g = ctx.createLinearGradient(-22, 0, 22, 0);
    g.addColorStop(0, '#ff9a3c');
    g.addColorStop(0.5, '#ffc845');
    g.addColorStop(1, '#ff7a3c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-32, -9);
    ctx.lineTo(-32, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(14, -3, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.ellipse(-2, -4, 7, 3, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPearl(p, t) {
    const bob = Math.sin(t * 2.4 + p.phase) * 3;
    glowDot(ctx, p.x, p.y + bob, 16, 'rgba(180, 240, 255, 0.85)', 0.8);
    const g = ctx.createRadialGradient(p.x - 3, p.y + bob - 4, 1, p.x, p.y + bob, 13);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, '#bfe9ff');
    g.addColorStop(1, '#5aa8c8');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, 14, t, t + 1.2);
    ctx.stroke();
  }

  function drawParticles(particles) {
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(pt.life / pt.maxLife, 0);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(floaters) {
    ctx.textAlign = 'center';
    for (const f of floaters) {
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.font = `bold ${f.size}px Georgia, serif`;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  // ---- HUD: score top-centre, lives top-right, tide top-left ----
  function drawHud(game) {
    const { score, best, lives, waveIndex, combo, comboTimer, dashFrac, stats, goalsDone, waveProgress, banner } = game;
    ctx.save();
    // Top bar.
    ctx.fillStyle = 'rgba(3, 18, 26, 0.82)';
    ctx.fillRect(0, 0, VIEW.width, 64);
    ctx.fillStyle = 'rgba(53, 224, 200, 0.35)';
    ctx.fillRect(0, 64, VIEW.width, 2);

    // Left: tide + reach name + wave progress.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.teal;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText(`TIDE ${waveIndex + 1} / ${WAVES.length}`, 20, 22);
    ctx.fillStyle = PALETTE.foam;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(WAVES[waveIndex].name, 20, 46);
    ctx.fillStyle = 'rgba(207, 238, 232, 0.25)';
    roundRect(ctx, 20, 54, 190, 5, 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, 20, 54, 190 * Math.min(waveProgress, 1), 5, 2);
    ctx.fill();

    // Centre: the score, big, with best beneath.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(String(score).padStart(6, '0'), VIEW.width / 2, 38);
    ctx.fillStyle = PALETTE.teal;
    ctx.font = '11px Verdana, sans-serif';
    ctx.fillText(`BEST ${String(Math.max(best, score)).padStart(6, '0')}   ·   WIN AT ${SCORING.tideMasterScore} — TIDE MASTER`, VIEW.width / 2, 56);

    // Right: lives as lanterns + dash meter.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.foam;
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText('LANTERNS', VIEW.width - 20, 20);
    for (let i = 0; i < 3; i++) {
      const lx = VIEW.width - 34 - i * 30;
      const lit = i < lives;
      ctx.globalAlpha = lit ? 1 : 0.22;
      ctx.fillStyle = lit ? PALETTE.gold : '#5a6a72';
      ctx.beginPath();
      ctx.ellipse(lx, 42, 8, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Dash meter: a bar under the lanterns, with its label to the left.
    ctx.fillStyle = 'rgba(207, 238, 232, 0.25)';
    roundRect(ctx, VIEW.width - 130, 56, 110, 5, 2);
    ctx.fill();
    ctx.fillStyle = dashFrac >= 1 ? PALETTE.teal : PALETTE.gold;
    roundRect(ctx, VIEW.width - 130, 56, 110 * dashFrac, 5, 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.teal;
    ctx.font = '10px Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(dashFrac >= 1 ? 'DASH READY' : 'DASH…', VIEW.width - 140, 61);

    // Combo flame under the score.
    if (combo > 1) {
      const heat = Math.min(combo / SCORING.comboMax, 1);
      ctx.textAlign = 'center';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillStyle = heat >= 1 ? '#ff9a3c' : PALETTE.gold;
      ctx.fillText(`COMBO x${combo}`, VIEW.width / 2, 96);
      ctx.fillStyle = 'rgba(255, 200, 69, 0.3)';
      roundRect(ctx, VIEW.width / 2 - 60, 104, 120, 5, 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.gold;
      roundRect(ctx, VIEW.width / 2 - 60, 104, 120 * (comboTimer / SCORING.comboWindow), 5, 2);
      ctx.fill();
    }

    // Left panel: goals checklist (the arc layer).
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(3, 18, 26, 0.78)';
    roundRect(ctx, 16, 92, 218, 118, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(53, 224, 200, 0.4)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 16, 92, 218, 118, 10);
    ctx.stroke();
    ctx.fillStyle = PALETTE.teal;
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText('TONIGHT’S GOALS', 30, 114);
    GOALS.forEach((g, i) => {
      const done = goalsDone[g.id];
      const y = 136 + i * 19;
      ctx.fillStyle = done ? PALETTE.gold : '#8fb8b2';
      ctx.font = '13px Verdana, sans-serif';
      ctx.fillText(done ? '✓' : '○', 30, y);
      ctx.fillStyle = done ? '#fff6d8' : '#cfeee8';
      ctx.fillText(g.label, 50, y);
    });

    // Right panel: run stats, the decision layer.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(3, 18, 26, 0.78)';
    roundRect(ctx, VIEW.width - 234, 92, 218, 118, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 200, 69, 0.4)';
    roundRect(ctx, VIEW.width - 234, 92, 218, 118, 10);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText('RIVER LOG', VIEW.width - 220, 114);
    ctx.fillStyle = '#cfeee8';
    ctx.font = '13px Verdana, sans-serif';
    const lines = [
      `Fireflies  ${stats.fireflies}`,
      `Near misses  ${stats.nearMisses}`,
      `Best combo  x${stats.bestCombo}`,
      `Depth  ${Math.floor(stats.distance)} m`,
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width - 220, 136 + i * 19));

    // Bottom instrument strip: speed, dash, fireflies, depth.
    ctx.fillStyle = 'rgba(3, 18, 26, 0.82)';
    ctx.fillRect(0, VIEW.height - 44, VIEW.width, 44);
    ctx.fillStyle = 'rgba(53, 224, 200, 0.35)';
    ctx.fillRect(0, VIEW.height - 44, VIEW.width, 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.teal;
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText('RIVER SPEED', 20, VIEW.height - 26);
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(`${Math.round(game.riverSpeed)} m/s`, 20, VIEW.height - 10);
    ctx.fillStyle = PALETTE.teal;
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText('NEXT: MOON PEARL +100', 220, VIEW.height - 26);
    ctx.fillStyle = '#cfeee8';
    ctx.font = '12px Verdana, sans-serif';
    ctx.fillText('grows near the rocks — worth the risk', 220, VIEW.height - 10);
    // Controls, right-aligned in two lines so nothing collides mid-strip.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.teal;
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText('ARROWS / WASD steer · MOUSE guides · SPACE dash', VIEW.width - 20, VIEW.height - 26);
    ctx.fillStyle = '#cfeee8';
    ctx.font = '11px Verdana, sans-serif';
    ctx.fillText('P pause · R restart · M mute', VIEW.width - 20, VIEW.height - 10);

    // Centre banner (wave up / big moment).
    if (banner && banner.life > 0) {
      ctx.globalAlpha = Math.min(1, banner.life * 2);
      ctx.textAlign = 'center';
      ctx.font = 'bold 44px Georgia, serif';
      ctx.fillStyle = '#fff6d8';
      ctx.shadowColor = PALETTE.gold;
      ctx.shadowBlur = 24;
      ctx.fillText(banner.title, VIEW.width / 2, 300);
      ctx.shadowBlur = 0;
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(banner.sub, VIEW.width / 2, 332);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawTitle(game, t) {
    drawSkyAndRiver(t, 0);
    // A quiet river scene behind the title: a few fireflies drift.
    for (let i = 0; i < 14; i++) {
      const fx = (i * 97 + 120) % VIEW.width;
      const fy = 260 + ((i * 53 + t * 12) % 420);
      drawFirefly({ x: fx, y: fy, phase: i }, t);
    }
    drawLanternBoat({ x: 1075, y: 545 }, t, false);
    ctx.save();
    ctx.fillStyle = 'rgba(3, 18, 26, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillText('A LANTERN-BOAT ARCADE GAME', VIEW.width / 2, 168);
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 96px Georgia, serif';
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 30;
    ctx.fillText('GLOWTIDE', VIEW.width / 2, 268);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.teal;
    ctx.font = 'italic bold 30px Georgia, serif';
    ctx.fillText('— Lantern Run —', VIEW.width / 2, 312);
    ctx.fillStyle = '#cfeee8';
    ctx.font = '17px Verdana, sans-serif';
    ctx.fillText('Steer the lantern boat down the night river. Gather fireflies,', VIEW.width / 2, 356);
    ctx.fillText('dodge rocks, whirlpools and mines. Near misses pay. Survive the tides.', VIEW.width / 2, 382);
    // Win / lose, stated on the title.
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.fillText('WIN: reach 5,000 points and become TIDE MASTER   ·   LOSE: all 3 lanterns go dark', VIEW.width / 2, 424);
    // Goals + controls in two panels.
    ctx.fillStyle = 'rgba(3, 18, 26, 0.8)';
    roundRect(ctx, 300, 452, 340, 150, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(53, 224, 200, 0.5)';
    roundRect(ctx, 300, 452, 340, 150, 12);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.teal;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText('TONIGHT’S GOALS', 322, 480);
    ctx.fillStyle = '#cfeee8';
    ctx.font = '14px Verdana, sans-serif';
    GOALS.forEach((g, i) => ctx.fillText(`○  ${g.label}`, 322, 506 + i * 20));
    ctx.fillStyle = 'rgba(3, 18, 26, 0.8)';
    roundRect(ctx, 660, 452, 320, 150, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 200, 69, 0.5)';
    roundRect(ctx, 660, 452, 320, 150, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText('HOW TO PLAY', 682, 480);
    ctx.fillStyle = '#cfeee8';
    ctx.font = '14px Verdana, sans-serif';
    const how = ['← → ↑ ↓ or WASD — steer the boat', 'MOUSE — guide the lantern', 'SPACE / CLICK — dash (3s cooldown)', 'Firefly +10 · Koi +50 · Pearl +100', 'Near miss +25 · Combo to x8'];
    how.forEach((line, i) => ctx.fillText(line, 682, 506 + i * 20));
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 24px Georgia, serif';
    const pulse = 0.7 + 0.3 * Math.sin(t * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 668);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.teal;
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText(`BEST ${String(game.best).padStart(6, '0')}   ·   8 tides from Firefly Bend to The Last Light`, VIEW.width / 2, 700);
    ctx.restore();
  }

  function drawGameOver(game, t) {
    drawSkyAndRiver(t, game.waveIndex);
    ctx.save();
    ctx.fillStyle = 'rgba(3, 18, 26, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 22px Verdana, sans-serif';
    ctx.fillText(game.deathReason || 'THE LANTERN WENT DARK', VIEW.width / 2, 150);
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillText('GAME OVER', VIEW.width / 2, 240);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillText('FINAL SCORE', VIEW.width / 2, 292);
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText(String(game.score).padStart(6, '0'), VIEW.width / 2, 366);
    ctx.fillStyle = PALETTE.teal;
    ctx.font = '16px Verdana, sans-serif';
    const verdict = game.score >= SCORING.tideMasterScore
      ? '★ TIDE MASTER — you lit the whole river ★'
      : game.score >= game.best && game.score > 0
        ? '★ NEW BEST — the river remembers ★'
        : `Best ${String(game.best).padStart(6, '0')} — ${SCORING.tideMasterScore - game.score} points short of TIDE MASTER`;
    ctx.fillText(verdict, VIEW.width / 2, 404);
    // Stats table.
    ctx.fillStyle = 'rgba(3, 18, 26, 0.85)';
    roundRect(ctx, 420, 436, 440, 190, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(53, 224, 200, 0.5)';
    roundRect(ctx, 420, 436, 440, 190, 12);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.teal;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText('THE NIGHT IN NUMBERS', 448, 464);
    ctx.fillStyle = '#cfeee8';
    ctx.font = '15px Verdana, sans-serif';
    const rows = [
      ['Tide reached', `${game.waveIndex + 1} — ${WAVES[game.waveIndex].name}`],
      ['Fireflies gathered', String(game.stats.fireflies)],
      ['Near misses', String(game.stats.nearMisses)],
      ['Best combo', `x${game.stats.bestCombo}`],
      ['Distance drifted', `${Math.floor(game.stats.distance)} m`],
    ];
    rows.forEach(([k, v], i) => {
      ctx.fillText(k, 448, 492 + i * 24);
      ctx.textAlign = 'right';
      ctx.fillText(v, 832, 492 + i * 24);
      ctx.textAlign = 'left';
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 22px Georgia, serif';
    const pulse = 0.7 + 0.3 * Math.sin(t * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS R FOR AN INSTANT RESTART', VIEW.width / 2, 680);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.teal;
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText('GLOWTIDE: Lantern Run — an original arcade game', VIEW.width / 2, 712);
    ctx.restore();
  }

  function drawPause() {
    ctx.save();
    ctx.fillStyle = 'rgba(3, 18, 26, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff6d8';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 380);
    ctx.fillStyle = PALETTE.teal;
    ctx.font = '17px Verdana, sans-serif';
    ctx.fillText('Press P to drift on', VIEW.width / 2, 420);
    ctx.restore();
  }

  return {
    drawSkyAndRiver,
    drawLanternBoat,
    drawRock,
    drawWhirlpool,
    drawMine,
    drawLog,
    drawFirefly,
    drawKoi,
    drawPearl,
    drawParticles,
    drawFloaters,
    drawHud,
    drawTitle,
    drawGameOver,
    drawPause,
  };
}
