# Tidebreak Clash — a two-player fighting game

[![Competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/izrael666/tidebreak-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/izrael666/tidebreak-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A complete two-player fighting game that runs offline in a desktop browser
from its own files — one keyboard, one screen, no mercy.

**Play it:** open `game/index.html` in desktop Chrome (or `node serve.ts`
and open http://localhost:8080). No network, no build step.

## The game

- **4 fighters, each with their own moves:** Kara the Ember Blade (fast
  swordswoman), Bram the Tide Hammer (slow, heavy), Sef the Storm Dancer
  (fastest kicks), Mira the Coral Mystic (ranged Coral Bolts).
- **3 stages:** Sunset Pier, Coral Dojo, Storm Cliff — each drawn live on
  canvas with its own sky, motion and mood.
- **Real fighting rules:** health bars, a 60-second round timer, best of 3
  rounds, punches (fast, short), kicks (slower, longer, launch), blocking
  (chip damage only), jumps, knockback, hitstun, and a meter that builds as
  you hit and get hit — spend it on your fighter's special: Ember Wave,
  Tide Slam, Gale Rush, Coral Bolt.
- **Two ways to play:** 2 players on one keyboard, or 1 player against the
  CPU. P pauses, M mutes, and every menu works with the mouse too.

## Controls

| | Move | Jump | Block | Punch | Kick | Special |
|---|---|---|---|---|---|---|
| **Player 1** | A / D | W | S | F | G | H |
| **Player 2** | ← / → | ↑ | ↓ | K | L | ; |

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game as static files (`index.html` + ES modules
  under `src/`), with synthesized WebAudio sound and no assets to fetch.
- `screenshots/` — 4 real renders of the game's own code (title, character
  select, mid-fight, K.O.), staged with `?shot=` and `shots.json`.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

## License

MIT — see [LICENSE](LICENSE).
