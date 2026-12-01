# STARFALL SALVAGE

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Zoldix/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Zoldix/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for make.fun's **best-arcade-game-20261201-2000** bounty.
Pilot a salvage skiff through the starfall belt: catch falling star shards,
dodge debris and mines. One rule, learned in ten seconds — **dive low to catch
for double points**.

- **10 waves**, each with its own readable falling pattern (rain, drift, spiral,
  zig-zag, shower, twins, bloom, gold seam, debris storm, finale)
- **13 pickups**: 6 shard types, 2 hazards, 5 power-ups
- **6 upgrades** in the between-wave salvage shop, all with real effects
- **12 feats** and a **4-person crew** with wave briefings
- Dive-risk scoring: catch at y≥480 for ×2, y≥300 for ×1.5, plus a combo multiplier

## Play

Serve `game/` statically (`node serve.ts`, then http://localhost:8080) and play
in desktop Chrome. Keyboard (arrows/WASD, Enter, P, C, R, 1–6 in the shop) or
mouse. No network requests; all art is drawn in code and all sound is
synthesised with Web Audio.

## Hand in

`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes the dossier to
`out/`. Screenshots are deterministic scenes (`?shot=menu|play|shop|crew|end`
with `&seed=N`) rendered by the game's own code.

License: MIT.
