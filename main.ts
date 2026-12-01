// Emberfall Vale hand-in program (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser runs offline. This program copies game/ and screenshots/ into the
// output directory and writes dossier.json there with the vendored make.fun
// library, byte for byte as the scorer builds it.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: at most 4 screenshots of 256 KiB, at most 993 files
// and 48 MiB under game/, and no game/ path longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`emberfall-vale: dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  // buildDossier refuses an entry the scorer would refuse; say why and fail.
  console.error(`emberfall-vale: no dossier written: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
