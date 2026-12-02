// GLOWTIDE — input.js
// One job: keyboard + mouse + touch state, normalised to one small API the
// game loop reads every frame. Controls answer in the same frame they are
// pressed: the loop polls this state, it never waits for an event.

import { KEYS } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, active: false, down: false };

  function codeOf(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    held.add(codeOf(e));
    pressed.add(codeOf(e));
    if (KEYS.dash.includes(e.code) || KEYS.up.includes(e.code) || KEYS.down.includes(e.code)) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => held.delete(codeOf(e)));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    mouse.active = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    mouse.down = true;
    pressed.add('MouseDown');
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    mouse.active = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const r = canvas.getBoundingClientRect();
    mouse.x = ((t.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((t.clientY - r.top) / r.height) * canvas.height;
    mouse.active = true;
    mouse.down = true;
    pressed.add('MouseDown');
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const r = canvas.getBoundingClientRect();
    mouse.x = ((t.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((t.clientY - r.top) / r.height) * canvas.height;
  }, { passive: false });
  canvas.addEventListener('touchend', () => {
    mouse.down = false;
  });

  return {
    mouse,
    // Test/staging hook: act as if this code was just pressed this frame.
    press(code) {
      pressed.add(code);
    },
    isHeld(group) {
      return group.some((c) => held.has(c));
    },
    // True once, on the frame the key went down. Cleared by endFrame().
    wasPressed(group) {
      return group.some((c) => pressed.has(c));
    },
    get left() { return this.isHeld(KEYS.left); },
    get right() { return this.isHeld(KEYS.right); },
    get up() { return this.isHeld(KEYS.up); },
    get down() { return this.isHeld(KEYS.down); },
    endFrame() {
      pressed.clear();
    },
  };
}
