// DealHound — black-friday-deal-finder-01 entry (Node 22, standard library
// only). The site lives in app/ as plain static files: index.html opens in
// desktop Chrome and on a phone, works with no network request, and holds
// its deals in its own files. Every deal links out to its store.
//
// This program hands the entry in: it copies app/ and screenshots/ from
// beside this file into the output directory and writes dossier.json there
// with the vendored make.fun library (vendor/makefun-frontend.ts, the kit's
// copy, unchanged — the scorer rebuilds the dossier with its own copy and
// compares the two byte for byte).
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function fail(message) {
  throw new Error(`dealhound main.ts: ${message}`);
}

function copyTree(source, target) {
  if (!existsSync(source)) fail(`missing ${source}`);
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true });
}

function checkApp(dir) {
  if (!existsSync(join(dir, "index.html"))) {
    fail("app/index.html is missing");
  }
  return readdirSync(dir).length;
}

function checkScreenshots(dir) {
  const shots = readdirSync(dir)
    .filter((name) => !name.startsWith("."))
    .filter((name) => statSync(join(dir, name)).isFile());
  if (shots.length < 3 || shots.length > 4) {
    fail(`expected 3 or 4 screenshots, found ${shots.length}`);
  }
  for (const name of shots) {
    if (!/^[A-Za-z0-9._-]+$/.test(name) || name.startsWith("-")) {
      fail(`screenshot name not allowed: ${name}`);
    }
  }
  return shots;
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse — more than
// 4 screenshots or one over 256 KiB; more than 993 files and directories in
// app/ or 16 MiB of app files. app/ counts beside /output's own 1000-entry
// cap, its screenshots/ and dossier.json.
const dossierOptions = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

mkdirSync(outputDir, { recursive: true });
const appEntries = checkApp(join(repoRoot, "app"));
copyTree(join(repoRoot, "app"), join(outputDir, "app"));
copyTree(join(repoRoot, "screenshots"), join(outputDir, "screenshots"));

const shots = checkScreenshots(join(repoRoot, "screenshots"));

writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, dossierOptions));

console.log(`DealHound handed in: app/ + ${shots.length} screenshots + dossier.json -> ${outputDir}`);
