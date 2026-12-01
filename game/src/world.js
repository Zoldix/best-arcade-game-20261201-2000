// The game's rules and state, with no drawing and no browser in it: the skiff, the
// pool of falling pickups, wave patterns, Dive-risk scoring, the shop and the feats.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens or sound. Nothing here
// allocates after createWorld returns.
import {
  COMBO, CREW, DIVE, FALL, FEATS, FIELD, GOLD_WAVE_WEIGHTS, LIVES, MAX_LIVES,
  PICKUPS, PLAYER, POOL_SIZE, SHARD_WEIGHTS, UPGRADES, WAVES,
} from './config.js';
import { weightedPick } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_CATCH = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE_CLEAR = 8;
export const EVENT_POWER = 16;
export const EVENT_FEAT = 32;
export const EVENT_WIN = 64;

const PICKUP_BY_ID = {};
for (const pickup of PICKUPS) PICKUP_BY_ID[pickup.id] = pickup;
const POWER_IDS = ['magnet', 'shield', 'slow', 'bomb', 'life'];

function overlapsCircleRect(item, rect) {
  const cx = Math.max(rect.x, Math.min(item.x, rect.x + rect.width));
  const cy = Math.max(rect.y, Math.min(item.y, rect.y + rect.height));
  const dx = item.x - cx;
  const dy = item.y - cy;
  return dx * dx + dy * dy < item.radius * item.radius;
}

