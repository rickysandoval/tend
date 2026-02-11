#!/usr/bin/env node
/**
 * UX Screenshot Capture Script
 *
 * Run with: npx playwright test scripts/capture-ux-screenshots.mjs
 * Or: node scripts/capture-ux-screenshots.mjs (if Playwright browsers installed)
 *
 * Requires: App running at http://localhost:8081, API at localhost:3001
 */

import { chromium } from "playwright";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";

const BASE_URL = "http://localhost:8081";
const SCREENSHOT_DIR = "ux-test-screenshots";

async function main() {
  await mkdir(SCREENSHOT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();

  const capture = async (name, path = "") => {
    const url = path ? `${BASE_URL}${path}` : BASE_URL;
    await page.goto(url, { waitUntil: "networkidle", timeout: 15000 });
    await page.waitForTimeout(1500);
    const file = join(SCREENSHOT_DIR, `${name}.png`);
    await page.screenshot({ path: file, fullPage: false });
    console.log(`Captured: ${file}`);
  };

  try {
    await capture("01-overview-initial", "/");
    await capture("02-shelf", "/shelf");
    await capture("03-all-activities", "/all-activities");

    // Activity detail (use seeded activity ID)
    await capture("04-activity-detail", "/activity/20000000-0000-4000-8000-000000000001");
  } catch (err) {
    console.error("Capture failed:", err.message);
  } finally {
    await browser.close();
  }
}

main();
