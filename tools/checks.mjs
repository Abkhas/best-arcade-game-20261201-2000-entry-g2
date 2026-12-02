/**
 * LAST OASIS - the eight consistency checks.
 *
 * They guard the promises the design makes and the limits the bounty sets:
 * the frozen save state, the ledger total, the screenshots, the offline
 * references, the file budget, a reproducible dossier, the headless sim test
 * and the README badges. Every check prints one line; the run writes
 * checks.json and exits non-zero if any check fails.
 *
 * `node tools/checks.mjs`
 */

import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from '../vendor/makefun-game.ts';
import { LEDGER, LEDGER_TOTAL, SAVE, WATER_MAX, WATER_START } from '../game/src/constants.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const GAME = join(ROOT, 'game');
const SHOTS = join(ROOT, 'screenshots');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every file under a directory, as paths relative to it, POSIX separators. */
function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      for (const inner of walk(full)) out.push(`${entry.name}/${inner}`);
    } else if (entry.isFile()) {
      out.push(entry.name);
    }
  }
  return out;
}

/** Width and height from a JPEG's frame header, or null. */
function jpegSize(buf) {
  let i = 2;
  while (i + 8 < buf.length) {
    if (buf[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = buf[i + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    const length = buf.readUInt16BE(i + 2);
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isFrame) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + length;
  }
  return null;
}

/** The static and dynamic import specifiers of one module. */
function specifiersOf(source) {
  const found = [];
  for (const m of source.matchAll(/(?:^|\n)\s*(?:import|export)[\s\S]*?from\s*['"]([^'"]+)['"]/g)) found.push(m[1]);
  for (const m of source.matchAll(/(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g)) found.push(m[1]);
  for (const m of source.matchAll(/import\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) found.push(m[1]);
  return found;
}

const checks = [];
const add = (id, title, fn) => {
  try {
    const detail = fn();
    checks.push({ id, title, pass: true, detail: detail ?? 'ok' });
    console.log(`PASS  ${id}  ${title}`);
  } catch (err) {
    checks.push({ id, title, pass: false, detail: err.message });
    console.log(`FAIL  ${id}  ${title} - ${err.message}`);
  }
};

const ok = (cond, message) => {
  if (!cond) throw new Error(message);
};
const eq = (actual, expected, what) => {
  if (actual !== expected) throw new Error(`${what} is ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
};

// ------------------------------------------------------------- 1. save state
add('save-state', 'the frozen save state is exactly the briefed one', () => {
  eq(SAVE.wave, 6, 'wave');
  eq(SAVE.waves, 12, 'waves');
  eq(SAVE.board, 'LAST OASIS', 'board');
  eq(SAVE.score, 142700, 'score');
  eq(SAVE.best, 145200, 'best');
  eq(SAVE.runs, 27, 'runs');
  eq(SAVE.lives, 4, 'lives');
  eq(SAVE.shards, 67, 'shards');
  eq(SAVE.waterPct, 64, 'waterPct');
  eq(SAVE.level, 3, 'level');
  eq(SAVE.multiplier, 5, 'multiplier');
  eq(SAVE.bossHp, 2, 'bossHp');
  eq(SAVE.bossMaxHp, 7, 'bossMaxHp');
  eq(SAVE.timer, '0:51', 'timer');
  eq(WATER_START / WATER_MAX, 0.64, 'starting water is 64% of the pool');
  return 'WAVE 6/12, 142,700, x5, BOSS HP 2/7, 0:51';
});

// ------------------------------------------------------------- 2. the ledger
add('ledger-sums', 'the seven ledger lines total the frozen score', () => {
  eq(LEDGER.length, 7, 'rows');
  eq(LEDGER_TOTAL, 142700, 'total');
  eq(LEDGER_TOTAL, SAVE.score, 'total vs score');
  for (const [label, points] of LEDGER) ok(Number.isInteger(points) && points > 0, `${label} is not a whole positive number`);
  return LEDGER.map(([label, points]) => `${label} ${points.toLocaleString('en-US')}`).join(' + ') + ' = 142,700';
});

// ------------------------------------------------------------- 3. screenshots
add('screenshots', 'four live-canvas renders, 1280x720, each under 256 KiB', () => {
  const names = readdirSync(SHOTS).filter((n) => !n.startsWith('.')).sort();
  eq(names.length, 4, 'screenshot count');
  const details = [];
  for (const name of names) {
    ok(/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name), `${name} is not a legal screenshot name`);
    const path = join(SHOTS, name);
    ok(statSync(path).isFile(), `${name} is not a regular file`);
    const bytes = statSync(path).size;
    ok(bytes <= 262144, `${name} is ${bytes} bytes, over 256 KiB`);
    const buf = readFileSync(path);
    ok(buf[0] === 0xff && buf[1] === 0xd8, `${name} is not a JPEG`);
    const size = jpegSize(buf);
    ok(size !== null, `${name} has no frame header`);
    eq(size.w, 1280, `${name} width`);
    eq(size.h, 720, `${name} height`);
    details.push(`${name} ${size.w}x${size.h} ${(bytes / 1024).toFixed(1)} KiB`);
  }
  return details.join(', ');
});

// ------------------------------------------------------------- 4. no network
add('no-network', 'every reference is relative to a file inside game/', () => {
  const html = readFileSync(join(GAME, 'index.html'), 'utf8');
  ok(!/https?:\/\//i.test(html), 'index.html names an http(s) URL');
  const refs = [...html.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/g)].map((m) => m[1]);
  for (const ref of refs) {
    ok(!/^(?:https?:)?\/\//i.test(ref), `index.html loads ${ref} over the network`);
    ok(ref.startsWith('data:') || !ref.startsWith('/'), `index.html loads the absolute ${ref}`);
  }
  let imports = 0;
  for (const rel of walk(GAME)) {
    if (!rel.endsWith('.js') && !rel.endsWith('.mjs')) continue;
    const from = join(GAME, rel);
    const source = readFileSync(from, 'utf8');
    ok(!/https?:\/\//i.test(source), `${rel} names an http(s) URL`);
    for (const spec of specifiersOf(source)) {
      imports += 1;
      ok(spec.startsWith('./') || spec.startsWith('../'), `${rel} imports the bare specifier ${spec}`);
      const target = resolve(from, '..', spec);
      ok(target.startsWith(GAME + sep), `${rel} imports ${spec}, outside game/`);
      ok(existsSync(target), `${rel} imports ${spec}, which does not exist`);
    }
  }
  return `${refs.length} html references and ${imports} module imports, all local`;
});

// ------------------------------------------------------------- 5. file budget
add('game-budget', 'game/ is inside the bounty file budget', () => {
  const files = walk(GAME);
  let bytes = 0;
  let entries = 0;
  for (const rel of files) {
    bytes += statSync(join(GAME, rel)).size;
    entries += 1;
    ok(Buffer.byteLength(rel, 'utf8') <= 1000, `${rel} has a path over 1,000 bytes`);
  }
  const dirs = new Set();
  for (const rel of files) {
    const parts = rel.split('/');
    for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('/'));
  }
  const total = entries + dirs.size;
  const indexBytes = statSync(join(GAME, 'index.html')).size;
  ok(total <= 993, `game/ holds ${total} entries, over 993`);
  ok(bytes <= 50331648, `game/ is ${bytes} bytes, over 48 MiB`);
  ok(indexBytes <= 1048576, `index.html is ${indexBytes} bytes, over 1 MiB`);
  return `${total} entries, ${files.length} files, ${(bytes / 1024).toFixed(1)} KiB`;
});

// ------------------------------------------------------------- 6. dossier
add('dossier-stable', 'two builds are byte-identical and the entrypoint is honest', () => {
  const a = buildDossier(ROOT, CAPS);
  const b = buildDossier(ROOT, CAPS);
  eq(Buffer.compare(Buffer.from(a), Buffer.from(b)), 0, 'the two builds differ');
  ok(a.length <= 1536 * 1024, `the dossier is ${a.length} bytes, over 1.5 MiB`);
  const main = readFileSync(join(ROOT, 'main.ts'), 'utf8');
  ok(!main.includes('JSON.stringify'), 'main.ts serialises the dossier itself');
  ok(main.includes('import.meta.url'), 'main.ts does not resolve its paths from import.meta.url');
  ok(main.includes('chmodSync'), 'main.ts does not pin the file mode');
  ok(main.includes('buildDossier'), 'main.ts does not build the dossier with the kit');
  const scratch = mkdtempSync(join(tmpdir(), 'oasis-dossier-'));
  try {
    const out = join(scratch, 'dossier.json');
    writeFileSync(out, a);
    const again = readFileSync(out);
    eq(Buffer.compare(again, Buffer.from(a)), 0, 'the written dossier differs from the build');
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  return `${(a.length / 1024).toFixed(1)} KiB, stable across two builds`;
});

// ------------------------------------------------------------- 7. the sim test
add('sim-test', 'the headless simulation test exits 0', () => {
  const run = spawnSync(process.execPath, [join(ROOT, 'test', 'sim.test.mjs')], { cwd: ROOT, encoding: 'utf8' });
  const tail = `${run.stdout ?? ''}${run.stderr ?? ''}`.trim().split('\n').slice(-1)[0];
  ok(run.status === 0, `exit ${run.status}: ${tail}`);
  return tail;
});

// ------------------------------------------------------------- 8. the README
add('readme-badges', 'the README carries the three live badges and the licence is MIT', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  const base = 'https://make.fun/badge/best-arcade-game-20261201-2000';
  for (const url of [`${base}.svg`, `${base}/handg/best-arcade-game-20261201-2000-entry-g2/rank.svg`, `${base}/handg/best-arcade-game-20261201-2000-entry-g2/reward.svg`]) {
    ok(readme.includes(url), `the README is missing ${url}`);
  }
  ok(!/\{(?:owner|repo|description|run|referral_code)\}/.test(readme), 'the README still holds a template placeholder');
  ok(/make\.fun\/bounty\/best-arcade-game-20261201-2000/.test(readme), 'the badges do not link to the bounty page');
  const licence = readFileSync(join(ROOT, 'LICENSE'), 'utf8');
  ok(/MIT License/.test(licence), 'LICENSE is not the MIT licence');
  ok(/Permission is hereby granted/.test(licence), 'LICENSE holds no MIT grant');
  return '3 badges, no placeholders, MIT';
});

// ------------------------------------------------------------- report
const passed = checks.filter((c) => c.pass).length;
const report = { competition: 'best-arcade-game-20261201-2000', entry: 'last-oasis', passed, total: checks.length, checks };
const reportPath = join(ROOT, 'checks.json');
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
try {
  chmodSync(reportPath, 0o644);
} catch {
  // Windows has no POSIX modes to pin; the file is written either way.
}
console.log('');
console.log(`${passed}/${checks.length} PASS`);
process.exitCode = passed === checks.length ? 0 : 1;
