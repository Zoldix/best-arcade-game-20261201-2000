// World: the whole game state and one fixed step of it. Screens: title, play,
// shop, crew, over. The step is pure simulation (no drawing, no audio calls
// except through the events it returns) so the shot stager can run it forward.
import { FIELD, SKIFF, START_LIVES, WAVES, PICKUPS, SHARD_KEYS, UPGRADES, FEATS, CREW, multiplierForCatchY, DIVE_TOP } from './config.js';
import { makeRng } from './random.js';
import { playCatch, playGold, playHit, playBuy, playWaveClear, playGameOver } from './audio.js';

export const EVENT_OVER = 1;
export const EVENT_WAVE_CLEAR = 2;
export const EVENT_HIT = 4;

export function createWorld(seed) {
  const world = {
    rng: makeRng(seed || 20261202),
    screen: 'title',
    score: 0,
    best: 0,
    lives: START_LIVES,
    wave: 1,
    waveCaught: 0,
    waveTime: 0,
    spawnTimer: 0,
    combo: 0,
    bestCombo: 0,
    salvage: 0,
    salvageRun: 0,
    skiffX: FIELD.width / 2 - SKIFF.width / 2,
    items: [],
    particles: [],
    popups: [],
    upgrades: { magnet: 0, shield: 0, thruster: 0, slow: 0, life: 0, combo: 0 },
    shieldReady: false,
    comboGuard: false,
    slowTimer: 0,
    magnetTimer: 0,
    feats: new Set(),
    stats: { caught: 0, diveCatches: 0, goldCaught: 0, hazardsCleared: 0, magnetCatches: 0, slowCatches: 0, flawlessWave: true },
    waveBrief: 0,
    deathReason: '',
    shopSelected: 0,
  };
  return world;
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  for (const k of Object.keys(fresh)) world[k] = fresh[k];
  world.rng = makeRng(seed || 20261202);
}

function awardFeat(world, id) {
  if (!world.feats.has(id)) {
    world.feats.add(id);
    world.popups.push({ text: `FEAT: ${FEATS.find((f) => f.id === id).name}`, t: 0 });
  }
}

function waveSpeed(world) {
  const w = WAVES[world.wave - 1];
  let s = w.speed * (1 - 0.12 * world.upgrades.slow);
  if (world.slowTimer > 0) s *= 0.45;
  return s;
}

function pickShardKey(world) {
  const r = world.rng();
  const wave = WAVES[world.wave - 1];
  if (wave.pattern === 'gold' && r < 0.35) return 'gold';
  if (wave.pattern === 'bloom' && r < 0.25) return 'void';
  if (r < 0.55) return 'ember';
  if (r < 0.68) return 'frost';
  if (r < 0.78) return 'gold';
  if (r < 0.86) return 'solar';
  if (r < 0.94) return 'void';
  return 'star';
}

function spawnItem(world, x, kindKey, vyScale) {
  const def = PICKUPS[kindKey];
  world.items.push({
    kind: kindKey, x, y: -20,
    vy: waveSpeed(world) * (0.85 + world.rng() * 0.4) * (vyScale || 1),
    vx: 0, r: def.radius, spin: world.rng() * Math.PI * 2,
  });
}

