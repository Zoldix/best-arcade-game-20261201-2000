// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between six screens: title, play, shop,
// crew board, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=menu|play|shop|crew|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, FEATS, LIVES, STEP, WAVES } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_CATCH, EVENT_FEAT, EVENT_HIT, EVENT_OVER, EVENT_POWER,
  EVENT_WAVE_CLEAR, EVENT_WIN, createWorld,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_CREW, ACTION_PAUSE, ACTION_RESTART, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_CREW, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SHOP,
  SCREEN_TITLE, createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** How long the wave banner stays up, in milliseconds. */
const BANNER_MS = 3600;
/** How long the feat toast stays up, in milliseconds. */
const TOAST_MS = 2600;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  const ui = { banner: null, shopMsg: '', featToast: null };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, ui, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let crewReturn = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  const ui = { banner: null, shopMsg: '', featToast: null };

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function showBanner() {
    const wave = WAVES[world.state.wave - 1];
    const crew = ['Capt. Ilya Voss', 'Eng. Mara Kade', 'Nav. Joren Pike', 'Qm. Sable Renn'][wave.crew];
    ui.banner = {
      title: `WAVE ${world.state.wave} — ${wave.name.toUpperCase()}`,
      sub: `${crew}: "${wave.briefing}"`,
      until: performance.now() + BANNER_MS,
    };
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    showBanner();
    announce(`Playing. ${LIVES} lives. Catch shards, dodge debris, dive low for double points.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(world.state.won
      ? `All waves cleared. Final score ${world.state.score}.`
      : `Game over. ${world.state.deathReason}. Final score ${world.state.score}. Best ${best}.`);
  }

  function openShop() {
    screen = SCREEN_SHOP;
    ui.shopMsg = '';
    audio.waveClear();
    announce(`Wave ${world.state.wave} cleared. Shop open. Spend salvage, then press Enter.`);
  }

  function openCrew(from) {
    crewReturn = from;
    screen = SCREEN_CREW;
    announce('Crew and feats.');
  }

  function moveVector() {
    const keys = input.steer();
    if (keys.x !== 0 || keys.y !== 0) return keys;
    const pointer = input.pointer();
    if (pointer === null) return { x: 0, y: 0 };
    const logical = renderer.toLogical(pointer.x, pointer.y);
    const dx = logical.x - (world.state.player.x + world.state.player.width / 2);
    const dy = logical.y - (world.state.player.y + world.state.player.height / 2);
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return { x: 0, y: 0 };
    const len = Math.hypot(dx, dy);
    return { x: dx / len, y: dy / len };
  }

  function stepPlay() {
    const events = world.step(STEP, moveVector(), false);
    if (events & EVENT_CATCH) audio.catch(world.state.lastMult);
    if (events & EVENT_POWER) audio.power();
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_FEAT) {
      const unlockedId = [...world.state.feats].pop();
      const feat = FEATS.find((f) => f.id === unlockedId);
      ui.featToast = { name: feat ? feat.name : unlockedId, until: performance.now() + TOAST_MS };
      audio.feat();
    }
    if (events & EVENT_WIN) endGame();
    else if (events & EVENT_OVER) endGame();
    else if (events & EVENT_WAVE_CLEAR) openShop();
  }

  function handleActions() {
    const actions = input.takeActions();
    const shopKey = input.takeShopKey();
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startGame();
      else if (actions & ACTION_CREW) openCrew(SCREEN_TITLE);
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (actions & ACTION_CREW) openCrew(SCREEN_PLAY);
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (screen === SCREEN_SHOP) {
      if (shopKey >= 1 && shopKey <= 6) {
        const ids = ['magnet', 'shield', 'thruster', 'chrono', 'hull', 'combo'];
        const result = world.buyUpgrade(ids[shopKey - 1]);
        if (result.ok) {
          audio.buy();
          ui.shopMsg = '';
          announce(`Bought ${ids[shopKey - 1]} for ${result.price} salvage.`);
        } else {
          audio.denied();
          ui.shopMsg = result.reason === 'not enough salvage'
            ? 'Not enough salvage — catch more shards first.'
            : 'Already at max level.';
        }
      } else if (actions & ACTION_CONFIRM) {
        const result = world.beginWave();
        if (result === EVENT_WIN) endGame();
        else {
          screen = SCREEN_PLAY;
          showBanner();
          announce(`Wave ${world.state.wave}.`);
        }
      } else if (actions & ACTION_CREW) openCrew(SCREEN_SHOP);
    } else if (screen === SCREEN_CREW) {
      if (actions & (ACTION_CREW | ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = crewReturn;
        if (crewReturn === SCREEN_TITLE) announce('Title screen.');
      }
    } else if (screen === SCREEN_OVER) {
      if (actions & ACTION_RESTART) startGame();
      else if (actions & ACTION_CONFIRM) startGame();
      else if (actions & ACTION_CREW) openCrew(SCREEN_OVER);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        world.step(STEP, { x: 0, y: 0 }, true);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        stepPlay();
        accumulator -= STEP;
      }
      if (screen !== SCREEN_PLAY) accumulator = 0;
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, ui, now);
  }

  // Leaving the tab pauses a running game rather than letting shards fall unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Starfall Salvage. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
