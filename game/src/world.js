// The evening itself: state, the cast-wait-bite-fight loop, the clock that
// spends the light, and the creel that counts what the day was worth.
// Rendering reads this state; input calls the action functions; nothing here
// touches the canvas.

import { EVENING, FIGHT, GEAR, HOOK_WINDOW_SECONDS, SPOTS, VIEW, duskAmount } from './config.js';
import { SPECIES, appetite, coinValue, rollWeight } from './species.js';
import { stepFight } from './fight.js';
import { sfx } from './audio.js';

export const spotOf = (state) => SPOTS[state.spotIndex];
export const duskOf = (state) => duskAmount(state.minute);
export const dayWorth = (state) => state.creel.reduce((sum, c) => sum + c.coins, 0);
export const creelWeight = (state) => state.creel.reduce((sum, c) => sum + c.kg, 0);

export function newGame(rng) {
  const state = {
    rng,
    animTime: 0,
    minute: EVENING.startMinute,
    spotIndex: 1, // start in the Reed Beds — the interesting water
    phase: 'ready',
    charge: 0,
    chargeDir: 1,
    cast: null, // {x, y, vx, vy} while the lure flies
    lure: null, // {x, depth01} once it is fishing
    bite: null, // {fish, t} during the hook window
    fight: null,
    landed: null, // {species, kg, coins, t, fromX, fromY}
    fish: [],
    ripples: [],
    particles: [],
    creel: [],
    coins: 40, // starting purse; catches add, the shop spends
    gear: { rod: 0, line: 0, lure: 0, bait: 0 },
    casts: 0,
    hooked: 0,
    lost: 0,
    toast: { text: 'Hold to charge a cast — release to throw', t: 6 },
    shopOpen: false,
    helpOpen: false,
    paused: false,
    frozen: false, // screenshot scenes hold still
    waitTime: 0,
    candidateTimer: 0,
    nibbleTimer: 0,
    reelClickTimer: 0,
    summary: false,
  };
  spawnSchool(state);
  return state;
}

/** A fresh school for the current spot and light, weighted by appetite. */
export function spawnSchool(state, count = 8) {
  const spot = spotOf(state);
  const dusk = duskOf(state);
  state.fish = [];
  for (let i = 0; i < count; i++) {
    const pairs = SPECIES
      .map((sp) => [sp, appetite(sp, spot.id, (sp.depth[0] + sp.depth[1]) / 2, dusk, state.gear.bait) + 0.15])
      .filter(([, w]) => w > 0.16);
    const sp = state.rng.weighted(pairs.length ? pairs : SPECIES.map((s) => [s, 1]));
    state.fish.push(makeFish(state, sp));
  }
}

function makeFish(state, sp, atX) {
  const kg = rollWeight(sp, state.rng);
  const depth01 = state.rng.range(sp.depth[0], sp.depth[1]);
  return {
    sp,
    kg,
    x: atX ?? state.rng.range(360, 920),
    depth01,
    dir: state.rng.chance(0.5) ? 1 : -1,
    speed: state.rng.range(14, 34) * (sp.body === 'pike' || sp.body === 'king' ? 1.5 : 1),
    phase: state.rng.range(0, Math.PI * 2),
    mood: 'swim', // swim | approach | spook | hooked | landed
    interest: 0,
    size: fishPixelLength(sp, kg),
  };
}

/** Drawn length grows with the cube root of weight, like a real fish. */
export function fishPixelLength(sp, kg) {
  const base = { slim: 46, trout: 62, perch: 58, sculpin: 52, carp: 78, pike: 96, catfish: 92, king: 104 }[sp.body] ?? 64;
  return base * (0.72 + Math.cbrt(kg) * 0.42);
}

export function lurePosition(state) {
  if (!state.lure) return null;
  const spot = spotOf(state);
  const y = VIEW.surfaceY + 26 + state.lure.depth01 * (spot.bottomY - VIEW.surfaceY - 70);
  return { x: state.lure.x, y };
}

function toast(state, text, seconds = 3.2) {
  state.toast = { text, t: seconds };
}

function addRipple(state, x, strength = 1) {
  state.ripples.push({ x, t: 0, strength });
}

function splashParticles(state, x, y, n, color = '#dff4ff') {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y,
      vx: state.rng.range(-90, 90),
      vy: state.rng.range(-190, -40),
      t: 0,
      life: state.rng.range(0.35, 0.8),
      color,
      size: state.rng.range(1.6, 3.6),
    });
  }
}

