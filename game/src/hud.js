// Interface drawn on the canvas: the top bar (clock, spot tabs), the right
// panel (creel log, the day's worth, gear), the shop, help and the end-of-day
// weighing. Big type and plain panels — it must read at a glance, shrunk,
// and it stays out of the water.

import { GEAR, SPOTS, VIEW, formatClock } from './config.js';
import { creelWeight, dayWorth, spotOf } from './world.js';
import { RARITY_LABEL, speciesById } from './species.js';
import { drawFish } from './render-fish.js';

const INK = '#f7ecd4';
const DIM = '#c9b896';
const PANEL = 'rgba(24,20,34,0.92)';
const CARD = 'rgba(48,40,64,0.95)';
const GOLD = '#f2c14e';

export function spotTabRect(i) {
  return { x: 356 + i * 196, y: 14, w: 186, h: 44 };
}

export function shopCardRect(i) {
  return { x: 92 + (i % 2) * 392, y: 196 + Math.floor(i / 2) * 168, w: 372, h: 150 };
}

export const SHOP_CLOSE = { x: 806, y: 108, w: 92, h: 40 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = PANEL) {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawTopBar(ctx, state) {
  // Title + clock, top-left over the sky.
  panel(ctx, 14, 14, 326, 72);
  text(ctx, 'GULLMERE DUSK', 32, 40, 27, GOLD, 'left', 700);
  text(ctx, `Evening  ${formatClock(state.minute)}`, 32, 68, 19, INK);
  // Sun-to-moon progress of the evening.
  const t = Math.min(1, Math.max(0, (state.minute - 1060) / 200));
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, 196, 60, 124, 9, 4);
  ctx.fill();
  ctx.fillStyle = GOLD;
  roundRect(ctx, 196, 60, Math.max(9, 124 * t), 9, 4);
  ctx.fill();

  // Spot tabs.
  SPOTS.forEach((spot, i) => {
    const r = spotTabRect(i);
    const active = i === state.spotIndex;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = active ? 'rgba(242,193,78,0.94)' : 'rgba(24,20,34,0.78)';
    ctx.fill();
    ctx.strokeStyle = active ? '#fff3d0' : 'rgba(242,193,78,0.4)';
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.stroke();
    text(ctx, `${spot.key}  ${spot.name}`, r.x + r.w / 2, r.y + r.h / 2 + 1, 19,
      active ? '#2b1d08' : INK, 'center', 700);
  });
  text(ctx, spotOf(state).blurb, 356, 78, 17, 'rgba(255,244,214,0.92)');
}

export function drawPanel(ctx, state) {
  const x = VIEW.panelX;
  ctx.fillStyle = '#17131f';
  ctx.fillRect(x, 0, VIEW.width - x, VIEW.height);
  ctx.fillStyle = GOLD;
  ctx.fillRect(x, 0, 3, VIEW.height);

  const px = x + 22;
  const pw = VIEW.width - x - 44;
  text(ctx, 'CREEL LOG', px, 36, 24, GOLD, 'left', 700);
  text(ctx, `${state.creel.length} fish · ${creelWeight(state).toFixed(1)} kg`, px, 66, 20, INK);

  // The day's worth — the number the whole evening is for.
  panel(ctx, px, 86, pw, 76, 'rgba(72,52,18,0.95)');
  text(ctx, "DAY'S WORTH", px + 16, 108, 16, DIM);
  text(ctx, `${dayWorth(state)} coins`, px + 16, 138, 34, GOLD, 'left', 700);
  text(ctx, `purse ${state.coins}`, px + pw - 16, 138, 19, INK, 'right');

  // Catch list, newest first, each with its little portrait.
  let y = 196;
  const rows = [...state.creel].reverse().slice(0, 7);
  if (rows.length === 0) {
    text(ctx, 'Nothing yet — the lake', px, y + 14, 18, DIM);
    text(ctx, 'is deciding about you.', px, y + 40, 18, DIM);
    y += 76;
  }
  for (const entry of rows) {
    const sp = speciesById(entry.speciesId);
    panel(ctx, px, y, pw, 52, CARD);
    if (sp) drawFish(ctx, sp, px + 54, y + 27, 62, 1, state.animTime * 3, 0);
    text(ctx, entry.name, px + 104, y + 17, entry.name.length > 15 ? 15 : 18, INK, 'left', 700);
    text(ctx, `${entry.kg.toFixed(2)} kg`, px + 104, y + 39, 16, DIM);
    text(ctx, `${entry.coins}c`, px + pw - 14, y + 27, 21, GOLD, 'right', 700);
    y += 60;
  }

  // Gear summary + shop prompt.
  const gearY = 622;
  panel(ctx, px, gearY, pw, 82);
  text(ctx, 'GEAR  (Tab = shop)', px + 14, gearY + 20, 16, GOLD, 'left', 700);
  GEAR.forEach((gear, i) => {
    const gx = px + 14 + (i % 2) * (pw / 2);
    const gy = gearY + 46 + Math.floor(i / 2) * 24;
    const pips = '●'.repeat(state.gear[gear.id]) + '○'.repeat(gear.maxLevel - state.gear[gear.id]);
    text(ctx, `${gear.name.split(' ')[1] ?? gear.name} ${pips}`, gx, gy, 16, INK);
  });
}

export function drawToast(ctx, state) {
  if (state.toast.t <= 0 || !state.toast.text) return;
  const label = state.toast.text;
  ctx.font = "600 21px Georgia, 'Times New Roman', serif";
  const w = Math.min(880, ctx.measureText(label).width + 44);
  const x = (VIEW.playWidth - w) / 2;
  panel(ctx, x, 652, w, 46, 'rgba(18,14,28,0.88)');
  text(ctx, label, VIEW.playWidth / 2, 676, 21, INK, 'center');
}

