# STARFALL SALVAGE

An original arcade game for make.fun's "Make the best arcade game" bounty
(`best-arcade-game-20261201-2000`, $100, free entry).

Pilot a salvage skiff and catch falling star shards. Dodge debris and star
mines. One rule, learned in ten seconds: the deeper you catch, the more it
pays — the Dive zone at the bottom of the screen doubles every shard, but
one hit there costs a life.

- **10 waves**, each with its own readable falling pattern (rain, drift,
  spiral, zigzag, shower, twin streams, void bloom, gold rush, debris
  field, finale), briefed by 4 named crew members.
- **13 pickups**: 6 shard types, 2 hazards, 5 power-ups.
- **6 upgrades** in the Quartermaster shop between waves (Magnet, Aegis
  Shield, Thruster, Chrono Brake, Spare Hull, Combo Lock), bought with
  salvage.
- **12 named feats** on the Crew Board, awarded from real play outcomes.
- Score on top, lives in the corner, wave number, game over with final
  score. Instant restart with R. Keyboard + mouse, plays offline.

## Play

`node serve.ts`, then open http://localhost:8080. Arrow keys / A D or the
mouse steers the skiff; Enter starts; 1-6 buys in the shop; C opens the
crew board; R restarts instantly.

## Screenshots

Rendered by the game's own code in desktop Chrome from
`?shot=play|shop|crew|end` (see `shots.json`): 1-play (cover), 2-shop,
3-crew, 4-end.

## License

MIT — see LICENSE.
