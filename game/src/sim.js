/**
 * LAST OASIS - the simulation.
 *
 * Pure, framework-free, and shared by the browser game and the headless test.
 * One verb: GUARD. Water is both score and the thing being spent; the canopy
 * blocks evaporation; the Dust Devil drinks on a 12-second telegraph.
 */

import {
  WATER_MAX,
  WATER_START,
  DRAIN_EXPOSED,
  DRAIN_SHADED,
  DEVIL_DRINK_LITRES,
  DEVIL_TELEGRAPH_S,
  DEVIL_DRINK_S,
  DEVIL_RECOVER_S,
  WELL_COST,
  WELL_LITRES,
  REPAIR_COST,
  REPAIR_COST_CHEAP,
  REPAIR_HOLD_S,
  CANOPY_SPEED,
  CANOPY_DRIFT,
  CANOPY_HOLD_S,
  SUNFLARE_EVERY_S,
  SUNFLARE_COUNT,
  SUNFLARE_SIP,
  REPEL_COVERAGE,
  REPEL_POINTS,
  REPEL_SHARDS,
  LEVELS,
  PICKS,
} from './constants.js';

export const PHASES = Object.freeze({
  TELEGRAPH: 'telegraph',
  DRINKING: 'drinking',
  RECOVER: 'recover',
});

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** The oasis level a career total of saved litres has earned. */
export function levelFor(saved) {
  let earned = LEVELS[0];
  for (const step of LEVELS) {
    if (saved >= step.at) earned = step;
  }
  return earned;
}

/**
 * How much of the pool the canopy shades: the overlap of the canopy's span
 * (centred on canopyX, 0..1 across the pool) with the pool itself. A canopy
 * parked on the bank shades half; a canopy centred over the pool shades all.
 */
export function coverageOf(canopyX, half = 0.5) {
  const x = clamp(canopyX, 0, 1);
  const left = Math.max(x - half, 0);
  const right = Math.min(x + half, 1);
  return Math.max(0, right - left);
}

/** Litres per second lost to the sun at a given shade coverage. */
export function drainRate(coverage, evapScale = 1) {
  const c = clamp(coverage, 0, 1);
  return (c * DRAIN_SHADED + (1 - c) * DRAIN_EXPOSED) * evapScale;
}

/** The decision clock: seconds until the pool is dry if nothing changes. */
export function secondsToDry(state) {
  const rate = drainRate(coverageOf(state.canopyX, state.canopyHalf), state.evapScale);
  if (rate <= 0) return Infinity;
  return state.water / rate;
}

/** A fresh wave: 6,400 L, canopy on the left bank, the Devil winding up. */
export function createState(options = {}) {
  return {
    time: 0,
    water: options.water ?? WATER_START,
    waterMax: WATER_MAX,
    score: options.score ?? 0,
    saved: options.saved ?? 0,
    shards: options.shards ?? 67,
    lives: options.lives ?? 4,
    wave: options.wave ?? 6,
    canopyX: options.canopyX ?? 0,
    canopyHalf: 0.5,
    canopyHold: CANOPY_HOLD_S,
    evapScale: 1,
    picks: [],
    wells: 0,
    repairs: 0,
    repels: 0,
    over: false,
    dryAt: null,
    lastDrink: null,
    events: [],
    boss: {
      hp: 2,
      maxHp: 7,
      phase: PHASES.TELEGRAPH,
      timer: DEVIL_TELEGRAPH_S,
      flash: 0,
      drainFx: 0,
    },
    flares: { count: SUNFLARE_COUNT, timer: SUNFLARE_EVERY_S },
  };
}

/** [W] DEEP WELL: 20 shards for 500 litres. Safety, not score. */
export function digWell(state) {
  if (state.shards < WELL_COST) return false;
  state.shards -= WELL_COST;
  state.water = Math.min(state.waterMax, state.water + WELL_LITRES);
  state.wells += 1;
  state.events.push('well');
  return true;
}

/** [C] CANOPY REPAIR: 15 shards, and the canopy holds 8 seconds longer. */
export function repairCanopy(state) {
  const cost = state.picks.includes('cheap') ? REPAIR_COST_CHEAP : REPAIR_COST;
  if (state.shards < cost) return false;
  state.shards -= cost;
  state.canopyHold += REPAIR_HOLD_S;
  state.repairs += 1;
  state.events.push('repair');
  return true;
}

