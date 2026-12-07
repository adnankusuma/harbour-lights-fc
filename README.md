# harbour-lights-fc

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/adnankusuma/harbour-lights-fc/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/adnankusuma/harbour-lights-fc/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Harbour Lights FC is a complete 5-a-side arcade soccer game played under floodlights: Harbour Lights in teal against Foundry Rovers in rust red, over a two-minute match with a scoreboard, clock, goal celebrations and a full-time card. You steer the gold-ringed Harbour player with auto-switching, shape moves with charged passes and through-passes, sprint on a stamina budget, tackle to win the ball back, and charge shots that rise off the turf and can clang off the post while the goalkeeper dives. Teammates make runs into space and opponents press and mark, so shaping a move beats ball-chasing. All art and sound are generated in code on a 2D canvas with WebAudio: striped mown grass, full pitch markings, nets, a bouncing crowd that throws confetti on goals, and generated kick, post, crowd and whistle sounds. Source is split by job: pitch and crowd painting, the player model and kits, team AI, ball physics, goalkeeper dives, input, HUD, the match state machine, audio, and deterministic screenshot states.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 — move with WASD, hold Space to charge a pass,
# K for a through-pass, hold L to charge a shot, Shift to sprint, Space to tackle
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=5jsx88za&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
