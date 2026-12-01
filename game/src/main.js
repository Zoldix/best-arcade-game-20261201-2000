// STARFALL SALVAGE — bootstrap: fixed-step loop, screen transitions, shot mode.
// ?shot=menu|play|shop|crew|end renders one deterministic scene (used for the
// entry's screenshots); without it the game plays live with keyboard + mouse.
import { FIELD, STEP } from './config.js';
import { createWorld, stepWorld, buyUpgrade, startRun, nextWave, EVENT_OVER } from './world.js';
import { renderGame } from './render.js';
import { createInput } from './input.js';
import { unlockAudio } from './audio.js';
import { stageShot, createShotWorld } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1);

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${FIELD.width * scale}px`;
  canvas.style.height = `${FIELD.height * scale}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const input = createInput(canvas);
const world = shotName ? createShotWorld() : createWorld(20261202 + seed);
let lastStatus = '';

function announce(text) {
  if (text !== lastStatus) { status.textContent = text; lastStatus = text; }
}

if (shotName) {
  stageShot(shotName, world);
  renderGame(ctx, world);
  document.title = `STARFALL SALVAGE — ${shotName}`;
} else {
  let acc = 0;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    acc += dt;
    const move = input.moveDirection(world.skiffX, 84);
    // Screen transitions, all on real keys.
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasClicked()) {
      unlockAudio();
      if (world.screen === 'title') startRun(world);
      else if (world.screen === 'shop') nextWave(world);
      else if (world.screen === 'crew') world.screen = world._returnTo || 'title';
      else if (world.screen === 'over') startRun(world);
    }
    if (input.wasPressed('KeyR') && world.screen !== 'title') startRun(world);
    if (input.wasPressed('KeyC') && (world.screen === 'shop' || world.screen === 'title' || world.screen === 'play')) {
      world._returnTo = world.screen;
      world.screen = 'crew';
    }
    if (world.screen === 'shop') {
      for (let i = 0; i < 6; i += 1) {
        if (input.wasPressed(`Digit${i + 1}`)) buyUpgrade(world, ['magnet', 'shield', 'thruster', 'slow', 'life', 'combo'][i]);
      }
    }
    if (world.screen === 'play' && world.waveBrief < 3) world.waveBrief += dt;
    while (acc >= STEP) {
      stepWorld(world, STEP, move);
      acc -= STEP;
    }
    renderGame(ctx, world);
    announce(`Score ${world.score}, lives ${world.lives}, wave ${world.wave} of 10.`);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
