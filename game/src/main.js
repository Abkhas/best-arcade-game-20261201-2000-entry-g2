// LAST OASIS — boot. `?shot=N` paints one authored frame and stops; otherwise
// the live game runs: guard the pool, dig, repair, pick a card, survive.
import { W, H, SAVE, PICKS } from './constants.js';
import { POOL } from './art.js';
import { createInput } from './input.js';
import { render, canopyPx } from './render.js';
import { sceneForShot } from './shots.js';
import {
  createState, step, applyPick, levelFor, secondsToDry, PHASES,
} from './sim.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const input = createInput(window);

function clockText(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ------------------------------------------------------------ frozen shots

function drawShot(n) {
  const scene = sceneForShot(Number(n) || 1);
  render(ctx, scene);
  window.__SHOT__ = scene;
  window.__SHOT_READY__ = true;
  document.body.dataset.ready = 'true';
}

const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  drawShot(params.get('shot'));
} else {
  startLive();
}

// ------------------------------------------------------------ live game

function startLive() {
  let state = createState();
  let mode = 'title';
  let last = performance.now();

  const moveLabel = () => (input.move() !== 0 ? 1 : 0);

  function scene(t) {
    const lv = levelFor(state.saved);
    const drinking = state.boss.phase === PHASES.DRINKING;
    return {
      t,
      water: state.water / state.waterMax,
      canopyX: state.canopyX,
      canopyHalf: state.canopyHalf,
      canopyMoving: moveLabel(),
      devil: {
        x: 1150,
        baseY: 452,
        topY: 236,
        bend: drinking ? 1 : 0,
        flash: state.boss.flash,
        t,
      },
      hud: {
        ...SAVE,
        wave: state.wave,
        score: state.score,
        lives: state.lives,
        shards: state.shards,
        waterPct: Math.round((state.water / state.waterMax) * 100),
        level: lv.lv,
        multiplier: lv.x,
        bossHp: state.boss.hp,
        bossMaxHp: state.boss.maxHp,
        devilIn: Math.max(0, Math.ceil(state.boss.timer)),
        flares: `${state.flares.count} INCOMING \u00B7 ${Math.max(0, Math.ceil(state.flares.timer))}s`,
        timer: clockText(60 - state.time),
      },
      title: mode === 'title',
      overlay: mode === 'pick' ? 'pick' : mode === 'over' ? 'gameover' : null,
      shards: state.shards,
      clock: Math.max(0, Math.round(secondsToDry(state))),
      from: state.lastDrink ? Math.round((state.lastDrink.from / state.waterMax) * 100) : 64,
      to: state.lastDrink ? Math.round((state.lastDrink.to / state.waterMax) * 100) : 41,
      vignette: mode === 'over' ? 0.34 : 0.2,
    };
  }

  function reset() {
    state = createState({ shards: SAVE.shards });
    mode = 'title';
  }

  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    if (mode === 'title') {
      if (input.wasPressed('ArrowLeft', 'ArrowRight', 'a', 'd', 'w', 'c', 'Enter', ' ')) {
        mode = 'play';
      }
    } else if (mode === 'play') {
      step(state, dt, {
        move: input.move(),
        well: input.wasPressed('w', 'W'),
        repair: input.wasPressed('c', 'C'),
      });
      if (state.over) {
        mode = 'over';
      } else if (state.boss.hp <= 0) {
        mode = 'pick';
      }
    } else if (mode === 'pick') {
      for (let i = 0; i < PICKS.length; i++) {
        if (input.wasPressed(String(i + 1))) {
          applyPick(state, PICKS[i].id);
          state.boss.hp = state.boss.maxHp;
          state.boss.phase = PHASES.TELEGRAPH;
          state.boss.timer = 12;
          state.wave = Math.min(state.wave + 1, 12);
          mode = 'play';
        }
      }
    } else if (mode === 'over') {
      if (input.wasPressed('Enter', ' ', 'r', 'R')) reset();
    }

    render(ctx, scene(now / 1000));
    input.endFrame();
    requestAnimationFrame(tick);
  }

  // Pointer drag is a second way to steer the canopy.
  let dragging = false;
  const place = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const c = (x - (POOL.cx - POOL.rx)) / (2 * POOL.rx);
    state.canopyX = Math.max(0, Math.min(1, c));
  };
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    place(e);
    if (mode === 'title') mode = 'play';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) place(e);
  });
  canvas.addEventListener('pointerup', () => {
    dragging = false;
  });

  window.__LIVE__ = () => ({ state, mode, canopyPx: canopyPx(state.canopyX) });
  requestAnimationFrame(tick);
}

// capture helper for tooling
window.__DRAW__ = drawShot;
