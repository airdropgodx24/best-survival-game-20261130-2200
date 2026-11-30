// Emberfall Wilds — hand-in program for the make.fun survival-game bounty.
//
// Copies game/ and screenshots/ from this repository into the output directory
// (/output in the grader, or MAKEFUN_OUTPUT_DIR when set) and writes
// dossier.json with buildDossier from the kit library in vendor/.
// Node 22 standard library only; deterministic: same input, same bytes.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// Caps are the bounty's gate limits, passed whole so this program refuses
// exactly where the scorer would. A refusal is reported with the cap that
// named it (when one did) and a nonzero exit, never a partial dossier.
function writeDossierOrRefuse(): void {
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outDir, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    });
  } catch (err) {
    const limit = (err as { limit?: string | null }).limit;
    console.error('refused: ' + (err as Error).message + (limit ? ' [cap: ' + limit + ']' : ''));
    process.exitCode = 1;
    return;
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log('wrote ' + join(outDir, 'dossier.json') + ' (' + dossier.length + ' bytes)');
}

writeDossierOrRefuse();
