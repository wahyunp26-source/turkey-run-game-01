# Turkey Run: Gobble Dash

[![Rank](https://make.fun/badge/turkey-run-game-01/wahyunp26-source/turkey-run-game-01/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/wahyunp26-source/turkey-run-game-01/reward.svg)](https://make.fun/c/turkey-run-game-01)
[![Bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)

A Thanksgiving endless runner in real 3D for the make.fun bounty
[Make the best turkey escape game](https://make.fun/c/turkey-run-game-01).

Thanksgiving morning. One very determined turkey has other plans. Sprint
a 3-lane autumn farm at sunset — real-time 3D, shadows, falling leaves —
hurdle the hay bales and fences, leap the dinner table, sidestep the
cast-iron oven, duck the flying carving knives and dodge the rolling
pumpkins, stuffing your crop with corn on the way. The farmer is right
behind you the whole run, carving fork raised, and every stumble lets
him close in; every few seconds he LUNGES, and only a last-moment lane
switch saves you. Grab the power-ups: the Corn Magnet vacuums the
harvest to you, the Gravy Shield eats one hit, the Apple-Cider Boost
turns you into an invincible battering ram, and a Heart tops you up.
Chain pickups and near-misses into a combo multiplier up to ×8, clear
the run's two missions, and reach the Freedom Forest gate 1,200 metres
out. Run out of hearts — or let him grab you — and you are dinner.

## Play

Open `game/index.html` in a desktop browser — it plays offline from its
own files, no network, no build step (Three.js is vendored in `game/`).
Or serve the folder:

```
node --experimental-strip-types serve.ts   # then open http://localhost:8077/game/
```

- **← / → or A / D** — switch lane
- **↑ / W / Space** — jump (tap again mid-air for a flap-jump)
- **↓ / S** — duck under the carving knives (fast-fall while airborne)
- **P / Esc** — pause, **M** — mute
- Touch: swipe to steer / jump / duck, tap the on-screen buttons

## Inside

- `main.ts` — the entry program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` with `buildDossier`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the game itself, plain static files:
  - `vendor/three.min.js` — Three.js r128, vendored (no runtime network).
  - `src/config.js` — tuning: lanes, speeds, combo, farmer AI, scoring.
  - `src/audio.js` — a WebAudio synth bank: every sound is synthesized.
  - `src/input.js` — keyboard + touch swipes, one action surface.
  - `src/textures.js` — canvas-painted textures: track, plaid, badges…
  - `src/world.js` — the 3D scene: sunset sky, lit farm streaming past,
    fences, barn, silo, windmill, the Freedom Forest gate.
  - `src/actors.js` — the turkey and the farmer, built from primitives,
    animated: run cycle, wing flaps, squash-and-stretch, the lunge.
  - `src/obstacles.js` — pooled obstacles, pickups and glowing power-up
    badges, plus the pattern spawner (always one free lane).
  - `src/fx.js` — feather bursts, sparkles, dust, screen shake, popups,
    boost speed lines.
  - `src/game.js` — the state machine, physics, farmer chase + lunge AI,
    collisions, combo, missions, HUD and the frame loop.
  - `src/shots.js` — deterministic staged scenes behind `?shot=` links.
- `screenshots/` — real renders of the game in a browser.
- `shots.json` — the staged-scene links the screenshots were taken from.

## License

MIT — see `LICENSE`.
