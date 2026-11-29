// Tidebreak Clash — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library. The game itself lives in game/; this file only
// hands it in.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, openSync, readSync, readdirSync } from 'node:fs';
import { closeSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than
// 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB
// of game files, in all, or a path under game/ over 1000 bytes: game/ counts
// beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written.');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with
  // the cap it is over, and exit 1. The grader keeps a run's output from
  // you, so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}


// ---- dossier refusals: the same checks buildDossier makes, listed in full ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line
 * each, where buildDossier itself stops at the first: a cap (`dossier cap:`)
 * with the path over it and what was measured, a count or bytes, or another
 * rule a file breaks (`dossier:`). `root` is the directory the kit hands in,
 * game or app. It reads only directory listings and each screenshot's first
 * 8 bytes.
 */
function refusalReport(dir: string, root: string, caps: DossierCaps, first: DossierError): string {
  const lines: string[] = [`${first.message}`];
  const gameDir = join(dir, root);
  const shotsDir = join(dir, 'screenshots');

  function walk(path: string, rel: string, files: string[]): void {
    let names: string[] = [];
    try {
      names = readdirSync(path);
    } catch {
      return;
    }
    for (const name of names.sort()) {
      const child = join(path, name);
      const childRel = rel ? `${rel}/${name}` : name;
      let stat;
      try {
        stat = lstatSync(child);
      } catch {
        continue;
      }
      if (stat.isDirectory()) walk(child, childRel, files);
      else if (stat.isFile()) files.push(childRel);
    }
  }

  function magicBytes(path: string): string {
    let fd = -1;
    try {
      fd = openSync(path, 'r');
      const buf = Buffer.alloc(8);
      const read = readSync(fd, buf, 0, 8, 0);
      return buf.subarray(0, read).toString('hex');
    } catch {
      return '';
    } finally {
      if (fd >= 0) closeSync(fd);
    }
  }

  // Screenshots: at most caps.screenshots.max, each a whole PNG or JPEG
  // under caps.screenshots.max_bytes.
  let shotNames: string[] = [];
  try {
    shotNames = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
  } catch {
    shotNames = [];
  }
  if (shotNames.length > caps.screenshots.max) {
    lines.push(`dossier cap: screenshots (${shotNames.length} files) over max ${caps.screenshots.max}`);
  }
  for (const name of shotNames) {
    const path = join(shotsDir, name);
    const stat = lstatSync(path);
    const magic = magicBytes(path);
    const isPng = magic.startsWith('89504e470d0a1a0a');
    const isJpeg = magic.startsWith('ffd8ff');
    if (!isPng && !isJpeg) lines.push(`dossier: screenshots/${name} is not a whole PNG or JPEG`);
    if (stat.size > caps.screenshots.max_bytes) {
      lines.push(`dossier cap: screenshots/${name} (${stat.size} bytes) over max ${caps.screenshots.max_bytes}`);
    }
  }

  // game/: file and byte caps, path lengths, and index.html's own cap.
  const files: string[] = [];
  walk(gameDir, '', files);
  if (files.length > caps.game_max_files) {
    lines.push(`dossier cap: ${root}/ (${files.length} files) over max ${caps.game_max_files}`);
  }
  let totalBytes = 0;
  for (const rel of files) {
    const stat = lstatSync(join(gameDir, rel));
    totalBytes += stat.size;
    if (Buffer.byteLength(`${root}/${rel}`, 'utf8') > caps.game_path_max_bytes) {
      lines.push(`dossier cap: ${root}/${rel} path over max ${caps.game_path_max_bytes} bytes`);
    }
  }
  if (totalBytes > caps.game_max_bytes) {
    lines.push(`dossier cap: ${root}/ (${totalBytes} bytes) over max ${caps.game_max_bytes}`);
  }
  const indexPath = join(gameDir, 'index.html');
  try {
    const indexStat = lstatSync(indexPath);
    if (indexStat.size > 1024 * 1024) {
      lines.push(`dossier cap: ${root}/index.html (${indexStat.size} bytes) over max 1048576`);
    }
  } catch {
    lines.push(`dossier: ${root}/index.html is missing`);
  }
  return lines.join('\n');
}
