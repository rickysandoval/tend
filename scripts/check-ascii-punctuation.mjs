#!/usr/bin/env node
/**
 * Fail if repo contains problematic Unicode punctuation that breaks
 * search/replace and tooling. Use with: node scripts/check-ascii-punctuation.mjs
 *
 * Forbidden: curly/smart apostrophes and quotes (use ASCII ', " only).
 */

import { readFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { readdirSync } from "fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const FORBIDDEN = [
  { char: "\u2018", name: "left single quote (')" },
  { char: "\u2019", name: "right single quote (')" },
  { char: "\u201C", name: "left double quote (\")" },
  { char: "\u201D", name: "right double quote (\")" },
];

const EXTENSIONS = new Set([".md", ".ts", ".tsx", ".js", ".mjs", ".cjs", ".yaml", ".yml", ".json", ".sql", ".mdc"]);
const IGNORE_DIRS = new Set([".git", "node_modules", "dist", "build", ".expo", ".next", "coverage"]);

function scanDir(dir, results) {
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      if (!IGNORE_DIRS.has(e.name)) scanDir(full, results);
      continue;
    }
    const ext = e.name.includes(".") ? "." + e.name.split(".").pop() : "";
    if (!EXTENSIONS.has(ext)) continue;
    const content = readFileSync(full, "utf-8");
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const { char, name } of FORBIDDEN) {
        if (line.includes(char)) {
          results.push({
            file: full.replace(root + "/", ""),
            line: i + 1,
            name,
            snippet: line.trim().slice(0, 80),
          });
        }
      }
    }
  }
}

const results = [];
scanDir(root, results);

if (results.length === 0) {
  console.log("check-ascii-punctuation: no forbidden Unicode punctuation found.");
  process.exit(0);
}

console.error("check-ascii-punctuation: forbidden Unicode punctuation (use ASCII ', \" only):\n");
for (const r of results) {
  console.error(`  ${r.file}:${r.line}  ${r.name}`);
  console.error(`    ${r.snippet}`);
}
console.error(`\nTotal: ${results.length} occurrence(s).`);
process.exit(1);
