// LAST OASIS — the painted overlays. One rule, one clock, one support line per
// corner, three priced cards, and the run ledger. No tutorial banners.
import { W, H, HUD_H, C, SAVE, LEDGER, LEDGER_TOTAL, PICKS, PICK_BONUS, RULE, FONT } from './constants.js';
import {
  text, measure, rr, fillRR, strokeRR, fillEllipse, diamond, sunIcon,
  canopyIcon, wellIcon, repairIcon, rgba, POOL,
} from './art.js';

export function dimWorld(ctx, alpha = 0.7) {
  ctx.fillStyle = `rgba(3,12,23,${alpha})`;
  ctx.fillRect(0, HUD_H, W, H - HUD_H);
}

function panelShadow(ctx) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
}

// ---------------------------------------------------------------- title

export function drawTitle(ctx) {
  text(ctx, 'GUARD THE LAST WATER', 640, 121, {
    size: 13, weight: 800, color: 'rgba(198,240,255,0.88)', spacing: 5.6, align: 'center',
  });

  const tg = ctx.createLinearGradient(0, 136, 0, 194);
  tg.addColorStop(0, '#ffffff');
  tg.addColorStop(0.55, '#fff4d8');
  tg.addColorStop(1, '#ffd88e');
  text(ctx, 'LAST OASIS', 640, 189, {
    size: 68, weight: 900, align: 'center', fill: tg,
    shadow: 26, shadowColor: 'rgba(2,20,40,0.75)',
  });

  // the rule, in the biggest band on the screen after the title
  fillRR(ctx, 262, 200, 756, 60, 30, 'rgba(3,22,40,0.66)');
  strokeRR(ctx, 262, 200, 756, 60, 30, 'rgba(79,227,208,0.42)', 1.6);
  text(ctx, RULE, 640, 240, {
    size: 28.5, weight: 900, color: '#ffffff', align: 'center', spacing: 0.4,
    shadow: 12, shadowColor: 'rgba(0,0,0,0.5)',
  });
}

// ---------------------------------------------------------------- clock

export function drawClock(ctx, seconds) {
  const s = Math.max(0, seconds);
  const labelW = measure(ctx, 'DRY IN', 13.5, 800);
  const valW = measure(ctx, `${s}s`, 27, 900);
  const ringW = 34;
  const gap = 11;
  const total = ringW + gap + labelW + gap + valW;
  const px = 640 - total / 2 - 22;
  const pw = total + 44;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  fillRR(ctx, px, 630, pw, 52, 26, 'rgba(3,17,31,0.90)');
  ctx.restore();
  strokeRR(ctx, px, 630, pw, 52, 26, 'rgba(255,186,96,0.55)', 1.5);

  const cx = px + 22 + 16;
  const cy = 656;
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.stroke();
  const frac = Math.max(0.02, Math.min(1, s / 12));
  ctx.strokeStyle = C.gold;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, 14, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
  sunIcon(ctx, cx, cy, 7.5, 'rgba(255,212,121,0.95)');

  const tx = px + 22 + ringW + gap;
  text(ctx, 'DRY IN', tx, 661, {
    size: 13.5, weight: 800, color: 'rgba(255,222,168,0.9)', spacing: 1.3,
  });
  text(ctx, `${s}s`, tx + labelW + gap, 667, {
    size: 27, weight: 900, color: C.gold,
  });
}

// ---------------------------------------------------------------- support

function supportPill(ctx, anchorX, rightAlign, key, label, accent) {
  const w = 34 + measure(ctx, label, 12.5, 700) + 24;
  const x = rightAlign ? anchorX - w : anchorX;
  fillRR(ctx, x, 676, w, 34, 17, 'rgba(3,17,31,0.80)');
  strokeRR(ctx, x, 676, w, 34, 17, rgba(accent, 0.42), 1.4);
  fillRR(ctx, x + 7, 683, 25, 20, 6, rgba(accent, 0.18));
  strokeRR(ctx, x + 7, 683, 25, 20, 6, rgba(accent, 0.55), 1.1);
  text(ctx, key, x + 19.5, 698, {
    size: 12, weight: 900, color: accent, align: 'center',
  });
  text(ctx, label, x + 41, 698, {
    size: 12.5, weight: 700, color: 'rgba(240,250,255,0.92)',
  });
}

export function drawSupport(ctx) {
  supportPill(ctx, 26, false, 'W', 'DEEP WELL \u00B7 20 SHARDS', C.teal);
  supportPill(ctx, 1254, true, 'C', 'CANOPY REPAIR \u00B7 15 SHARDS', C.gold);
}

// ---------------------------------------------------------------- pick

const CARD_Y = 240;
const CARD_H = 300;
const CARD_W = 340;

