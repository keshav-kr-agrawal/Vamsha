// Renders submission/deck/deck.html to submission/Vamsha-Finale.pdf (1600x900 pages).
// submission/Vamsha-Tech4Bharat-2026.pdf is the deck as submitted: leave it as it is.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(pathToFileURL(path.join(root, "submission/deck/deck.html")).href, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: path.join(root, "submission/Vamsha-Finale.pdf"), width: "1600px", height: "900px", printBackground: true, preferCSSPageSize: true });
if (process.argv.includes("--png")) {
  const n = await page.locator("section.s").count();
  for (let i = 0; i < n; i++) await page.locator("section.s").nth(i).screenshot({ path: process.argv[process.argv.indexOf("--png") + 1] + `/s${i + 1}.png` });
}
await browser.close();
console.log("deck written");
