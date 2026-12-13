// Gullmere Dusk — shared layout, timing and balance constants.
// One evening on a mountain lake: the light, the spots and the shop all read
// their numbers from here so tuning lives in a single place.

export const VIEW = {
  width: 1280,
  height: 720,
  playWidth: 956, // the lake; the creel log + shop panel takes the rest
  panelX: 956,
  surfaceY: 302, // where sky ends and the underwater cross-section begins
  dockY: 288,
  dockEndX: 252,
  fisherX: 196,
  rodTipX: 334,
  rodTipY: 164,
};

export const EVENING = {
  startMinute: 17 * 60 + 40, // 17:40, late gold
  endMinute: 21 * 60, // 21:00, full dark — the day is weighed
  minutesPerCast: 9, // every cast spends a slice of the light
  minutesPerFight: 4,
};

// Three places to stand. Depth is the lure band the spot fishes well in;
// snag is the chance a long wait in the weeds costs the lure.
export const SPOTS = [
  {
    id: 'shallows',
    name: 'Dock Shallows',
    key: '1',
    blurb: 'Warm stones, small bold fish',
    depthBand: [0.08, 0.42],
    snag: 0.0,
    bottomY: 612,
    castRange: [330, 700],
  },
  {
    id: 'reeds',
    name: 'Reed Beds',
    key: '2',
    blurb: 'Ambush water — watch the weeds',
    depthBand: [0.25, 0.68],
    snag: 0.06,
    bottomY: 668,
    castRange: [380, 820],
  },
  {
    id: 'channel',
    name: 'Deep Channel',
    key: '3',
    blurb: 'Cold, dark, and the big ones sulk here',
    depthBand: [0.55, 1.0],
    snag: 0.02,
    bottomY: 706,
    castRange: [430, 920],
  },
];

// Shop gear. Each line changes how the cast, the fight or the evening plays,
// not just a number: reach, forgiveness, dusk bites, rare-fish taste.
export const GEAR = [
  {
    id: 'rod',
    name: 'Longer Rod',
    blurb: 'Casts farther into every spot',
    prices: [60, 140, 260],
    maxLevel: 3,
  },
  {
    id: 'line',
    name: 'Stronger Line',
    blurb: 'Forgives a heavier hand on the reel',
    prices: [50, 120, 230],
    maxLevel: 3,
  },
  {
    id: 'lure',
    name: 'Lantern Lure',
    blurb: 'Glows — dusk fish find it faster',
    prices: [70, 160, 300],
    maxLevel: 3,
  },
  {
    id: 'bait',
    name: 'Honeyed Bait',
    blurb: 'Rare species come to look',
    prices: [80, 180, 340],
    maxLevel: 3,
  },
];

export const FIGHT = {
  reelSpeed: 118, // px/s the fish is drawn in while reeling in the green
  surgePush: 150, // px/s a surging fish takes back
  snapAt: 1.0, // tension 0..1; past this the line parts
  slackLoseAt: 1.6, // seconds of dead slack before the hook shakes free
  landX: 300, // fish closer than this to the dock is landed
};

export const HOOK_WINDOW_SECONDS = 0.85; // the shrinking ring after a bite

export function formatClock(minuteOfDay) {
  const h = Math.floor(minuteOfDay / 60);
  const m = Math.floor(minuteOfDay % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 0 at first cast, 1 at full dark — drives sky, water and bite windows. */
export function duskAmount(minuteOfDay) {
  const t = (minuteOfDay - EVENING.startMinute) / (EVENING.endMinute - EVENING.startMinute);
  return Math.min(1, Math.max(0, t));
}
