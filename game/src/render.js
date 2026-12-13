// The scene: one split view. Sky, mountains, dock and fisher above the
// surface; the underwater cross-section below it, so the line, the lure and
// every fish stay visible. Colour is driven by how much light is left —
// gold at first cast, indigo and lantern-glow by the weighing.

import { FIGHT, HOOK_WINDOW_SECONDS, VIEW } from './config.js';
import { duskOf, lurePosition, spotOf } from './world.js';
import { fightHint, tensionZone } from './fight.js';
import { drawFish } from './render-fish.js';
import { drawHelp, drawPanel, drawShop, drawSummary, drawToast, drawTopBar } from './hud.js';

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

export function fishScreenY(state, depth01) {
  const spot = spotOf(state);
  return VIEW.surfaceY + 26 + depth01 * (spot.bottomY - VIEW.surfaceY - 70);
}

export function drawScene(ctx, state) {
  const dusk = duskOf(state);
  drawSky(ctx, state, dusk);
  drawUnderwater(ctx, state, dusk);
  drawFishSchool(ctx, state);
  drawDockAndFisher(ctx, state, dusk);
  drawLineAndLure(ctx, state);
  drawRipplesAndParticles(ctx, state);
  if (state.phase === 'charging') drawCastPreview(ctx, state);
  if (state.phase === 'bite') drawBiteSignal(ctx, state);
  if (state.phase === 'fight') drawTensionMeter(ctx, state);
  if (state.phase === 'landed' && state.landed) drawLandedCard(ctx, state);
  drawTopBar(ctx, state);
  drawPanel(ctx, state);
  drawToast(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
  if (state.helpOpen) drawHelp(ctx);
  if (state.summary) drawSummary(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(8,6,18,0.5)';
    ctx.fillRect(0, 0, VIEW.playWidth, VIEW.height);
    ctx.font = "700 44px Georgia, serif";
    ctx.fillStyle = '#f7ecd4';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — P to resume', VIEW.playWidth / 2, 360);
  }
}

function drawSky(ctx, state, dusk) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.surfaceY);
  sky.addColorStop(0, mix('#7ec8e3', '#141a3d', dusk));
  sky.addColorStop(0.55, mix('#f9c784', '#4a2c5e', dusk));
  sky.addColorStop(1, mix('#ff9e5e', '#8a3b5e', dusk));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.playWidth, VIEW.surfaceY);

  // Stars come out as the light goes.
  if (dusk > 0.35) {
    ctx.fillStyle = `rgba(255,250,230,${(dusk - 0.35) * 1.3})`;
    for (let i = 0; i < 70; i++) {
      const sx = (i * 137.5) % VIEW.playWidth;
      const sy = (i * 89.3) % 190;
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }

  // Sun sinking to the ridge; moon rising opposite.
  const sunX = 690;
  const sunY = 96 + dusk * 196;
  if (dusk < 0.92) {
    const glow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 150);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)');
    glow.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fillStyle = mix('#fff3c4', '#ff7a45', dusk);
    ctx.fill();
  }
  if (dusk > 0.45) {
    const moonX = 884;
    const moonY = 210 - (dusk - 0.45) * 190;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#f4f1de';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(moonX + 10, moonY - 6, 19, 0, Math.PI * 2);
    ctx.fillStyle = mix('#7ec8e3', '#1c2148', dusk);
    ctx.fill();
  }

  // Mountain ridges, nearer one darker, pines along the shore.
  ridge(ctx, 238, 66, mix('#5e7fa6', '#232a52', dusk), 0.9);
  ridge(ctx, 282, 44, mix('#33506b', '#171d3d', dusk), 2.1);
  ctx.fillStyle = mix('#22402f', '#0d1a24', dusk);
  for (let i = 0; i < 26; i++) {
    const px = 300 + i * 26 + Math.sin(i * 7.3) * 6;
    const ph = 26 + ((i * 37) % 22);
    pine(ctx, px, VIEW.surfaceY, ph);
  }
  // Birds heading home early in the evening.
  if (dusk < 0.6) {
    ctx.strokeStyle = 'rgba(40,30,50,0.8)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 5; i++) {
      const bx = 420 + i * 64 + Math.sin(state.animTime * 0.4 + i) * 8;
      const by = 92 + (i % 3) * 22 + Math.sin(state.animTime * 2 + i * 2) * 3;
      const flap = Math.sin(state.animTime * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function ridge(ctx, baseY, amp, color, seed) {
  ctx.beginPath();
  ctx.moveTo(0, VIEW.surfaceY);
  for (let x = 0; x <= VIEW.playWidth; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.006 + seed)) * amp - Math.sin(x * 0.021 + seed * 3) * amp * 0.28;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.playWidth, VIEW.surfaceY);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function pine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x - h * 0.24, baseY - h * 0.35);
  ctx.lineTo(x - h * 0.1, baseY - h * 0.35);
  ctx.lineTo(x - h * 0.3, baseY);
  ctx.lineTo(x + h * 0.3, baseY);
  ctx.lineTo(x + h * 0.1, baseY - h * 0.35);
  ctx.lineTo(x + h * 0.24, baseY - h * 0.35);
  ctx.closePath();
  ctx.fill();
}

