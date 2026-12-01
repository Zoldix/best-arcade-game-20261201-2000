// STARFALL SALVAGE — config: every number the game runs on.
// One rule, learned in ten seconds: catch the falling star shards, dodge the
// debris. The deeper you catch, the more it pays: the Dive zone at the bottom
// of the screen doubles every shard. One hit in the Dive zone costs a life.
export const FIELD = { width: 960, height: 640 };
export const SKIFF = { width: 84, height: 26, speed: 460, y: 588 };
export const DIVE_TOP = 480; // catches below this line pay x2
export const MID_TOP = 300; // catches between MID_TOP and DIVE_TOP pay x1.5
export const START_LIVES = 3;
export const STEP = 1 / 60;

// PICKUPS: 13 distinct falling kinds. value is the base score of one catch.
export const PICKUPS = {
  ember:  { label: 'Ember Shard',  color: '#ff9a3d', value: 10,  radius: 11, kind: 'shard' },
  gold:   { label: 'Gold Shard',   color: '#ffd94a', value: 25,  radius: 11, kind: 'shard' },
  void:   { label: 'Void Shard',   color: '#b678ff', value: 40,  radius: 10, kind: 'shard' },
  frost:  { label: 'Frost Shard',  color: '#7fe3ff', value: 15,  radius: 11, kind: 'shard' },
  solar:  { label: 'Solar Shard',  color: '#ff5d5d', value: 30,  radius: 10, kind: 'shard' },
  debris: { label: 'Debris',       color: '#8a8f98', value: 0,   radius: 13, kind: 'hazard' },
  mine:   { label: 'Star Mine',    color: '#ff3d6e', value: 0,   radius: 12, kind: 'hazard' },
  magnet: { label: 'Magnet Coil',  color: '#4aff9d', value: 0,   radius: 12, kind: 'power' },
  shield: { label: 'Aegis Shield', color: '#4aa8ff', value: 0,   radius: 12, kind: 'power' },
  slow:   { label: 'Slow-Time',    color: '#e8ff4a', value: 0,   radius: 12, kind: 'power' },
  bomb:   { label: 'Nova Bomb',    color: '#ff8a3d', value: 0,   radius: 12, kind: 'power' },
  life:   { label: 'Spare Hull',   color: '#ff6fb5', value: 0,   radius: 12, kind: 'power' },
  star:   { label: 'Combo Star',   color: '#ffffff', value: 50,  radius: 10, kind: 'shard' },
};
export const PICKUP_KEYS = Object.keys(PICKUPS);
export const SHARD_KEYS = PICKUP_KEYS.filter((k) => PICKUPS[k].kind === 'shard');

// WAVES: 10 waves, each with its own readable pattern, speed and quota.
export const WAVES = [
  { name: 'Gentle Rain',    pattern: 'rain',    speed: 110, spawn: 0.85, quota: 12, briefing: 'Easy pickings. Learn the drift, pilot.' },
  { name: 'Crosswind Drift', pattern: 'drift',  speed: 125, spawn: 0.80, quota: 14, briefing: 'Wind shears sideways now. Ride it, do not fight it.' },
  { name: 'Spiral Fall',    pattern: 'spiral',  speed: 140, spawn: 0.75, quota: 16, briefing: 'Shards fall in spirals. Watch the curve, not the rock.' },
  { name: 'Zigzag Storm',   pattern: 'zigzag',  speed: 155, spawn: 0.70, quota: 18, briefing: 'They zig, you zag. Keep your eyes on the next turn.' },
  { name: 'Meteor Shower',  pattern: 'shower',  speed: 175, spawn: 0.60, quota: 20, briefing: 'Heavy rain, heavy pay. The Dive zone is calling.' },
  { name: 'Twin Streams',   pattern: 'twin',    speed: 190, spawn: 0.58, quota: 22, briefing: 'Two rivers of light. Pick a stream and commit.' },
  { name: 'Void Bloom',     pattern: 'bloom',   speed: 205, spawn: 0.55, quota: 24, briefing: 'Void shards bloom in clusters. Worth the risk.' },
  { name: 'Gold Rush',      pattern: 'gold',    speed: 220, spawn: 0.52, quota: 26, briefing: 'Gold everywhere, mines among them. Greed kills.' },
  { name: 'Debris Field',   pattern: 'debris',  speed: 240, spawn: 0.50, quota: 28, briefing: 'A junkyard fell from orbit. Thread the needle.' },
  { name: 'Starfall Finale', pattern: 'finale', speed: 260, spawn: 0.46, quota: 30, briefing: 'Everything at once. Bring them all home, Captain.' },
];