// ---------------------------------------------------------------- actions

export function chooseSpot(state, index) {
  if (state.phase !== 'ready' && state.phase !== 'landed') {
    toast(state, 'Reel in before moving spots');
    return;
  }
  if (index === state.spotIndex) return;
  state.spotIndex = index;
  state.phase = 'ready';
  state.landed = null;
  spawnSchool(state);
  toast(state, `${spotOf(state).name} — ${spotOf(state).blurb}`);
}

/** The one button: cast charge, hook set, reel — meaning depends on phase. */
export function pressAction(state) {
  if (state.shopOpen || state.helpOpen || state.paused || state.summary) return;
  switch (state.phase) {
    case 'ready':
      state.phase = 'charging';
      state.charge = 0;
      state.chargeDir = 1;
      break;
    case 'bite':
      hookFish(state);
      break;
    case 'landed':
      dismissLanded(state);
      break;
    default:
      break;
  }
}

export function releaseAction(state) {
  if (state.phase === 'charging') throwCast(state);
}

function throwCast(state) {
  const spot = spotOf(state);
  const reach = spot.castRange[0] + (spot.castRange[1] - spot.castRange[0]) * state.charge
    + state.gear.rod * 34;
  const targetX = Math.min(VIEW.playWidth - 24, VIEW.rodTipX + reach * 0.72);
  state.cast = {
    x: VIEW.rodTipX, y: VIEW.rodTipY,
    vx: (targetX - VIEW.rodTipX) / 0.85,
    vy: -330 - state.charge * 120,
    targetX,
  };
  state.phase = 'flying';
  state.casts += 1;
  state.minute = Math.min(EVENING.endMinute, state.minute + EVENING.minutesPerCast);
  sfx.castWhoosh();
}

function landLure(state) {
  const spot = spotOf(state);
  state.lure = {
    x: state.cast.targetX,
    depth01: (spot.depthBand[0] + spot.depthBand[1]) / 2,
  };
  state.cast = null;
  state.phase = 'waiting';
  state.waitTime = 0;
  state.candidateTimer = 0.4;
  addRipple(state, state.lure.x, 1.4);
  splashParticles(state, state.lure.x, VIEW.surfaceY, 10);
  sfx.plip();
  toast(state, 'W/S works the lure depth — hold to reel in slowly', 3.6);
}

function hookFish(state) {
  const fish = state.bite.fish;
  fish.mood = 'hooked';
  state.hooked += 1;
  state.fight = {
    fish,
    tension: 0.34,
    slackTime: 0,
    distance: Math.max(60, state.lure.x - FIGHT.landX),
    depth01: fish.depth01,
    time: 0,
    phase: state.rng.next(),
    surge: 0,
  };
  state.bite = null;
  state.phase = 'fight';
  splashParticles(state, fish.x, VIEW.surfaceY + 30, 16);
  sfx.hookSet();
  toast(state, `${fish.sp.name} on! Hold to reel, release to give line`, 3.4);
}

function endFight(state, outcome) {
  const { fish } = state.fight;
  state.fight = null;
  state.lure = null;
  state.minute = Math.min(EVENING.endMinute, state.minute + EVENING.minutesPerFight);
  if (outcome === 'landed') {
    const coins = coinValue(fish.sp, fish.kg);
    fish.mood = 'landed';
    state.landed = { species: fish.sp, kg: fish.kg, coins, t: 0, fromX: fish.x, fromY: VIEW.surfaceY + 40, fish };
    state.creel.push({ speciesId: fish.sp.id, name: fish.sp.name, kg: fish.kg, coins });
    state.coins += coins;
    state.phase = 'landed';
    splashParticles(state, FIGHT.landX, VIEW.surfaceY, 26);
    sfx.splash(true);
    sfx.coin();
    toast(state, `Landed! ${fish.sp.name}, ${fish.kg.toFixed(2)} kg — ${coins} coins`, 4.5);
  } else {
    state.lost += 1;
    fish.mood = 'spook';
    state.phase = 'ready';
    if (outcome === 'snapped') {
      sfx.lineSnap();
      toast(state, 'The line snapped! Ease off when it surges', 4);
    } else {
      sfx.splash(false);
      toast(state, 'It shook the hook in the slack', 4);
    }
  }
  // The school reshuffles; a replacement drifts in.
  state.fish = state.fish.filter((f) => f !== fish);
  state.fish.push(makeFish(state, pickSpeciesForSpot(state), 930));
  checkDayEnd(state);
}

