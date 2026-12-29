# Hammer & House — Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/alpunnakoh/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/alpunnakoh/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete curling match in the browser: you skip **Ember** (red handles)
against Aurora's AI skip (yellow handles). Aim the broom, call the turn,
set the weight, then sweep your stone home.

## Play

Serve `game/` with any static server and open `index.html`, e.g.:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

- **Mouse** aims the broom, **Q / E** calls in-turn / out-turn (curl),
  **W** for no turn.
- **Hold** mouse or SPACE to set weight on the meter (Guard / Draw / Hit /
  Takeout zones), **release** to deliver.
- **Hold** again while the stone runs to **sweep**: sweeping straightens
  the line and adds distance, just like on real ice.
- **F** fast-forwards, **M** mutes, **R** restarts.

## The game

- Real curling structure: 4 or 8 ends, 8 stones per team per end, hammer
  (last stone) passes to the team that did not score, blank ends keep the
  hammer, tied matches go to an extra end, and the free guard zone is
  enforced for the first five stones.
- Physics: pebbled-ice friction, rotation curl that breaks late, elastic
  stone-on-stone collisions with roll, hog-line and back-line removals.
- The AI skip reads the house and simulates draws, guards, freezes,
  takeouts and peels with the same physics before choosing its shot.
  Three difficulties: Club, Pro, World Skip.
- Synthesized rink audio (stone rumble, granite clicks, sweeping, crowd)
  with no audio files; the whole game runs offline from `game/`.

## Layout

- `game/js/config.js` — sheet geometry, physics constants, teams
- `game/js/physics.js` — sliding, curl, sweeping, collisions, shot simulation
- `game/js/rules.js` — scoring, hammer, free guard zone, position value
- `game/js/ai-skip.js` — AI shot selection by simulation
- `game/js/match.js` — match state machine and camera
- `game/js/render-ice.js` / `render-stones.js` / `render-hud.js` — drawing
- `game/js/input.js`, `game/js/audio.js`, `game/js/scenes.js`, `game/js/main.js`

MIT licensed. Built for the make.fun best curling game bounty.
