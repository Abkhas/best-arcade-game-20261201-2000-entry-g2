/**
 * LAST OASIS - headless logic test.
 *
 * It runs the game's own simulation module with no canvas and no browser, and
 * pins the four things the design promises: the ledger adds up, the canopy
 * blocks evaporation, the Devil drinks on its telegraph, and the support buys
 * do exactly what their cards say. Then it runs 600 frames and checks that
 * nothing drifts off to NaN or infinity.
 *
 * `node test/sim.test.mjs` - exit 0 when every assertion holds.
 */

import {
  LEDGER,
  LEDGER_TOTAL,
  SAVE,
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
  CANOPY_HOLD_S,
  REPEL_COVERAGE,
  SUNFLARE_SIP,
  LEVELS,
} from '../game/src/constants.js';
import {
  PHASES,
  createState,
  coverageOf,
  drainRate,
  levelFor,
  secondsToDry,
  step,
  digWell,
  repairCanopy,
  applyPick,
  resolveDrink,
  advanceBoss,
} from '../game/src/sim.js';

let passed = 0;
const failures = [];

/** Run one named assertion; a throw is a failure, not a crash. */
function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failures.push(`${name}: ${err.message}`);
    console.log(`FAIL  ${name} - ${err.message}`);
  }
}

const eq = (actual, expected, what) => {
  if (actual !== expected) throw new Error(`${what} is ${actual}, expected ${expected}`);
};
const near = (actual, expected, tol, what) => {
  if (!(Math.abs(actual - expected) <= tol)) throw new Error(`${what} is ${actual}, expected ~${expected} (tol ${tol})`);
};
const ok = (cond, what) => {
  if (!cond) throw new Error(what);
};

/** Step `seconds` of simulation in fixed 1/60 ticks. */
function run(state, seconds, input = {}) {
  const tick = 1 / 60;
  const ticks = Math.round(seconds / tick);
  for (let i = 0; i < ticks; i++) step(state, tick, input);
  return state;
}

// ---------------------------------------------------------------- the ledger
check('ledger is seven lines and totals the frozen score', () => {
  eq(LEDGER.length, 7, 'ledger rows');
  eq(LEDGER_TOTAL, 142700, 'ledger total');
  eq(LEDGER_TOTAL, SAVE.score, 'ledger total vs save score');
});

check('frozen save state carries every promised field', () => {
  eq(SAVE.wave, 6, 'wave');
  eq(SAVE.waves, 12, 'waves');
  eq(SAVE.board, 'LAST OASIS', 'board name');
  eq(SAVE.score, 142700, 'score');
  eq(SAVE.best, 145200, 'best');
  eq(SAVE.runs, 27, 'runs');
  eq(SAVE.lives, 4, 'lives');
  eq(SAVE.shards, 67, 'shards');
  eq(SAVE.waterPct, 64, 'water percent');
  eq(SAVE.level, 3, 'oasis level');
  eq(SAVE.multiplier, 5, 'multiplier');
  eq(SAVE.bossHp, 2, 'boss hp');
  eq(SAVE.bossMaxHp, 7, 'boss max hp');
  eq(SAVE.timer, '0:51', 'timer');
  eq(SAVE.dryIn, 8, 'dry in');
});

check('wave 6 starts at 64% and LV 3 pays x5', () => {
  eq(WATER_START, 6400, 'starting water');
  eq(WATER_START, Math.round(WATER_MAX * 0.64), 'water is 64% of the pool');
  const level = levelFor(20600);
  eq(level.lv, 3, 'level at 20,600 saved');
  eq(level.x, 5, 'multiplier at LV 3');
  eq(levelFor(0).x, 1, 'LV 1 pays x1');
  eq(LEVELS[LEVELS.length - 1].x, 15, 'LV 5 pays x15');
});

// ---------------------------------------------------------------- the guard
check('canopy blocks evaporation', () => {
  const bank = run(createState({ canopyX: 0 }), 1);
  const guarded = run(createState({ canopyX: 0.5 }), 1);
  const bankLoss = WATER_START - bank.water;
  const guardedLoss = WATER_START - guarded.water;
  ok(bankLoss > guardedLoss * 3, `bank loss ${bankLoss} should dwarf guarded ${guardedLoss}`);
  near(bankLoss, drainRate(0.5), 12, 'half-shaded loss per second');
  near(guardedLoss, DRAIN_SHADED, 12, 'shaded loss per second');
  eq(coverageOf(0.5), 1, 'a centred canopy shades the whole pool');
  eq(coverageOf(0), 0.5, 'a canopy on the bank shades half the pool');
  near(drainRate(1), DRAIN_SHADED, 0.001, 'fully shaded drain');
  near(drainRate(0), DRAIN_EXPOSED, 0.001, 'bare drain');
  ok(drainRate(0) > drainRate(0.5) && drainRate(0.5) > drainRate(1), 'shade is monotone');
});

