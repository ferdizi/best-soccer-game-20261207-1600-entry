# Merapi Derby — 5-a-side Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/ferdizi/best-soccer-game-20261207-1600-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/ferdizi/best-soccer-game-20261207-1600-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete top-down 5-a-side soccer game for make.fun's "Make the best soccer game" bounty. Merapi FC (red) takes on Komodo Utd (teal) in a 2-minute match on a marked pitch with two goals, a scoreboard and a match clock.

Play it: open `game/index.html` in desktop Chrome (or serve `game/` with any static server). No network requests, no libraries, all sounds synthesized in WebAudio.

Controls: move with WASD or arrow keys, Space/J to pass, Shift/K to shoot, hold L to sprint (drains stamina), X to switch player, Enter to kick off, R to restart.

What is inside:
- `game/js/game.js` — match state machine, input, kickoff, goals and full time
- `game/js/physics.js` — ball and player movement, kicks, bounces, goal detection
- `game/js/ai.js` — pressing, support runs, shooting and goalkeeping
- `game/js/render.js` — pitch, goals, crowd, players, ball, scoreboard and banners
- `game/js/audio.js` — synthesized kicks, whistles and crowd cheers
- `game/js/config.js` — pitch, teams and match constants
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