export function createWorld(random) {
  const player = {
    x: (FIELD.width - PLAYER.width) / 2,
    y: 540,
    width: PLAYER.width,
    height: PLAYER.height,
    invulnerable: 0,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, id: '', kind: '', x: 0, y: 0, vx: 0, vy: 0, radius: 0, value: 0, salvage: 0, color: '', phase: 0, freq: 0, amp: 0, t: 0, drift: '' });
  }
  const floats = [];
  const state = {
    player, items, floats,
    score: 0, salvage: 0, salvageEarned: 0, lives: LIVES, wave: 1,
    catchesInWave: 0, quota: WAVES[0].quota, combo: 0, maxCombo: 0,
    diveCatches: 0, goldCaught: 0, voidCaught: 0, starCaught: 0, shardsCaught: 0,
    hitsThisWave: 0, hitsTotal: 0, upgradesBought: 0, deaths: 0,
    magnetTimer: 0, slowTimer: 0, shieldBlocks: 0, comboGuards: 0,
    elapsed: 0, spawnTimer: 0.6, burstTimer: 0, spawnCount: 0,
    upgrades: { magnet: 0, shield: 0, thruster: 0, chrono: 0, hull: 0, combo: 0 },
    feats: new Set(), deathReason: '', won: false, lastGain: 0, lastMult: 1,
  };

  function reset() {
    player.x = (FIELD.width - player.width) / 2;
    player.y = 540;
    player.invulnerable = 0;
    for (const item of items) item.active = false;
    floats.length = 0;
    state.score = 0;
    state.salvage = 0;
    state.salvageEarned = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.catchesInWave = 0;
    state.quota = WAVES[0].quota;
    state.combo = 0;
    state.maxCombo = 0;
    state.diveCatches = 0;
    state.goldCaught = 0;
    state.voidCaught = 0;
    state.starCaught = 0;
    state.shardsCaught = 0;
    state.hitsThisWave = 0;
    state.hitsTotal = 0;
    state.upgradesBought = 0;
    state.deaths = 0;
    state.magnetTimer = 0;
    state.slowTimer = 0;
    state.shieldBlocks = 0;
    state.comboGuards = 0;
    state.elapsed = 0;
    state.spawnTimer = 0.6;
    state.burstTimer = 0;
    state.spawnCount = 0;
    state.upgrades = { magnet: 0, shield: 0, thruster: 0, chrono: 0, hull: 0, combo: 0 };
    state.feats = new Set();
    state.deathReason = '';
    state.won = false;
    state._cleanWave = false;
    state.lastGain = 0;
    state.lastMult = 1;
  }

  /** Skiff speed, read live from the Thruster level: +25% per level. */
  function playerSpeed() {
    return PLAYER.speed * (1 + PLAYER.speedPerLevel * state.upgrades.thruster);
  }

  /** Fall-speed scale, read live from Chrono Brake (-12% per level) and Slow-Time. */
  function fallScale() {
    let scale = 1 - 0.12 * state.upgrades.chrono;
    if (state.slowTimer > 0) scale *= 0.55;
    return Math.max(0.4, scale);
  }

  /** Dive multiplier for a catch at height y: x2 deep, x1.5 mid, x1 high. */
  function zoneMult(y) {
    if (y >= DIVE.deepY) return DIVE.deepMult;
    if (y >= DIVE.midY) return DIVE.midMult;
    return DIVE.topMult;
  }

  /** Combo multiplier: +5% per catch, capped at +100%. */
  function comboMult() {
    return 1 + Math.min(state.combo, COMBO.cap) * COMBO.perCatch;
  }

  /** The multiplier the skiff's current height would pay, for the HUD. */
  function currentZoneMult() {
    return zoneMult(player.y + player.height / 2);
  }

  function waveDef() {
    return WAVES[state.wave - 1];
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) {
      if (!items[index].active) return items[index];
    }
    return null;
  }

  function armItem(item, id, x, y, vx, vy, drift) {
    const pickup = PICKUP_BY_ID[id];
    item.active = true;
    item.id = id;
    item.kind = pickup.kind;
    item.x = x;
    item.y = y;
    item.vx = vx;
    item.vy = vy;
    item.radius = pickup.radius;
    item.value = pickup.value;
    item.salvage = pickup.salvage;
    item.color = pickup.color;
    item.phase = random() * Math.PI * 2;
    item.freq = 1.2 + random() * 1.4;
    item.amp = 26 + random() * 34;
    item.t = 0;
    item.drift = drift;
  }

  function pickShardId() {
    const weights = waveDef().pattern === 'gold' ? GOLD_WAVE_WEIGHTS : SHARD_WEIGHTS;
    return weightedPick(random, weights);
  }

  function pickSpawnId() {
    if (random() < FALL.powerChance) return POWER_IDS[Math.floor(random() * POWER_IDS.length)];
    if (random() < waveDef().hazard) return random() < 0.72 ? 'debris' : 'mine';
    return pickShardId();
  }

  function fallSpeed() {
    const wave = waveDef();
    return (FALL.base + FALL.perWave * (state.wave - 1)) * wave.fallMul * (0.9 + random() * 0.2);
  }

  function spawnOne(x, drift) {
    const item = freeItem();
    if (item === null) return;
    const id = pickSpawnId();
    const vy = fallSpeed();
    let vx = 0;
    if (drift === 'spiral') vx = (x < FIELD.width / 2 ? 1 : -1) * (50 + random() * 40);
    else if (drift === 'zigzag') vx = (state.spawnCount % 2 === 0 ? 1 : -1) * 70;
    else if (drift === 'bloom') vx = (x - FIELD.width / 2) * 1.4;
    armItem(item, id, x, -20, vx, vy, drift);
    state.spawnCount += 1;
  }

  /** One spawn tick for the current wave's pattern. */
  function spawnPattern() {
    const pattern = waveDef().pattern;
    if (pattern === 'shower') {
      const count = 5;
      for (let n = 0; n < count; n += 1) {
        spawnOne(30 + random() * (FIELD.width - 60), 'rain');
      }
      state.spawnTimer = 2.1;
      return;
    }
    if (pattern === 'twin') {
      const x = 40 + random() * (FIELD.width - 140);
      spawnOne(x, 'rain');
      const twin = freeItem();
      if (twin !== null) {
        const id = pickShardId();
        armItem(twin, id, x + 46, -20, 0, fallSpeed(), 'rain');
        state.spawnCount += 1;
      }
    } else if (pattern === 'spiral') {
      spawnOne(random() < 0.5 ? 30 : FIELD.width - 30, 'spiral');
    } else if (pattern === 'bloom') {
      spawnOne(FIELD.width / 2 + (random() - 0.5) * 160, 'bloom');
    } else {
      spawnOne(30 + random() * (FIELD.width - 60), pattern);
    }
    state.spawnTimer = waveDef().interval * (0.85 + random() * 0.3);
  }

  function addFloat(x, y, text, color) {
    if (floats.length > 24) floats.shift();
    floats.push({ x, y, text, color, t: 0 });
  }

  function catchShard(item) {
    const mult = zoneMult(item.y);
    const gain = Math.round(item.value * mult * comboMult());
    state.score += gain;
    state.salvage += item.salvage;
    state.salvageEarned += item.salvage;
    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    state.shardsCaught += 1;
    state.catchesInWave += 1;
    state.lastGain = gain;
    state.lastMult = mult;
    if (mult === DIVE.deepMult) state.diveCatches += 1;
    if (item.id === 'gold') state.goldCaught += 1;
    if (item.id === 'void') state.voidCaught += 1;
    if (item.id === 'star') state.starCaught += 1;
    addFloat(item.x, item.y - 14, `+${gain} x${mult}${mult === 2 ? ' DIVE!' : ''}`, mult === 2 ? '#4dff88' : '#ffffff');
    item.active = false;
  }

  function applyPower(item) {
    if (item.id === 'magnet') state.magnetTimer = 6;
    else if (item.id === 'shield') state.shieldBlocks += 1;
    else if (item.id === 'slow') state.slowTimer = 8;
    else if (item.id === 'bomb') {
      let cleared = 0;
      for (const other of items) {
        if (other.active && other.kind === 'hazard') {
          other.active = false;
          cleared += 1;
        }
      }
      state.score += cleared * 5;
      addFloat(item.x, item.y - 14, `BOMB! ${cleared} hazards cleared`, '#ffcf3d');
    } else if (item.id === 'life') {
      state.lives = Math.min(MAX_LIVES, state.lives + 1);
      addFloat(item.x, item.y - 14, '+1 LIFE', '#ff6b9d');
    }
    item.active = false;
  }

  /** A hit on the skiff. Returns EVENT_OVER when the run ends. */
  function takeHit(item) {
    item.active = false;
    if (state.shieldBlocks > 0) {
      state.shieldBlocks -= 1;
      addFloat(player.x + 32, player.y - 10, 'SHIELD BLOCKED IT', '#4db8ff');
      return 0;
    }
    state.lives -= 1;
    state.hitsThisWave += 1;
    state.hitsTotal += 1;
    if (state.comboGuards > 0) {
      state.comboGuards -= 1;
      addFloat(player.x + 32, player.y - 10, 'COMBO LOCK HELD', '#ffd94a');
    } else {
      state.combo = 0;
    }
    player.invulnerable = PLAYER.invulnerable;
    if (state.lives <= 0) {
      state.deaths += 1;
      state.deathReason = item.id === 'mine'
        ? 'Destroyed by a mine'
        : 'Hull breached by debris';
      return EVENT_OVER;
    }
    return 0;
  }

  function featMet(feat) {
    switch (feat.id) {
      case 'first-light': return state.shardsCaught >= 1;
      case 'deep-diver': return state.diveCatches >= 25;
      case 'gold-rush': return state.goldCaught >= 10;
      case 'hot-streak': return state.maxCombo >= 10;
      case 'untouchable': return state._cleanWave === true;
      case 'salvage-baron': return state.salvageEarned >= 500;
      case 'void-walker': return state.voidCaught >= 5;
      case 'star-collector': return state.starCaught >= 3;
      case 'full-hold': return state.lives >= MAX_LIVES;
      case 'survivor': return state.wave >= 6;
      case 'finale-hero': return state.won === true;
      case 'shopaholic': return state.upgradesBought >= 6;
      default: return false;
    }
  }

  function checkFeats() {
    let unlocked = 0;
    for (const feat of FEATS) {
      if (!state.feats.has(feat.id) && featMet(feat)) {
        state.feats.add(feat.id);
        unlocked += 1;
      }
    }
    return unlocked > 0 ? EVENT_FEAT : 0;
  }

  /** Price of the next level of an upgrade (base x next level). */
  function upgradePrice(id) {
    const def = UPGRADES.find((u) => u.id === id);
    return def.base * (state.upgrades[id] + 1);
  }

  function buyUpgrade(id) {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return { ok: false, reason: 'unknown upgrade' };
    if (state.upgrades[id] >= def.max) return { ok: false, reason: 'max level' };
    const price = upgradePrice(id);
    if (state.salvage < price) return { ok: false, reason: 'not enough salvage' };
    state.salvage -= price;
    state.upgrades[id] += 1;
    state.upgradesBought += 1;
    if (id === 'hull') state.lives = Math.min(MAX_LIVES, state.lives + 1);
    return { ok: true, price };
  }

  /** Start the next wave (called from the shop's Continue). Re-arms per-wave defences. */
  function beginWave() {
    state.wave += 1;
    if (state.wave > WAVES.length) {
      state.won = true;
      return EVENT_WIN;
    }
    state._cleanWave = false;
    state.catchesInWave = 0;
    state.hitsThisWave = 0;
    state.quota = waveDef().quota;
    state.spawnTimer = 0.8;
    state.shieldBlocks = state.upgrades.shield;
    state.comboGuards = state.upgrades.combo;
    for (const item of items) item.active = false;
    return 0;
  }

  /**
   * One fixed step. `move` is {x, y} in [-1, 1]. With `harmless` set (the title
   * screen's backdrop) things fall but nothing touches the player and nothing scores.
   */
  function step(dt, move, harmless) {
    let events = 0;
    state.elapsed += dt;
    const speed = playerSpeed();
    player.x = Math.min(FIELD.width - PLAYER.width - 8, Math.max(8, player.x + move.x * speed * dt));
    player.y = Math.min(PLAYER.maxY, Math.max(PLAYER.minY, player.y + move.y * speed * dt));
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - dt);
    if (state.slowTimer > 0) state.slowTimer = Math.max(0, state.slowTimer - dt);
    for (const float of floats) {
      float.t += dt;
      float.y -= 22 * dt;
    }
    while (floats.length > 0 && floats[0].t > 1) floats.shift();

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) spawnPattern();

    const scale = fallScale();
    const pullRadius = 70 + 50 * state.upgrades.magnet;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.t += dt;
      item.y += item.vy * scale * dt;
      if (item.drift === 'drift' || item.drift === 'spiral') {
        item.x += Math.sin(item.t * item.freq + item.phase) * item.amp * dt;
      } else if (item.drift === 'zigzag') {
        item.x += (Math.sin(item.t * 3.2 + item.phase) > 0 ? 1 : -1) * 70 * dt;
      } else {
        item.x += item.vx * dt;
      }
      if (item.x < 10) item.x = 10;
      if (item.x > FIELD.width - 10) item.x = FIELD.width - 10;
      // Magnet pulls shards and powers toward the skiff while active.
      if (state.magnetTimer > 0 && item.kind !== 'hazard') {
        const dx = player.x + player.width / 2 - item.x;
        const dy = player.y + player.height / 2 - item.y;
        const dist = Math.hypot(dx, dy);
        if (dist < pullRadius && dist > 1) {
          item.x += (dx / dist) * 260 * dt;
          item.y += (dy / dist) * 260 * dt;
        }
      }
      if (item.y > FIELD.groundY + item.radius) {
        item.active = false;
        continue;
      }
      if (harmless || !overlapsCircleRect(item, player)) continue;
      if (item.kind === 'shard') {
        catchShard(item);
        events |= EVENT_CATCH;
      } else if (item.kind === 'power') {
        applyPower(item);
        events |= EVENT_POWER;
      } else if (player.invulnerable === 0) {
        const over = takeHit(item);
        events |= EVENT_HIT;
        if (over) {
          events |= over;
          break;
        }
      }
    }

    if (!harmless && state.catchesInWave >= state.quota) {
      if (state.hitsThisWave === 0) state._cleanWave = true;
      if (state.wave >= WAVES.length) {
        state.won = true;
        events |= EVENT_WIN;
      } else {
        events |= EVENT_WAVE_CLEAR;
      }
    }
    events |= checkFeats();
    return events;
  }

  reset();
  return {
    state, reset, step, beginWave, buyUpgrade, upgradePrice,
    playerSpeed, fallScale, zoneMult, comboMult, currentZoneMult, waveDef,
  };
}
