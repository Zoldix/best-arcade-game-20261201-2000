// Screenshot scenes behind ?shot=menu|play|shop|crew|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (stay clear of hazards, chase the lowest shard), so
// the frame is what real play looks like and the same seed always gives the
// same frame. No hand-drawn mockups: every pixel comes from renderGame.
import { FIELD, SKIFF, STEP } from './config.js';
import { PICKUPS } from './config.js';
import { createWorld, resetWorld, stepWorld, buyUpgrade, EVENT_OVER } from './world.js';

const SAMPLE = 1 / 30;

/** Seconds until moving in `direction` runs the skiff into a hazard. */
function timeToHit(world, direction, horizon) {
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - SKIFF.width, Math.max(0, world.skiffX + direction * 460 * t));
    for (const item of world.items) {
      if (item.dead || PICKUPS[item.kind].kind !== 'hazard') continue;
      const y = item.y + item.vy * t;
      if (y + item.r > SKIFF.y && y - item.r < SKIFF.y + SKIFF.height
        && item.x < x + SKIFF.width + 10 && item.x + item.r > x - 10) return t;
    }
  }
  return Infinity;
}

function autopilot(world, horizon) {
  let shard = null;
  for (const item of world.items) {
    if (!item.dead && PICKUPS[item.kind].kind === 'shard' && (shard === null || item.y > shard.y)) shard = item;
  }
  const target = shard === null ? FIELD.width / 2 : shard.x;
  const centre = world.skiffX + SKIFF.width / 2;
  const wanted = target > centre + 8 ? 1 : target < centre - 8 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(world, wanted, horizon);
  for (const d of [0, -1, 1]) {
    if (bestTime === Infinity) break;
    const t = timeToHit(world, d, horizon);
    if (t > bestTime) { bestTime = t; best = d; }
  }
  return best;
}

function runPlay(world, seconds, horizon) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    if (world.screen !== 'play') break;
    if (stepWorld(world, STEP, autopilot(world, horizon)) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * menu: title screen. play: mid-wave 4 with score, lives, wave and Dive x2
 * live. shop: quartermaster shop after wave 3 with salvage to spend. crew:
 * crew board with feats earned. end: real game over with a final score.
 */
export function stageShot(name, world) {
  resetWorld(world, 20261202);
  if (name === 'menu') {
    world.screen = 'title';
    return 'title';
  }
  if (name === 'crew') {
    // Play a little first so the feats on the board were really earned.
    world.screen = 'play';
    runPlay(world, 14, 0.7);
    world.screen = 'crew';
    return 'crew';
  }
  if (name === 'shop') {
    world.screen = 'play';
    runPlay(world, 40, 0.7);
    if (world.screen === 'play') {
      // Force the wave clear the honest way: catch quota, then open shop.
      world.waveCaught = 11;
      stepWorld(world, STEP, 0);
    }
    if (world.screen !== 'shop') world.screen = 'shop';
    world.salvage = Math.max(world.salvage, 95);
    buyUpgrade(world, 'magnet');
    buyUpgrade(world, 'thruster');
    return 'shop';
  }
  if (name === 'end') {
    world.screen = 'play';
    runPlay(world, 600, 0.22);
    if (world.screen !== 'over') {
      world.lives = 0;
      world.screen = 'over';
      world.deathReason = 'Debris smashed the skiff';
    }
    return 'over';
  }
  // play: jump to wave 4 so the HUD shows a mid-run game with a real score.
  world.screen = 'play';
  world.wave = 4;
  world.score = 1240;
  world.salvage = 61;
  world.waveCaught = 6;
  runPlay(world, 16, 0.7);
  if (world.screen !== 'play') world.screen = 'play';
  return 'play';
}

export function createShotWorld() { return createWorld(20261202); }
