#!/usr/bin/env node
// Copies a locally built lamelle package into .lamelle/, where package.json points
// ("lamelle": "link:.lamelle") until lamelle is published on npm.
//
//   node scripts/lamelle-local.mjs [DIR]
//
// DIR defaults to $LAMELLE_DIR, else ../lamelle/target/npm/lamelle. Build it in a lamelle
// checkout with `make wasm-build` then `node lamelle-wasm/npm/pack.mjs`.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const from = path.resolve(
  process.argv[2] ?? process.env.LAMELLE_DIR ?? path.join(root, "../lamelle/target/npm/lamelle"),
);
const to = path.join(root, ".lamelle");

if (
  !fs.existsSync(path.join(from, "package.json")) ||
  !fs.existsSync(path.join(from, "lamelle.js"))
) {
  console.error(`lamelle-local: no lamelle package in ${from}`);
  console.error(
    "Build it in a lamelle checkout: make wasm-build && node lamelle-wasm/npm/pack.mjs",
  );
  process.exit(1);
}

fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true });
const { version } = JSON.parse(fs.readFileSync(path.join(to, "package.json"), "utf8"));
console.log(`lamelle-local: lamelle ${version} copied from ${from}`);
