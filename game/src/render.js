// Canvas drawing only: the starfield, the Dive zones, the skiff and pickups, the
// HUD (score on top, lives in a corner, wave number) and every screen (title,
// shop, crew board, pause, game over). It never changes game state.
import { CREW, DIVE, FEATS, FIELD, FONT, PALETTE, UPGRADES, WAVES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SHOP = 'shop';
export const SCREEN_CREW = 'crew';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function padScore(score) {
  return String(Math.max(0, Math.floor(score))).padStart(6, '0');
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 7, 1, 1, 4, 1);
  ctx.bezierCurveTo(6.5, 1, 8, 3, 8, 4.5);
  ctx.bezierCurveTo(8, 3, 9.5, 1, 12, 1);
  ctx.bezierCurveTo(15, 1, 16, 7, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff4d6d' : 'rgba(255,77,109,0.22)';
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { scale: 1, ox: 0, oy: 0, w: 0, h: 0 };

  // Fixed starfield: same stars every run, twinkle by the clock.
  const stars = [];
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 110; i += 1) {
    stars.push({ x: rnd() * FIELD.width, y: rnd() * FIELD.height, r: 0.6 + rnd() * 1.6, p: rnd() * Math.PI * 2 });
  }

  function resize() {
    const w = canvas.clientWidth || 960;
    const h = canvas.clientHeight || 640;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const scale = Math.min(w / FIELD.width, h / FIELD.height);
    view = { scale, ox: (w - FIELD.width * scale) / 2, oy: (h - FIELD.height * scale) / 2, w, h };
  }

  function toLogical(cssX, cssY) {
    return { x: (cssX - view.ox) / view.scale, y: (cssY - view.oy) / view.scale };
  }

  function text(str, x, y, size, color, align = 'center', weight = 700) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function panel(x, y, w, h, fill = PALETTE.panel) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
  }

  function drawBackdrop(now) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of stars) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(now / 900 + star.p));
      ctx.fillStyle = `rgba(255,255,255,${(0.35 + 0.65 * tw).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Nebula wash, low on the field.
    const neb = ctx.createRadialGradient(720, 520, 40, 720, 520, 340);
    neb.addColorStop(0, 'rgba(120,80,220,0.16)');
    neb.addColorStop(1, 'rgba(120,80,220,0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawZones() {
    // Dive zone: the bottom band pays x2.
    ctx.fillStyle = 'rgba(77,255,136,0.06)';
    ctx.fillRect(0, DIVE.deepY, FIELD.width, FIELD.height - DIVE.deepY);
    ctx.strokeStyle = 'rgba(77,255,136,0.35)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, DIVE.deepY);
    ctx.lineTo(FIELD.width, DIVE.deepY);
    ctx.moveTo(0, DIVE.midY);
    ctx.lineTo(FIELD.width, DIVE.midY);
    ctx.stroke();
    ctx.setLineDash([]);
    text('DIVE ZONE x2', FIELD.width - 14, DIVE.deepY + 16, 13, '#4dff88', 'right', 800);
    text('x1.5', FIELD.width - 14, DIVE.midY + 14, 12, 'rgba(255,255,255,0.55)', 'right', 700);
    // Ground.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = 'rgba(255,217,74,0.25)';
    for (let x = 0; x < FIELD.width; x += 48) {
      ctx.fillRect(x, FIELD.groundY, 24, 4);
    }
  }

  function drawShard(item, now) {
    const r = item.radius;
    const spin = Math.sin(now / 350 + item.phase) * 0.35;
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(spin);
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.72, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.45);
    ctx.lineTo(r * 0.3, 0);
    ctx.lineTo(0, r * 0.45);
    ctx.lineTo(-r * 0.3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHazard(item, now) {
    if (item.id === 'mine') {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.strokeStyle = '#ff4d4d';
      ctx.lineWidth = 3;
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2 + item.phase;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * item.radius * 0.7, Math.sin(a) * item.radius * 0.7);
        ctx.lineTo(Math.cos(a) * (item.radius + 6), Math.sin(a) * (item.radius + 6));
        ctx.stroke();
      }
      ctx.fillStyle = '#3a0d12';
      ctx.beginPath();
      ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
      ctx.fill();
      const blink = 0.5 + 0.5 * Math.sin(now / 180 + item.phase);
      ctx.fillStyle = `rgba(255,80,80,${blink.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    // Debris: a tumbling grey shard.
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.phase + item.t * 1.5);
    ctx.fillStyle = '#8b93a3';
    ctx.beginPath();
    ctx.moveTo(-item.radius, -item.radius * 0.5);
    ctx.lineTo(0, -item.radius);
    ctx.lineTo(item.radius, -item.radius * 0.3);
    ctx.lineTo(item.radius * 0.7, item.radius * 0.8);
    ctx.lineTo(-item.radius * 0.6, item.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5c6470';
    ctx.beginPath();
    ctx.moveTo(-item.radius * 0.4, 0);
    ctx.lineTo(item.radius * 0.3, -item.radius * 0.3);
    ctx.lineTo(item.radius * 0.2, item.radius * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const POWER_GLYPH = { magnet: 'M', shield: 'S', slow: 'T', bomb: 'B', life: '+' };

  function drawPower(item, now) {
    const pulse = 1 + 0.12 * Math.sin(now / 200 + item.phase);
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(7,10,24,0.85)';
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(POWER_GLYPH[item.id] ?? '?', 0, 1, 15, item.color, 'center', 800);
    ctx.restore();
  }

  function drawSkiff(state, now) {
    const p = state.player;
    const blink = p.invulnerable > 0 && Math.floor(now / 120) % 2 === 0;
    ctx.save();
    ctx.translate(p.x + p.width / 2, p.y + p.height / 2);
    if (blink) ctx.globalAlpha = 0.35;
    // Engine flame.
    const flame = 10 + 6 * Math.sin(now / 60);
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-14, 8);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-14, -8);
    ctx.closePath();
    ctx.fill();
    // Hull: a sleek arrow.
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.lineTo(6, -13);
    ctx.lineTo(-26, -13);
    ctx.lineTo(-32, 0);
    ctx.lineTo(-26, 13);
    ctx.lineTo(6, 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b1030';
    ctx.beginPath();
    ctx.ellipse(8, 0, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath();
    ctx.ellipse(10, -1, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shield ring while a block is banked.
    if (state.shieldBlocks > 0) {
      ctx.strokeStyle = 'rgba(77,184,255,0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFloats(state) {
    for (const float of state.floats) {
      ctx.globalAlpha = Math.max(0, 1 - float.t);
      text(float.text, float.x, float.y, 15, float.color, 'center', 800);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    // Lives, top-left, as hearts.
    for (let i = 0; i < 5; i += 1) {
      heart(ctx, 28 + i * 30, 30, 20, i < state.lives);
    }
    text('LIVES', 28, 56, 11, PALETTE.muted, 'left', 700);
    // Score, top-centre.
    text(padScore(state.score), FIELD.width / 2, 30, 34, '#ffffff', 'center', 800);
    text(`SALVAGE ${state.salvage}`, FIELD.width / 2, 58, 13, PALETTE.gold, 'center', 700);
    // Wave, top-right.
    const wave = WAVES[state.wave - 1];
    text(`WAVE ${state.wave}/10`, FIELD.width - 24, 26, 24, '#ffffff', 'right', 800);
    text(wave ? wave.name.toUpperCase() : '', FIELD.width - 24, 52, 12, PALETTE.muted, 'right', 700);
    // Wave progress bar under the score.
    const barW = 220;
    const barX = FIELD.width / 2 - barW / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.roundRect(barX, 68, barW, 7, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.roundRect(barX, 68, barW * Math.min(1, state.catchesInWave / state.quota), 7, 3);
    ctx.fill();
    text(`${state.catchesInWave}/${state.quota} SHARDS`, FIELD.width / 2, 84, 11, PALETTE.muted, 'center', 700);
    // Combo + current zone multiplier, left under the lives.
    if (state.combo >= 2) {
      text(`COMBO x${state.combo}`, 28, 84, 15, '#ffd94a', 'left', 800);
    }
    const mult = state._zoneMult ?? 1;
    const multColor = mult === 2 ? '#4dff88' : mult === 1.5 ? '#ffd94a' : 'rgba(255,255,255,0.5)';
    text(mult === 2 ? 'DIVE x2' : mult === 1.5 ? 'ZONE x1.5' : 'ZONE x1', FIELD.width - 24, 84, 15, multColor, 'right', 800);
    // Power timers.
    let ty = 108;
    if (state.magnetTimer > 0) {
      text(`MAGNET ${state.magnetTimer.toFixed(0)}s`, 28, ty, 13, '#4dff88', 'left', 700);
      ty += 20;
    }
    if (state.slowTimer > 0) {
      text(`SLOW-TIME ${state.slowTimer.toFixed(0)}s`, 28, ty, 13, '#c98bff', 'left', 700);
      ty += 20;
    }
    if (state.shieldBlocks > 0) {
      text(`SHIELD x${state.shieldBlocks}`, 28, ty, 13, '#4db8ff', 'left', 700);
    }
    if (best > 0) text(`BEST ${padScore(best)}`, FIELD.width / 2, 102, 11, PALETTE.muted, 'center', 700);
  }

  function drawWorld(state, now, withHud, best) {
    drawBackdrop(now);
    drawZones();
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === 'shard') drawShard(item, now);
      else if (item.kind === 'hazard') drawHazard(item, now);
      else drawPower(item, now);
    }
    drawSkiff(state, now);
    drawFloats(state);
    if (withHud) drawHud(state, best);
  }

  function drawTitle(state, best, now) {
    drawWorld(state, now, false, best);
    ctx.fillStyle = 'rgba(7,10,24,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('STARFALL', FIELD.width / 2, 168, 72, '#ffffff', 'center', 800);
    text('SALVAGE', FIELD.width / 2, 238, 72, PALETTE.gold, 'center', 800);
    text('Catch shards. Dodge debris. Dive low for x2.', FIELD.width / 2, 306, 19, '#ffffff', 'center', 600);
    text('10 waves  ·  13 pickups  ·  6 upgrades  ·  12 feats  ·  4 crew', FIELD.width / 2, 340, 15, PALETTE.muted, 'center', 600);
    const blink = Math.floor(now / 500) % 2 === 0;
    if (blink) text('PRESS ENTER OR CLICK TO START', FIELD.width / 2, 412, 20, '#4dff88', 'center', 800);
    text('Arrows / WASD or mouse to fly  ·  P pause  ·  C crew & feats  ·  R instant restart', FIELD.width / 2, 458, 14, PALETTE.muted, 'center', 600);
    if (best > 0) text(`BEST SCORE ${padScore(best)}`, FIELD.width / 2, 492, 14, PALETTE.gold, 'center', 700);
    text('A salvage run in the starfall belt — original game, art and sound.', FIELD.width / 2, 604, 12, 'rgba(255,255,255,0.4)', 'center', 600);
  }

  function drawShop(state, ui) {
    drawBackdrop(performance.now());
    text('WAVE CLEAR!', FIELD.width / 2, 74, 40, '#4dff88', 'center', 800);
    text(`Wave ${state.wave} cleared — the shop is open`, FIELD.width / 2, 108, 16, '#ffffff', 'center', 600);
    text(`SALVAGE ${state.salvage}`, FIELD.width / 2, 140, 20, PALETTE.gold, 'center', 800);
    const cardW = 288;
    const cardH = 128;
    const gap = 16;
    const x0 = (FIELD.width - (cardW * 3 + gap * 2)) / 2;
    const y0 = 168;
    UPGRADES.forEach((up, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = x0 + col * (cardW + gap);
      const y = y0 + row * (cardH + gap);
      const level = state.upgrades[up.id];
      const price = up.base * (level + 1);
      const maxed = level >= up.max;
      const afford = state.salvage >= price;
      panel(x, y, cardW, cardH, maxed ? '#10152a' : afford ? '#16204a' : PALETTE.panel);
      text(`[${i + 1}] ${up.name}`, x + 16, y + 24, 17, '#ffffff', 'left', 800);
      let pips = '';
      for (let p = 0; p < up.max; p += 1) pips += p < level ? '●' : '○';
      text(pips, x + cardW - 16, y + 24, 15, PALETTE.gold, 'right', 700);
      // Description, wrapped on two lines.
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 13px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const words = up.desc.split(' ');
      let line = '';
      let ly = y + 56;
      for (const word of words) {
        if ((line + ' ' + word).trim().length > 34 && line.length > 0) {
          ctx.fillText(line.trim(), x + 16, ly);
          line = word;
          ly += 17;
        } else {
          line += ' ' + word;
        }
      }
      ctx.fillText(line.trim(), x + 16, ly);
      text(maxed ? 'MAXED' : `${price} SALVAGE`, x + 16, y + cardH - 22, 15, maxed ? PALETTE.muted : afford ? PALETTE.gold : '#ff8a8a', 'left', 800);
    });
    if (ui.shopMsg) text(ui.shopMsg, FIELD.width / 2, 470, 15, '#ff8a8a', 'center', 700);
    const next = state.wave + 1;
    const blink = Math.floor(performance.now() / 500) % 2 === 0;
    if (blink) text(next > 10 ? 'PRESS ENTER TO FINISH' : `PRESS ENTER FOR WAVE ${next}`, FIELD.width / 2, 510, 20, '#4dff88', 'center', 800);
    text('Qm. Sable Renn: "Salvage in, upgrades out. Spend it well."', FIELD.width / 2, 548, 14, PALETTE.muted, 'center', 600);
  }

  function drawCrew(state) {
    drawBackdrop(performance.now());
    text('CREW & FEATS', FIELD.width / 2, 56, 36, '#ffffff', 'center', 800);
    const cardW = 212;
    const gap = 14;
    const x0 = (FIELD.width - (cardW * 4 + gap * 3)) / 2;
    CREW.forEach((member, i) => {
      const x = x0 + i * (cardW + gap);
      panel(x, 92, cardW, 118);
      text(member.name, x + 14, 116, 15, member.color, 'left', 800);
      text(member.role.toUpperCase(), x + 14, 138, 12, PALETTE.muted, 'left', 700);
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 12px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const words = member.quote.split(' ');
      let line = '';
      let ly = 164;
      for (const word of words) {
        if ((line + ' ' + word).trim().length > 26 && line.length > 0) {
          ctx.fillText(line.trim(), x + 14, ly);
          line = word;
          ly += 16;
        } else {
          line += ' ' + word;
        }
      }
      ctx.fillText(line.trim(), x + 14, ly);
    });
    text(`FEATS  ${state.feats.size}/12 UNLOCKED`, FIELD.width / 2, 246, 18, PALETTE.gold, 'center', 800);
    const fw = 288;
    const fh = 52;
    const fx0 = (FIELD.width - (fw * 3 + gap * 2)) / 2;
    const fy0 = 268;
    FEATS.forEach((feat, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = fx0 + col * (fw + gap);
      const y = fy0 + row * (fh + 10);
      const got = state.feats.has(feat.id);
      panel(x, y, fw, fh, got ? '#1c2a12' : '#10152a');
      text(got ? '★ ' + feat.name : '☆ ' + feat.name, x + 12, y + 16, 14, got ? '#ffd94a' : 'rgba(255,255,255,0.65)', 'left', 800);
      text(feat.desc, x + 12, y + 36, 11, got ? '#ffffff' : PALETTE.muted, 'left', 600);
    });
    text('PRESS C OR ESC TO GO BACK', FIELD.width / 2, 612, 14, PALETTE.muted, 'center', 700);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7,10,24,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', FIELD.width / 2, 300, 48, '#ffffff', 'center', 800);
    text('Press P or Enter to keep flying', FIELD.width / 2, 352, 16, PALETTE.muted, 'center', 600);
  }

  function drawOver(state, best) {
    drawBackdrop(performance.now());
    const won = state.won;
    text(won ? 'ALL WAVES CLEARED!' : 'GAME OVER', FIELD.width / 2, 96, 52, won ? '#4dff88' : '#ff4d4d', 'center', 800);
    if (!won) text(state.deathReason, FIELD.width / 2, 140, 17, '#ffffff', 'center', 600);
    else text('The belt is clear. The crew brings the salvage home.', FIELD.width / 2, 140, 17, '#ffffff', 'center', 600);
    text('FINAL SCORE', FIELD.width / 2, 196, 15, PALETTE.muted, 'center', 700);
    text(padScore(state.score), FIELD.width / 2, 240, 56, '#ffffff', 'center', 800);
    if (state.score >= best && state.score > 0) text('NEW BEST!', FIELD.width / 2, 282, 16, PALETTE.gold, 'center', 800);
    const stats = [
      [`Waves cleared`, `${Math.min(state.wave - (won ? 0 : 1), 10)}/10`],
      [`Shards caught`, `${state.shardsCaught}`],
      [`Best combo`, `x${state.maxCombo}`],
      [`Dive catches`, `${state.diveCatches}`],
      [`Gold shards`, `${state.goldCaught}`],
      [`Feats`, `${state.feats.size}/12`],
      [`Salvage earned`, `${state.salvageEarned}`],
      [`Upgrades bought`, `${state.upgradesBought}`],
    ];
    const colW = 200;
    const x0 = FIELD.width / 2 - colW * 2;
    stats.forEach(([label, value], i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const x = x0 + col * colW;
      const y = 330 + row * 56;
      text(label.toUpperCase(), x + colW / 2, y, 11, PALETTE.muted, 'center', 700);
      text(value, x + colW / 2, y + 24, 20, '#ffffff', 'center', 800);
    });
    const blink = Math.floor(performance.now() / 500) % 2 === 0;
    if (blink) text('PRESS R FOR INSTANT RESTART', FIELD.width / 2, 480, 20, '#4dff88', 'center', 800);
    text('ENTER to fly again  ·  C for crew & feats', FIELD.width / 2, 516, 14, PALETTE.muted, 'center', 600);
  }

  function drawBanner(ui, now) {
    if (!ui.banner || now > ui.banner.until) return;
    const alpha = Math.min(1, (ui.banner.until - now) / 300);
    ctx.globalAlpha = alpha;
    panel(FIELD.width / 2 - 260, 116, 520, 64, 'rgba(20,26,51,0.92)');
    text(ui.banner.title, FIELD.width / 2, 138, 20, '#ffffff', 'center', 800);
    text(ui.banner.sub, FIELD.width / 2, 164, 13, PALETTE.gold, 'center', 600);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best, ui, now) {
    resize();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
    state._zoneMult = screen === SCREEN_PLAY ? zoneMultFor(state) : 1;
    if (screen === SCREEN_TITLE) drawTitle(state, best, now);
    else if (screen === SCREEN_SHOP) drawShop(state, ui);
    else if (screen === SCREEN_CREW) drawCrew(state);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else {
      drawWorld(state, now, true, best);
      drawBanner(ui, now);
      if (screen === SCREEN_PAUSED) drawPaused();
    }
    if (ui.featToast && now < ui.featToast.until) {
      ctx.globalAlpha = Math.min(1, (ui.featToast.until - now) / 300);
      panel(FIELD.width / 2 - 180, 560, 360, 40, 'rgba(28,42,18,0.95)');
      text(`FEAT UNLOCKED: ${ui.featToast.name}`, FIELD.width / 2, 580, 15, '#ffd94a', 'center', 800);
      ctx.globalAlpha = 1;
    }
  }

  function zoneMultFor(state) {
    const y = state.player.y + state.player.height / 2;
    if (y >= DIVE.deepY) return DIVE.deepMult;
    if (y >= DIVE.midY) return DIVE.midMult;
    return DIVE.topMult;
  }

  return { draw, toLogical };
}
