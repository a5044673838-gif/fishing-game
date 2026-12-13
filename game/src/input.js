// Keyboard and mouse, both fully able to play: hold to charge and reel,
// 1/2/3 for spots, W/S or the wheel for lure depth, Tab for the shop.
// Clicks on the spot tabs and shop cards are hit-tested against the same
// rectangles the HUD draws.

import { GEAR, VIEW } from './config.js';
import { buyGear, chooseSpot, pressAction, releaseAction, restartEvening } from './world.js';
import { SHOP_CLOSE, shopCardRect, spotTabRect } from './hud.js';
import { toggleMute, unlockAudio } from './audio.js';

export function attachInput(canvas, state) {
  const input = { held: false, raiseLure: false, lowerLure: false };
  const keys = new Set();

  const toGameCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW.width / rect.width),
      y: (event.clientY - rect.top) * (VIEW.height / rect.height),
    };
  };
  const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

  function press() {
    unlockAudio();
    if (!input.held) pressAction(state);
    input.held = true;
  }
  function release() {
    input.held = false;
    releaseAction(state);
  }

  canvas.addEventListener('mousedown', (event) => {
    unlockAudio();
    const p = toGameCoords(event);
    if (state.shopOpen) {
      if (inside(p, SHOP_CLOSE)) state.shopOpen = false;
      else {
        GEAR.forEach((gear, i) => {
          if (inside(p, shopCardRect(i))) buyGear(state, gear.id);
        });
      }
      return;
    }
    for (let i = 0; i < 3; i++) {
      if (inside(p, spotTabRect(i))) {
        chooseSpot(state, i);
        return;
      }
    }
    press();
  });
  window.addEventListener('mouseup', release);
  canvas.addEventListener('wheel', (event) => {
    if (state.lure && state.phase === 'waiting') {
      state.lure.depth01 = Math.min(0.98, Math.max(0.03,
        state.lure.depth01 + Math.sign(event.deltaY) * 0.07));
    }
    event.preventDefault();
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'tab') event.preventDefault();
    if (event.repeat) return;
    unlockAudio();
    keys.add(key);
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (state.shopOpen) return;
      press();
    } else if (key === '1' || key === '2' || key === '3') {
      const index = Number(key) - 1;
      if (state.shopOpen) buyGear(state, GEAR[index].id);
      else chooseSpot(state, index);
    } else if (key === '4' && state.shopOpen) {
      buyGear(state, GEAR[3].id);
    } else if (key === 'tab' || key === 'b') {
      state.shopOpen = !state.shopOpen;
      state.helpOpen = false;
    } else if (key === 'escape') {
      state.shopOpen = false;
      state.helpOpen = false;
    } else if (key === 'h') {
      state.helpOpen = !state.helpOpen;
      state.shopOpen = false;
    } else if (key === 'p') {
      state.paused = !state.paused;
    } else if (key === 'm') {
      toggleMute();
    } else if (key === 'r') {
      restartEvening(state);
    }
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    keys.delete(key);
    if (key === ' ' || key === 'enter') release();
  });

  // Held-key state is polled each frame by the main loop.
  input.poll = () => {
    input.raiseLure = keys.has('w') || keys.has('arrowup');
    input.lowerLure = keys.has('s') || keys.has('arrowdown');
    return input;
  };
  return input;
}
