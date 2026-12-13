// Cinder Pact — the hand-in entrypoint.
//
// This file is the program the bounty runs: it gathers the finished game
// (game/ plus the screenshots/) into the output folder and asks the kit's
// dossier library to describe the whole entry in dossier.json. The grader
// runs this file twice and expects both runs to leave identical bytes, so
// nothing here depends on the clock, on chance, or on what the folder held
// before: the output folder is emptied first, then filled from scratch.

import { buildDossier } from "./vendor/makefun-game.ts";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The caps the bounty scores by: the dossier text stays under 160 KiB, at
// most four screenshots of at most 256 KiB each, and game/ stays under 993
// files, 48 MiB, and 1000 bytes a path. These are the gate's own numbers
// from RULES.txt, passed straight through to the dossier builder.
const CINDER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
} as const;

// Where the finished entry goes: the grader's /output, or whatever folder
// the caller points at with MAKEFUN_OUTPUT_DIR when running it by hand.
const HANDIN_DIR =
  process.env.MAKEFUN_OUTPUT_DIR && process.env.MAKEFUN_OUTPUT_DIR.length > 0
    ? process.env.MAKEFUN_OUTPUT_DIR
    : "/output";

// The repository root is the folder this file sits in.
const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

// How many plain files a folder holds, counting every nested folder too.
// Only used for the one summary line this program prints.
function tallyPlainFiles(folder: string): number {
  let found = 0;
  for (const name of readdirSync(folder)) {
    const whole = join(folder, name);
    if (statSync(whole).isDirectory()) found += tallyPlainFiles(whole);
    else found += 1;
  }
  return found;
}

// Make a copied tree readable by any user, as the grader requires: files
// 0644, directories 0755. The copies arrive read-only from the repository
// (0444/0555), which is readable too, but the grader names 0644/0755, so
// set them exactly and leave nothing to interpretation.
function makeWorldReadable(folder: string): void {
  for (const name of readdirSync(folder)) {
    const whole = join(folder, name);
    if (statSync(whole).isDirectory()) {
      makeWorldReadable(whole);
    } else {
      chmodSync(whole, 0o644);
    }
  }
  // The folder itself too: cpSync hands the top folder the source's mode,
  // which is not 0755, and the grader requires every directory 0755.
  chmodSync(folder, 0o755);
}

// Empty a folder by removing only what sits inside it. The folder itself
// is never removed, renamed, recreated or chmodded: in the grader it is a
// mount point owned by another user, and touching it fails the whole run.
function clearFolderInside(folder: string): void {
  mkdirSync(folder, { recursive: true });
  for (const name of readdirSync(folder)) {
    rmSync(join(folder, name), { recursive: true, force: true });
  }
}

function handInCinderPact(): void {
  const gameFrom = join(REPO_ROOT, "game");
  const shotsFrom = join(REPO_ROOT, "screenshots");
  if (!existsSync(gameFrom) || !statSync(gameFrom).isDirectory()) {
    throw new Error("hand-in refused: game/ is missing from the repository");
  }
  if (!existsSync(shotsFrom) || !statSync(shotsFrom).isDirectory()) {
    throw new Error("hand-in refused: screenshots/ is missing from the repository");
  }

  // Start from an empty folder so a second run writes exactly what the
  // first run wrote, byte for byte. Only the entries inside are removed;
  // the folder itself is left alone (the grader owns it).
  clearFolderInside(HANDIN_DIR);

  // The game and its screenshots go in whole, bytes untouched.
  cpSync(gameFrom, join(HANDIN_DIR, "game"), { recursive: true });
  cpSync(shotsFrom, join(HANDIN_DIR, "screenshots"), { recursive: true });
  makeWorldReadable(join(HANDIN_DIR, "game"));
  makeWorldReadable(join(HANDIN_DIR, "screenshots"));

  // The dossier is the library's own canonical write of this folder.
  const dossierBytes = buildDossier(HANDIN_DIR, { ...CINDER_CAPS });
  writeFileSync(join(HANDIN_DIR, "dossier.json"), dossierBytes);
  chmodSync(join(HANDIN_DIR, "dossier.json"), 0o644);

  const gameFiles = tallyPlainFiles(join(HANDIN_DIR, "game"));
  const shotFiles = readdirSync(join(HANDIN_DIR, "screenshots")).length;
  console.log(
    `Cinder Pact handed in: ${gameFiles} game files, ${shotFiles} screenshots, dossier.json ${dossierBytes.length} bytes -> ${HANDIN_DIR}`,
  );
}

handInCinderPact();
