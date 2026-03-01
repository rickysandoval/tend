#!/usr/bin/env node
/**
 * Generate icon.png and adaptive-icon.png from the SVG sources.
 * Run from apps/mobile: pnpm run icon:generate
 * Requires: pnpm add -D sharp
 */
import sharp from "sharp";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const assetsDir = join(__dirname, "..", "assets");
const size = 1024;

async function generate() {
  // Full icon (cream + T) -> icon.png
  const iconSvg = readFileSync(join(assetsDir, "icon.svg"));
  await sharp(iconSvg).resize(size, size).png().toFile(join(assetsDir, "icon.png"));
  console.log("Wrote assets/icon.png");

  // Foreground only (T, transparent) -> adaptive-icon.png
  const adaptiveSvg = readFileSync(join(assetsDir, "adaptive-icon.svg"));
  await sharp(adaptiveSvg)
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(join(assetsDir, "adaptive-icon.png"));
  console.log("Wrote assets/adaptive-icon.png");
}

generate().catch((err) => {
  console.error(err);
  process.exit(1);
});
