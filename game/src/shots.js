// Deterministic screenshot scenes (?shot=cover|bite|shop|dusk&seed=7).
// Each scene sets up a real game state — creel, clock, gear, fish, line —
// and then the ordinary render loop draws it. Nothing is composited; these
// are the game's own frames, held still so they can be photographed.

import { EVENING } from './config.js';
import { speciesById } from './species.js';
import { fishPixelLength, spawnSchool } from './world.js';

function stockCreel(state, entries) {
  state.creel = entries.map(([id, kg, coins]) => ({
    speciesId: id, name: speciesById(id).name, kg, coins,
  }));
  state.coins = 40 + entries.reduce((s, e) => s + e[2], 0);
}

function placeFish(state, id, kg, x, depth01, dir, mood = 'swim') {
  const sp = speciesById(id);
  const fish = {
    sp, kg, x, depth01, dir,
    speed: 22, phase: x * 0.01, mood, interest: 0,
    size: fishPixelLength(sp, kg),
  };
  state.fish.push(fish);
  return fish;
}

function baseScene(state, { minute, spotIndex, creel, gear }) {
  state.minute = minute;
  state.spotIndex = spotIndex;
  Object.assign(state.gear, gear);
  stockCreel(state, creel);
  state.fish = [];
  state.ripples = [];
  state.particles = [];
  state.frozen = true;
  state.animTime = 12.5;
  state.toast = { text: '', t: 0 };
}

const EVENING_CREEL = [
  ['reedling', 0.32, 8],
  ['emberfin', 1.12, 49],
  ['duskperch', 0.86, 34],
  ['lanterncarp', 2.74, 104],
  ['emberfin', 0.64, 28],
  ['sculpin', 0.51, 27],
  ['duskperch', 1.21, 48],
];

export function applyShot(state, shot) {
  switch (shot) {
    case 'cover': {
      // Mid-fight at golden hour: a big pike on a taut line, creel counted,
      // the log showing what the day is worth so far. Every element at once.
      baseScene(state, {
        minute: 18 * 60 + 52, spotIndex: 1, creel: EVENING_CREEL,
        gear: { rod: 1, line: 1, lure: 1, bait: 0 },
      });
      state.coins = 148;
      const pike = placeFish(state, 'pike', 4.6, 668, 0.46, -1, 'hooked');
      placeFish(state, 'reedling', 0.3, 452, 0.22, 1);
      placeFish(state, 'emberfin', 1.0, 836, 0.3, -1);
      placeFish(state, 'duskperch', 0.9, 560, 0.62, 1);
      placeFish(state, 'lanterncarp', 2.6, 884, 0.66, -1);
      state.lure = { x: 668, depth01: 0.46 };
      state.phase = 'fight';
      state.fight = {
        fish: pike, tension: 0.68, slackTime: 0, distance: 368,
        depth01: 0.46, time: 6.2, phase: 0.3, surge: 0.82,
      };
      state.ripples.push({ x: 668, t: 0.25, strength: 1.6 }, { x: 668, t: 0.7, strength: 1.1 });
      state.toast = { text: 'Gullmere Pike on! Hold to reel, release to give line', t: 99 };
      break;
    }
    case 'bite': {
      // The dip: bobber down, rings spreading, hook-window ring shrinking,
      // a trout at the lure and the spot tabs + clock in view.
      baseScene(state, {
        minute: 18 * 60 + 14, spotIndex: 0,
        creel: EVENING_CREEL.slice(0, 3),
        gear: { rod: 0, line: 0, lure: 0, bait: 1 },
      });
      const trout = placeFish(state, 'emberfin', 1.35, 614, 0.3, -1, 'approach');
      placeFish(state, 'reedling', 0.28, 430, 0.18, 1);
      placeFish(state, 'duskperch', 0.7, 820, 0.44, -1);
      placeFish(state, 'reedling', 0.4, 880, 0.26, -1);
      state.lure = { x: 648, depth01: 0.3 };
      state.phase = 'bite';
      state.bite = { fish: trout, t: 0.3 };
      state.ripples.push(
        { x: 648, t: 0.12, strength: 1.9 },
        { x: 648, t: 0.5, strength: 1.4 },
        { x: 648, t: 0.95, strength: 0.9 },
      );
      state.toast = { text: 'BITE! Strike now!', t: 99 };
      break;
    }
    case 'shop': {
      // Golden hour, shop open over the lake, a landed carp card behind it
      // and the log + day's worth still readable on the right.
      baseScene(state, {
        minute: 19 * 60 + 6, spotIndex: 1,
        creel: EVENING_CREEL.slice(0, 5),
        gear: { rod: 1, line: 2, lure: 1, bait: 1 },
      });
      state.coins = 236;
      placeFish(state, 'lanterncarp', 3.1, 700, 0.55, -1);
      placeFish(state, 'reedling', 0.3, 480, 0.2, 1);
      placeFish(state, 'pike', 3.8, 866, 0.42, -1);
      state.phase = 'ready';
      state.shopOpen = true;
      break;
    }
    case 'dusk': {
      // Deep dusk: lantern lit, the legendary glowing fish coming to the
      // dock, a full log and a fat day's worth.
      baseScene(state, {
        minute: 20 * 60 + 38, spotIndex: 2,
        creel: [...EVENING_CREEL, ['glasschar', 1.44, 138], ['moonbelly', 4.9, 265]],
        gear: { rod: 2, line: 2, lure: 3, bait: 2 },
      });
      state.coins = 512;
      const king = placeFish(state, 'regret', 6.8, 486, 0.3, -1, 'hooked');
      placeFish(state, 'moonbelly', 5.2, 800, 0.8, -1);
      placeFish(state, 'glasschar', 1.2, 700, 0.58, 1);
      placeFish(state, 'sculpin', 0.6, 880, 0.86, -1);
      state.lure = { x: 486, depth01: 0.3 };
      state.phase = 'fight';
      state.fight = {
        fish: king, tension: 0.58, slackTime: 0, distance: 186,
        depth01: 0.3, time: 9.4, phase: 0.65, surge: 0.55,
      };
      state.ripples.push({ x: 486, t: 0.3, strength: 1.7 });
      state.toast = { text: "Kingfisher's Regret — the legend itself, nearly in!", t: 99 };
      break;
    }
    default:
      spawnSchool(state);
      state.minute = EVENING.startMinute;
  }
}
