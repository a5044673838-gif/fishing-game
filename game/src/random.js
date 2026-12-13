// Seeded randomness. A seed in the address bar (?seed=7) makes an evening
// repeatable — the screenshot scenes lean on that — while a plain visit
// seeds from the clock so no two evenings fish the same.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    /** Weighted pick over [value, weight] pairs. */
    weighted(pairs) {
      let total = 0;
      for (const [, w] of pairs) total += w;
      let roll = next() * total;
      for (const [value, w] of pairs) {
        roll -= w;
        if (roll <= 0) return value;
      }
      return pairs[pairs.length - 1][0];
    },
  };
}

export function seedFromLocation() {
  const params = new URLSearchParams(location.search);
  const raw = params.get('seed');
  if (raw !== null && raw !== '') {
    const n = Number(raw);
    if (Number.isFinite(n)) return Math.floor(n);
  }
  return Math.floor(Date.now() / 1000) % 100000;
}

export function shotFromLocation() {
  return new URLSearchParams(location.search).get('shot');
}
