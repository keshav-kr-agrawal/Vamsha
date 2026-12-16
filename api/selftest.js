// Vercel function: GET /api/selftest. Runs the 18-check self-test on the server.
import fs from "node:fs"; import path from "node:path";
import { selfTest } from "../core/selftest.mjs";
import { lyzrConfig } from "../core/agents.mjs";

export default function handler(req, res) {
  const ocr = JSON.parse(fs.readFileSync(path.join(process.cwd(), "test/fixtures/ocr.json"), "utf8"));
  res.status(200).json({ ...selfTest(ocr), runtime: lyzrConfig() ? "server · Lyzr agents" : "server · local agents (no Lyzr key)" });
}
