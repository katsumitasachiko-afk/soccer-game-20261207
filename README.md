# ROOFLIGHT RALLY

[![make.fun · Make the best soccer game](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/katsumitasachiko-afk/soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/katsumitasachiko-afk/soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Pass it. Mean it. Bring the roof down.**

A complete, original six-a-side soccer game on a city recreation hall's roof.
You play in amber for **Kiln Rovers**, against the mint shirts of **Mint Circuit**.
The floodlights are on. The whole city is watching. You have two minutes.

![Kiln Rovers and Mint Circuit play the Roof Cup final](screenshots/1-kickoff.jpg)

Run with Node.js 22.18 or newer:

```sh
node serve.ts
```

Open **http://127.0.0.1:8080** in desktop Chrome. The game opens straight into
the match. Any static server rooted at `game/` can serve it. After the initial
local files load, the complete game works offline.

| Control | Action |
| --- | --- |
| WASD / arrow keys | Move your selected outfield player; selection follows possession and the nearest player |
| X | Pass to a teammate in space |
| Click the pitch | Pass toward that point |
| Click an off-ball teammate / Tab | Select that player |
| Space | Tap to shoot; hold then release for a more powerful, rising shot |
| Shift | Sprint; stamina recovers when you ease off |
| P / Escape | Pause or resume; the match clock stops |
| M / sound button | Mute or unmute synthesized sound |
| R / restart button | Restart from the pause or full-time screen |

Two 60-second halves map to a 0–90:00 match clock. Goals and half-time pause
the clock; teams switch ends for the second half. Each goal counts, shows the
scorer and leads to a kickoff for the conceding side. The final whistle ends
play and displays the result, scorer timeline, shots, completed passes and saves.

Rooftop rules keep play flowing: the boards rebound the ball, with no offside,
fouls or throw-ins. Your players support passes and recover to defend; the
opposition presses, passes and shoots. Goalkeepers track shots, dive, parry
and distribute the ball. Close down the ball carrier to tackle automatically.
Use passing lanes and sprint in bursts to keep energy for the next run.

Every player, skyline, roof terrace, net and blade-mark is Canvas-drawn from
original code. Whistles, kick thumps and the crowd's goal swell use WebAudio
synthesis. There are no external assets, fonts, libraries or network services.

`game/src/` is divided into match transitions, players, ball physics, team AI,
pitch drawing, figures, HUD, input, audio, replay staging and the main loop.
`shots.json` lists four deterministic screenshot states. Each replays the real
match engine and freezes it for a genuine 1280 × 720 browser capture.

To produce the static hand-in:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The entrypoint resolves inputs beside itself, copies `game/` and `screenshots/`
with normalized modes, and writes the canonical `dossier.json` through the
unchanged `vendor/makefun-game.ts`. It uses Node's standard library and no
clock, randomness or network. The default destination is `/output`.

Design and verification evidence are documented in [RESEARCH.md](RESEARCH.md).
MIT licensed. Built for make.fun's “Make the best soccer game” bounty.
