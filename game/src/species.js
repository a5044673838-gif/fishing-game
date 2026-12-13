// The fish of Gullmere. Every species is drawn from its own body plan in
// render-fish.js — shape, fins, markings — and fishes differently: where it
// holds, how deep, when in the evening it feeds, and how it fights.
//
// fight styles:
//   steady — a constant heavy pull; reel in rhythm, rest on the surges
//   darter — short violent runs; give line fast or the tension spikes
//   sulker — sinks and shakes its head; slack is the danger, not tension
//   roller — rolls at the surface, alternating slack and spike

export const SPECIES = [
  {
    id: 'reedling',
    name: 'Reedling',
    body: 'slim',
    colors: { back: '#7fae4c', belly: '#e8f0c8', fin: '#c9d86a', mark: '#4c7a34' },
    weightKg: [0.1, 0.45],
    coinsPerKg: 26,
    rarity: 'common',
    spots: { shallows: 5, reeds: 4, channel: 0 },
    depth: [0.1, 0.4],
    feedsAt: [0, 0.55], // duskAmount window
    fight: 'darter',
    strength: 0.35,
    note: 'Bold little weed-darter',
  },
  {
    id: 'emberfin',
    name: 'Emberfin Trout',
    body: 'trout',
    colors: { back: '#8a4a2b', belly: '#f6d9a8', fin: '#e0642e', mark: '#c23b22' },
    weightKg: [0.4, 1.8],
    coinsPerKg: 44,
    rarity: 'common',
    spots: { shallows: 4, reeds: 3, channel: 1 },
    depth: [0.15, 0.5],
    feedsAt: [0, 0.7],
    fight: 'darter',
    strength: 0.55,
    note: 'Spots like banked coals',
  },
  {
    id: 'duskperch',
    name: 'Dusk Perch',
    body: 'perch',
    colors: { back: '#3e6b6f', belly: '#f2c14e', fin: '#d97b36', mark: '#24484c' },
    weightKg: [0.3, 1.4],
    coinsPerKg: 40,
    rarity: 'common',
    spots: { shallows: 3, reeds: 4, channel: 2 },
    depth: [0.3, 0.65],
    feedsAt: [0.15, 0.85],
    fight: 'steady',
    strength: 0.5,
    note: 'Stripes deepen as light fails',
  },
  {
    id: 'sculpin',
    name: 'Silver Sculpin',
    body: 'sculpin',
    colors: { back: '#8fa3b8', belly: '#eef3f8', fin: '#b9c9d9', mark: '#5d748c' },
    weightKg: [0.2, 0.9],
    coinsPerKg: 52,
    rarity: 'uncommon',
    spots: { shallows: 2, reeds: 1, channel: 3 },
    depth: [0.55, 0.95],
    feedsAt: [0.25, 1],
    fight: 'sulker',
    strength: 0.45,
    note: 'All head, all stubbornness',
  },
  {
    id: 'lanterncarp',
    name: 'Lantern Carp',
    body: 'carp',
    colors: { back: '#b5762a', belly: '#f9e2ae', fin: '#e8a33d', mark: '#8a5518' },
    weightKg: [1.2, 4.6],
    coinsPerKg: 38,
    rarity: 'uncommon',
    spots: { shallows: 1, reeds: 4, channel: 2 },
    depth: [0.4, 0.8],
    feedsAt: [0.3, 1],
    fight: 'steady',
    strength: 0.8,
    note: 'Scales catch the last light',
  },
  {
    id: 'pike',
    name: 'Gullmere Pike',
    body: 'pike',
    colors: { back: '#46603c', belly: '#dfe8c9', fin: '#7d9b57', mark: '#e8f2d0' },
    weightKg: [1.5, 6.5],
    coinsPerKg: 58,
    rarity: 'rare',
    spots: { shallows: 0, reeds: 4, channel: 3 },
    depth: [0.3, 0.7],
    feedsAt: [0.1, 0.8],
    fight: 'darter',
    strength: 1.0,
    note: 'A green torpedo with opinions',
  },
  {
    id: 'moonbelly',
    name: 'Moonbelly Catfish',
    body: 'catfish',
    colors: { back: '#3b3f5e', belly: '#cfd6f2', fin: '#5a608c', mark: '#23263f' },
    weightKg: [2.0, 8.0],
    coinsPerKg: 54,
    rarity: 'rare',
    spots: { shallows: 0, reeds: 1, channel: 5 },
    depth: [0.65, 1],
    feedsAt: [0.55, 1],
    fight: 'sulker',
    strength: 1.05,
    note: 'Whiskers taste the dark water',
  },
  {
    id: 'glasschar',
    name: 'Glass Char',
    body: 'trout',
    colors: { back: '#7fb6c9', belly: '#f4fbff', fin: '#a8d8e8', mark: '#ffffff' },
    weightKg: [0.5, 2.2],
    coinsPerKg: 96,
    rarity: 'rare',
    spots: { shallows: 0, reeds: 1, channel: 4 },
    depth: [0.5, 0.9],
    feedsAt: [0.45, 1],
    fight: 'roller',
    strength: 0.7,
    note: 'Nearly invisible until it rolls',
  },
  {
    id: 'regret',
    name: "Kingfisher's Regret",
    body: 'king',
    colors: { back: '#1f6f8b', belly: '#ffb347', fin: '#2ea3c4', mark: '#0d4257' },
    weightKg: [3.0, 9.5],
    coinsPerKg: 130,
    rarity: 'legendary',
    spots: { shallows: 0, reeds: 2, channel: 3 },
    depth: [0.35, 0.75],
    feedsAt: [0.7, 1],
    fight: 'roller',
    strength: 1.25,
    note: 'The one the kingfisher tells stories about',
    glow: true,
  },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

/**
 * How much a species wants a lure right now: spot, depth, light and bait.
 * Returns 0 when it will not look at all.
 */
export function appetite(species, spotId, lureDepth01, dusk, baitLevel) {
  const spotWeight = species.spots[spotId] ?? 0;
  if (spotWeight === 0) return 0;
  const [dLo, dHi] = species.depth;
  const depthFit = lureDepth01 >= dLo && lureDepth01 <= dHi
    ? 1
    : Math.max(0, 1 - Math.min(Math.abs(lureDepth01 - dLo), Math.abs(lureDepth01 - dHi)) * 3.2);
  const [fLo, fHi] = species.feedsAt;
  const lightFit = dusk >= fLo && dusk <= fHi ? 1 : 0.18;
  const rarityTaste = species.rarity === 'rare' || species.rarity === 'legendary'
    ? 0.55 + baitLevel * 0.45
    : 1;
  return spotWeight * depthFit * lightFit * rarityTaste;
}

/** Roll a caught fish's weight, skewed small with the odd heavyweight. */
export function rollWeight(species, rng) {
  const [lo, hi] = species.weightKg;
  const t = Math.pow(rng.next(), 1.6);
  return lo + (hi - lo) * t;
}

export function coinValue(species, weightKg) {
  return Math.max(2, Math.round(species.coinsPerKg * weightKg));
}

export const RARITY_LABEL = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  legendary: 'Legendary',
};
