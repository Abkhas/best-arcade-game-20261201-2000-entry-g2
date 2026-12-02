// LAST OASIS — scene compositor. Draw order is fixed so the canopy shadow can
// be painted into the pool before the awning itself is drawn over it.
import { W, H, C } from './constants.js';
import {
  POOL, clamp, drawSky, drawSun, drawSunflares, drawDunes, drawSand,
  drawBankDetails, drawPool, drawReeds, drawPalm, drawCanopy, drawDevil, vignette,
} from './art.js';
import { drawHud } from './hud.js';
import { drawTitle, drawClock, drawSupport, drawPick, drawGameOver, drawMomentPanel } from './screens.js';

export function canopyPx(canopyX) {
  return POOL.cx + (canopyX - 0.5) * 2 * POOL.rx;
}

export function render(ctx, scene) {
  const s = scene;
  const t = s.t || 0;
  ctx.clearRect(0, 0, W, H);

  drawSky(ctx, t);
  drawSun(ctx, 1178, 114, 42);
  drawSunflares(ctx, t);
  drawDunes(ctx);
  drawSand(ctx);
  drawBankDetails(ctx);

  // far palm stands behind the water, so the pool paints over its foot
  drawPalm(ctx, 380, 470, 88, 0.15, 3);

  const half = s.canopyHalf;
  const shadeL = clamp(s.canopyX - half, 0, 1);
  const shadeR = clamp(s.canopyX + half, 0, 1);
  drawPool(ctx, s.water, { l: shadeL, r: shadeR }, t);

  drawDevil(ctx, s.devil);

  drawReeds(ctx, [
    { x: 402, y: 590, h: 66, lean: -0.34, n: 8, seed: 21 },
    { x: 916, y: 598, h: 58, lean: 0.36, n: 7, seed: 22 },
  ]);

  // near-bank palms stand in front of the pool and the devil's drinking trunk
  drawPalm(ctx, 206, 598, 246, 0.30, 1);
  drawPalm(ctx, 1002, 590, 212, -0.22, 2);

  drawCanopy(ctx, canopyPx(s.canopyX), half * POOL.rx, {
    moving: s.canopyMoving || 0,
    t,
  });

  drawHud(ctx, s.hud);

  if (s.title) drawTitle(ctx);

  if (s.overlay === 'pick') {
    drawPick(ctx, s.shards);
  } else if (s.overlay === 'gameover') {
    drawGameOver(ctx);
  } else {
    drawClock(ctx, s.clock ?? 8);
    drawSupport(ctx);
    if (s.overlay === 'moment') drawMomentPanel(ctx, s.from, s.to);
  }

  vignette(ctx, s.vignette ?? 0.2);
}
