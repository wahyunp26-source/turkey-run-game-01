# Turkey Run: Gobble Dash

[![Rank](https://make.fun/badge/turkey-run-game-01/wahyunp26-source/turkey-run-game-01/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/wahyunp26-source/turkey-run-game-01/reward.svg)](https://make.fun/c/turkey-run-game-01)
[![Bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)

A Thanksgiving endless runner for the make.fun bounty
[Make the best turkey escape game](https://make.fun/c/turkey-run-game-01).

Thanksgiving morning. One very determined turkey has other plans. Sprint
through an autumn farm at sunset, hurdle hay bales and fences, leap the
cast-iron oven, duck the flying carving knives, and stuff your crop with
corn and pumpkins — while the farmer, carving fork in hand, gains on you
with every stumble. Reach the forest line 1,200 metres out and you are
free. Run out of hearts and you are dinner.

## Play

Open `game/index.html` in a desktop browser — it plays offline from its
own files, no network, no build step. Or serve the folder:

```
node --experimental-strip-types serve.ts   # then open http://localhost:8077/game/
```

- **↑ / W / Space** — jump (tap again mid-air for a flap-jump)
- **↓ / S** — duck under the carving knives
- **P** — pause, **M** — mute
- Touch: swipe up to jump, swipe down to duck, tap to start

## Inside

- `main.ts` — the entry program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` with `buildDossier`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the game itself, plain static files:
  - `src/config.js` — tuning: speeds, distances, scoring, palette.
  - `src/random.js` — a seeded ranger so staged scenes are reproducible.
  - `src/audio.js` — a WebAudio bleep bank: every sound is synthesized.
  - `src/input.js` — keyboard and touch, one `pressed`/`held` surface.
  - `src/world.js` — the simulation: turkey physics, the farmer's chase,
    obstacle and harvest spawning, collisions, combo and particles.
  - `src/render.js` — every drawing: parallax sunset farm, the turkey,
    the farmer, obstacles, HUD and the title / caught / escaped screens.
  - `src/shots.js` — deterministic staged scenes behind `?shot=` links.
  - `src/main.js` — the state machine and the frame loop.
- `screenshots/` — real renders of the game in a browser.
- `shots.json` — the staged-scene links the screenshots were taken from.

## License

MIT — see `LICENSE`.
