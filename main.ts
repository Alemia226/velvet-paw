// Velvet Paw hand-in program (Node 22+, standard library only).
// Stages the offline game and its screenshots into the output directory and
// writes dossier.json through the vendored make.fun library, so the judge
// reads exactly what this repository ships.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

for (const part of ["game", "screenshots"]) {
  if (!existsSync(join(repoRoot, part))) {
    console.error(`Velvet Paw: cannot hand in, ${part}/ is missing beside main.ts`);
    process.exit(1);
  }
}
if (!existsSync(join(repoRoot, "game", "index.html"))) {
  console.error("Velvet Paw: game/index.html is missing");
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
cpSync(join(repoRoot, "screenshots"), join(outputDir, "screenshots"), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, caps));
console.log("Velvet Paw: game, screenshots and dossier.json staged for the judge.");