export function drawPick(ctx, shards = SAVE.shards) {
  dimWorld(ctx, 0.72);

  panelShadow(ctx);
  fillRR(ctx, 64, 124, 1152, 540, 22, 'rgba(5,23,42,0.96)');
  ctx.restore();
  strokeRR(ctx, 64, 124, 1152, 540, 22, 'rgba(79,227,208,0.30)', 1.6);

  // header
  text(ctx, 'WAVE 6 CLEARED \u00B7 THE OASIS HOLDS', 94, 158, {
    size: 11, weight: 800, color: 'rgba(79,227,208,0.95)', spacing: 3.4,
  });
  text(ctx, 'PICK ONE', 94, 202, {
    size: 34, weight: 900, color: '#ffffff',
  });

  // shards purse
  const purseW = 150;
  fillRR(ctx, 1192 - purseW, 140, purseW, 46, 12, 'rgba(255,255,255,0.07)');
  strokeRR(ctx, 1192 - purseW, 140, purseW, 46, 12, 'rgba(255,255,255,0.16)', 1.2);
  diamond(ctx, 1060, 163, 8.5, 'rgba(126,233,255,0.95)', 'rgba(255,255,255,0.7)');
  text(ctx, String(shards), 1076, 172, { size: 22, weight: 900, color: '#ffffff' });
  text(ctx, 'SHARDS', 1130, 170, {
    size: 10.5, weight: 800, color: 'rgba(222,244,255,0.6)', spacing: 1.6,
  });

  // cards
  for (let i = 0; i < PICKS.length; i++) {
    const pick = PICKS[i];
    const x = 94 + i * (CARD_W + 36);

    const cg = ctx.createLinearGradient(0, CARD_Y, 0, CARD_Y + CARD_H);
    cg.addColorStop(0, 'rgba(12,44,68,0.96)');
    cg.addColorStop(1, 'rgba(7,27,47,0.98)');
    fillRR(ctx, x, CARD_Y, CARD_W, CARD_H, 16, cg);
    strokeRR(ctx, x, CARD_Y, CARD_W, CARD_H, 16, 'rgba(255,255,255,0.15)', 1.4);
    // top accent
    // top accent — the two canopy cards share a colour so they read as a set
    fillRR(ctx, x + 22, CARD_Y + 1, CARD_W - 44, 3, 1.5,
      i === 1 ? 'rgba(255,238,196,0.34)' : rgba(C.teal, 0.8));

    const icon = pick.icon === 'canopy' ? canopyIcon : pick.icon === 'well' ? wellIcon : repairIcon;
    icon(ctx, x + CARD_W / 2, CARD_Y + 56, 34);

    text(ctx, pick.title, x + CARD_W / 2, CARD_Y + 124, {
      size: 21, weight: 900, color: '#ffffff', align: 'center', spacing: 0.6,
    });
    text(ctx, pick.line, x + CARD_W / 2, CARD_Y + 148, {
      size: 12, weight: 700, color: 'rgba(214,238,250,0.66)', align: 'center', spacing: 0.8,
    });

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 28, CARD_Y + 168);
    ctx.lineTo(x + CARD_W - 28, CARD_Y + 168);
    ctx.stroke();

    // price
    const costStr = String(pick.cost);
    const costW = measure(ctx, costStr, 34, 900);
    const shW = measure(ctx, 'SHARDS', 10.5, 800);
    const groupW = costW + 9 + shW;
    const gx = x + CARD_W / 2 - groupW / 2;
    text(ctx, costStr, gx, CARD_Y + 214, { size: 34, weight: 900, color: C.gold });
    text(ctx, 'SHARDS', gx + costW + 9, CARD_Y + 211, {
      size: 10.5, weight: 800, color: 'rgba(255,222,168,0.72)', spacing: 1.5,
    });

    // pick button
    fillRR(ctx, x + 26, CARD_Y + 236, CARD_W - 52, 40, 20, 'rgba(79,227,208,0.13)');
    strokeRR(ctx, x + 26, CARD_Y + 236, CARD_W - 52, 40, 20, 'rgba(79,227,208,0.52)', 1.4);
    text(ctx, `PICK   [ ${i + 1} ]`, x + CARD_W / 2, CARD_Y + 262, {
      size: 13.5, weight: 900, color: '#a9fff2', align: 'center', spacing: 1.2,
    });
  }

  // set bonus ribbon
  fillRR(ctx, 296, 566, 688, 46, 10, 'rgba(255,212,121,0.10)');
  strokeRR(ctx, 296, 566, 688, 46, 10, 'rgba(255,212,121,0.45)', 1.4);
  text(ctx, `SET BONUS \u00B7 ${PICK_BONUS}`, 640, 596, {
    size: 15.5, weight: 800, color: '#ffe6b0', align: 'center', spacing: 0.6,
  });
}

