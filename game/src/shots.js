// LAST OASIS — the four judged frames, authored from the frozen save state.
import { SAVE } from './constants.js';

const DEVIL_STAND = { x: 1150, baseY: 452, topY: 204, bend: 0, flash: 0, t: 0 };

function hud(over = {}) {
  return { ...SAVE, devilIn: 12, flares: '2 INCOMING \u00B7 5s', ...over };
}

/** Shot 1 — the cover: full turquoise pool, canopy parked over its bank. */
const COVER = {
  t: 0,
  water: 0.64,
  canopyX: 0.18,
  canopyHalf: 0.5,
  canopyMoving: 0,
  devil: DEVIL_STAND,
  hud: hud(),
  title: true,
  overlay: null,
  clock: 8,
  vignette: 0.16,
};

/** Shot 2 — the priced decision, with the set bonus spelled out. */
const PICK = {
  t: 0.8,
  water: 0.64,
  canopyX: 0.5,
  canopyHalf: 0.5,
  canopyMoving: 0,
  devil: DEVIL_STAND,
  hud: hud(),
  title: false,
  overlay: 'pick',
  shards: SAVE.shards,
  clock: 8,
  vignette: 0.2,
};

/** Shot 3 — the run closes: dry bed, ledger, level held. */
const OVER = {
  t: 0,
  water: 0,
  canopyX: 0.5,
  canopyHalf: 0.5,
  devil: DEVIL_STAND,
  hud: hud({ waterPct: 0 }),
  title: false,
  overlay: 'gameover',
  clock: 0,
  vignette: 0.34,
};

/** Shot 4 — the devil drinks; the pool is visibly lower than on the cover. */
const MOMENT = {
  t: 1.6,
  water: 0.41,
  canopyX: 0.28,
  canopyHalf: 0.5,
  canopyMoving: 1,
  devil: {
    x: 1124, baseY: 470, topY: 216, bend: 1, flash: 0.7, t: 1.6,
  },
  hud: hud({ waterPct: 41, devilIn: 3 }),
  title: false,
  overlay: 'moment',
  clock: 5,
  from: 64,
  to: 41,
  vignette: 0.22,
};

export const SHOTS = Object.freeze([COVER, PICK, OVER, MOMENT]);

export function sceneForShot(n) {
  return SHOTS[n - 1] || SHOTS[0];
}
