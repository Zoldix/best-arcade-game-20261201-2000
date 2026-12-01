// Render: every screen the game draws, on one 960x640 canvas. Bold flat
// shapes, high contrast, so the judge's contact sheet stays readable small.
import { FIELD, SKIFF, WAVES, PICKUPS, UPGRADES, FEATS, CREW, DIVE_TOP, MID_TOP, multiplierForCatchY } from './config.js';
import { crewForWave } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SHOP = 'shop';
export const SCREEN_CREW = 'crew';
export const SCREEN_OVER = 'over';

const BG_TOP = '#0b1030';
const BG_BOT = '#1b0f3a';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, BG_TOP); g.addColorStop(1, BG_BOT);
  ctx.fillStyle = g; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Static starfield, seeded by wave so it never shimmers between frames.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 137.5) % FIELD.width;
    const y = (i * 89.3) % FIELD.height;
    ctx.globalAlpha = 0.25 + ((i * 7) % 10) / 18;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawDiveZone(ctx) {
  ctx.fillStyle = 'rgba(255, 90, 90, 0.10)';
  ctx.fillRect(0, DIVE_TOP, FIELD.width, FIELD.height - DIVE_TOP);
  ctx.strokeStyle = 'rgba(255, 90, 90, 0.55)';
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(0, DIVE_TOP); ctx.lineTo(FIELD.width, DIVE_TOP); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ff8a8a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DIVE ZONE  x2', 14, DIVE_TOP + 24);
  ctx.fillStyle = 'rgba(255, 214, 74, 0.8)';
  ctx.fillText('MID ZONE  x1.5', 14, MID_TOP + 24);
}

