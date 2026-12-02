/**
 * LAST OASIS - the entrypoint that hands the game in.
 *
 * It copies game/ and screenshots/ from this repository into the output
 * directory, then writes dossier.json with the kit's own buildDossier, so the
 * gate's rebuild is byte for byte this file's bytes. Every path is resolved from
 * import.meta.url, never from the working directory: the grader runs this file
 * from its own cwd, and the repository is wherever the module sits.
 *
 * MAKEFUN_OUTPUT_DIR stands in for /output outside the grader.
 */

import { chmodSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

/** The repository root: the directory this module is in. */
const ROOT = fileURLToPath(new URL('.', import.meta.url));

/** Where the grader wants the entry, or a stand-in when run by hand. */
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The bounty's limits, as its gate names them. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every file lands at 0644 and every directory at 0755, whatever the umask. */
const FILE_MODE = 0o644;
const DIR_MODE = 0o755;

/** Write a file directly and pin its mode. */
function writeFile(path: string, bytes: Uint8Array | string): void {
  writeFileSync(path, bytes);
  chmodSync(path, FILE_MODE);
}

/**
 * Copy a directory tree whole: files byte for byte at 0644, subdirectories at
 * 0755. Returns how many files it copied.
 */
function copyTree(from: string, to: string): number {
  mkdirSync(to, { recursive: true, mode: DIR_MODE });
  chmodSync(to, DIR_MODE);
  let copied = 0;
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) {
      copied += copyTree(src, dst);
    } else if (entry.isFile()) {
      writeFile(dst, readFileSync(src));
      copied += 1;
    } else {
      throw new Error(`entry: ${src} is neither a file nor a directory`);
    }
  }
  return copied;
}

/** Copy the entry, then write the dossier the gate will rebuild. */
function hand(): void {
  mkdirSync(OUT, { recursive: true, mode: DIR_MODE });
  chmodSync(OUT, DIR_MODE);

  const gameFiles = copyTree(join(ROOT, 'game'), join(OUT, 'game'));
  const shots = copyTree(join(ROOT, 'screenshots'), join(OUT, 'screenshots'));
  if (shots < 3 || shots > 4) {
    throw new Error(`screenshots: ${shots} copied, the bounty wants 3 or 4`);
  }

  // The dossier is built from the repository, not from the copy, so the Game
  // block the judge reads and the bytes the gate compares agree exactly.
  const dossier = buildDossier(ROOT, CAPS);
  writeFile(join(OUT, 'dossier.json'), dossier);

  const kb = (dossier.length / 1024).toFixed(1);
  console.log(`LAST OASIS handed in: ${gameFiles} game files, ${shots} screenshots, dossier ${kb} KiB at ${OUT}`);
}

hand();
