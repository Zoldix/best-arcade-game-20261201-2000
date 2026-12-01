// The screenshot scenes behind ?shot=menu|play|shop|crew|end. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a simple
// autopilot (look ahead each way the skiff could move, keep clear of hazards,
// chase the lowest shard when that is safe), so the frame is what a real game
// looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import {
  EVENT_OVER, EVENT_WAVE_CLEAR,
} from './world.js';
import {
  SCREEN_CREW, SCREEN_OVER, SCREEN_PLAY, SCREEN_SHOP, SCREEN_TITLE,
} from './render.js';

const MENU_SECONDS = 5;
const CREW_SECONDS = 50;
const PLAY_LIMIT_SECONDS = 300;
const END_LIMIT_SECONDS = 900;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move: the play
 * scene's pilot looks well ahead and keeps all its lives; the end scene chases the
 * lowest shard with no regard for hazards, so it is caught out as a hurried player is.
 */
const HORIZON_PLAY = 0.7;
const SAMPLE = 1 / 30;
/** Extra room it keeps between the skiff and a hazard. */
const MARGIN = 8;

const MOVES = [
  { x: 0, y: 0 }, { x: -1, y: 0 }, { x: 1, y: 0 },
  { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: -1 },
  { x: 1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 },
];

/** Seconds until moving with `move` runs the skiff into a hazard; Infinity when it never does. */
function timeToHit(world, move, horizon) {
  const state = world.state;
  const speed = world.playerSpeed();
  const scale = world.fallScale();
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const px = Math.min(FIELD.width - state.player.width - 8, Math.max(8, state.player.x + move.x * speed * t));
    const py = Math.min(596, Math.max(92, state.player.y + move.y * speed * t));
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active || item.kind !== 'hazard') continue;
      const iy = item.y + item.vy * scale * t;
      const ix = item.x + item.vx * t;
      const cx = Math.max(px, Math.min(ix, px + state.player.width));
      const cy = Math.max(py, Math.min(iy, py + state.player.height));
      const dx = ix - cx;
      const dy = iy - cy;
      if (dx * dx + dy * dy < (item.radius + MARGIN) * (item.radius + MARGIN)) return t;
    }
  }
  return Infinity;
}

/** The safe move closest to the lowest shard (or the centre); else the move hit last. */
function autopilot(world, horizon) {
  const state = world.state;
  let shard = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (item.active && item.kind === 'shard' && (shard === null || item.y > shard.y)) shard = item;
  }
  const cx = state.player.x + state.player.width / 2;
  const cy = state.player.y + state.player.height / 2;
  const tx = shard === null ? FIELD.width / 2 : shard.x;
  const ty = shard === null ? FIELD.height / 2 : shard.y;
  const want = {
    x: tx > cx + 10 ? 1 : tx < cx - 10 ? -1 : 0,
    y: ty > cy + 10 ? 1 : ty < cy - 10 ? -1 : 0,
  };
  let best = want;
  let bestTime = timeToHit(world, want, horizon);
  for (const move of MOVES) {
    if (move.x === want.x && move.y === want.y) continue;
    const time = timeToHit(world, move, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = move;
    }
    if (bestTime === Infinity && move.x === want.x && move.y === want.y) break;
  }
  return best;
}

/** Chase the lowest shard and ignore every hazard: the end scene's reckless pilot. */
function recklessPilot(world) {
  const state = world.state;
  let shard = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (item.active && item.kind === 'shard' && (shard === null || item.y > shard.y)) shard = item;
  }
  if (shard === null) return { x: 0, y: 0 };
  const cx = state.player.x + state.player.width / 2;
  const cy = state.player.y + state.player.height / 2;
  return {
    x: shard.x > cx + 8 ? 1 : shard.x < cx - 8 ? -1 : 0,
    y: shard.y > cy + 8 ? 1 : shard.y < cy - 8 ? -1 : 0,
  };
}

/**
 * The play scene's diver: the same safe autopilot, but it never flies up to meet
 * a shard — it waits in the Dive zone and lets the shard fall to it, so the frame
 * shows the risk/reward system paying x2.
 */
function divePilot(world) {
  const state = world.state;
  let shard = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (item.active && item.kind === 'shard' && (shard === null || item.y > shard.y)) shard = item;
  }
  const cx = state.player.x + state.player.width / 2;
  const cy = state.player.y + state.player.height / 2;
  const tx = shard === null ? FIELD.width / 2 : shard.x;
  // Aim low: at the shard, or at the Dive zone floor when it is still high.
  const ty = shard === null ? 520 : Math.max(shard.y, 500);
  const want = {
    x: tx > cx + 10 ? 1 : tx < cx - 10 ? -1 : 0,
    y: ty > cy + 10 ? 1 : ty < cy - 10 ? -1 : 0,
  };
  let best = want;
  let bestTime = timeToHit(world, want, HORIZON_PLAY);
  for (const move of MOVES) {
    if (move.x === want.x && move.y === want.y) continue;
    const time = timeToHit(world, move, HORIZON_PLAY);
    if (time > bestTime) {
      bestTime = time;
      best = move;
    }
    if (bestTime === Infinity) break;
  }
  return best;
}

function activeCount(world) {
  let count = 0;
  for (const item of world.state.items) if (item.active) count += 1;
  return count;
}

/**
 * Set `world` to the named scene (menu, play, shop, crew or end; any other name is
 * menu) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'shop' && name !== 'crew' && name !== 'end') {
    for (let index = 0; index < MENU_SECONDS / STEP; index += 1) {
      world.step(STEP, { x: 0, y: 0 }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'shop') {
    for (let index = 0; index < PLAY_LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(world, HORIZON_PLAY), false);
      if (events & EVENT_WAVE_CLEAR) return { screen: SCREEN_SHOP, best: world.state.score };
      if (events & EVENT_OVER) break;
    }
    return { screen: SCREEN_SHOP, best: world.state.score };
  }
  if (name === 'crew') {
    for (let index = 0; index < CREW_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(world, HORIZON_PLAY), false);
      if (events & EVENT_WAVE_CLEAR) world.beginWave();
      if (events & EVENT_OVER) break;
    }
    return { screen: SCREEN_CREW, best: world.state.score };
  }
  if (name === 'end') {
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, recklessPilot(world), false);
      if (events & EVENT_WAVE_CLEAR) world.beginWave();
      if (events & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Play: dive low through the waves, until mid-wave 4 with catches on the board
  // and a busy field to look at.
  for (let index = 0; index < PLAY_LIMIT_SECONDS / STEP; index += 1) {
    const events = world.step(STEP, divePilot(world), false);
    if (events & EVENT_WAVE_CLEAR) world.beginWave();
    if (events & EVENT_OVER) break;
    if (world.state.wave >= 4 && world.state.catchesInWave >= 3 && activeCount(world) >= 4) break;
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