function pickSpeciesForSpot(state) {
  const spot = spotOf(state);
  const pairs = SPECIES
    .map((sp) => [sp, appetite(sp, spot.id, (sp.depth[0] + sp.depth[1]) / 2, duskOf(state), state.gear.bait)])
    .filter(([, w]) => w > 0);
  return pairs.length ? state.rng.weighted(pairs) : state.rng.pick(SPECIES);
}

function dismissLanded(state) {
  state.landed = null;
  state.phase = 'ready';
  checkDayEnd(state);
  if (!state.summary) toast(state, 'Tab opens the shop — or cast again', 3);
}

function checkDayEnd(state) {
  if (state.minute >= EVENING.endMinute && state.phase !== 'fight') {
    state.summary = true;
    state.phase = 'ready';
    state.lure = null;
    sfx.dayEnd();
  }
}

export function retrieveLure(state) {
  state.lure = null;
  state.bite = null;
  for (const f of state.fish) if (f.mood === 'approach') f.mood = 'swim';
  state.phase = 'ready';
  toast(state, 'Reeled in. The light is still good — cast again', 2.6);
  checkDayEnd(state);
}

export function buyGear(state, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const level = state.gear[gearId];
  if (level >= gear.maxLevel) {
    sfx.denied();
    toast(state, `${gear.name} is already the best the shop sells`);
    return false;
  }
  const price = gear.prices[level];
  if (state.coins < price) {
    sfx.denied();
    toast(state, `Need ${price} coins for ${gear.name} — the creel pays for it`);
    return false;
  }
  state.coins -= price;
  state.gear[gearId] += 1;
  sfx.buy();
  toast(state, `${gear.name} level ${state.gear[gearId]} — ${gear.blurb}`, 4);
  return true;
}

export function restartEvening(state) {
  const fresh = newGame(state.rng);
  Object.assign(state, fresh);
  toast(state, 'A new evening on Gullmere. Hold to charge a cast', 4);
}

// ---------------------------------------------------------------- update

/**
 * Advance the world. `input` = {held, raiseLure, lowerLure} for this tick.
 */
export function updateWorld(state, dt, input) {
  if (state.paused || state.frozen) return;
  state.animTime += dt;
  if (state.toast.t > 0) state.toast.t -= dt;
  for (const r of state.ripples) r.t += dt;
  state.ripples = state.ripples.filter((r) => r.t < 1.6);
  for (const p of state.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life);

  updateFishSwimming(state, dt);

  switch (state.phase) {
    case 'charging': {
      state.charge += state.chargeDir * dt * 0.85;
      if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
      if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
      break;
    }
    case 'flying': {
      const c = state.cast;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 780 * dt;
      if (c.y >= VIEW.surfaceY) landLure(state);
      break;
    }
    case 'waiting':
      updateWaiting(state, dt, input);
      break;
    case 'bite': {
      state.bite.t += dt;
      const fish = state.bite.fish;
      const pos = lurePosition(state);
      fish.x += (pos.x - fish.x) * dt * 6;
      if (state.bite.t >= HOOK_WINDOW_SECONDS) {
        fish.mood = 'spook';
        state.bite = null;
        state.phase = 'waiting';
        state.waitTime = 0;
        toast(state, 'Too slow — it felt the hook and bolted', 3);
        sfx.splash(false);
      }
      break;
    }
    case 'fight': {
      const outcome = stepFight(
        state.fight, state.fight.fish.sp, state.fight.fish.kg,
        input.held, state.gear.line, dt,
      );
      const f = state.fight;
      if (f) {
        f.fish.x = FIGHT.landX + f.distance;
        f.fish.depth01 = f.depth01;
        f.fish.dir = -1;
        if (input.held) {
          state.reelClickTimer -= dt;
          if (state.reelClickTimer <= 0) {
            sfx.reelClick();
            state.reelClickTimer = 0.09;
          }
          if (f.tension > 0.8 && state.rng.chance(dt * 3)) sfx.strainCreak();
        }
        if (f.depth01 < 0.16 && f.surge > 0.7 && state.rng.chance(dt * 6)) {
          splashParticles(state, f.fish.x, VIEW.surfaceY + 6, 6);
          addRipple(state, f.fish.x, 1.2);
        }
      }
      if (outcome !== 'fighting') endFight(state, outcome);
      break;
    }
    case 'landed':
      if (state.landed) state.landed.t += dt;
      break;
    default:
      break;
  }
}

