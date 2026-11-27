// Turkey Run: Gobble Dash — make.fun entry program.
//
// Hands the game in: copies game/ and screenshots/ from this repository into
// the output directory and writes dossier.json there with buildDossier from
// the kit's vendor library, byte for byte the dossier the gate rebuilds.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The bounty's dossier caps, from turkey-run-game-01's competition.yaml:
// the source text is capped at 163,840 UTF-8 bytes and an entry hands in
// at most 4 screenshots of at most 256 KiB each.
const DOSSIER_CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
};

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoDir, "game"), join(outputDir, "game"), { recursive: true });
  cpSync(join(repoDir, "screenshots"), join(outputDir, "screenshots"), {
    recursive: true,
  });
  const dossier = buildDossier(repoDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(
    `turkey-run-game-01: game/ + screenshots/ copied, dossier.json written (${dossier.length} bytes) to ${outputDir}`,
  );
}

handIn();
