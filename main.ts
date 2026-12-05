// One Egg, One Legendary Breakfast — make.fun IMAGE bounty entry.
//
// The entry image (entry.png, committed in this repo) is a single glossy
// fried egg yolk on golden garlic fried rice: one egg, one legendary
// breakfast. This script simply copies that image to the grader's output
// location. Node stdlib only — no image libraries, no network calls.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.png");
const outputDir = "/output";
const target = join(outputDir, "entry.png");

if (!existsSync(source)) {
  console.error(`entry.png not found at ${source}`);
  process.exit(1);
}

const bytes = readFileSync(source);
if (bytes.length === 0) {
  console.error("entry.png is empty");
  process.exit(1);
}

// PNG magic bytes sanity check: 89 50 4E 47 0D 0A 1A 0A
const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!bytes.subarray(0, 8).equals(pngMagic)) {
  console.error("entry.png is not a valid PNG file");
  process.exit(1);
}

// IHDR validation: a truncated or corrupt file can still carry valid magic
// bytes, so confirm the IHDR chunk and the exact dimensions of the entry
// image (768x700) before handing it to the grader.
if (bytes.length < 33 || bytes.subarray(12, 16).toString("latin1") !== "IHDR") {
  console.error("entry.png is missing a valid IHDR chunk");
  process.exit(1);
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 768 || height !== 700) {
  console.error(`entry.png has unexpected dimensions ${width}x${height} (expected 768x700)`);
  process.exit(1);
}
console.log(`entry.png validated: PNG ${width}x${height}, ${bytes.length} bytes`);

mkdirSync(outputDir, { recursive: true });
writeFileSync(target, bytes);

const written = statSync(target);
console.log(`Wrote ${target} (${written.size} bytes, source ${bytes.length} bytes)`);
if (written.size !== bytes.length) {
  console.error("size mismatch after copy");
  process.exit(1);
}

// Round-trip check: re-read the output and confirm it is byte-identical to
// the source, so a partial disk write can never silently reach the grader.
const roundTrip = readFileSync(target);
if (!roundTrip.equals(bytes)) {
  console.error("output bytes differ from entry.png after copy");
  process.exit(1);
}
console.log("OK: entry.png copied to /output/entry.png");
