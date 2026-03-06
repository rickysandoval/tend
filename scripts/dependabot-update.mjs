#!/usr/bin/env node
/**
 * List Dependabot security alerts via GitHub CLI and update dependencies.
 * Requires: gh auth login (or GH_TOKEN), then from repo root: node scripts/dependabot-update.mjs
 */
import { spawnSync } from "child_process";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

function gh(args, parse = true) {
  const result = spawnSync("gh", args, {
    encoding: "utf-8",
    cwd: root,
  });
  if (result.status !== 0 && result.stderr) {
    console.error(result.stderr);
    if (result.stderr.includes("GH_TOKEN") || result.stderr.includes("not logged in")) {
      console.error("\nRun: gh auth login");
      process.exit(1);
    }
    process.exit(result.status || 1);
  }
  const out = result.stdout.trim();
  return parse && out ? JSON.parse(out) : out;
}

// Get repo owner/name
const repoJson = gh(["repo", "view", "--json", "nameWithOwner"]);
const repo = repoJson.nameWithOwner; // e.g. "rickysandoval/tend"

console.log("Fetching Dependabot alerts for", repo, "\n");

let alerts;
try {
  alerts = gh(["api", `repos/${repo}/dependabot/alerts`]);
} catch (e) {
  console.error("Failed to fetch alerts. Run: gh auth login");
  process.exit(1);
}

if (!Array.isArray(alerts) || alerts.length === 0) {
  console.log("No Dependabot alerts found.");
  process.exit(0);
}

const open = alerts.filter((a) => a.state === "open");
if (open.length === 0) {
  console.log("No open alerts. All resolved.");
  process.exit(0);
}

console.log(`Found ${open.length} open alert(s):\n`);

for (const a of open) {
  const dep = a.dependency || {};
  const pkg = dep.package?.name ?? dep.package_name ?? "?";
  const vuln = a.security_vulnerability || {};
  const severity = vuln.severity ?? "?";
  const first_patched = vuln.first_patched_version?.identifier;
  const vulnerable = vuln.vulnerable_version_range ?? "?";

  console.log(`  [${severity.toUpperCase()}] ${pkg}`);
  console.log(`      vulnerable: ${vulnerable}`);
  if (first_patched) console.log(`      fix: ${first_patched}`);
  console.log("");

}

console.log("---");
console.log("Running: pnpm audit");
spawnSync("pnpm", ["audit"], { cwd: root, stdio: "inherit" });

console.log("\nRunning: pnpm update -r");
spawnSync("pnpm", ["update", "-r"], { cwd: root, stdio: "inherit" });

console.log("\nRe-run: pnpm audit");
const auditFinal = spawnSync("pnpm", ["audit"], { cwd: root, stdio: "inherit" });

console.log("\nIf alerts remain, add overrides in root package.json and run pnpm install.");
process.exit(auditFinal.status === 0 ? 0 : 1);
