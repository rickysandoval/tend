#!/usr/bin/env node
/**
 * Validate docs/README.md stays in sync with files in docs/.
 * - Every .md file under docs/ (except README.md) must be listed in the index table.
 * - Every file listed in the index table must exist under docs/.
 * Run from repo root: pnpm run check:docs
 */
import { readFileSync, readdirSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const docsDir = join(root, "docs");

function collectMdFiles(dir, prefix = "") {
  const entries = readdirSync(dir, { withFileTypes: true });
  const out = [];
  for (const e of entries) {
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.isFile() && e.name.endsWith(".md")) {
      if (e.name !== "README.md") out.push(rel);
    } else if (e.isDirectory() && !e.name.startsWith(".")) {
      out.push(...collectMdFiles(join(dir, e.name), rel));
    }
  }
  return out;
}

function extractIndexedFiles(readmeContent) {
  const tableStart = readmeContent.indexOf("| Area |");
  const tableEnd = readmeContent.indexOf("Root-level docs");
  if (tableStart === -1 || tableEnd === -1) return [];
  const table = readmeContent.slice(tableStart, tableEnd);
  // Match table cells that contain a .md filename (optionally in backticks)
  const matches = table.matchAll(/\|\s*`?([^|`]+\.md)`?\s*\|/g);
  const files = [];
  for (const m of matches) {
    const raw = m[1].trim();
    if (raw.endsWith(".md")) files.push(raw);
  }
  return [...new Set(files)];
}

const readmePath = join(docsDir, "README.md");
const readme = readFileSync(readmePath, "utf-8");

const actualFiles = collectMdFiles(docsDir);
const indexedFiles = extractIndexedFiles(readme);

const missingFromIndex = actualFiles.filter((f) => !indexedFiles.includes(f));
const missingFromFs = indexedFiles.filter((f) => !existsSync(join(docsDir, f)));

if (missingFromIndex.length > 0) {
  console.error("docs/README.md is missing these files in the index table:");
  missingFromIndex.forEach((f) => console.error("  -", f));
  console.error("Add a row for each in the table. See docs/README.md.");
  process.exit(1);
}

if (missingFromFs.length > 0) {
  console.error("docs/README.md lists files that do not exist:");
  missingFromFs.forEach((f) => console.error("  -", f));
  console.error("Remove or fix the row, or add the file.");
  process.exit(1);
}

console.log("docs/README.md index is in sync with docs/");
