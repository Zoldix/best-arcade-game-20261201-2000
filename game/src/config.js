// STARFALL SALVAGE — every tuning number, colour and content table in one place.
// The playfield is a fixed 960x640 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 960, height: 640, groundY: 620, hudTop: 76 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  width: 64,
  height: 26,
  speed: 380,
  /** Speed grows 25% per Thruster level; read by world.playerSpeed(). */
  speedPerLevel: 0.25,
  /** The skiff may not fly above the HUD strip. */
  minY: 92,
  maxY: 596,
  invulnerable: 1.6,
};

export const LIVES = 3;
export const MAX_LIVES = 5;

/** Dive-risk scoring: where the shard is caught decides the multiplier. */
export const DIVE = {
  deepY: 480,
  midY: 300,
  deepMult: 2,
  midMult: 1.5,
  topMult: 1,
};

/** Combo adds 5% per catch, capped at +100% (combo 20). Read by world.comboMult(). */
export const COMBO = { perCatch: 0.05, cap: 20 };

/** How many falling things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 72;

/** The 13 pickups: 6 shards, 2 hazards, 5 powers. Counted by the depth audit. */
export const PICKUPS = [
  { id: 'ember', kind: 'shard', name: 'Ember Shard', value: 10, salvage: 2, color: '#ff9a3c', radius: 11 },
  { id: 'gold', kind: 'shard', name: 'Gold Shard', value: 25, salvage: 5, color: '#ffd94a', radius: 11 },
  { id: 'void', kind: 'shard', name: 'Void Shard', value: 40, salvage: 8, color: '#b46bff', radius: 12 },
  { id: 'frost', kind: 'shard', name: 'Frost Shard', value: 15, salvage: 3, color: '#7fd4ff', radius: 11 },
  { id: 'solar', kind: 'shard', name: 'Solar Shard', value: 30, salvage: 6, color: '#ff5a3c', radius: 11 },
  { id: 'star', kind: 'shard', name: 'Star Shard', value: 50, salvage: 10, color: '#fff3a0', radius: 13 },
  { id: 'debris', kind: 'hazard', name: 'Debris', value: 0, salvage: 0, color: '#9aa3ad', radius: 14 },
  { id: 'mine', kind: 'hazard', name: 'Mine', value: 0, salvage: 0, color: '#ff4d4d', radius: 13 },
  { id: 'magnet', kind: 'power', name: 'Magnet', value: 0, salvage: 0, color: '#4dff88', radius: 12 },
  { id: 'shield', kind: 'power', name: 'Shield', value: 0, salvage: 0, color: '#4db8ff', radius: 12 },
  { id: 'slow', kind: 'power', name: 'Slow-Time', value: 0, salvage: 0, color: '#c98bff', radius: 12 },
  { id: 'bomb', kind: 'power', name: 'Bomb', value: 0, salvage: 0, color: '#ffcf3d', radius: 12 },
  { id: 'life', kind: 'power', name: 'Extra Life', value: 0, salvage: 0, color: '#ff6b9d', radius: 12 },
];

/** The 6 shop upgrades. Effects are read live by world step functions, never hard-coded twice. */
export const UPGRADES = [
  { id: 'magnet', name: 'Magnet Array', base: 25, max: 3, desc: 'Pull radius +50 per level while Magnet is active' },
  { id: 'shield', name: 'Aegis Shield', base: 30, max: 3, desc: 'Blocks 1 hit per wave; +1 block per level' },
  { id: 'thruster', name: 'Thruster', base: 20, max: 3, desc: 'Skiff speed +25% per level' },
  { id: 'chrono', name: 'Chrono Brake', base: 35, max: 3, desc: 'Fall speed -12% per level' },
  { id: 'hull', name: 'Spare Hull', base: 40, max: 3, desc: '+1 life now (max 5 lives)' },
  { id: 'combo', name: 'Combo Lock', base: 25, max: 3, desc: 'First hit each wave keeps your combo; +1 guard per level' },
];