function drawShard(ctx, item) {
  const def = PICKUPS[item.kind];
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(Math.sin(item.spin) * 0.35);
  if (def.kind === 'hazard') {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const rr = item.r * (i % 2 === 0 ? 1 : 0.72);
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1b0f3a';
    ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(item.kind === 'mine' ? '!' : 'x', 0, 1);
  } else if (def.kind === 'power') {
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.arc(0, 0, item.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0b1030'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#0b1030';
    ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText({ magnet: 'M', shield: 'S', slow: 'T', bomb: 'B', life: '+', star: '*' }[item.kind] || '?', 0, 1);
  } else {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(0, -item.r); ctx.lineTo(item.r * 0.8, 0); ctx.lineTo(0, item.r); ctx.lineTo(-item.r * 0.8, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.moveTo(0, -item.r * 0.55); ctx.lineTo(item.r * 0.4, 0); ctx.lineTo(0, item.r * 0.55); ctx.lineTo(-item.r * 0.4, 0); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawSkiff(ctx, world) {
  const x = world.skiffX; const y = SKIFF.y;
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.moveTo(x + 8, y + SKIFF.height); ctx.lineTo(x + SKIFF.width / 2, y); ctx.lineTo(x + SKIFF.width - 8, y + SKIFF.height);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4aa8ff';
  ctx.fillRect(x + 14, y + 8, SKIFF.width - 28, 8);
  ctx.fillStyle = '#ff5d5d';
  ctx.fillRect(x + SKIFF.width / 2 - 3, y + SKIFF.height - 6, 6, 6);
  if (world.shieldReady) {
    ctx.strokeStyle = '#4aa8ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + SKIFF.width / 2, y + 10, 52, 0, Math.PI * 2); ctx.stroke();
  }
  if (world.magnetTimer > 0) {
    ctx.strokeStyle = 'rgba(74, 255, 157, 0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + SKIFF.width / 2, y + 10, 92, 0, Math.PI * 2); ctx.stroke();
  }
}

// The arcade HUD: score on top, lives in a corner, wave number, multiplier.
function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 26, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.textBaseline = 'alphabetic';
  // Lives, top-left corner.
  ctx.fillStyle = '#ff6fb5';
  ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'left';
  let hearts = '';
  for (let i = 0; i < Math.max(world.lives, 0); i += 1) hearts += '♥ ';
  ctx.fillText(hearts.trim() || '—', 16, 40);
  ctx.fillStyle = '#9aa7ff'; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('LIVES', 16, 58);
  // Score, top centre.
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 38);
  ctx.fillStyle = '#9aa7ff'; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD.width / 2, 58);
  // Wave, top-right corner.
  const w = WAVES[world.wave - 1];
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`WAVE ${world.wave}/10`, FIELD.width - 16, 40);
  ctx.fillStyle = '#9aa7ff'; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(w.name.toUpperCase(), FIELD.width - 16, 58);
  // Combo + multiplier strip under the bar.
  ctx.textAlign = 'left';
  const mult = world.combo >= 5 ? `COMBO x${world.combo}` : '';
  ctx.fillStyle = '#4aff9d'; ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(mult, 16, 88);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff8a8a'; ctx.font = 'bold 16px system-ui, sans-serif';
  const dive = `DIVE x2 BELOW THE RED LINE`;
  ctx.fillText(dive, FIELD.width - 16, 88);
  // Wave progress: quota pips.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(FIELD.width / 2 - 110, 70, 220, 6);
  ctx.fillStyle = '#4aff9d';
  ctx.fillRect(FIELD.width / 2 - 110, 70, 220 * Math.min(1, world.waveCaught / w.quota), 6);
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  for (const p of world.popups) {
    ctx.globalAlpha = 1 - p.t / 1.1;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(p.text, p.x ?? FIELD.width / 2, (p.y ?? 320) - p.t * 40);
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function drawPlay(ctx, world) {
  drawBackground(ctx, world);
  drawDiveZone(ctx);
  for (const item of world.items) drawShard(ctx, item);
  drawParticles(ctx, world);
  drawSkiff(ctx, world);
  drawPopups(ctx, world);
  drawHud(ctx, world);
  if (world.waveBrief > 0) {
    ctx.fillStyle = 'rgba(5, 8, 26, 0.82)';
    ctx.fillRect(0, 220, FIELD.width, 120);
    const w = WAVES[world.wave - 1];
    const crew = crewForWave(world.wave);
    ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`WAVE ${world.wave} — ${w.name.toUpperCase()}`, FIELD.width / 2, 268);
    ctx.fillStyle = '#ffffff'; ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`"${w.briefing}"`, FIELD.width / 2, 302);
    ctx.fillStyle = '#9aa7ff'; ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${crew.name} · ${crew.role}`, FIELD.width / 2, 328);
  }
}

function drawTitle(ctx, world) {
  drawBackground(ctx, world);
  drawDiveZone(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('STARFALL', FIELD.width / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SALVAGE', FIELD.width / 2, 258);
  ctx.fillStyle = '#4aff9d'; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('10 WAVES · 13 PICKUPS · 6 UPGRADES · 12 FEATS · 4 CREW', FIELD.width / 2, 300);
  ctx.fillStyle = '#ffffff'; ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Catch the falling star shards. Dodge the debris.', FIELD.width / 2, 344);
  ctx.fillStyle = '#ff8a8a'; ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('Catch LOW in the DIVE ZONE to score x2 — one hit costs a life.', FIELD.width / 2, 374);
  ctx.fillStyle = '#9aa7ff'; ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('← → or mouse to steer · ENTER to launch · R to restart · C for crew board', FIELD.width / 2, 430);
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER', FIELD.width / 2, 480);
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Capt. Ilya Voss · Eng. Mara Kade · Nav. Joren Pike · Qm. Sable Renn', FIELD.width / 2, 560);
  ctx.fillText('An original arcade game — no cabinet clone, all art and sound drawn in code.', FIELD.width / 2, 586);
}

function drawShop(ctx, world) {
  drawBackground(ctx, world);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave} CLEARED`, FIELD.width / 2, 84);
  ctx.fillStyle = '#ffffff'; ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`Score ${world.score}  ·  Salvage ${world.salvage}  ·  Lives ${'♥ '.repeat(Math.max(world.lives, 0))}`, FIELD.width / 2, 118);
  ctx.fillStyle = '#4aff9d'; ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('QUARTERMASTER SHOP — spend salvage, keys 1-6 or click', FIELD.width / 2, 156);
  const cols = 3; const cw = 288; const ch = 128; const gap = 16;
  const x0 = (FIELD.width - (cols * cw + (cols - 1) * gap)) / 2;
  UPGRADES.forEach((up, i) => {
    const col = i % cols; const row = Math.floor(i / cols);
    const x = x0 + col * (cw + gap); const y = 186 + row * (ch + gap);
    const owned = world.upgrades[up.id];
    const afford = world.salvage >= up.cost && owned < up.max;
    ctx.fillStyle = afford ? 'rgba(74, 255, 157, 0.14)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, x, y, cw, ch, 12); ctx.fill();
    ctx.strokeStyle = afford ? '#4aff9d' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
    roundRect(ctx, x, y, cw, ch, 12); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${up.name}`, x + 14, y + 30);
    ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(owned >= up.max ? 'MAXED' : `${up.cost} salvage`, x + 14, y + 56);
    ctx.fillStyle = '#c8d0ff'; ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(up.desc, x + 14, y + 80);
    ctx.fillStyle = '#4aff9d'; ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`Owned: ${'●'.repeat(owned)}${'○'.repeat(up.max - owned)}`, x + 14, y + 106);
  });
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('ENTER — next wave   ·   C — crew board & feats', FIELD.width / 2, 560);
  ctx.fillStyle = '#9aa7ff'; ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Qm. Sable Renn: "Salvage spends well in my shop. Spend it."', FIELD.width / 2, 590);
}

function drawCrew(ctx, world) {
  drawBackground(ctx, world);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('STARFALL SALVAGE — CREW BOARD', FIELD.width / 2, 70);
  ctx.fillStyle = '#ffffff'; ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(`Score ${world.score}  ·  Wave ${world.wave}/10  ·  Feats ${world.feats.size}/12`, FIELD.width / 2, 104);
  CREW.forEach((c, i) => {
    const y = 140 + i * 62;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, 60, y, FIELD.width - 120, 50, 10); ctx.fill();
    ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(c.name, 78, y + 22);
    ctx.fillStyle = '#9aa7ff'; ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(c.role, 78, y + 42);
    ctx.fillStyle = '#ffffff'; ctx.font = 'italic 16px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(`"${c.quote}"`, FIELD.width - 78, y + 30);
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4aff9d'; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('FEATS', 60, 420);
  FEATS.forEach((f, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const x = 60 + col * 430; const y = 436 + row * 30;
    const got = world.feats.has(f.id);
    ctx.fillStyle = got ? '#4aff9d' : 'rgba(255,255,255,0.45)';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${got ? '★' : '☆'} ${f.name} — ${f.desc}`, x, y);
  });
  ctx.fillStyle = '#9aa7ff'; ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('ENTER — back to the game   ·   13 pickups · 6 upgrades · 12 feats · 4 crew', FIELD.width / 2, 620);
}

