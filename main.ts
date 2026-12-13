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
  // first run wrote, byte for byte.
  rmSync(HANDIN_DIR, { recursive: true, force: true });
  mkdirSync(HANDIN_DIR, { recursive: true });

  // The game and its screenshots go in whole, bytes untouched.
  cpSync(gameFrom, join(HANDIN_DIR, "game"), { recursive: true });
  cpSync(shotsFrom, join(HANDIN_DIR, "screenshots"), { recursive: true });

  // The dossier is the library's own canonical write of this folder.
  const dossierBytes = buildDossier(HANDIN_DIR, { ...CINDER_CAPS });
  writeFileSync(join(HANDIN_DIR, "dossier.json"), dossierBytes);

  const gameFiles = tallyPlainFiles(join(HANDIN_DIR, "game"));
  const shotFiles = readdirSync(join(HANDIN_DIR, "screenshots")).length;
  console.log(
    `Cinder Pact handed in: ${gameFiles} game files, ${shotFiles} screenshots, dossier.json ${dossierBytes.length} bytes -> ${HANDIN_DIR}`,
  );
}

handInCinderPact();