/** The 10 waves: one readable falling pattern each. Quota = shards to catch to clear. */
export const WAVES = [
  { name: 'First Fall', pattern: 'rain', quota: 8, interval: 0.72, fallMul: 1.0, hazard: 0.2, crew: 0, briefing: 'First fall. Catch the ember, mind the rocks.' },
  { name: 'Crosswind', pattern: 'drift', quota: 10, interval: 0.68, fallMul: 1.09, hazard: 0.22, crew: 2, briefing: 'Wind shear pushes them sideways. Lead your catches.' },
  { name: 'Spiral', pattern: 'spiral', quota: 12, interval: 0.64, fallMul: 1.18, hazard: 0.24, crew: 2, briefing: 'Spiral fall — they curl in from both sides.' },
  { name: 'Zig-Zag', pattern: 'zigzag', quota: 14, interval: 0.6, fallMul: 1.27, hazard: 0.26, crew: 1, briefing: 'Zig-zag pattern. Do not chase — intercept.' },
  { name: 'Shower', pattern: 'shower', quota: 16, interval: 0.58, fallMul: 1.36, hazard: 0.28, crew: 0, briefing: 'Shower burst! Many at once — grab what you can.' },
  { name: 'Twins', pattern: 'twin', quota: 18, interval: 0.56, fallMul: 1.45, hazard: 0.3, crew: 3, briefing: 'Twins falling in pairs. Two for one if you are quick.' },
  { name: 'Bloom', pattern: 'bloom', quota: 20, interval: 0.54, fallMul: 1.54, hazard: 0.32, crew: 2, briefing: 'Bloom burst from dead ahead. Spread wide.' },
  { name: 'Gold Seam', pattern: 'gold', quota: 22, interval: 0.5, fallMul: 1.63, hazard: 0.1, crew: 3, briefing: 'Gold seam! Rich fall — dive deep, it is worth it.' },
  { name: 'Debris Storm', pattern: 'debris', quota: 24, interval: 0.48, fallMul: 1.72, hazard: 0.46, crew: 1, briefing: 'Debris storm. Shards are scarce — fly careful.' },
  { name: 'Finale', pattern: 'finale', quota: 26, interval: 0.44, fallMul: 1.85, hazard: 0.34, crew: 0, briefing: 'Finale. Everything at once. Bring it home, pilot.' },
];

/** The 4 named crew. Counted by the depth audit. */
export const CREW = [
  { name: 'Capt. Ilya Voss', role: 'Captain', color: '#ffd94a', quote: 'Salvage pays the fuel. Bring it home.' },
  { name: 'Eng. Mara Kade', role: 'Engineer', color: '#7fd4ff', quote: "Hull's holding. Mostly." },
  { name: 'Nav. Joren Pike', role: 'Navigator', color: '#4dff88', quote: 'Debris field ahead — dive low, catch fast.' },
  { name: 'Qm. Sable Renn', role: 'Quartermaster', color: '#ff9a9d', quote: 'Salvage in, upgrades out. Spend it well.' },
];

/** The 12 feats, each judged from real outcomes in world.checkFeats(). Counted by the audit. */
export const FEATS = [
  { id: 'first-light', name: 'First Light', desc: 'Catch your first shard' },
  { id: 'deep-diver', name: 'Deep Diver', desc: 'Catch 25 shards in the Dive zone' },
  { id: 'gold-rush', name: 'Gold Rush', desc: 'Catch 10 Gold Shards' },
  { id: 'hot-streak', name: 'Hot Streak', desc: 'Reach a 10x combo' },
  { id: 'untouchable', name: 'Untouchable', desc: 'Clear a wave without taking a hit' },
  { id: 'salvage-baron', name: 'Salvage Baron', desc: 'Earn 500 salvage in one run' },
  { id: 'void-walker', name: 'Void Walker', desc: 'Catch 5 Void Shards' },
  { id: 'star-collector', name: 'Star Collector', desc: 'Catch 3 Star Shards' },
  { id: 'full-hold', name: 'Full Hold', desc: 'Reach 5 lives' },
  { id: 'survivor', name: 'Survivor', desc: 'Reach wave 6' },
  { id: 'finale-hero', name: 'Finale Hero', desc: 'Clear wave 10' },
  { id: 'shopaholic', name: 'Shopaholic', desc: 'Buy 6 upgrades in one run' },
];

/** Shard spawn weights (per wave pattern the gold wave re-weights toward gold). */
export const SHARD_WEIGHTS = { ember: 40, frost: 20, solar: 15, gold: 12, void: 8, star: 5 };
export const GOLD_WAVE_WEIGHTS = { ember: 20, frost: 10, solar: 10, gold: 55, void: 0, star: 5 };

export const FALL = { base: 120, perWave: 12, powerChance: 0.06 };

export const PALETTE = {
  backdrop: '#070a18',
  skyTop: '#0b1030',
  skyBottom: '#1a0f38',
  ground: '#241a3a',
  text: '#f2f4ff',
  muted: '#9aa3c7',
  panel: '#141a33',
  panelEdge: '#2c3766',
  gold: '#ffd94a',
  danger: '#ff4d4d',
  dive: '#4dff88',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-salvage.best';