check('water saved is score, and the multiplier compounds it', () => {
  const state = createState({ canopyX: 0.5, saved: 20000 });
  const before = state.score;
  run(state, 1);
  const saved = state.saved - 20000;
  ok(saved > 1000, `shade should bank water, banked ${saved}`);
  const gained = state.score - before;
  near(gained, saved * 5, 40, 'score at x5 equals saved litres times five');
});

check('decision clock counts down as the pool boils', () => {
  const bank = createState({ canopyX: 0 });
  const guarded = createState({ canopyX: 0.5 });
  near(secondsToDry(bank), 8, 1e-9, 'the frozen DRY IN 8s clock');
  ok(secondsToDry(guarded) > secondsToDry(bank) * 3, 'shade buys time');
});

// ---------------------------------------------------------------- the boss
check('the Devil drinks when its 12s telegraph runs out', () => {
  eq(DEVIL_TELEGRAPH_S, 12, 'telegraph length');
  const state = createState({ canopyX: 0, water: WATER_MAX });
  const tick = 1 / 60;
  for (let i = 0; i < 60 * (DEVIL_TELEGRAPH_S - 0.2); i++) advanceBoss(state, tick);
  eq(state.boss.phase, PHASES.TELEGRAPH, 'still winding up before the bell');
  eq(state.water, WATER_MAX, 'no drop before the bell');
  for (let i = 0; i < 60 * 0.4; i++) advanceBoss(state, tick);
  eq(state.boss.phase, PHASES.DRINKING, 'phase after the bell');
  eq(state.water, WATER_MAX - DEVIL_DRINK_LITRES, 'the drink takes 2,300 L');
  eq(state.lastDrink.from, WATER_MAX, 'last drink starts at the pool');
  eq(state.lastDrink.to, WATER_MAX - DEVIL_DRINK_LITRES, 'last drink ends 23 points down');
  const frozen = createState({ canopyX: 0 });
  resolveDrink(frozen);
  eq(frozen.water / WATER_MAX, 0.41, 'the frozen drink turns 64% into 41%');
});

check('a covered pool repels the drink and costs the Devil a segment', () => {
  eq(REPEL_COVERAGE, 0.6, 'repel coverage');
  const state = createState({ canopyX: 0.5, water: 6400, shards: 67 });
  const result = resolveDrink(state);
  eq(result.kind, 'repel', 'outcome');
  eq(state.boss.hp, 1, 'boss hp after repel');
  eq(state.water, 6400, 'a repelled drink spills no water');
  eq(state.shards, 70, 'repel pays 3 shards');
  eq(state.score, 3200, 'repel pays 3,200');
  eq(state.repels, 1, 'repel tally');
});

check('boss machine cycles telegraph, drink, recover, telegraph', () => {
  const state = createState({ canopyX: 0.5, water: WATER_MAX });
  const seen = [state.boss.phase];
  const tick = 1 / 60;
  for (let i = 0; i < 60 * 40; i++) {
    advanceBoss(state, tick);
    const phase = state.boss.phase;
    if (phase !== seen[seen.length - 1]) seen.push(phase);
  }
  eq(seen[0], PHASES.TELEGRAPH, 'opens on the telegraph');
  eq(seen[1], PHASES.DRINKING, 'then drinks');
  eq(seen[2], PHASES.RECOVER, 'then recovers');
  eq(seen[3], PHASES.TELEGRAPH, 'then winds up again');
  near(DEVIL_DRINK_S + DEVIL_RECOVER_S + DEVIL_TELEGRAPH_S, 18, 0.001, 'full cycle length');
});

