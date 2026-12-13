// Gullmere Dusk — boot and main loop. One evening of fishing from a wooden
// dock as the light fails: three spots, nine species, a fight you read
// rather than mash, a shop that changes the cast, and a creel log that
// counts what the day was worth.

import { VIEW } from './config.js';
import { makeRng, seedFromLocation, shotFromLocation } from './random.js';
import { newGame, updateWorld } from './world.js';
import { drawScene } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('lake');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const state = newGame(makeRng(seedFromLocation()));
const shot = shotFromLocation();
if (shot) {
  document.body.classList.add('shot');
  applyShot(state, shot);
}
const input = attachInput(canvas, state);

// Exposed for playtesting in the console; the game never reads it back.
window.gullmere = state;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateWorld(state, dt, input.poll());
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