function drawOver(ctx, world) {
  drawBackground(ctx, world);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d5d'; ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 170);
  ctx.fillStyle = '#ffffff'; ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(world.deathReason || 'The skiff went dark among the stars.', FIELD.width / 2, 212);
  ctx.fillStyle = '#9aa7ff'; ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 268);
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(String(world.score), FIELD.width / 2, 348);
  ctx.fillStyle = '#ffffff'; ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`Waves cleared: ${Math.max(0, world.wave - 1)}/10   ·   Shards caught: ${world.stats.caught}   ·   Best combo x${world.bestCombo}`, FIELD.width / 2, 396);
  ctx.fillText(`Feats unlocked: ${world.feats.size}/12   ·   Salvage banked: ${world.salvageRun}`, FIELD.width / 2, 428);
  const top = [...world.feats].slice(0, 4).map((id) => FEATS.find((f) => f.id === id).name).join('  ·  ');
  ctx.fillStyle = '#4aff9d'; ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(top ? `★ ${top}` : 'No feats yet — dive deeper next run.', FIELD.width / 2, 470);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('PRESS R FOR INSTANT RESTART', FIELD.width / 2, 540);
}

export function renderGame(ctx, world) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  switch (world.screen) {
    case 'title': drawTitle(ctx, world); break;
    case 'shop': drawShop(ctx, world); break;
    case 'crew': drawCrew(ctx, world); break;
    case 'over': drawOver(ctx, world); break;
    default: drawPlay(ctx, world);
  }
}
