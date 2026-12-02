/**
 * LAST OASIS - tuning, palette and the frozen save state.
 *
 * The whole game is one verb: GUARD the canopy over the pool. Everything the
 * numbers here describe supports that verb - the sun takes water, the canopy
 * stops it, and the Dust Devil drinks when the canopy is not there.
 */

/** Logical canvas size. Every draw call works in these pixels. */
export const W = 1280;
export const H = 720;
export const HUD_H = 96;

// ------------------------------------------------------------------ economy
/** The pool at full: 10,000 litres. 1% = 100 litres. */
export const WATER_MAX = 10000;
/** Wave 6 begins with 6,400 L, which is the frozen 64%. */
export const WATER_START = 6400;

/** Litres per second boiling off sand that the canopy does not shade. */
export const DRAIN_EXPOSED = 1360;
/** Litres per second lost even under the canopy (the pool is still warm). */
export const DRAIN_SHADED = 240;

/** The Devil's drink: exactly 23 points of water - 64% becomes 41%. */
export const DEVIL_DRINK_LITRES = 2300;
export const DEVIL_TELEGRAPH_S = 12;
export const DEVIL_DRINK_S = 2.4;
export const DEVIL_RECOVER_S = 3.6;

/** Support purchases. They buy safety; they never score. */
export const WELL_COST = 20;
export const WELL_LITRES = 500;
export const REPAIR_COST = 15;
export const REPAIR_COST_CHEAP = 10;
export const REPAIR_HOLD_S = 8;

/** GUARD: the canopy crosses the pool at 0.55 pool-widths per second. */
export const CANOPY_SPEED = 0.55;
/** A neglected canopy drifts off the pool at this rate once its lines give. */
export const CANOPY_DRIFT = 0.045;
export const CANOPY_HOLD_S = 14;

/** Sunflares: two every five seconds, sipping from uncovered water. */
export const SUNFLARE_EVERY_S = 5;
export const SUNFLARE_COUNT = 2;
export const SUNFLARE_SIP = 160;

/** A canopy at least this far over the pool repels the Devil's drink. */
export const REPEL_COVERAGE = 0.6;
export const REPEL_POINTS = 3200;
export const REPEL_SHARDS = 3;

/** Oasis levels: cumulative litres saved, and the score multiplier each pays. */
export const LEVELS = Object.freeze([
  { lv: 1, at: 0, x: 1 },
  { lv: 2, at: 2000, x: 2 },
  { lv: 3, at: 20000, x: 5 },
  { lv: 4, at: 45000, x: 9 },
  { lv: 5, at: 90000, x: 15 },
]);

/** The frozen save state: every shot reports exactly these numbers. */
export const SAVE = Object.freeze({
  wave: 6,
  waves: 12,
  board: 'LAST OASIS',
  score: 142700,
  best: 145200,
  runs: 27,
  lives: 4,
  shards: 67,
  waterPct: 64,
  level: 3,
  multiplier: 5,
  bossHp: 2,
  bossMaxHp: 7,
  timer: '0:51',
  dryIn: 8,
});

/** The seven career ledger lines. The frozen score is their exact total. */
export const LEDGER = Object.freeze([
  ['WATER SAVED', 38400],
  ['SHADE DEFENCE', 27600],
  ['DEVIL REPELLED', 21300],
  ['PERFECT GUARDS', 16800],
  ['WAVE CLEARS', 14200],
  ['WELL DIGS', 12900],
  ['DUNE CROSSINGS', 11500],
]);

/** 142,700 - computed, never typed twice. */
export const LEDGER_TOTAL = LEDGER.reduce((sum, row) => sum + row[1], 0);

/** The three priced cards of the pick screen. */
export const PICKS = Object.freeze([
  { id: 'wider', title: 'WIDER CANOPY', cost: 20, line: 'SHADE 1.25x THE POOL', icon: 'canopy' },
  { id: 'well', title: '+1 WELL', cost: 25, line: '+500 WATER, NO WAIT', icon: 'well' },
  { id: 'cheap', title: 'CHEAPER REPAIR', cost: 15, line: 'REPAIR COSTS 10 SHARDS', icon: 'repair' },
]);
export const PICK_BONUS = 'TWO CANOPY CARDS \u2014 EVAPORATION HALVED';

/** The one rule of the game, as it is painted on the cover. */
export const RULE = 'WATER IS SCORE \u2014 SPEND IT TO SAVE IT';

// ------------------------------------------------------------------ palette
export const C = Object.freeze({
  skyTop: '#062f6d',
  skyMid: '#1866b8',
  skyLow: '#7cc2ea',
  skyHaze: '#d7eef9',
  sun: '#fffdf0',
  sunWarm: '#fff0b8',
  sandLight: '#fffaf0',
  sandMid: '#f4e1ba',
  sandDark: '#e4c894',
  duneShade: '#d6b17c',
  waterDeep: '#075d80',
  waterMid: '#13a8bd',
  waterBright: '#46e8d4',
  waterEdge: '#0b7f9b',
  waterGold: '#a98a45',
  waterGoldLight: '#d8bd74',
  mud: '#b99a63',
  mudDark: '#8d6f42',
  palmDark: '#186040',
  palmMid: '#2e9659',
  palmLight: '#79cf8d',
  palmStem: '#7a5a34',
  ochre: '#d69a54',
  ochreDark: '#9d6a37',
  ochreLight: '#f2d3a2',
  ink: '#04121f',
  navy: 'rgba(4, 20, 38, 0.88)',
  navySolid: '#061a30',
  teal: '#4fe3d0',
  tealDim: '#2aa79a',
  gold: '#ffd479',
  goldDeep: '#e0a93c',
  red: '#ff6b5a',
  white: '#ffffff',
  dim: 'rgba(226, 246, 255, 0.62)',
});

export const FONT = '"Segoe UI", "Trebuchet MS", system-ui, sans-serif';
export const FONT_MONO = '"Consolas", "Segoe UI Mono", monospace';