function updateFishSwimming(state, dt) {
  const spot = spotOf(state);
  for (const fish of state.fish) {
    if (fish.mood === 'hooked' || fish.mood === 'landed') continue;
    const fleeing = fish.mood === 'spook';
    const speed = fish.speed * (fleeing ? 5.2 : 1);
    if (fish.mood === 'approach' && state.lure) {
      const pos = lurePosition(state);
      const dx = pos.x - fish.x;
      const dy = state.lure.depth01 - fish.depth01;
      fish.dir = dx >= 0 ? 1 : -1;
      fish.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * 2.6 * dt);
      fish.depth01 += dy * dt * 1.8;
      if (Math.abs(dx) < fish.size * 0.55 && Math.abs(dy) < 0.09) {
        fish.interest += dt;
        state.nibbleTimer -= dt;
        if (state.nibbleTimer <= 0) {
          state.nibbleTimer = state.rng.range(0.35, 0.8);
          addRipple(state, state.lure.x, 0.55);
          sfx.nibble();
          toast(state, 'Nibble… wait for the dip', 1.4);
        }
        const patience = 1.25;
        if (fish.interest > patience && state.phase === 'waiting') {
          state.phase = 'bite';
          state.bite = { fish, t: 0 };
          addRipple(state, state.lure.x, 1.8);
          splashParticles(state, state.lure.x, VIEW.surfaceY, 8);
          sfx.biteDing();
          toast(state, 'BITE! Strike now!', HOOK_WINDOW_SECONDS);
        }
      }
    } else {
      fish.x += fish.dir * speed * dt;
      fish.depth01 += Math.sin(state.animTime * 0.7 + fish.phase) * dt * 0.012;
      const [dLo, dHi] = fish.sp.depth;
      fish.depth01 = Math.min(dHi + 0.06, Math.max(Math.max(0.05, dLo - 0.06), fish.depth01));
      if (fish.x < 320) { fish.x = 320; fish.dir = 1; }
      if (fish.x > VIEW.playWidth - 40) { fish.x = VIEW.playWidth - 40; fish.dir = -1; }
      if (fleeing && state.rng.chance(dt * 0.7)) fish.mood = 'swim';
    }
    // Keep every fish inside the water column of this spot.
    fish.depth01 = Math.min(0.98, Math.max(0.04, fish.depth01));
    void spot;
  }
}

function updateWaiting(state, dt, input) {
  state.waitTime += dt;
  const spot = spotOf(state);
  // Work the lure up and down the column.
  if (input.raiseLure) state.lure.depth01 = Math.max(0.03, state.lure.depth01 - dt * 0.42);
  if (input.lowerLure) state.lure.depth01 = Math.min(0.98, state.lure.depth01 + dt * 0.42);
  // Holding reels in slowly — a moving lure tempts followers, then it's back.
  if (input.held) {
    state.lure.x -= 105 * dt;
    if (state.lure.x <= FIGHT.landX + 6) {
      retrieveLure(state);
      return;
    }
  }
  // Weeds: a long still wait in the reeds can cost the lure.
  if (spot.snag > 0 && state.waitTime > 7 && state.rng.chance(spot.snag * dt * 0.35)) {
    toast(state, 'Snagged in the reeds! The lure stays behind', 3.6);
    sfx.splash(false);
    retrieveLure(state);
    return;
  }
  // Who is interested? Reconsider a few times a second; the lantern lure
  // shortens the wait as the light goes.
  state.candidateTimer -= dt;
  const alreadyComing = state.fish.some((f) => f.mood === 'approach');
  if (state.candidateTimer <= 0 && !alreadyComing) {
    const dusk = duskOf(state);
    state.candidateTimer = Math.max(0.35, 1.15 - state.gear.lure * 0.22 - dusk * state.gear.lure * 0.15);
    const pairs = state.fish
      .filter((f) => f.mood === 'swim')
      .map((f) => [f, appetite(f.sp, spot.id, state.lure.depth01, dusk, state.gear.bait)
        * (0.6 + state.gear.lure * 0.3 * dusk)])
      .filter(([, w]) => w > 0.25);
    if (pairs.length && state.rng.chance(0.82)) {
      const chosen = state.rng.weighted(pairs);
      chosen.mood = 'approach';
      chosen.interest = 0;
    } else if (state.waitTime > 6 && state.rng.chance(0.3)) {
      toast(state, 'Nothing looking. Try another depth — or another spot', 2.8);
      state.waitTime = 3;
    }
  }
}