// One spawn tick: the wave's pattern decides what falls and where.
function spawnWaveItems(world) {
  const w = WAVES[world.wave - 1];
  const r = world.rng();
  const cx = FIELD.width / 2;
  switch (w.pattern) {
    case 'rain':
      spawnItem(world, 40 + r * (FIELD.width - 80), pickShardKey(world));
      break;
    case 'drift':
      { const it = { kind: pickShardKey(world) }; spawnItem(world, 40 + r * (FIELD.width - 80), it.kind); const last = world.items[world.items.length - 1]; last.vx = (r < 0.5 ? -1 : 1) * 55; break; }
    case 'spiral':
      spawnItem(world, cx + Math.sin(world.waveTime * 2.2) * 300, pickShardKey(world));
      spawnItem(world, cx - Math.sin(world.waveTime * 2.2) * 300, 'ember');
      break;
    case 'zigzag':
      spawnItem(world, cx + (world.waveTime % 2 < 1 ? -260 : 260) * (0.4 + r * 0.6), pickShardKey(world));
      break;
    case 'shower':
      for (let i = 0; i < 3; i += 1) spawnItem(world, 40 + world.rng() * (FIELD.width - 80), pickShardKey(world), 1.15);
      break;
    case 'twin':
      spawnItem(world, cx - 220 + r * 90, pickShardKey(world));
      spawnItem(world, cx + 130 + r * 90, pickShardKey(world));
      break;
    case 'bloom':
      { const bx = 120 + r * (FIELD.width - 240); for (let i = 0; i < 4; i += 1) spawnItem(world, bx + (i - 1.5) * 46, i === 2 ? 'void' : pickShardKey(world), 0.9); break; }
    case 'gold':
      spawnItem(world, 40 + r * (FIELD.width - 80), r < 0.5 ? 'gold' : 'gold');
      if (r < 0.4) spawnItem(world, 40 + world.rng() * (FIELD.width - 80), 'mine');
      break;
    case 'debris':
      spawnItem(world, 40 + r * (FIELD.width - 80), pickShardKey(world));
      spawnItem(world, 40 + world.rng() * (FIELD.width - 80), r < 0.6 ? 'debris' : 'mine');
      break;
    case 'finale':
      for (let i = 0; i < 3; i += 1) spawnItem(world, 40 + world.rng() * (FIELD.width - 80), pickShardKey(world), 1.1);
      if (r < 0.5) spawnItem(world, 40 + world.rng() * (FIELD.width - 80), 'debris');
      break;
    default:
      spawnItem(world, 40 + r * (FIELD.width - 80), pickShardKey(world));
  }
  // Hazards and powers ride along on every wave, rarer early.
  const hazardChance = 0.10 + world.wave * 0.012;
  if (r < hazardChance) spawnItem(world, 40 + world.rng() * (FIELD.width - 80), world.rng() < 0.6 ? 'debris' : 'mine');
  if (r > 0.965) {
    const powers = ['magnet', 'shield', 'slow', 'bomb', 'life', 'star'];
    spawnItem(world, 40 + world.rng() * (FIELD.width - 80), powers[Math.floor(world.rng() * powers.length)]);
  }
}

function burst(world, x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    world.particles.push({ x, y, vx: (world.rng() - 0.5) * 260, vy: -40 - world.rng() * 160, t: 0, life: 0.5 + world.rng() * 0.3, color });
  }
}

function loseLife(world, reason) {
  if (world.shieldReady) {
    world.shieldReady = false;
    world.popups.push({ text: 'AEGIS BLOCKED IT', t: 0 });
    awardFeat(world, 'shield-saver');
    return;
  }
  world.lives -= 1;
  world.combo = 0;
  world.deathReason = reason;
  world.stats.flawlessWave = false;
  playHit();
  burst(world, world.skiffX + SKIFF.width / 2, SKIFF.y, '#ff3d6e', 18);
  if (world.lives <= 0) {
    world.screen = 'over';
    world.best = Math.max(world.best, world.score);
    playGameOver();
  }
}

function catchItem(world, item) {
  const def = PICKUPS[item.kind];
  const cy = world.skiffX + SKIFF.width / 2;
  if (def.kind === 'hazard') {
    loseLife(world, item.kind === 'mine' ? 'Star mine detonated on the hull' : 'Debris smashed the skiff');
    return EVENT_HIT;
  }
  if (def.kind === 'power') {
    if (item.kind === 'magnet') world.magnetTimer = 6;
    if (item.kind === 'shield') world.shieldReady = true;
    if (item.kind === 'slow') world.slowTimer = 5;
    if (item.kind === 'bomb') {
      let cleared = 0;
      for (const it of world.items) {
        if (it !== item && PICKUPS[it.kind].kind === 'hazard') { it.dead = true; cleared += 1; burst(world, it.x, it.y, '#ff8a3d', 6); }
      }
      world.stats.hazardsCleared += cleared;
      if (cleared >= 6) awardFeat(world, 'bomb-squad');
      world.score += cleared * 15;
    }
    if (item.kind === 'life' && world.lives < 5) world.lives += 1;
    world.popups.push({ text: def.label.toUpperCase(), t: 0 });
    playGold();
    return 0;
  }
  // Shard catch: score pays for risk — deeper catch, bigger multiplier.
  const mult = multiplierForCatchY(item.y);
  world.combo += 1;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  const comboMult = 1 + Math.min(world.combo - 1, 20) * 0.05;
  const gained = Math.round(def.value * mult * comboMult);
  world.score += gained;
  world.salvage += Math.max(1, Math.round(def.value / 10));
  world.salvageRun += Math.max(1, Math.round(def.value / 10));
  world.stats.caught += 1;
  world.waveCaught += 1;
  if (item.y >= DIVE_TOP) world.stats.diveCatches += 1;
  if (item.kind === 'gold') world.stats.goldCaught += 1;
  if (world.magnetTimer > 0) world.stats.magnetCatches += 1;
  if (world.slowTimer > 0) world.stats.slowCatches += 1;
  world.popups.push({ text: `+${gained}${mult > 1 ? ` x${mult}` : ''}`, t: 0, x: item.x, y: item.y });
  burst(world, item.x, item.y, def.color, 8);
  if (item.kind === 'gold' || item.kind === 'star') playGold(); else playCatch(mult);
  awardFeat(world, 'first-catch');
  if (world.stats.diveCatches >= 25) awardFeat(world, 'deep-diver');
  if (world.stats.goldCaught >= 10) awardFeat(world, 'gold-rush');
  if (world.combo >= 10) awardFeat(world, 'combo-10');
  if (world.stats.magnetCatches >= 5) awardFeat(world, 'magnet-master');
  if (world.stats.slowCatches >= 8) awardFeat(world, 'slow-hands');
  if (world.salvageRun >= 500) awardFeat(world, 'hoarder');
  return 0;
}