// UPGRADES: 6 shop choices between waves, bought with salvage (1 salvage per
// 10 score banked at wave clear, plus shard salvage). Effects are real: the
// step function reads them every frame.
export const UPGRADES = [
  { id: 'magnet',  name: 'Magnet Coil',  cost: 30,  desc: 'Pulls nearby shards toward the skiff', max: 3 },
  { id: 'shield',  name: 'Aegis Shield', cost: 40,  desc: 'Blocks one hit per wave', max: 2 },
  { id: 'thruster', name: 'Thruster Mk-II', cost: 35, desc: 'Skiff speed +25% per level', max: 3 },
  { id: 'slow',    name: 'Chrono Brake', cost: 45,  desc: 'Falling speed -12% per level', max: 2 },
  { id: 'life',    name: 'Spare Hull',   cost: 60,  desc: '+1 life, up to 5', max: 2 },
  { id: 'combo',   name: 'Combo Lock',   cost: 50,  desc: 'Combo survives one miss per wave', max: 2 },
];

// FEATS: 12 named achievements, awarded from real play outcomes.
export const FEATS = [
  { id: 'first-catch', name: 'First Catch',    desc: 'Catch your first shard' },
  { id: 'deep-diver',  name: 'Deep Diver',     desc: 'Catch 25 shards in the Dive zone' },
  { id: 'gold-rush',   name: 'Gold Rush',      desc: 'Catch 10 gold in one run' },
  { id: 'combo-10',    name: 'Combo x10',      desc: 'Reach a 10-catch combo' },
  { id: 'flawless',    name: 'Flawless Wave',  desc: 'Clear a wave with no hits' },
  { id: 'shield-saver', name: 'Shield Saver',  desc: 'Block a hit with Aegis' },
  { id: 'magnet-master', name: 'Magnet Master', desc: 'Catch 5 shards by magnet' },
  { id: 'slow-hands',  name: 'Slow Hands',     desc: 'Catch 8 shards in Slow-Time' },
  { id: 'bomb-squad',  name: 'Bomb Squad',     desc: 'Clear 6 hazards, one bomb' },
  { id: 'survivor',    name: 'Survivor',       desc: 'Reach wave 6 in one run' },
  { id: 'hoarder',     name: 'Star Hoarder',   desc: 'Bank 500 salvage, one run' },
  { id: 'legend',      name: 'Legend of the Fall', desc: 'Clear all 10 waves' },
];

// CREW: 4 named crew members who brief each wave.
export const CREW = [
  { name: 'Capt. Ilya Voss', role: 'Pilot — you',        quote: 'Skiff is yours, Captain. Bring the stars home.' },
  { name: 'Eng. Mara Kade',  role: 'Engineer',          quote: 'Hull holds. Thrusters sing. Go get them.' },
  { name: 'Nav. Joren Pike', role: 'Navigator',         quote: 'I charted the fall. Trust the pattern.' },
  { name: 'Qm. Sable Renn',  role: 'Quartermaster',     quote: 'Salvage spends well in my shop. Spend it.' },
];

export function multiplierForCatchY(y) {
  if (y >= DIVE_TOP) return 2;
  if (y >= MID_TOP) return 1.5;
  return 1;
}
