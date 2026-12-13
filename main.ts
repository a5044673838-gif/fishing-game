// Gullmere Dusk — hand-in program.
//
// Copies the playable game and its screenshots from this repository into the
// output directory, then asks the vendored dossier builder to describe them.
// The output directory is /output in the grader; MAKEFUN_OUTPUT_DIR stands in
// for it anywhere else. Running twice writes identical bytes: the copy is a
// plain recursive copy and the dossier is built from the copied files alone.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

/** Every file under `dir`, as paths relative to it, in a stable order. */
function listFiles(dir: string, prefix = ''): string[] {
  const found: string[] = [];
  for (const name of readdirSync(join(dir, prefix)).sort()) {
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(join(dir, rel)).isDirectory()) found.push(...listFiles(dir, rel));
    else found.push(rel);
  }
  return found;
}

/** Plain-language checks run before the dossier builder, so a refusal names the fix. */
function preflight(): string[] {
  const problems: string[] = [];
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  else if (statSync(join(gameDir, 'index.html')).size > 1024 * 1024) {
    problems.push('game/index.html is over the 1 MiB cap');
  }
  const gameFiles = existsSync(gameDir) ? listFiles(gameDir) : [];
  const gameBytes = gameFiles.reduce((sum, f) => sum + statSync(join(gameDir, f)).size, 0);
  if (gameFiles.length > CAPS.game_max_files!) {
    problems.push(`game/ holds ${gameFiles.length} files, over the ${CAPS.game_max_files} cap`);
  }
  if (gameBytes > CAPS.game_max_bytes!) {
    problems.push(`game/ weighs ${gameBytes} bytes, over the ${CAPS.game_max_bytes} cap`);
  }
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort()
    : [];
  if (shots.length < 3 || shots.length > CAPS.screenshots!.max) {
    problems.push(`screenshots/ holds ${shots.length} images, want 3 or ${CAPS.screenshots!.max}`);
  }
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > CAPS.screenshots!.max_bytes) {
      problems.push(`screenshots/${name} is ${size} bytes, over the ${CAPS.screenshots!.max_bytes} cap`);
    }
  }
  return problems;
}

function main(): void {
  const problems = preflight();
  if (problems.length > 0) {
    console.error('Gullmere Dusk hand-in refused:');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outDir, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Gullmere Dusk hand-in refused by the dossier builder (${err.limit ?? 'input'}):`);
      console.error(`  ${err.message}`);
      console.error('Fix the named file, then run this program again.');
      process.exit(1);
    }
    throw err;
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`handed in: game/ + screenshots/ + dossier.json (${dossier.length} bytes) -> ${outDir}`);
}

main();