// ---------------------------------------------------------------- the support
check('DEEP WELL costs 20 shards and adds 500 water', () => {
  eq(WELL_COST, 20, 'well cost');
  eq(WELL_LITRES, 500, 'well yield');
  const state = createState({ water: 4000, shards: 67 });
  ok(digWell(state), 'the well should be affordable');
  eq(state.water, 4500, 'water after the well');
  eq(state.shards, 47, 'shards after the well');
  const full = createState({ water: WATER_MAX - 100, shards: 67 });
  digWell(full);
  eq(full.water, WATER_MAX, 'a well never overfills the pool');
  const broke = createState({ shards: 19 });
  eq(digWell(broke), false, '19 shards cannot buy a well');
  eq(broke.water, WATER_START, 'a refused purchase moves nothing');
});

check('CANOPY REPAIR costs 15 shards and holds 8s longer', () => {
  eq(REPAIR_COST, 15, 'repair cost');
  eq(REPAIR_HOLD_S, 8, 'extra hold');
  const state = createState({});
  eq(state.canopyHold, CANOPY_HOLD_S, 'fresh hold');
  ok(repairCanopy(state), 'the repair should be affordable');
  eq(state.canopyHold, CANOPY_HOLD_S + 8, 'hold after the repair');
  eq(state.shards, 52, 'shards after the repair');
  const cheap = createState({});
  cheap.picks.push('cheap');
  repairCanopy(cheap);
  eq(cheap.shards, 67 - REPAIR_COST_CHEAP, 'the cheaper repair card discounts it');
});

check('two canopy cards halve evaporation', () => {
  const state = createState({ shards: 99 });
  ok(applyPick(state, 'wider'), 'wider canopy bought');
  near(state.canopyHalf, 0.625, 1e-9, 'wider span');
  ok(applyPick(state, 'cheap'), 'cheaper repair bought');
  near(state.evapScale, 0.5, 1e-9, 'evaporation halved');
  const plain = createState({ canopyX: 0.5 });
  const buffed = createState({ canopyX: 0.5, picks: [] });
  applyPick(buffed, 'wider');
  applyPick(buffed, 'cheap');
  run(plain, 2);
  run(buffed, 2);
  ok(WATER_START - buffed.water < (WATER_START - plain.water) * 0.6, 'the buffed pool loses less');
  eq(applyPick(state, 'wider'), false, 'a card cannot be bought twice');
});

// ---------------------------------------------------------------- the frame loop
check('600 frames stay finite and never refill by accident', () => {
  const state = createState({});
  const tick = 1 / 60;
  for (let i = 0; i < 600; i++) {
    step(state, tick, { move: i % 120 < 60 ? 1 : -1 });
    for (const [key, value] of Object.entries(state)) {
      if (typeof value === 'number') ok(Number.isFinite(value), `${key} went to ${value} at frame ${i}`);
    }
    ok(state.water >= 0 && state.water <= state.waterMax, `water ${state.water} out of range at frame ${i}`);
    ok(state.canopyX >= 0 && state.canopyX <= 1, `canopy ${state.canopyX} out of range at frame ${i}`);
    ok(Number.isInteger(state.score), `score ${state.score} is not a whole number at frame ${i}`);
  }
  ok(state.score > 0, 'guarding ten seconds should score');
  ok(Number.isFinite(state.boss.timer), 'boss timer is finite');
});

check('the pool dries to a clean game over, and a dry pool stops ticking', () => {
  const state = createState({ canopyX: 0, water: 300 });
  run(state, 2);
  eq(state.over, true, 'a dry pool ends the wave');
  eq(state.water, 0, 'the water is gone, not negative');
  const frozen = { score: state.score, time: state.time };
  run(state, 5);
  eq(state.score, frozen.score, 'a finished wave does not keep scoring');
  eq(state.time, frozen.time, 'a finished wave does not keep ticking');
});

// ---------------------------------------------------------------- the flare threat
check('sunflares sip covered water for less than bare water', () => {
  const bare = run(createState({ canopyX: 0 }), 5.3);
  const guarded = run(createState({ canopyX: 0.5 }), 5.3);
  const bareLoss = WATER_START - bare.water;
  const guardedLoss = WATER_START - guarded.water;
  ok(bareLoss - guardedLoss > SUNFLARE_SIP, 'the flare bite lands on the bare pool');
});

// ---------------------------------------------------------------- report
console.log('');
if (failures.length === 0) {
  console.log(`OK ${passed} checks passed`);
  process.exitCode = 0;
} else {
  console.log(`FAILED ${failures.length} of ${passed + failures.length} checks`);
  for (const line of failures) console.log(`  - ${line}`);
  process.exitCode = 1;
}
