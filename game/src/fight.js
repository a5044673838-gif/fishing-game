// The fight: reading a fish instead of mashing. Holding reels the fish in
// and loads the line; releasing gives line and bleeds tension off. Each
// species surges in its own rhythm, so the right answer changes second to
// second — reel through a sulk, give line to a dart, never hold through a
// roll. Over-tension snaps the line; dead slack shakes the hook free.

import { FIGHT } from './config.js';

/** Surge rhythm per fight style: returns 0..1 pull strength at time t. */
export function surgeAt(style, t, phase) {
  const s = Math.sin;
  switch (style) {
    case 'darter': {
      // Quiet, quiet, then a violent run.
      const cycle = (t * 0.55 + phase) % 1;
      return cycle > 0.72 ? Math.min(1, (cycle - 0.72) * 6) : 0.18 + 0.12 * s(t * 3 + phase * 9);
    }
    case 'sulker': {
      // Deep, steady weight with head-shakes that spike briefly.
      const shake = Math.max(0, s(t * 5.2 + phase * 7)) ** 6;
      return 0.45 + 0.4 * shake;
    }
    case 'roller': {
      // Rolls alternate slack and spike — the dangerous one to hold through.
      return 0.5 + 0.5 * s(t * 2.4 + phase * 6.28);
    }
    case 'steady':
    default:
      return 0.42 + 0.3 * s(t * 1.5 + phase * 6.28);
  }
}

/**
 * Advance one fight tick. Mutates `fight` ({tension, slackTime, distance,
 * fishY, surge}) and returns an outcome: 'fighting' | 'landed' | 'snapped'
 * | 'shaken'. `reeling` is whether the player is holding right now.
 */
export function stepFight(fight, species, weightKg, reeling, lineLevel, dt) {
  fight.time += dt;
  const surge = surgeAt(species.fight, fight.time, fight.phase);
  fight.surge = surge;
  const heft = species.strength * (0.7 + Math.min(1.4, weightKg / 3));
  const forgiveness = 1 + lineLevel * 0.22; // stronger line, slower tension climb

  if (reeling) {
    // Hauling against a surge loads the line fast; hauling in a lull is free.
    fight.tension += dt * (0.34 + surge * 1.15 * heft) / forgiveness;
    const gain = FIGHT.reelSpeed * (1 - surge * 0.72) * (fight.tension > 0.82 ? 0.45 : 1);
    fight.distance -= gain * dt;
    fight.slackTime = 0;
  } else {
    fight.tension -= dt * 0.85;
    // A surging fish takes line back; a quiet one holds its ground.
    fight.distance += FIGHT.surgePush * surge * heft * dt * 0.62;
    if (fight.tension < 0.12) fight.slackTime += dt;
    else fight.slackTime = Math.max(0, fight.slackTime - dt * 2);
  }

  // The fish works toward its own depth while it fights.
  const homeDepth = (species.depth[0] + species.depth[1]) / 2;
  fight.depth01 += (homeDepth - fight.depth01) * dt * 0.5;
  if (species.fight === 'roller') {
    fight.depth01 = Math.max(0.04, fight.depth01 - Math.max(0, surge - 0.75) * dt * 0.9);
  }

  fight.tension = Math.max(0, fight.tension);
  fight.distance = Math.min(940, fight.distance);

  if (fight.tension >= FIGHT.snapAt) return 'snapped';
  if (fight.slackTime >= FIGHT.slackLoseAt) return 'shaken';
  if (fight.distance <= 0) return 'landed';
  return 'fighting';
}

/** Tension zone for the meter and the line's colour: safe, warning, danger. */
export function tensionZone(tension) {
  if (tension < 0.55) return 'safe';
  if (tension < 0.8) return 'warning';
  return 'danger';
}

/** A short read on the fish right now, shown as a hint during the fight. */
export function fightHint(species, surge, tension) {
  if (tension > 0.8) return 'Line singing — give it line!';
  if (surge > 0.78) {
    return species.fight === 'sulker' ? 'Head-shake! Hold steady…' : 'It runs — let it run!';
  }
  if (surge < 0.3) return 'It tires — reel now';
  return species.fight === 'roller' ? 'Watch the roll…' : 'Steady pressure…';
}
