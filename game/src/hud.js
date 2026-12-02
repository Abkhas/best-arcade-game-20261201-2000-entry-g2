// LAST OASIS — the frozen HUD strip. Every value here comes from SAVE, so all
// four screenshots report the same career numbers.
import { W, C, FONT, FONT_MONO } from './constants.js';
import {
  text, fillRR, strokeRR, heart, diamond, sunIcon, spiralIcon, rgba,
} from './art.js';

const DIM = 'rgba(222,244,255,0.55)';
const LABEL_SIZE = 10.5;

function label(ctx, str, x, y) {
  text(ctx, str, x, y, {
    size: LABEL_SIZE, weight: 800, color: DIM, spacing: 1.5,
  });
}

export function drawHud(ctx, d) {
  // backdrop
  const g = ctx.createLinearGradient(0, 0, 0, 96);
  g.addColorStop(0, '#05182b');
  g.addColorStop(0.62, '#072338');
  g.addColorStop(1, '#0a2c44');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 96);

  // hairline top and glowing bottom edge
  ctx.fillStyle = 'rgba(79,227,208,0.30)';
  ctx.fillRect(0, 0, W, 1.5);
  const eg = ctx.createLinearGradient(0, 92, 0, 99);
  eg.addColorStop(0, 'rgba(79,227,208,0)');
  eg.addColorStop(0.7, 'rgba(79,227,208,0.55)');
  eg.addColorStop(1, 'rgba(79,227,208,0.10)');
  ctx.fillStyle = eg;
  ctx.fillRect(0, 92, W, 7);
  ctx.fillStyle = 'rgba(79,227,208,0.75)';
  ctx.fillRect(0, 95, W, 1.6);

  // ---- left: wave + board name
  text(ctx, `WAVE ${d.wave} OF ${d.waves}`, 28, 22, {
    size: 13.5, weight: 800, color: C.teal, spacing: 1.7,
  });
  text(ctx, `\u201C${d.board}\u201D`, 28, 47, {
    size: 18, weight: 800, color: '#ffffff', shadow: 8,
  });

  // ---- centre: score
  text(ctx, 'SCORE', 660, 17, {
    size: 10.5, weight: 800, color: DIM, spacing: 3.4, align: 'center',
  });
  text(ctx, d.score.toLocaleString('en-US'), 660, 56, {
    size: 40, weight: 900, color: '#ffffff', align: 'center', shadow: 14,
  });

  // ---- right: best, runs, timer
  text(ctx, `BEST ${d.best.toLocaleString('en-US')}`, 1252, 25, {
    size: 13, weight: 700, color: DIM, align: 'right',
  });
  text(ctx, `RUNS ${d.runs}`, 1252, 43, {
    size: 12.5, weight: 600, color: 'rgba(222,244,255,0.45)', align: 'right',
  });
  text(ctx, 'CLOCK', 1252, 62, {
    size: 9.5, weight: 800, color: 'rgba(222,244,255,0.42)', align: 'right', spacing: 1.6,
  });
  text(ctx, d.timer, 1252, 88, {
    size: 24, weight: 800, color: '#ffffff', align: 'right', family: FONT_MONO,
  });

  // ---- row two: lives
  label(ctx, 'LIVES', 28, 68);
  for (let i = 0; i < 4; i++) {
    const alive = i < d.lives;
    heart(ctx, 36 + i * 21, 86.5, 7.2,
      alive ? 'rgba(255,94,104,0.95)' : 'rgba(255,255,255,0.10)',
      alive ? 'rgba(255,180,170,0.85)' : 'rgba(255,255,255,0.22)');
  }

  // ---- shards
  label(ctx, 'SHARDS', 122, 68);
  diamond(ctx, 130, 84.5, 7.4, 'rgba(126,233,255,0.95)', 'rgba(255,255,255,0.7)');
  text(ctx, String(d.shards), 143, 90, { size: 16, weight: 900, color: '#ffffff' });

  // ---- water
  label(ctx, 'WATER', 200, 68);
  const barW = 126;
  fillRR(ctx, 200, 77, barW, 12, 6, 'rgba(255,255,255,0.12)');
  const wf = Math.max(0, Math.min(1, d.waterPct / 100));
  if (wf > 0.005) {
    const wg = ctx.createLinearGradient(200, 0, 200 + barW, 0);
    wg.addColorStop(0, '#0b7f9b');
    wg.addColorStop(0.6, '#34d8cd');
    wg.addColorStop(1, '#8ffff0');
    fillRR(ctx, 200, 77, Math.max(8, barW * wf), 12, 6, wg);
  }
  strokeRR(ctx, 200, 77, barW, 12, 6, 'rgba(255,255,255,0.22)', 1);
  text(ctx, `${d.waterPct}%`, 334, 89, {
    size: 15.5, weight: 900, color: wf < 0.45 ? C.gold : '#8ffff0',
  });

  // ---- oasis level + multiplier
  label(ctx, 'OASIS', 404, 68);
  text(ctx, `LV ${d.level}`, 404, 90, { size: 16.5, weight: 900, color: C.gold });
  fillRR(ctx, 456, 75, 46, 17, 8.5, 'rgba(255,212,121,0.96)');
  text(ctx, `\u00D7${d.multiplier}`, 479, 88, {
    size: 12.5, weight: 900, color: '#3a250a', align: 'center',
  });

  // ---- boss hp
  label(ctx, `BOSS HP ${d.bossHp}/${d.bossMaxHp}`, 526, 68);
  for (let i = 0; i < d.bossMaxHp; i++) {
    const on = i < d.bossHp;
    fillRR(ctx, 526 + i * 16, 77, 13, 11, 2.5,
      on ? 'rgba(255,124,86,0.95)' : 'rgba(255,255,255,0.10)');
    if (!on) strokeRR(ctx, 526 + i * 16, 77, 13, 11, 2.5, 'rgba(255,255,255,0.18)', 1);
  }

  // ---- devil telegraph
  label(ctx, 'DUST DEVIL', 662, 68);
  spiralIcon(ctx, 670, 85, 8.5, 'rgba(240,190,120,0.95)');
  text(ctx, `DRINKS IN ${d.devilIn}s`, 684, 90, {
    size: 15, weight: 800, color: C.ochreLight,
  });

  // ---- sunflares
  label(ctx, 'SUNFLARES', 846, 68);
  sunIcon(ctx, 854, 84, 8, 'rgba(255,200,110,0.95)');
  text(ctx, d.flares, 868, 89, {
    size: 14, weight: 700, color: 'rgba(255,222,170,0.95)',
  });
}
