// Value range and lender file. Every number here is a TEST INPUT, not data about any real land.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import jsQR from "jsqr";
import { valueRange, minSales, inr } from "../core/value.mjs";
import { lenderData, lenderPdf, qrMatrix, verifyLenderQr } from "../core/lender.mjs";
import { runScenario } from "../core/selftest.mjs";
import { CASES } from "../core/papers.mjs";
import { reduce } from "../core/case.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OCR = JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/ocr.json")));
const NOW = new Date("2026-12-15T06:30:00Z");
const sale = (date, extent, consideration) => ({ date, extent, consideration });
const SALES = [sale("01/02/2025", "1-00", "1000000"), sale("10/05/2025", "2-00", "2200000"), sale("03/08/2025", "0-20", "450000"), sale("21/11/2025", "1-20", "1650000"), sale("05/01/2026", "1-00", "1150000")];

test("value: at 80% a range needs at least 4 sales; with fewer there is no range, only the guidance floor", () => {
  assert.equal(minSales(0.2), 4);
  const r = valueRange({ extent: "4-00", guidancePerAcre: 600000, sales: SALES.slice(0, 3), asOf: NOW });
  assert.equal(r.ok, false); assert.equal(r.n, 3); assert.match(r.reason, /at least 4/); assert.equal(r.floor, 2400000);
});
test("value: a range shows its sample size, sits on or above the guidance floor, and expires in 72 hours", () => {
  const r = valueRange({ extent: "4-00", guidancePerAcre: 600000, sales: SALES, asOf: NOW });
  assert.ok(r.ok); assert.equal(r.n, 5); assert.ok(r.low >= r.floor && r.low <= r.centre && r.centre <= r.high);
  assert.equal(Date.parse(r.expires) - NOW.getTime(), 72 * 3600e3); assert.match(r.label, /not a price/);
});
test("value: a high guidance value lifts the low end to the floor (never below the state's own figure)", () => {
  const r = valueRange({ extent: "4-00", guidancePerAcre: 1200000, sales: SALES, asOf: NOW });
  assert.ok(r.flooredAtGuidance); assert.equal(r.low, 4800000);
});
test("value: unusable sale rows are dropped and counted", () => {
  const r = valueRange({ extent: "4-00", guidancePerAcre: 600000, sales: [...SALES, sale("", "1-00", "1"), sale("01/01/2025", "x", "5")], asOf: NOW });
  assert.equal(r.dropped, 2); assert.equal(r.n, 5); assert.equal(inr(1234567), "Rs 12,34,567");
});
test("lender file: NOT A LENDER FILE before the new RTC, and the QR decodes to the case id and the data's SHA-256", () => {
  const log = runScenario(CASES.find((c) => c.key === "sold"), OCR).log;
  log.push({ type: "fact", key: "valuation", value: { guidancePerAcre: 600000, guidanceSource: "test input", sales: SALES }, by: "Meena", at: "2026-12-15T06:20:00Z" });
  const st = reduce(log); const L = lenderData(st, NOW);
  assert.equal(L.ready, false); assert.ok(L.why.some((w) => /mutation is not done/.test(w)));
  assert.ok(verifyLenderQr(L.qr, L.data)); assert.ok(!verifyLenderQr(L.qr, { ...L.data, value: { ...L.data.value, low: 1 } }), "an edited figure fails the check");
  const m = qrMatrix(L.qr); const scale = 4, quiet = 4, n = (m.length + 2 * quiet) * scale; const px = new Uint8ClampedArray(n * n * 4).fill(255);
  m.forEach((row, r) => row.forEach((dark, c) => { if (!dark) return; for (let y = 0; y < scale; y++) for (let x = 0; x < scale; x++) { const i = (((r + quiet) * scale + y) * n + (c + quiet) * scale + x) * 4; px[i] = px[i + 1] = px[i + 2] = 0; } }));
  assert.equal(jsQR(px, n, n)?.data, L.qr);
  const pdf = lenderPdf(st, NOW); assert.equal(String.fromCharCode(...pdf.slice(0, 5)), "%PDF-");
});