export function buyUpgrade(world, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up) return false;
  if (world.upgrades[id] >= up.max) return false;
  if (world.salvage < up.cost) return false;
  world.salvage -= up.cost;
  world.upgrades[id] += 1;
  if (id === 'life') world.lives = Math.min(5, world.lives + 1);
  if (id === 'shield') world.shieldReady = true;
  playBuy();
  return true;
}

export function startRun(world) {
  resetWorld(world, (world.rngSeed = 20261202 + Math.floor(Math.random() * 1000)));
  world.screen = 'play';
  world.waveBrief = 0;
}

export function nextWave(world) {
  world.wave += 1;
  world.waveCaught = 0;
  world.waveTime = 0;
  world.items = [];
  world.stats.flawlessWave = true;
  world.shieldReady = world.upgrades.shield > 0;
  world.comboGuard = world.upgrades.combo > 0;
  if (world.wave > 10) {
    awardFeat(world, 'legend');
    world.screen = 'over';
    world.best = Math.max(world.best, world.score);
    playGameOver();
    return;
  }
  if (world.wave === 6) awardFeat(world, 'survivor');
  world.screen = 'play';
}

// Advance the simulation one fixed step. `move` is -1, 0 or 1.
// Returns an event bitmask; the caller plays sounds / changes screens.
export function stepWorld(world, dt, move) {
  let events = 0;
  if (world.screen !== 'play') return events;
  world.waveTime += dt;
  if (world.slowTimer > 0) world.slowTimer -= dt;
  if (world.magnetTimer > 0) world.magnetTimer -= dt;

  const speed = SKIFF.speed * (1 + 0.25 * world.upgrades.thruster);
  world.skiffX = Math.max(0, Math.min(FIELD.width - SKIFF.width, world.skiffX + move * speed * dt));

  world.spawnTimer -= dt;
  const w = WAVES[world.wave - 1];
  if (world.spawnTimer <= 0) {
    spawnWaveItems(world);
    world.spawnTimer = w.spawn;
  }

  const skiffCx = world.skiffX + SKIFF.width / 2;
  for (const item of world.items) {
    item.y += item.vy * dt;
    item.x += item.vx * dt;
    item.spin += dt * 3;
    if (item.x < 10) { item.x = 10; item.vx = Math.abs(item.vx); }
    if (item.x > FIELD.width - 10) { item.x = FIELD.width - 10; item.vx = -Math.abs(item.vx); }
    // Magnet pull: nearby shards drift toward the skiff.
    if (world.magnetTimer > 0 && PICKUPS[item.kind].kind === 'shard') {
      const dx = skiffCx - item.x;
      if (Math.abs(dx) < 190) item.x += Math.sign(dx) * 240 * dt;
    }
    // Catch: skiff top edge meets the item.
    if (!item.dead && item.y + item.r >= SKIFF.y && item.y - item.r <= SKIFF.y + SKIFF.height
      && Math.abs(item.x - skiffCx) < SKIFF.width / 2 + item.r * 0.6) {
      item.dead = true;
      events |= catchItem(world, item);
    } else if (item.y > FIELD.height + 30) {
      item.dead = true;
      if (PICKUPS[item.kind].kind === 'shard') {
        if (world.comboGuard) { world.comboGuard = false; }
        else world.combo = 0;
      }
    }
  }
  world.items = world.items.filter((i) => !i.dead);
  for (const p of world.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; }
  world.particles = world.particles.filter((p) => p.t < p.life);
  for (const p of world.popups) p.t += dt;
  world.popups = world.popups.filter((p) => p.t < 1.1);

  // Wave clear: quota caught — bank score into salvage, open the shop.
  if (world.waveCaught >= w.quota) {
    if (world.stats.flawlessWave) awardFeat(world, 'flawless');
    const bonus = 50 * world.wave;
    world.score += bonus;
    world.salvage += Math.round(bonus / 10);
    world.salvageRun += Math.round(bonus / 10);
    world.screen = 'shop';
    playWaveClear();
    events |= EVENT_WAVE_CLEAR;
  }
  if (world.lives <= 0) events |= EVENT_OVER;
  return events;
}

export function crewForWave(wave) {
  return CREW[(wave - 1) % CREW.length];
}
