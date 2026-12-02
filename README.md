# Ember Wisp

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/eloyaa/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/eloyaa/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Pip the wisp drifts through the night catching sparks of light while the
glooms hunt in the dark. Sparks are 10 points, sun sparks by the walls are
50 — and every spark caught quickly after the last one raises the combo, up
to x5. A dash scatters a gloom that gets too close. Three lanterns, then the
night wins.

## How to play

- **Mouse** — steer the wisp (it follows your pointer)
- **WASD / arrows** — steer with keys
- **Space / click** — dash (brief burst, scatters glooms, short cooldown)
- **P** — pause, **M** — mute, **R** — restart

Each wave adds another gloom and makes them faster. A wave ends after 18
sparks gathered. Game over shows the final score — press R to play again.

## Play it

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) — no build step, no network, plain canvas 2D.
Sounds are synthesised in the browser; there are no audio files.

## Shots

- `1-play.jpg` — mid-game on wave 2, combo running, glooms closing in
- `2-title.jpg` — the title screen over a drifting field
- `3-risk.jpg` — chasing a sun spark by the wall with a gloom on the tail
- `4-over.jpg` — game over, final score on screen
