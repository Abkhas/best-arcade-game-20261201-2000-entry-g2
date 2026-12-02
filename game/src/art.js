// LAST OASIS — canvas art library. Every pixel is drawn at runtime from these
// pure functions so screenshots are live-canvas renders, never composites.
import { W, H, C, FONT, FONT_MONO } from './constants.js';

export const POOL = { cx: 660, cy: 530, rx: 320, ry: 92 };
export const HUD_H = 96;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;

// tiny deterministic PRNG so every render is identical
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function hex(h) {
  const n = h.replace('#', '');
  const v = parseInt(n.length === 3 ? n.split('').map((c) => c + c).join('') : n, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  const c = (i) => Math.round(lerp(A[i], B[i], clamp(t, 0, 1)));
  return `rgb(${c(0)},${c(1)},${c(2)})`;
}

export function rgba(a, alpha) {
  const [r, g, b] = hex(a);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}

export function fillEllipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ellipse(ctx, x, y, rx, ry, rot);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function rr(ctx, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.lineTo(x + w - q, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + q);
  ctx.lineTo(x + w, y + h - q);
  ctx.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
  ctx.lineTo(x + q, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - q);
  ctx.lineTo(x, y + q);
  ctx.quadraticCurveTo(x, y, x + q, y);
  ctx.closePath();
}

export function fillRR(ctx, x, y, w, h, r, fill) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRR(ctx, x, y, w, h, r, stroke, width = 1.5) {
  rr(ctx, x, y, w, h, r);
  ctx.lineWidth = width;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

export function setFont(ctx, size, weight = 700, family = FONT) {
  ctx.font = `${weight} ${size}px ${family}`;
}

// Draw text with optional shadow + alignment. Returns the measured width.
export function text(ctx, str, x, y, o = {}) {
  const {
    size = 16, weight = 700, color = '#ffffff', align = 'left',
    baseline = 'alphabetic', family = FONT, alpha = 1,
    shadow = 0, shadowColor = 'rgba(0,10,20,0.55)', spacing = 0,
  } = o;
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = spacing ? 'left' : align;
  ctx.textBaseline = baseline;
  ctx.globalAlpha = alpha;
  if (shadow) { ctx.shadowColor = shadowColor; ctx.shadowBlur = shadow; }
  ctx.fillStyle = o.fill || color;
  let w;
  if (spacing) {
    w = 0;
    for (const ch of str) w += ctx.measureText(ch).width + spacing;
    w -= spacing;
    let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    for (const ch of str) {
      ctx.fillText(ch, cx, y);
      cx += ctx.measureText(ch).width + spacing;
    }
  } else {
    w = ctx.measureText(str).width;
    ctx.fillText(str, x, y);
  }
  ctx.restore();
  return w;
}

export function measure(ctx, str, size, weight = 700, family = FONT) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}

export function heart(ctx, x, y, s, fill, stroke) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.94);
  ctx.bezierCurveTo(x - s * 1.12, y + s * 0.16, x - s * 0.5, y - s * 0.6, x, y - s * 0.12);
  ctx.bezierCurveTo(x + s * 0.5, y - s * 0.6, x + s * 1.12, y + s * 0.16, x, y + s * 0.94);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
  ctx.restore();
}

export function diamond(ctx, x, y, r, fill, stroke) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.8, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.8, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x, y + r);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function sunIcon(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, r * 0.14);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- world

export function drawSky(ctx, t = 0) {
  const g = ctx.createLinearGradient(0, HUD_H, 0, 452);
  g.addColorStop(0, C.skyTop);
  g.addColorStop(0.30, C.skyMid);
  g.addColorStop(0.72, C.skyLow);
  g.addColorStop(1, C.skyHaze);
  ctx.fillStyle = g;
  ctx.fillRect(0, HUD_H, W, 452 - HUD_H);

  // soft high cloud bands
  ctx.save();
  ctx.globalAlpha = 0.30;
  for (let i = 0; i < 3; i++) {
    const y = 168 + i * 44;
    const w = 300 - i * 40;
    fillEllipse(ctx, 210 + i * 120, y, w, 11 - i * 2, 'rgba(255,255,255,0.35)');
    fillEllipse(ctx, 300 + i * 120, y + 5, w * 0.6, 7, 'rgba(255,255,255,0.28)');
  }
  ctx.restore();

  // heat shimmer low over the dunes
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const y = 372 + i * 11;
    const a = 0.045 + (i % 2) * 0.02;
    fillEllipse(ctx, 620 + Math.sin(t * 0.4 + i) * 20, y, 380 - i * 26, 3.4, `rgba(255,255,255,${a})`);
  }
  ctx.restore();
}