// ---------------------------------------------------------------- game over

export function drawGameOver(ctx) {
  dimWorld(ctx, 0.78);

  panelShadow(ctx);
  fillRR(ctx, 300, 116, 680, 556, 20, 'rgba(4,18,33,0.97)');
  ctx.restore();
  strokeRR(ctx, 300, 116, 680, 556, 20, 'rgba(255,140,110,0.28)', 1.6);

  text(ctx, 'LAST OASIS \u00B7 WAVE 6', 640, 150, {
    size: 10.5, weight: 800, color: 'rgba(255,170,140,0.9)', spacing: 4, align: 'center',
  });
  text(ctx, 'GAME OVER \u2014 OASIS DRY', 640, 197, {
    size: 36, weight: 900, color: '#ffffff', align: 'center', shadow: 14,
  });

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(344, 220);
  ctx.lineTo(936, 220);
  ctx.stroke();

  text(ctx, 'FINAL SCORE', 640, 250, {
    size: 10.5, weight: 800, color: 'rgba(222,244,255,0.55)', spacing: 4, align: 'center',
  });
  const sg = ctx.createLinearGradient(0, 258, 0, 300);
  sg.addColorStop(0, '#fff6da');
  sg.addColorStop(1, '#ffc95e');
  text(ctx, LEDGER_TOTAL.toLocaleString('en-US'), 640, 302, {
    size: 54, weight: 900, fill: sg, align: 'center', shadow: 18,
  });
  text(ctx, `WAVE 6 OF 12 \u00B7 BEST ${SAVE.best.toLocaleString('en-US')} \u00B7 RUNS ${SAVE.runs}`, 640, 326, {
    size: 12, weight: 600, color: 'rgba(214,238,250,0.55)', align: 'center',
  });

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(344, 344);
  ctx.lineTo(936, 344);
  ctx.stroke();

  text(ctx, 'RUN LEDGER', 344, 370, {
    size: 10, weight: 800, color: 'rgba(79,227,208,0.85)', spacing: 2.2,
  });
  text(ctx, 'POINTS', 936, 370, {
    size: 10, weight: 800, color: 'rgba(222,244,255,0.45)', spacing: 2.2, align: 'right',
  });

  let y = 396;
  for (const [name, points] of LEDGER) {
    text(ctx, name, 344, y, { size: 14.5, weight: 700, color: 'rgba(238,249,255,0.90)' });
    const nw = measure(ctx, name, 14.5, 700);
    ctx.save();
    ctx.setLineDash([2, 5]);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(344 + nw + 12, y - 4);
    ctx.lineTo(898, y - 4);
    ctx.stroke();
    ctx.restore();
    text(ctx, points.toLocaleString('en-US'), 936, y, {
      size: 15.5, weight: 800, color: '#ffffff', align: 'right',
    });
    y += 27;
  }

  ctx.strokeStyle = 'rgba(255,212,121,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(344, 578);
  ctx.lineTo(936, 578);
  ctx.stroke();

  text(ctx, 'TOTAL', 344, 606, { size: 15, weight: 800, color: '#ffffff', spacing: 1.4 });
  text(ctx, LEDGER_TOTAL.toLocaleString('en-US'), 936, 606, {
    size: 22, weight: 900, color: C.gold, align: 'right',
  });

  fillRR(ctx, 520, 618, 240, 30, 15, 'rgba(79,227,208,0.12)');
  strokeRR(ctx, 520, 618, 240, 30, 15, 'rgba(79,227,208,0.5)', 1.2);
  text(ctx, `OASIS LV ${SAVE.level} HELD`, 640, 638, {
    size: 13, weight: 800, color: C.teal, align: 'center', spacing: 1.2,
  });
}

// ---------------------------------------------------------------- moment

export function drawMomentPanel(ctx, from, to) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  fillRR(ctx, 62, 126, 604, 108, 14, 'rgba(4,15,27,0.92)');
  ctx.restore();
  strokeRR(ctx, 62, 126, 604, 108, 14, 'rgba(255,120,90,0.35)', 1.4);
  ctx.fillStyle = C.red;
  ctx.fillRect(62, 126, 5, 108);
  fillRR(ctx, 62, 126, 5, 108, 2.5, C.red);

  text(ctx, 'THE DUST DEVIL', 88, 154, {
    size: 10.5, weight: 800, color: 'rgba(255,150,124,0.95)', spacing: 3,
  });
  text(ctx, `DEVIL DRINKS \u2014 WATER ${from}% to ${to}%`, 88, 188, {
    size: 22, weight: 900, color: '#ffffff',
  });
  text(ctx, 'CANOPY RACING TO COVER \u2014 DRY IN 5s', 88, 214, {
    size: 12.5, weight: 800, color: C.gold, spacing: 0.6,
  });
}