function drawUnderwater(ctx, state, dusk) {
  const spot = spotOf(state);
  const water = ctx.createLinearGradient(0, VIEW.surfaceY, 0, VIEW.height);
  water.addColorStop(0, mix('#3d8fa8', '#1d2c5e', dusk));
  water.addColorStop(0.45, mix('#256b84', '#14224a', dusk));
  water.addColorStop(1, mix('#123c52', '#0a1430', dusk));
  ctx.fillStyle = water;
  ctx.fillRect(0, VIEW.surfaceY, VIEW.playWidth, VIEW.height - VIEW.surfaceY);

  // Sun glitter path on the surface, fading with the light.
  if (dusk < 0.9) {
    ctx.fillStyle = `rgba(255,190,110,${0.34 * (1 - dusk)})`;
    for (let i = 0; i < 26; i++) {
      const gx = 600 + Math.sin(i * 12.9 + state.animTime * 1.6) * 90;
      const gy = VIEW.surfaceY + 6 + i * 5.5;
      ctx.fillRect(gx, gy, 34 - i * 0.8, 2.4);
    }
  }
  // Light shafts slanting down early on.
  if (dusk < 0.75) {
    ctx.fillStyle = `rgba(255,230,170,${0.07 * (1 - dusk)})`;
    for (let i = 0; i < 4; i++) {
      const sx = 430 + i * 130 + Math.sin(state.animTime * 0.3 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(sx, VIEW.surfaceY);
      ctx.lineTo(sx + 54, VIEW.surfaceY);
      ctx.lineTo(sx - 60, VIEW.height);
      ctx.lineTo(sx - 140, VIEW.height);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Lake bed with stones and weed.
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= VIEW.playWidth; x += 40) {
    const y = spot.bottomY + Math.sin(x * 0.02 + state.spotIndex * 2) * 9;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.playWidth, VIEW.height);
  ctx.closePath();
  ctx.fillStyle = mix('#5c4a33', '#1c1a30', dusk);
  ctx.fill();
  ctx.fillStyle = mix('#7a6a4d', '#2a2742', dusk);
  for (let i = 0; i < 18; i++) {
    const sx = 330 + ((i * 173) % 600);
    const sy = spot.bottomY + 16 + ((i * 41) % 30);
    ctx.beginPath();
    ctx.ellipse(sx, sy, 13 + (i % 4) * 5, 6 + (i % 3) * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Weed fronds swaying — thickest in the Reed Beds.
  const weedCount = state.spotIndex === 1 ? 34 : state.spotIndex === 0 ? 12 : 7;
  ctx.strokeStyle = mix('#3f7a4a', '#1d3a44', dusk);
  ctx.lineWidth = 3.4;
  for (let i = 0; i < weedCount; i++) {
    const wx = 320 + ((i * 211) % 620);
    const wh = 52 + ((i * 53) % 74);
    const sway = Math.sin(state.animTime * 1.1 + i * 1.3) * 9;
    ctx.beginPath();
    ctx.moveTo(wx, spot.bottomY + 14);
    ctx.quadraticCurveTo(wx + sway * 0.4, spot.bottomY - wh * 0.55, wx + sway, spot.bottomY - wh);
    ctx.stroke();
  }
  // Reeds breaking the surface in the Reed Beds.
  if (state.spotIndex === 1) {
    ctx.strokeStyle = mix('#4c7a3c', '#1c3328', dusk);
    ctx.lineWidth = 3;
    for (let i = 0; i < 16; i++) {
      const rx = 560 + ((i * 97) % 380);
      const rh = 44 + ((i * 31) % 40);
      const sway = Math.sin(state.animTime * 1.3 + i) * 4;
      ctx.beginPath();
      ctx.moveTo(rx, VIEW.surfaceY + 26);
      ctx.quadraticCurveTo(rx + sway, VIEW.surfaceY - rh * 0.5, rx + sway * 1.6, VIEW.surfaceY - rh);
      ctx.stroke();
      ctx.fillStyle = mix('#7a4a26', '#33241c', dusk);
      ctx.beginPath();
      ctx.ellipse(rx + sway * 1.6, VIEW.surfaceY - rh - 6, 3.6, 10, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Surface line with a moving highlight.
  ctx.fillStyle = mix('#bfe8f2', '#5e74b8', dusk);
  ctx.fillRect(0, VIEW.surfaceY - 2, VIEW.playWidth, 3.4);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 22; i++) {
    const wx = ((i * 149 + state.animTime * 26) % VIEW.playWidth);
    ctx.fillRect(wx, VIEW.surfaceY - 1, 16, 1.6);
  }
  // Rising bubbles.
  ctx.fillStyle = 'rgba(220,245,255,0.5)';
  for (let i = 0; i < 16; i++) {
    const bx = 350 + ((i * 167) % 580);
    const by = VIEW.height - ((state.animTime * (14 + (i % 5) * 4) + i * 61) % 380);
    if (by > VIEW.surfaceY + 14) {
      ctx.beginPath();
      ctx.arc(bx + Math.sin(state.animTime * 2 + i) * 3, by, 1.8 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFishSchool(ctx, state) {
  for (const fish of state.fish) {
    if (fish.mood === 'landed') continue;
    const y = fishScreenY(state, fish.depth01) + Math.sin(state.animTime * 1.6 + fish.phase) * 4;
    const hooked = fish.mood === 'hooked';
    const struggle = hooked ? 0.45 + state.fight.surge * 0.55 : fish.mood === 'spook' ? 0.7 : 0;
    const beat = state.animTime * (hooked ? 13 : 6.5) + fish.phase * 4;
    drawFish(ctx, fish.sp, fish.x, y, fish.size, fish.dir, beat, struggle);
    if (fish.mood === 'approach') {
      ctx.font = "700 22px Georgia, serif";
      ctx.fillStyle = 'rgba(255,244,200,0.95)';
      ctx.textAlign = 'center';
      ctx.fillText('?', fish.x, y - fish.size * 0.34);
    }
  }
}

function drawDockAndFisher(ctx, state, dusk) {
  // Dock planks and posts.
  ctx.fillStyle = mix('#8a5f3a', '#3c2c34', dusk);
  ctx.fillRect(0, VIEW.dockY, VIEW.dockEndX + 26, 14);
  ctx.fillStyle = mix('#6e4a2c', '#2c2028', dusk);
  for (let x = 8; x < VIEW.dockEndX + 20; x += 34) ctx.fillRect(x, VIEW.dockY, 3, 14);
  for (const px of [36, 150, 256]) ctx.fillRect(px, VIEW.dockY + 12, 13, 120);
  // Creel basket with the day's fish tails showing.
  const basketX = 92;
  ctx.fillStyle = mix('#a67c44', '#4c3826', dusk);
  ctx.beginPath();
  ctx.moveTo(basketX - 30, VIEW.dockY - 34);
  ctx.lineTo(basketX + 30, VIEW.dockY - 34);
  ctx.lineTo(basketX + 23, VIEW.dockY);
  ctx.lineTo(basketX - 23, VIEW.dockY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,24,10,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(basketX - 28 + i * 3, VIEW.dockY - 24 + i * 9);
    ctx.lineTo(basketX + 28 - i * 3, VIEW.dockY - 24 + i * 9);
    ctx.stroke();
  }
  if (state.creel.length > 0) {
    ctx.fillStyle = '#9fc6d8';
    for (let i = 0; i < Math.min(4, state.creel.length); i++) {
      const tx = basketX - 16 + i * 11;
      const wag = Math.sin(state.animTime * 5 + i * 2) * 3;
      ctx.beginPath();
      ctx.moveTo(tx, VIEW.dockY - 34);
      ctx.lineTo(tx - 6 + wag, VIEW.dockY - 52);
      ctx.lineTo(tx + 7 + wag, VIEW.dockY - 50);
      ctx.closePath();
      ctx.fill();
    }
  }
  textLabel(ctx, `creel ${state.creel.length}`, basketX, VIEW.dockY + 34, 16);

  // Lantern on a post — lit as dusk deepens, the dock's small sun.
  const lanternX = 26;
  ctx.strokeStyle = mix('#5c4028', '#241a20', dusk);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lanternX, VIEW.dockY);
  ctx.lineTo(lanternX, VIEW.dockY - 92);
  ctx.lineTo(lanternX + 22, VIEW.dockY - 92);
  ctx.stroke();
  const lit = Math.min(1, Math.max(0, (dusk - 0.25) * 1.8));
  if (lit > 0) {
    const glow = ctx.createRadialGradient(lanternX + 22, VIEW.dockY - 72, 4, lanternX + 22, VIEW.dockY - 72, 150);
    glow.addColorStop(0, `rgba(255,196,96,${0.55 * lit})`);
    glow.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lanternX - 130, VIEW.dockY - 225, 310, 310);
  }
  ctx.fillStyle = lit > 0.1 ? '#ffd98a' : '#8a94a4';
  roundRectPath(ctx, lanternX + 13, VIEW.dockY - 88, 18, 30, 4);
  ctx.fill();
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  drawFisher(ctx, state, dusk);
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function textLabel(ctx, str, x, y, size) {
  ctx.font = `600 ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,244,214,0.92)';
  ctx.fillText(str, x, y);
}

function drawFisher(ctx, state, dusk) {
  const x = VIEW.fisherX;
  const feetY = VIEW.dockY;
  const coat = mix('#c8552e', '#6e2c34', dusk);
  const pants = mix('#33506b', '#1c2438', dusk);
  const skin = '#e8b08a';
  const lean = state.phase === 'fight' ? -0.1 - state.fight.tension * 0.14
    : state.phase === 'charging' ? 0.12 : 0.04;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.rotate(lean);
  // Legs and boots.
  ctx.strokeStyle = pants;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.lineTo(-13, -4);
  ctx.moveTo(0, -58);
  ctx.lineTo(17, -4);
  ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(-24, -8, 22, 8);
  ctx.fillRect(8, -8, 24, 8);
  // Coat body.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, -58);
  ctx.quadraticCurveTo(-20, -108, -8, -122);
  ctx.lineTo(14, -122);
  ctx.quadraticCurveTo(22, -92, 16, -56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix('#f2c14e', '#a87c2e', dusk);
  ctx.fillRect(-16, -72, 34, 6);
  // Head and hat.
  ctx.beginPath();
  ctx.arc(4, -136, 14, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.fillStyle = mix('#3e6b4f', '#1e3328', dusk);
  ctx.beginPath();
  ctx.ellipse(4, -146, 23, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-9, -162, 26, 17);
  // Arms reaching to the rod grip.
  ctx.strokeStyle = coat;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(8, -112);
  ctx.lineTo(38, -88);
  ctx.moveTo(4, -104);
  ctx.lineTo(28, -76);
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(38, -88, 6, 0, Math.PI * 2);
  ctx.arc(28, -76, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // The rod: bent by charge, by the fight, or resting.
  const gripX = x + 34;
  const gripY = feetY - 84;
  let tipX = VIEW.rodTipX;
  let tipY = VIEW.rodTipY;
  if (state.phase === 'charging') {
    tipX -= state.charge * 46;
    tipY -= state.charge * 30;
  } else if (state.phase === 'fight') {
    tipX -= state.fight.tension * 38;
    tipY += state.fight.tension * 52;
  } else if (state.phase === 'flying') {
    tipX += 26;
    tipY -= 14;
  }
  state.rodTipNow = { x: tipX, y: tipY };
  ctx.strokeStyle = mix('#5c4028', '#241a20', dusk);
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 12);
  ctx.quadraticCurveTo((gripX + tipX) / 2, (gripY + tipY) / 2 - 16, tipX, tipY);
  ctx.stroke();
  // Reel.
  ctx.beginPath();
  ctx.arc(gripX + 4, gripY + 8, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#c9a44c';
  ctx.fill();
  ctx.strokeStyle = '#6e5518';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function lineEndPoint(state) {
  if (state.phase === 'flying' && state.cast) return { x: state.cast.x, y: state.cast.y };
  if (state.phase === 'fight' && state.fight) {
    const f = state.fight.fish;
    return { x: f.x - f.size * 0.46, y: fishScreenY(state, f.depth01) };
  }
  if (state.lure) return lurePosition(state);
  return null;
}

function drawLineAndLure(ctx, state) {
  const tip = state.rodTipNow ?? { x: VIEW.rodTipX, y: VIEW.rodTipY };
  const end = lineEndPoint(state);
  if (!end) {
    // Idle: lure dangling from the tip, swaying.
    const sway = Math.sin(state.animTime * 1.8) * 7;
    ctx.strokeStyle = 'rgba(245,250,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x + sway, tip.y + 64);
    ctx.stroke();
    drawLure(ctx, state, tip.x + sway, tip.y + 70);
    return;
  }
  const tension = state.phase === 'fight' ? state.fight.tension : 0.18;
  const sag = (1 - tension) * 66;
  ctx.strokeStyle = state.phase === 'fight' && tensionZone(tension) === 'danger'
    ? 'rgba(255,120,90,0.95)' : 'rgba(245,250,255,0.92)';
  ctx.lineWidth = state.phase === 'fight' ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag * 0.4, end.x, end.y);
  ctx.stroke();

  if (state.lure && state.phase !== 'fight') {
    // Bobber riding the surface above the lure, dipping on nibbles and bites.
    const dip = state.phase === 'bite' ? 13 : Math.sin(state.animTime * 2.6) * 2.4;
    const bobY = VIEW.surfaceY - 4 + dip;
    ctx.strokeStyle = 'rgba(245,250,255,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(state.lure.x, bobY + 6);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(state.lure.x, bobY, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#e23b2e';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(state.lure.x, bobY, 10, Math.PI * 0.08, Math.PI * 0.92);
    ctx.fillStyle = '#fdf6e8';
    ctx.fill();
    ctx.fillStyle = '#e23b2e';
    ctx.fillRect(state.lure.x - 1.6, bobY - 20, 3.2, 12);
    drawLure(ctx, state, end.x, end.y);
  }
  if (state.phase === 'flying') drawLure(ctx, state, end.x, end.y);
}

function drawLure(ctx, state, x, y) {
  const glowLevel = state.gear.lure;
  if (glowLevel > 0) {
    const halo = ctx.createRadialGradient(x, y, 2, x, y, 26 + glowLevel * 14);
    halo.addColorStop(0, 'rgba(255,220,130,0.75)');
    halo.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, 26 + glowLevel * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(state.animTime * 3.2) * 0.4);
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 5, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = glowLevel > 0 ? '#ffd98a' : '#d8dee6';
  ctx.fill();
  ctx.strokeStyle = '#7a8794';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(7, 7, 5, 0.4, Math.PI * 1.5);
  ctx.strokeStyle = '#39424c';
  ctx.stroke();
  ctx.restore();
}

function drawRipplesAndParticles(ctx, state) {
  for (const r of state.ripples) {
    const radius = 8 + r.t * 62 * r.strength;
    ctx.beginPath();
    ctx.ellipse(r.x, VIEW.surfaceY + 3, radius, radius * 0.22, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(230,248,255,${Math.max(0, 0.75 - r.t * 0.5)})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCastPreview(ctx, state) {
  const spot = spotOf(state);
  const reach = spot.castRange[0] + (spot.castRange[1] - spot.castRange[0]) * state.charge
    + state.gear.rod * 34;
  const targetX = Math.min(VIEW.playWidth - 24, VIEW.rodTipX + reach * 0.72);
  // Dotted arc to the splash point.
  ctx.fillStyle = 'rgba(255,244,200,0.9)';
  for (let i = 1; i <= 14; i++) {
    const t = i / 15;
    const px = VIEW.rodTipX + (targetX - VIEW.rodTipX) * t;
    const py = VIEW.rodTipY + (VIEW.surfaceY - VIEW.rodTipY) * t - Math.sin(t * Math.PI) * (90 + state.charge * 90);
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(targetX, VIEW.surfaceY + 3, 20, 5, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Power bar.
  const bx = 330;
  const by = 128;
  roundRectPath(ctx, bx, by, 300, 26, 8);
  ctx.fillStyle = 'rgba(18,14,28,0.85)';
  ctx.fill();
  const grad = ctx.createLinearGradient(bx, 0, bx + 300, 0);
  grad.addColorStop(0, '#7fae4c');
  grad.addColorStop(0.65, '#f2c14e');
  grad.addColorStop(1, '#e23b2e');
  roundRectPath(ctx, bx + 3, by + 3, 294 * state.charge, 20, 6);
  ctx.fillStyle = grad;
  ctx.fill();
  textLabel(ctx, 'CAST POWER — release to throw', bx + 150, by - 16, 17);
}

function drawBiteSignal(ctx, state) {
  const x = state.lure.x;
  const y = VIEW.surfaceY - 56;
  const remain = 1 - state.bite.t / HOOK_WINDOW_SECONDS;
  // Shrinking hook-window ring.
  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + remain * Math.PI * 2);
  ctx.strokeStyle = remain > 0.4 ? '#f2c14e' : '#e23b2e';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.font = "700 46px Georgia, serif";
  ctx.fillStyle = '#fff3d0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', x, y + 2);
  ctx.font = "700 24px Georgia, serif";
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('STRIKE!', x, y - 58);
}

function drawTensionMeter(ctx, state) {
  const f = state.fight;
  const bx = 300;
  const by = 142;
  const bw = 420;
  roundRectPath(ctx, bx - 14, by - 40, bw + 28, 96, 14);
  ctx.fillStyle = 'rgba(18,14,28,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = "700 20px Georgia, serif";
  ctx.fillStyle = '#f7ecd4';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${f.fish.sp.name} — ${f.fish.kg.toFixed(1)} kg`, bx, by - 18);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f2c14e';
  ctx.fillText(`${Math.max(0, Math.round(f.distance / 9))} m to the dock`, bx + bw, by - 18);
  // Zones: green, amber, red.
  const zones = [[0, 0.55, '#5da653'], [0.55, 0.8, '#f2c14e'], [0.8, 1, '#e23b2e']];
  for (const [lo, hi, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(bx + bw * lo, by, bw * (hi - lo), 22);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = tensionZone(f.tension) === 'danger' ? '#ff6a4d' : '#fff3d0';
  ctx.fillRect(bx, by, bw * Math.min(1, f.tension), 22);
  ctx.strokeStyle = '#0e0b18';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, 22);
  ctx.font = "600 17px Georgia, serif";
  ctx.fillStyle = '#f7ecd4';
  ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION', bx, by + 38);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(fightHint(f.fish.sp, f.surge, f.tension), bx + bw, by + 38);
}

function drawLandedCard(ctx, state) {
  const landed = state.landed;
  const t = Math.min(1, landed.t / 0.7);
  // The fish arcs from the water onto the dock, then flops by the creel.
  const fx = landed.fromX + (196 - landed.fromX) * t;
  const fy = landed.fromY + (VIEW.dockY - 26 - landed.fromY) * t - Math.sin(t * Math.PI) * 130;
  drawFish(ctx, landed.species, fx, fy, landed.fish.size, -1,
    state.animTime * 16, 0.85);
  if (landed.t < 0.55) return;
  const cx = 478;
  const cy = 168;
  roundRectPath(ctx, cx - 252, cy - 74, 504, 158, 16);
  ctx.fillStyle = 'rgba(24,20,34,0.94)';
  ctx.fill();
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  drawFish(ctx, landed.species, cx - 150, cy + 6, 150, 1, state.animTime * 5, 0.35);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = "700 31px Georgia, serif";
  ctx.fillStyle = '#f7ecd4';
  ctx.fillText(landed.species.name, cx - 56, cy - 38);
  ctx.font = "600 21px Georgia, serif";
  ctx.fillStyle = '#c9b896';
  ctx.fillText(`${landed.kg.toFixed(2)} kg · ${landed.species.note}`, cx - 56, cy - 4);
  ctx.font = "700 27px Georgia, serif";
  ctx.fillStyle = '#f2c14e';
  ctx.fillText(`+${landed.coins} coins to the creel`, cx - 56, cy + 36);
  ctx.font = "600 16px Georgia, serif";
  ctx.fillStyle = '#c9b896';
  ctx.fillText('click / Space to keep fishing', cx - 56, cy + 64);
}