export function drawSun(ctx, x, y, r) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  let g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 5.4);
  g.addColorStop(0, 'rgba(255,246,209,0.55)');
  g.addColorStop(0.30, 'rgba(255,230,150,0.24)');
  g.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(255,247,214,0.30)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.22;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r + 14), y + Math.sin(a) * (r + 14));
    ctx.lineTo(x + Math.cos(a) * (r + 44), y + Math.sin(a) * (r + 44));
    ctx.stroke();
  }
  const g2 = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.15, x, y, r);
  g2.addColorStop(0, '#fffbe8');
  g2.addColorStop(0.55, '#ffeaa0');
  g2.addColorStop(1, '#ffcf5e');
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Two incoming sunflares: thin burning streaks arcing down toward the oasis.
export function drawSunflares(ctx, t = 0) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const flares = [
    { x: 216, y: 198, len: 118, ang: 3.86, s: 1.0, ph: 0 },
    { x: 146, y: 246, len: 92, ang: 3.74, s: 0.74, ph: 1.9 },
  ];
  for (const f of flares) {
    const wob = Math.sin(t * 2.1 + f.ph) * 6;
    const tx = f.x + Math.cos(f.ang) * f.len;
    const ty = f.y + Math.sin(f.ang) * f.len + wob;
    const mx = (f.x + tx) / 2 + 12 * f.s;
    const my = (f.y + ty) / 2 - 14 * f.s;

    // burning tail
    const g = ctx.createLinearGradient(f.x, f.y, tx, ty);
    g.addColorStop(0, 'rgba(255,248,214,0.95)');
    g.addColorStop(0.3, 'rgba(255,172,72,0.55)');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.strokeStyle = g;
    ctx.lineCap = 'round';
    ctx.lineWidth = 17 * f.s;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.quadraticCurveTo(mx, my, tx, ty);
    ctx.stroke();

    // white-hot core of the trail
    ctx.strokeStyle = 'rgba(255,253,238,0.9)';
    ctx.lineWidth = 4.6 * f.s;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.quadraticCurveTo(mx + 4, my + 4, tx + 10, ty + 5);
    ctx.stroke();

    // burning head with corona
    const r = 17 * f.s;
    const gg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
    gg.addColorStop(0, 'rgba(255,255,248,1)');
    gg.addColorStop(0.26, 'rgba(255,232,160,0.95)');
    gg.addColorStop(0.6, 'rgba(255,150,60,0.42)');
    gg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
    ctx.fill();

    // four-point sparkle so it reads as a flare, not a scratch
    ctx.strokeStyle = 'rgba(255,250,228,0.7)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(f.x - r * 1.45, f.y);
    ctx.lineTo(f.x + r * 1.45, f.y);
    ctx.moveTo(f.x, f.y - r * 1.05);
    ctx.lineTo(f.x, f.y + r * 1.05);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDunes(ctx) {
  ctx.save();
  // far dune ridge
  ctx.beginPath();
  ctx.moveTo(0, 400);
  ctx.bezierCurveTo(180, 384, 330, 402, 470, 396);
  ctx.bezierCurveTo(620, 390, 720, 412, 860, 404);
  ctx.bezierCurveTo(980, 397, 1090, 378, 1200, 396);
  ctx.bezierCurveTo(1240, 402, 1262, 404, 1280, 402);
  ctx.lineTo(1280, 470);
  ctx.lineTo(0, 470);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 384, 0, 470);
  g.addColorStop(0, '#ecd0a0');
  g.addColorStop(1, '#e2bf8c');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 400);
  ctx.bezierCurveTo(180, 384, 330, 402, 470, 396);
  ctx.bezierCurveTo(620, 390, 720, 412, 860, 404);
  ctx.bezierCurveTo(980, 397, 1090, 378, 1200, 396);
  ctx.stroke();

  // mid dune band
  ctx.beginPath();
  ctx.moveTo(0, 434);
  ctx.bezierCurveTo(160, 418, 300, 446, 460, 436);
  ctx.bezierCurveTo(640, 426, 760, 452, 920, 440);
  ctx.bezierCurveTo(1080, 428, 1180, 448, 1280, 438);
  ctx.lineTo(1280, 500);
  ctx.lineTo(0, 500);
  ctx.closePath();
  ctx.fillStyle = '#f0d9ae';
  ctx.fill();

  // dune shading scoops
  ctx.globalAlpha = 0.20;
  fillEllipse(ctx, 300, 454, 210, 12, '#a8824a');
  fillEllipse(ctx, 980, 462, 240, 13, '#a8824a');
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawSand(ctx) {
  const g = ctx.createLinearGradient(0, 440, 0, H);
  g.addColorStop(0, C.sandLight);
  g.addColorStop(0.35, C.sandMid);
  g.addColorStop(1, C.sandDark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 448);
  ctx.bezierCurveTo(260, 432, 470, 456, 660, 450);
  ctx.bezierCurveTo(860, 444, 1060, 428, 1280, 444);
  ctx.lineTo(1280, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // wind ripples drawn as thin arcs, denser toward the bottom
  ctx.save();
  const rnd = rng(77);
  for (let i = 0; i < 26; i++) {
    const y = 470 + i * 9.5;
    const x = rnd() * 1180 - 40;
    const w = 90 + rnd() * 210;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 3.5, x + w, y + 1);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,0.34)' : 'rgba(196,158,104,0.24)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

// grass tufts and pebbles around the pool bank
export function drawBankDetails(ctx) {
  ctx.save();
  const tufts = [
    [318, 470, 1], [352, 610, 0.9], [986, 466, 0.85], [1030, 614, 1.05],
    [300, 560, 0.7], [1058, 540, 0.8], [420, 632, 0.75], [900, 648, 0.8],
  ];
  for (const [x, y, s] of tufts) {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 3, y);
      ctx.quadraticCurveTo(x + i * 9, y - 16 * s, x + i * 15 + (i > 0 ? 4 : -4), y - 26 * s);
      ctx.strokeStyle = i % 2 ? 'rgba(52,132,66,0.95)' : 'rgba(86,170,84,0.95)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- water

// frac = water fraction 0..1. shade = {l, r} canopy coverage in pool space.
export function drawPool(ctx, frac, shade, t = 0) {
  const { cx, cy, rx, ry } = POOL;
  const f = clamp(frac, 0, 1);
  const wet = f > 0.055;
  const dry = clamp((0.70 - f) / 0.34, 0, 1);
  const rxw = rx * Math.pow(clamp(f, 0, 1), 0.5);
  const ryw = ry * Math.pow(clamp(f, 0, 1), 0.62);

  ctx.save();

  // damp halo on the sand
  fillEllipse(ctx, cx, cy + 8, rx + 46, ry + 26, 'rgba(124,94,54,0.15)');

  // the exposed mud bed
  const bed = ctx.createLinearGradient(0, cy - ry - 10, 0, cy + ry + 10);
  bed.addColorStop(0, mix('#d3b07c', '#ac8b5b', dry));
  bed.addColorStop(1, mix('#b18f5e', '#8e7245', dry));
  fillEllipse(ctx, cx, cy, rx + 13, ry + 11, bed);
  // sand spilling over the rim: no hard coping edge
  ctx.save();
  const srnd = rng(517);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + srnd() * 0.2;
    fillEllipse(
      ctx,
      cx + Math.cos(a) * (rx + 9),
      cy + Math.sin(a) * (ry + 8),
      16 + srnd() * 26,
      6 + srnd() * 9,
      `rgba(${216 - srnd() * 20},${184 - srnd() * 18},${140 - srnd() * 16},0.75)`,
      Math.sin(a) * 0.2,
    );
  }
  ctx.restore();

  // cracked ring between the water line and the bed edge
  if (wet) {
    ctx.save();
    const rnd = rng(913);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + 0.09;
      const inner = 1.012;
      const outer = 1.12 + rnd() * 0.14;
      const jx = Math.sin(a * 3.1) * 5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rxw * inner, cy + Math.sin(a) * ryw * inner);
      ctx.lineTo(cx + Math.cos(a) * rxw * 1.06 + jx, cy + Math.sin(a) * ryw * 1.06 - jx * 0.4);
      ctx.lineTo(cx + Math.cos(a) * rxw * outer, cy + Math.sin(a) * ryw * outer);
      ctx.strokeStyle = 'rgba(116,86,46,0.24)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  if (wet) {
    // wet sand rim
    fillEllipse(ctx, cx, cy, rxw + 11, ryw + 9, mix('#c39b64', '#a07f4e', dry));
    // dark damp band right at the waterline gives the pool depth
    fillEllipse(ctx, cx, cy, rxw + 2, ryw + 2, mix('rgba(20,96,96,0.18)', 'rgba(96,78,40,0.26)', dry));

    // water body
    const wTop = mix('#7ffbe8', '#fff3c8', dry);
    const wMid = mix('#25d3d8', '#f0b64e', dry);
    const wDeep = mix('#0f8fa8', '#b08a34', dry);
    const g = ctx.createRadialGradient(
      cx - rxw * 0.34, cy - ryw * 0.5, 6,
      cx, cy + ryw * 0.2, rxw * 1.12,
    );
    g.addColorStop(0, wTop);
    g.addColorStop(0.46, wMid);
    g.addColorStop(1, wDeep);
    fillEllipse(ctx, cx, cy, rxw, ryw, g);

    // palm reflections hugging the banks
    ctx.save();
    ellipse(ctx, cx, cy, rxw, ryw);
    ctx.clip();
    ctx.globalAlpha = 0.16 * (1 - dry);
    const refl = mix('#0f6b45', '#8a6f3c', dry);
    fillEllipse(ctx, cx - rxw * 0.8, cy + ryw * 0.1, rxw * 0.16, ryw * 0.9, refl);
    fillEllipse(ctx, cx + rxw * 0.82, cy + ryw * 0.1, rxw * 0.14, ryw * 0.8, refl);
    ctx.globalAlpha = 1;

    // canopy shade band
    if (shade && shade.r > shade.l) {
      const x0 = cx - rxw + shade.l * 2 * rxw;
      const x1 = cx - rxw + shade.r * 2 * rxw;
      const feather = 72;
      const span = (x1 + feather) - (x0 - feather);
      const sg = ctx.createLinearGradient(x0 - feather, 0, x1 + feather, 0);
      sg.addColorStop(0, 'rgba(2,36,58,0)');
      sg.addColorStop(feather / span, 'rgba(10,54,72,0.19)');
      sg.addColorStop((feather + (x1 - x0)) / span, 'rgba(10,54,72,0.19)');
      sg.addColorStop(1, 'rgba(2,36,58,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(x0 - feather, cy - ryw - 2, x1 - x0 + feather * 2, ryw * 2 + 4);

      // warm bounce just beyond the shade edge reads as open sun on the water
      const rg = ctx.createLinearGradient(x1 - 6, 0, x1 + 46, 0);
      rg.addColorStop(0, 'rgba(255,246,196,0.20)');
      rg.addColorStop(1, 'rgba(255,246,196,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(x1 - 6, cy - ryw, 52, ryw * 2);
    }
    ctx.restore();

    // surface shimmer: a few short arcs, never concentric rings
    ctx.save();
    ctx.strokeStyle = 'rgba(232,255,250,0.20)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const yy = cy - ryw * 0.5 + i * ryw * 0.32;
      const xx = cx - rxw * 0.5 + i * rxw * 0.28;
      ctx.beginPath();
      ctx.ellipse(xx, yy, rxw * (0.16 + i * 0.02), ryw * 0.1, -0.03, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    }
    ctx.restore();

    // specular glint on the sunlit half
    ctx.save();
    ctx.globalAlpha = 0.34;
    fillEllipse(ctx, cx + rxw * 0.44, cy - ryw * 0.42, rxw * 0.1, ryw * 0.06, 'rgba(255,255,255,0.8)', -0.05);
    ctx.restore();

    // sun glitter, tiny and sparse
    ctx.save();
    const rnd = rng(4242);
    for (let i = 0; i < 5; i++) {
      const a = rnd() * Math.PI * 2;
      const rr2 = 0.25 + rnd() * 0.55;
      const sx = cx + Math.cos(a) * rxw * rr2;
      const sy = cy + Math.sin(a) * ryw * rr2;
      const sw = 1.6 + rnd() * 3.4;
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, sw, sw * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // soft waterline highlight across the top
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rxw, ryw, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  } else {
    // bone dry: cracks across the whole bed, a last damp stain
    ctx.save();
    fillEllipse(ctx, cx, cy + 4, rxw * 0.72, ryw * 0.62, 'rgba(104,86,56,0.30)');
    const rnd = rng(31);
    ctx.strokeStyle = 'rgba(96,72,40,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 8);
      for (let s = 1; s <= 3; s++) {
        ctx.lineTo(
          cx + Math.cos(a + (rnd() - 0.5) * 0.3) * (26 + s * 44),
          cy + Math.sin(a + (rnd() - 0.5) * 0.3) * (12 + s * 20),
        );
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

// Reed clumps on the damp rim — the detail that says oasis, not swimming pool.
export function drawReeds(ctx, specs) {
  for (const sp of specs) {
    const { x, y, h, lean = 0, n = 7, seed = 1 } = sp;
    const rnd = rng(seed);
    ctx.save();
    ctx.lineCap = 'round';
    fillEllipse(ctx, x, y + 3, 24, 7, 'rgba(74,64,38,0.22)');
    for (let i = 0; i < n; i++) {
      const off = (rnd() - 0.5) * 30;
      const hh = h * (0.55 + rnd() * 0.55);
      const bend = (rnd() - 0.5) * 0.9 + lean;
      ctx.beginPath();
      ctx.moveTo(x + off, y);
      ctx.quadraticCurveTo(
        x + off + bend * hh * 0.22, y - hh * 0.58,
        x + off + bend * hh * 0.95, y - hh,
      );
      ctx.strokeStyle = mix('#1d6a33', '#93b257', rnd());
      ctx.lineWidth = 2 + rnd() * 2.2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- palms

const PALM = { dark: '#1d6b30', mid: '#2f9a45', light: '#63c95f', trunk: '#7a5733', trunkHi: '#b08a52' };

function cubicPoint(p0, p1, p2, p3, u) {
  const v = 1 - u;
  const a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u;
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
  ];
}

export function drawPalm(ctx, x, baseY, h, lean, seed) {
  const rnd = rng(seed * 7919 + 17);
  const topX = x + lean * h * 0.52;
  const topY = baseY - h;
  const p0 = [x, baseY];
  const p1 = [x + lean * h * 0.1, baseY - h * 0.42];
  const p2 = [topX - lean * h * 0.12, baseY - h * 0.82];
  const p3 = [topX, topY];

  ctx.save();
  // ground shadow
  ctx.globalAlpha = 0.16;
  fillEllipse(ctx, x + lean * 26, baseY + 4, h * 0.3, h * 0.06, '#7a5a2a', lean * 0.2);
  ctx.globalAlpha = 1;

  // trunk, sampled so it can taper
  const steps = 18;
  let prev = cubicPoint(p0, p1, p2, p3, 0);
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    const pt = cubicPoint(p0, p1, p2, p3, u);
    const w = lerp(h * 0.062, h * 0.022, u);
    ctx.beginPath();
    ctx.moveTo(prev[0], prev[1]);
    ctx.lineTo(pt[0], pt[1]);
    ctx.strokeStyle = i % 2 ? PALM.trunk : '#6b4b2c';
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.moveTo(pt[0] - w * 0.42, pt[1]);
      ctx.lineTo(pt[0] + w * 0.42, pt[1]);
      ctx.strokeStyle = 'rgba(58,38,20,0.6)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    prev = pt;
  }
  // trunk rim light
  ctx.beginPath();
  ctx.moveTo(p0[0] - h * 0.03, p0[1]);
  ctx.quadraticCurveTo(p1[0] - h * 0.03, p1[1], topX - h * 0.014, topY);
  ctx.strokeStyle = PALM.trunkHi;
  ctx.lineWidth = Math.max(1.6, h * 0.012);
  ctx.stroke();

  // crown
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * 1.04 + (i / (n - 1)) * Math.PI * 1.16;
    const L = (86 + rnd() * 58) * (h / 230);
    const ex = topX + Math.cos(a) * L;
    const ey = topY + Math.sin(a) * L * 0.6 + L * 0.34;
    const mx = topX + Math.cos(a) * L * 0.5;
    const my = topY + Math.sin(a) * L * 0.26 - L * 0.2;
    const lift = i % 2 ? 0.9 : 1.06;
    const drawFrond = (width, color) => {
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(mx, my * lift, ex, ey);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.stroke();
    };
    drawFrond(h * 0.045, PALM.dark);
    drawFrond(h * 0.026, PALM.mid);
    drawFrond(h * 0.011, PALM.light);
    // leaflets
    ctx.strokeStyle = 'rgba(28,104,44,0.85)';
    ctx.lineWidth = 1.5;
    for (let k = 1; k <= 5; k++) {
      const u = 0.2 + k * 0.15;
      const px = (1 - u) * (1 - u) * topX + 2 * (1 - u) * u * mx + u * u * ex;
      const py = (1 - u) * (1 - u) * topY + 2 * (1 - u) * u * (my * lift) + u * u * ey;
      const tick = h * 0.05 * (1 - u * 0.4);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a + 1.2) * tick, py + Math.sin(a + 1.2) * tick * 0.6);
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a - 1.2) * tick, py + Math.sin(a - 1.2) * tick * 0.6);
      ctx.stroke();
    }
  }

  // coconuts
  ctx.fillStyle = '#6d4a26';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(topX - 10 + i * 11, topY + 9 + (i % 2) * 7, h * 0.028, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- canopy

// cxPx = awning centre in pixels, halfPx = half of the guarded strip.
// The fabric overhangs the guarded strip so the shade reads as a real awning.
export function drawCanopy(ctx, cxPx, halfPx, opts = {}) {
  const { moving = 0, t = 0 } = opts;
  const hw = halfPx * 1.16;
  const topY = 414, botY = 486;
  const inset = 16;
  const x = cxPx;

  ctx.save();

  // soft shadow cast on the sand below
  ctx.globalAlpha = 0.13;
  fillEllipse(ctx, x + 6, 596, hw * 0.94, 20, '#7a5a2a', -0.02);
  ctx.globalAlpha = 1;

  // support poles (drawn behind the fabric)
  const poles = [
    { x: x - hw + 10, top: botY - 12, bot: 606 },
    { x: x + hw - 10, top: botY - 12, bot: 606 },
  ];
  for (const p of poles) {
    ctx.beginPath();
    ctx.moveTo(p.x, p.top);
    ctx.lineTo(p.x + 3, p.bot);
    ctx.strokeStyle = '#6f5028';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x - 1.6, p.top);
    ctx.lineTo(p.x + 1.2, p.bot);
    ctx.strokeStyle = '#c09a5c';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // segment rings
    ctx.strokeStyle = 'rgba(80,54,24,0.55)';
    ctx.lineWidth = 1.4;
    for (let i = 1; i < 5; i++) {
      const yy = lerp(p.top, p.bot, i / 5);
      ctx.beginPath();
      ctx.moveTo(p.x - 3 + (yy - p.top) * 0.02, yy);
      ctx.lineTo(p.x + 4 + (yy - p.top) * 0.02, yy);
      ctx.stroke();
    }
    // foot planted on the wet sand rim at the water's edge
    fillEllipse(ctx, p.x + 4, p.bot + 1, 13, 4.5, 'rgba(70,48,22,0.28)');
    ctx.beginPath();
    ctx.moveTo(p.x + 4, p.bot);
    ctx.lineTo(p.x + 27, p.bot + 9);
    ctx.strokeStyle = 'rgba(70,48,22,0.15)';
    ctx.lineWidth = 5;
    ctx.stroke();
    // soft reflection so a foot at the waterline still sits in the scene
    const ref = ctx.createLinearGradient(0, p.bot, 0, p.bot + 30);
    ref.addColorStop(0, 'rgba(26,62,60,0.22)');
    ref.addColorStop(1, 'rgba(26,62,60,0)');
    ctx.fillStyle = ref;
    ctx.fillRect(p.x - 1, p.bot, 7, 30);
  }

  // guy ropes
  ctx.strokeStyle = 'rgba(120,92,52,0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - hw + 6, topY + 4);
  ctx.lineTo(x - hw - 52, 604);
  ctx.moveTo(x + hw - 6, topY + 4);
  ctx.lineTo(x + hw + 52, 604);
  ctx.stroke();

  // fabric
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(-0.014);
  const w = hw * 2;
  const fabric = () => {
    ctx.beginPath();
    ctx.moveTo(-hw, topY + 4);
    ctx.lineTo(hw, topY + 4);
    ctx.lineTo(hw - inset, botY);
    ctx.lineTo(-hw + inset, botY);
    ctx.closePath();
  };
  fabric();
  const fg = ctx.createLinearGradient(0, topY, 0, botY);
  fg.addColorStop(0, '#fff6de');
  fg.addColorStop(0.55, '#f7e6c2');
  fg.addColorStop(1, '#e8cfa4');
  ctx.fillStyle = fg;
  ctx.fill();

  // stripes clipped to the fabric
  ctx.save();
  fabric();
  ctx.clip();
  const bands = 8;
  const bw = w / bands;
  for (let i = 0; i < bands; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(30,168,160,0.80)';
    ctx.fillRect(-hw + i * bw, topY, bw, botY - topY + 8);
  }
  // top highlight and bottom shadow inside the fabric
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-hw, topY + 4, w, 6);
  const sh = ctx.createLinearGradient(0, botY - 26, 0, botY);
  sh.addColorStop(0, 'rgba(120,88,44,0)');
  sh.addColorStop(1, 'rgba(120,88,44,0.26)');
  ctx.fillStyle = sh;
  ctx.fillRect(-hw, botY - 26, w, 26);
  ctx.restore();

  // scalloped valance along the bottom edge
  const scallops = 11;
  const sw = w / scallops;
  for (let i = 0; i < scallops; i++) {
    const sx = -hw + i * sw;
    ctx.beginPath();
    ctx.arc(sx + sw / 2, botY, sw / 2, 0, Math.PI);
    ctx.fillStyle = i % 2 ? '#f3e0b8' : '#2fb0a6';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-hw, botY - 1);
  ctx.lineTo(hw, botY - 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // fabric outline
  fabric();
  ctx.strokeStyle = 'rgba(110,80,40,0.55)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // motion streaks when the canopy slides
  if (moving > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const y = 428 + i * 13;
      const len = 46 + i * 12;
      for (const [col, w, a] of [['#ffffff', 5.4, 0.34], ['#c08f50', 2, 0.46]]) {
        ctx.globalAlpha = a * Math.min(1, moving);
        ctx.strokeStyle = col;
        ctx.lineWidth = w - i * 0.2;
        ctx.beginPath();
        ctx.moveTo(x - hw - 18 - len, y);
        ctx.lineTo(x - hw - 12, y);
        ctx.stroke();
      }
    }
    ctx.restore();
    // little dust kick at the poles
    ctx.save();
    ctx.globalAlpha = 0.24;
    for (const p of poles) {
      fillEllipse(ctx, p.x - 14, p.bot - 4, 26, 9, '#c9a46c');
      fillEllipse(ctx, p.x - 30, p.bot - 9, 16, 6, '#d8b87f');
    }
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------- devil

// A towering ochre spiral. bend 0..1 arcs its trunk down to drink from the pool.
// A towering ochre dust devil: a translucent, ragged spiral column that flares
// into a blowing mouth at the top and dissolves into the dust it lifts.
// bend 0..1 arcs its trunk down to drink from the pool.
// THE DUST DEVIL — a whirling ochre column: a broad ragged skirt of lifted dust
// narrowing to a whip at the top, banded by helical strands. bend leans it toward
// the pool; the drinking column rises out of the water into its foot.
export function drawDevil(ctx, o) {
  const { x, baseY, topY, bend = 0, flash = 0, t = 0 } = o;
  const hgt = baseY - topY;
  const baseR = 58;
  const topR = 12;
  const lean = bend * 30;

  const cxAt = (u) => x + Math.sin(u * 2.1 + t * 0.4) * 19 * u - lean * u * u;
  const radAt = (u) => {
    const taper = baseR + (topR - baseR) * Math.pow(u, 0.8);
    const lob = 1 + Math.sin(u * 5.6 + t * 1.05) * 0.075
      + Math.sin(u * 13.5 - t * 0.8) * 0.045
      + Math.sin(u * 27 + t * 1.5) * 0.022;
    return taper * lob;
  };

  ctx.save();

  // ---- the ring of dust it drags off the sand
  const skirt = ctx.createRadialGradient(x, baseY + 3, 6, x, baseY + 3, 132);
  skirt.addColorStop(0, 'rgba(226,200,160,0.60)');
  skirt.addColorStop(0.5, 'rgba(216,188,146,0.26)');
  skirt.addColorStop(1, 'rgba(212,184,142,0)');
  fillEllipse(ctx, x, baseY + 4, 132, 27, skirt);

  // ---- sampled outline, reused at several scales for a soft translucent edge
  const steps = 46;
  const prof = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    prof.push({ u, y: baseY - u * hgt, c: cxAt(u), r: radAt(u) });
  }

  const silhouette = (scale) => {
    ctx.beginPath();
    ctx.moveTo(prof[0].c - prof[0].r * scale, prof[0].y);
    for (let i = 1; i <= steps; i++) {
      const p = prof[i];
      const foot = 1 + (1 - Math.min(1, p.u / 0.12)) * 0.1 * Math.sin(p.u * 40 + t * 3);
      ctx.lineTo(p.c - p.r * scale * foot, p.y);
    }
    for (let i = steps; i >= 0; i--) {
      const p = prof[i];
      ctx.lineTo(p.c + p.r * scale, p.y);
    }
    ctx.closePath();
  };

  const body = ctx.createLinearGradient(0, baseY, 0, topY);
  body.addColorStop(0, 'rgba(202,156,100,0.50)');
  body.addColorStop(0.34, 'rgba(204,158,98,0.46)');
  body.addColorStop(0.72, 'rgba(216,176,120,0.32)');
  body.addColorStop(1, 'rgba(232,200,150,0.20)');
  silhouette(1.04);
  ctx.fillStyle = body;
  ctx.fill();
  silhouette(0.9);
  ctx.fillStyle = 'rgba(230,196,144,0.26)';
  ctx.fill();
  silhouette(0.66);
  ctx.fillStyle = 'rgba(246,214,166,0.20)';
  ctx.fill();
  silhouette(0.44);
  ctx.fillStyle = 'rgba(168,114,52,0.22)';
  ctx.fill();

  // dusty, non-solid edges
  for (const [w, a] of [[13, 0.07], [6, 0.09], [2.6, 0.11]]) {
    silhouette(1.02);
    ctx.strokeStyle = `rgba(246,222,180,${a})`;
    ctx.lineWidth = w;
    ctx.stroke();
  }

  ctx.save();
  silhouette(0.98);
  ctx.clip();

  // a hollow running up the lee side
  const lee = ctx.createLinearGradient(x - baseR * 0.9, 0, x - baseR * 0.1, 0);
  lee.addColorStop(0, 'rgba(144,98,44,0.30)');
  lee.addColorStop(0.7, 'rgba(150,104,48,0.10)');
  lee.addColorStop(1, 'rgba(150,104,48,0)');
  ctx.fillStyle = lee;
  ctx.fillRect(x - baseR * 1.2, topY - 4, baseR * 1.3, hgt + 10);

  // ---- helical strands climbing the funnel
  for (let k = 0; k < 6; k++) {
    const phase = k * 1.05 + t * 0.38;
    const y0 = baseY - hgt * (0.02 + k * 0.15);
    const rise = hgt * 0.24;
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const s = i / 24;
      const yy = y0 - s * rise;
      const u = clamp((baseY - yy) / hgt, 0, 1);
      const a = phase + s * Math.PI * 1.7;
      const rr = radAt(u) * (0.88 + 0.12 * Math.cos(a));
      pts.push([cxAt(u) + Math.cos(a) * rr, yy + Math.sin(a) * rr * 0.22]);
    }
    for (const [w, alpha] of [[16, 0.06], [7.5, 0.10], [3, 0.17]]) {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i) ctx.lineTo(pts[i][0], pts[i][1]);
        else ctx.moveTo(pts[i][0], pts[i][1]);
      }
      ctx.strokeStyle = `rgba(116,70,26,${alpha})`;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  // sunlit dust sliding up the windward face
  for (let k = 0; k < 5; k++) {
    const drift = Math.sin(t * 0.9 + k * 2.3) * 0.5;
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const u = i / 18;
      const px = cxAt(u) + radAt(u) * (0.2 + 0.34 * Math.sin(k * 2 + u * 4.2 + t + drift));
      const py = baseY - u * hgt;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.strokeStyle = 'rgba(255,240,202,0.15)';
    ctx.lineWidth = 9 - k * 1.4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // the foot melts into the sand it is lifting
  const fade = ctx.createLinearGradient(0, baseY - 46, 0, baseY + 2);
  fade.addColorStop(0, 'rgba(226,204,168,0)');
  fade.addColorStop(0.6, 'rgba(226,204,168,0.5)');
  fade.addColorStop(1, 'rgba(232,212,178,0.95)');
  ctx.fillStyle = fade;
  ctx.fillRect(x - baseR * 1.6, baseY - 46, baseR * 3.2, 50);
  ctx.restore();

  // ---- grit torn off the edges
  const rnd = rng(8123);
  for (let i = 0; i < 52; i++) {
    const u = rnd();
    const side = rnd() < 0.55 ? -1 : 1;
    const c = cxAt(u);
    const r = radAt(u);
    const px = c + side * r * (1.02 + rnd() * 0.36);
    const py = baseY - u * hgt + (rnd() - 0.5) * 13;
    ctx.globalAlpha = 0.1 + rnd() * 0.22;
    fillEllipse(ctx, px, py, 1.4 + rnd() * 4, 1.2 + rnd() * 2.6, side < 0 ? '#c69c64' : '#f4e0bc');
  }
  ctx.globalAlpha = 1;

  // ---- the whip: strands tearing off the top and downwind
  ctx.save();
  ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const s = i / 12;
      const px = cxAt(1) + Math.sin(s * 3.2 + k * 1.7 + t) * (5 + k * 4) * s + s * (16 + k * 9);
      const py = topY - s * (22 + k * 13);
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.strokeStyle = `rgba(233,204,158,${0.34 - k * 0.06})`;
    ctx.lineWidth = 4.4 - k * 1.1;
    ctx.stroke();
  }
  ctx.restore();

  // ---- drinking: a column of water lifted out of the pool into the foot
  if (bend > 0) {
    const b = clamp(bend, 0, 1);
    const tx = x - 2 * POOL.rx * 0.28 * b;
    const ty = POOL.cy + 6;
    const sx = cxAt(0.06) - baseR * 0.4 - 4;
    const sy = baseY - hgt * 0.04;

    ctx.save();
    // hollow left on the water where it pulls
    const dip = ctx.createRadialGradient(tx, ty, 2, tx, ty, 46);
    dip.addColorStop(0, 'rgba(4,38,48,0.55)');
    dip.addColorStop(0.6, 'rgba(6,54,64,0.30)');
    dip.addColorStop(1, 'rgba(8,64,74,0)');
    fillEllipse(ctx, tx, ty - 2, 46, 16, dip);
    ctx.strokeStyle = 'rgba(220,255,250,0.34)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(tx - 4, ty + 3, 30 * i, 9 * i, -0.05, 0, Math.PI * 2);
      ctx.stroke();
    }

    const lift = (width, color) => {
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.bezierCurveTo(tx + 26, ty - 78, sx - 46, sy - 54, sx, sy);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.stroke();
    };
    lift(30, 'rgba(150,240,240,0.13)');
    lift(14, 'rgba(116,226,232,0.38)');
    lift(4.5, 'rgba(228,255,250,0.65)');

    // water climbing the column
    for (let i = 0; i < 12; i++) {
      const u = i / 12;
      const px = lerp(tx, sx, u) + Math.sin(u * 4.4 + t) * 8 * (1 - u * 0.4);
      const py = lerp(ty - 8, sy + 6, u) - Math.sin(u * Math.PI) * 26;
      ctx.globalAlpha = 0.8 - u * 0.25;
      fillEllipse(ctx, px, py, 5 - u * 1.8, 3.6 - u * 1.2, i % 3 ? '#8ff2ee' : '#eaf9f6');
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  if (flash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.22 * flash;
    fillEllipse(ctx, x, baseY - hgt * 0.34, baseR * 1.7, hgt * 0.55, 'rgba(255,150,90,0.4)');
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------- icons

export function canopyIcon(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  const w = s * 1.5;
  // poles
  ctx.strokeStyle = '#8a6636';
  ctx.lineWidth = s * 0.11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.36, s * 0.06);
  ctx.lineTo(-w * 0.44, s * 0.78);
  ctx.moveTo(w * 0.36, s * 0.06);
  ctx.lineTo(w * 0.44, s * 0.78);
  ctx.stroke();
  // awning
  ctx.beginPath();
  ctx.moveTo(-w * 0.55, -s * 0.2);
  ctx.lineTo(w * 0.55, -s * 0.2);
  ctx.lineTo(w * 0.4, s * 0.06);
  ctx.lineTo(-w * 0.4, s * 0.06);
  ctx.closePath();
  ctx.fillStyle = '#f7e7c5';
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = 0; i < 5; i++) {
    if (i % 2) continue;
    ctx.fillStyle = 'rgba(38,176,166,0.9)';
    ctx.fillRect(-w * 0.55 + (i * w * 1.1) / 5, -s * 0.2, (w * 1.1) / 5, s * 0.3);
  }
  ctx.restore();
  // scallops
  for (let i = 0; i < 5; i++) {
    const sx = -w * 0.4 + (i * w * 0.8) / 4.4;
    ctx.beginPath();
    ctx.arc(sx, s * 0.06, s * 0.09, 0, Math.PI);
    ctx.fillStyle = i % 2 ? '#f3e0b8' : '#36b8ad';
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(90,64,30,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-w * 0.55, -s * 0.2);
  ctx.lineTo(w * 0.55, -s * 0.2);
  ctx.stroke();
  ctx.restore();
}

export function wellIcon(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  // stone rim
  ctx.beginPath();
  ctx.ellipse(0, s * 0.3, s * 0.62, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#c8b18a';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, s * 0.26, s * 0.46, s * 0.18, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#0f7f96';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, s * 0.26, s * 0.46, s * 0.18, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // posts + crossbar
  ctx.strokeStyle = '#7d5c30';
  ctx.lineWidth = s * 0.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, s * 0.28);
  ctx.lineTo(-s * 0.44, -s * 0.42);
  ctx.moveTo(s * 0.5, s * 0.28);
  ctx.lineTo(s * 0.44, -s * 0.42);
  ctx.moveTo(-s * 0.5, -s * 0.38);
  ctx.lineTo(s * 0.5, -s * 0.38);
  ctx.stroke();
  // rope + bucket
  ctx.strokeStyle = '#e7d6ac';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.38);
  ctx.lineTo(0, s * 0.04);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.14, s * 0.04);
  ctx.lineTo(s * 0.14, s * 0.04);
  ctx.lineTo(s * 0.1, s * 0.22);
  ctx.lineTo(-s * 0.1, s * 0.22);
  ctx.closePath();
  ctx.fillStyle = '#9fe9e4';
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,90,96,0.6)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

export function repairIcon(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.1);
  // a patch of canopy fabric: square, so it reads as a patch, never a pennant
  const w = s * 1.1;
  const h = s * 0.84;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, s * 0.12);
  ctx.fillStyle = '#f6e4bd';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,45,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // stitches run round the patch, inset from its edge
  ctx.setLineDash([4.5, 3.6]);
  ctx.strokeStyle = 'rgba(38,168,158,0.95)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + s * 0.17, -h / 2 + s * 0.17, w - s * 0.34, h - s * 0.34, s * 0.07);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // the needle pulls one stitch through the corner of the patch
  ctx.save();
  ctx.translate(x + s * 0.34, y - s * 0.34);
  ctx.rotate(-0.78);
  ctx.strokeStyle = '#e8f7f6';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.05, 0);
  ctx.lineTo(s * 0.6, 0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,190,186,0.9)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-s * 0.05, s * 0.6);
  ctx.quadraticCurveTo(-s * 0.34, s * 0.5, -s * 0.3, s * 0.1);
  ctx.stroke();
  ctx.restore();
}

// small ochre spiral for HUD threats
export function spiralIcon(ctx, x, y, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 26; i++) {
    const u = i / 26;
    const a = u * Math.PI * 3.6;
    const rr2 = r * (0.16 + u * 0.84);
    const px = x + Math.cos(a) * rr2;
    const py = y + Math.sin(a) * rr2;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

export function vignette(ctx, alpha = 0.3, color = '3,16,26') {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, `rgba(${color},0)`);
  g.addColorStop(1, `rgba(${color},${alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, HUD_H, W, H - HUD_H);
}