export function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(10,8,20,0.55)';
  ctx.fillRect(0, 0, VIEW.playWidth, VIEW.height);
  panel(ctx, 64, 92, 828, 548);
  text(ctx, 'THE TACKLE SHOP', 96, 132, 34, GOLD, 'left', 700);
  text(ctx, `Purse: ${state.coins} coins · Day's worth so far: ${dayWorth(state)} coins`,
    96, 166, 20, INK);
  roundRect(ctx, SHOP_CLOSE.x, SHOP_CLOSE.y, SHOP_CLOSE.w, SHOP_CLOSE.h, 10);
  ctx.fillStyle = 'rgba(242,193,78,0.92)';
  ctx.fill();
  text(ctx, 'Close', SHOP_CLOSE.x + SHOP_CLOSE.w / 2, SHOP_CLOSE.y + 21, 19, '#2b1d08', 'center', 700);

  GEAR.forEach((gear, i) => {
    const r = shopCardRect(i);
    const level = state.gear[gear.id];
    const maxed = level >= gear.maxLevel;
    const price = maxed ? null : gear.prices[level];
    const afford = !maxed && state.coins >= price;
    panel(ctx, r.x, r.y, r.w, r.h, afford || maxed ? CARD : 'rgba(36,30,48,0.95)');
    text(ctx, gear.name, r.x + 22, r.y + 34, 26, INK, 'left', 700);
    text(ctx, gear.blurb, r.x + 22, r.y + 66, 18, DIM);
    // Level pips.
    for (let p = 0; p < gear.maxLevel; p++) {
      ctx.beginPath();
      ctx.arc(r.x + 34 + p * 34, r.y + 104, 11, 0, Math.PI * 2);
      ctx.fillStyle = p < level ? GOLD : 'rgba(255,255,255,0.18)';
      ctx.fill();
    }
    text(ctx, `Level ${level}/${gear.maxLevel}`, r.x + 118, r.y + 105, 18, INK);
    if (maxed) {
      text(ctx, 'BEST IN SHOP', r.x + r.w - 22, r.y + 105, 20, GOLD, 'right', 700);
    } else {
      roundRect(ctx, r.x + r.w - 168, r.y + 82, 146, 46, 10);
      ctx.fillStyle = afford ? GOLD : 'rgba(255,255,255,0.14)';
      ctx.fill();
      text(ctx, `Buy · ${price}c`, r.x + r.w - 95, r.y + 106, 21,
        afford ? '#2b1d08' : DIM, 'center', 700);
    }
  });
  text(ctx, 'Click a card or press 1–4 · Tab / Esc closes', 478, 612, 18, DIM, 'center');
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,8,20,0.6)';
  ctx.fillRect(0, 0, VIEW.playWidth, VIEW.height);
  panel(ctx, 148, 96, 660, 520);
  text(ctx, 'HOW TO FISH GULLMERE', 478, 140, 32, GOLD, 'center', 700);
  const lines = [
    ['Hold mouse / Space', 'charge the cast, release to throw'],
    ['1 · 2 · 3 or click tabs', 'choose Dock Shallows, Reed Beds, Deep Channel'],
    ['W / S or wheel', 'work the lure up and down the water'],
    ['Hold while waiting', 'reel in slowly — a moving lure tempts followers'],
    ['Bite dip + ring', 'click / Space inside the ring to strike'],
    ['Hold / release in a fight', 'reel in the lulls, give line on the surges'],
    ['Tension meter', 'red snaps the line; dead slack shakes the hook'],
    ['Tab', 'tackle shop — gear changes the cast and the fight'],
    ['P pause · R new evening · M mute · H help', ''],
    ['', 'Every cast spends nine minutes of light.'],
    ['', 'At 21:00 the creel is weighed: that is the day.'],
  ];
  lines.forEach(([a, b], i) => {
    const y = 196 + i * 38;
    text(ctx, a, 196, y, 19, GOLD, 'left', 700);
    text(ctx, b, 196, y + 0, 1, INK); // keep baseline rhythm
    if (b) text(ctx, b, 478, y, 18, INK, 'left');
  });
}

export function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(8,6,18,0.66)';
  ctx.fillRect(0, 0, VIEW.playWidth, VIEW.height);
  panel(ctx, 188, 110, 580, 500);
  text(ctx, 'THE DAY IS WEIGHED', 478, 162, 36, GOLD, 'center', 700);
  text(ctx, `21:00 on Gullmere — lanterns out, creel counted`, 478, 200, 19, DIM, 'center');
  const best = [...state.creel].sort((a, b) => b.coins - a.coins)[0];
  text(ctx, `${state.creel.length} fish · ${creelWeight(state).toFixed(1)} kg`, 478, 262, 30, INK, 'center', 700);
  text(ctx, `DAY'S WORTH  ${dayWorth(state)} coins`, 478, 316, 40, GOLD, 'center', 700);
  if (best) {
    const sp = speciesById(best.speciesId);
    if (sp) drawFish(ctx, sp, 478, 392, 190, 1, state.animTime * 2.4, 0.2);
    text(ctx, `Best of the evening: ${best.name}, ${best.kg.toFixed(2)} kg (${RARITY_LABEL[sp.rarity]})`,
      478, 462, 20, INK, 'center');
  } else {
    text(ctx, 'An empty creel, but the sunset was free.', 478, 400, 21, INK, 'center');
  }
  text(ctx, `${state.casts} casts · ${state.hooked} hooked · ${state.lost} lost`,
    478, 508, 19, DIM, 'center');
  text(ctx, 'Press R for another evening', 478, 556, 22, GOLD, 'center', 700);
}
