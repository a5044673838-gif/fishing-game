# fishing-game
[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/a5044673838-gif/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/a5044673838-gif/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

**Gullmere Dusk** — one evening of fishing from a wooden dock on a mountain
lake, from late gold at 17:40 to full dark at 21:00, when the creel is
weighed and the day gets its worth in coins.

The view is split at the surface: sky, mountains, dock and fisher above;
the underwater cross-section below, so the line, the lure and every fish
stay visible. A panel on the right keeps the creel log — each catch with
its weight and value, and the running total of what the day is worth.

## Run it

```
node serve.ts
```

Then open the printed address (http://localhost:8080) in a desktop browser.
The game is plain static files under `game/` with no build step and no
network requests; any static file server pointed at `game/` works too.

To hand the entry in, `node main.ts` copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` beside them.

## How it plays

- **Three spots** — Dock Shallows, Reed Beds, Deep Channel — with different
  species, depths and snag risk. Keys `1`/`2`/`3` or click the tabs.
- **The light is the clock.** Every cast spends nine minutes of evening;
  species feed in different windows as dusk deepens, and the lantern lure
  matters more the darker it gets.
- **Cast** by holding mouse or Space to charge (dotted arc preview),
  releasing to throw. Work the lure up and down with `W`/`S` or the wheel;
  hold to reel in slowly.
- **The bite** dips the bobber and starts a shrinking ring — strike inside
  it. Too early is a nibble, too late is a bolted fish.
- **The fight is read, not mashed.** Hold to reel, release to give line.
  Darters run, sulkers shake their heads deep, rollers alternate slack and
  spike. Red tension snaps the line; dead slack shakes the hook free.
- **Nine species**, each drawn from its own body plan — Reedling, Emberfin
  Trout, Dusk Perch, Silver Sculpin, Lantern Carp, Gullmere Pike,
  Moonbelly Catfish, Glass Char, and the glowing Kingfisher's Regret.
- **The tackle shop** (`Tab`) sells a longer rod, stronger line, a glowing
  lantern lure and honeyed bait; each level changes how the cast, the
  fight or the dusk fishing actually plays.
- `P` pause, `R` a new evening, `M` mute, `H` help. All sound is
  synthesised with WebAudio — no audio files.

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/config.js` — layout, evening clock, spots, gear, fight tuning
- `game/src/species.js` — the nine fish: bodies, appetites, fight styles
- `game/src/world.js` — state and the cast–wait–bite–fight loop
- `game/src/fight.js` — surge rhythms, tension, slack, the read on a fish
- `game/src/render.js` — sky, water, dock, fisher, line, meters
- `game/src/render-fish.js` — each species drawn from its body plan
- `game/src/hud.js` — top bar, creel log panel, shop, help, day summary
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sound effects
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover` etc.)
- `main.ts` — the hand-in program; `serve.ts` — a local static server
- `screenshots/` — four real renders of the game in a browser

## License

MIT — see `LICENSE`.