/** Spend shards on one of the three cards. Two canopy cards halve evaporation. */
export function applyPick(state, id) {
  const pick = PICKS.find((p) => p.id === id);
  if (pick === undefined) return false;
  if (state.picks.includes(id)) return false;
  if (state.shards < pick.cost) return false;
  state.shards -= pick.cost;
  state.picks.push(id);
  if (id === 'wider') state.canopyHalf = 0.625;
  if (id === 'well') state.water = Math.min(state.waterMax, state.water + WELL_LITRES);
  if (state.picks.includes('wider') && state.picks.includes('cheap')) state.evapScale = 0.5;
  state.events.push(`pick:${id}`);
  return true;
}

/** Resolve the drink that the telegraph promised. */
export function resolveDrink(state) {
  const boss = state.boss;
  const before = state.water;
  const shade = coverageOf(state.canopyX, state.canopyHalf);
  if (shade >= REPEL_COVERAGE) {
    // The canopy got there first: the Devil is repelled and loses a segment.
    boss.hp = Math.max(0, boss.hp - 1);
    boss.flash = 0.9;
    state.repels += 1;
    state.shards += REPEL_SHARDS;
    state.score = Math.round(state.score + REPEL_POINTS);
    state.events.push('repel');
    return { kind: 'repel', before, after: state.water, hp: boss.hp };
  }
  state.water = Math.max(0, state.water - DEVIL_DRINK_LITRES);
  boss.drainFx = 1.8;
  state.lastDrink = { from: before, to: state.water, at: state.time };
  state.events.push('drink');
  if (state.water <= 0) {
    state.over = true;
    state.dryAt = state.time;
  }
  return { kind: 'drink', before, after: state.water, hp: boss.hp };
}

/**
 * The boss state machine on its own: telegraph (12s) -> drinking (2.4s) ->
 * recover (3.6s) -> telegraph. The drink resolves the instant it begins, so a
 * canopy that arrives during the telegraph still repels it.
 */
export function advanceBoss(state, dt) {
  const boss = state.boss;
  if (boss.flash > 0) boss.flash = Math.max(0, boss.flash - dt);
  if (boss.drainFx > 0) boss.drainFx = Math.max(0, boss.drainFx - dt);
  if (boss.phase === PHASES.TELEGRAPH) {
    boss.timer -= dt;
    if (boss.timer <= 0) {
      boss.phase = PHASES.DRINKING;
      boss.timer = DEVIL_DRINK_S;
      resolveDrink(state);
    }
  } else if (boss.phase === PHASES.DRINKING) {
    boss.timer -= dt;
    if (boss.timer <= 0) {
      boss.phase = PHASES.RECOVER;
      boss.timer = DEVIL_RECOVER_S;
    }
  } else {
    boss.timer -= dt;
    if (boss.timer <= 0) {
      boss.phase = PHASES.TELEGRAPH;
      boss.timer = DEVIL_TELEGRAPH_S;
    }
  }
}

/**
 * One tick. `input` is `{ move: -1|0|1, well: boolean, repair: boolean }`;
 * the browser fills it from the keyboard, the test calls the actions directly.
 */
export function step(state, dt, input = {}) {
  if (state.over) return state;
  const h = clamp(dt, 0, 0.1);
  if (h === 0) return state;
  state.time += h;

  if (input.move) {
    state.canopyX = clamp(state.canopyX + input.move * CANOPY_SPEED * h, 0, 1);
  }
  if (input.well) digWell(state);
  if (input.repair) repairCanopy(state);

  if (state.canopyHold > 0) {
    state.canopyHold = Math.max(0, state.canopyHold - h);
  } else {
    // Guy-lines gone: the canopy slides off the pool until it is repaired.
    state.canopyX = clamp(state.canopyX - CANOPY_DRIFT * h, 0, 1);
  }

  const shade = coverageOf(state.canopyX, state.canopyHalf);
  const rate = drainRate(shade, state.evapScale);
  const loss = rate * h;
  const blocked = Math.max(0, DRAIN_EXPOSED * state.evapScale - rate) * h;
  state.water = Math.max(0, state.water - loss);
  state.saved += blocked;
  state.score = Math.round(state.score + blocked * levelFor(state.saved).x);

  advanceBoss(state, h);

  state.flares.timer -= h;
  if (state.flares.timer <= 0) {
    state.flares.timer += SUNFLARE_EVERY_S;
    let sips = 0;
    for (let i = 0; i < state.flares.count; i++) if (shade < 0.5) sips += 1;
    if (sips > 0) {
      state.water = Math.max(0, state.water - SUNFLARE_SIP * sips);
      state.events.push('flare');
    }
  }

  if (state.water <= 0 && !state.over) {
    state.over = true;
    state.dryAt = state.time;
    state.events.push('dry');
  }
  return state;
}
