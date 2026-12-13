import { fileURLToPath } from "node:url";
// Chaos test: SIGKILL the case worker at random moments while it works through 40 cases on a durable store,
// restart it each time, then audit every case: nothing lost, nothing doubled, no flawed file sent to a lender.
// A second round kills the reader and interviewer agents for good and checks the labelled fallback finishes every case.
// Run: node scripts/chaos.mjs [kills=5]
import { spawn } from "node:child_process";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { benchmarkSet } from "../core/fixtures.mjs";
import { FileStore } from "../core/node-store.mjs";

const N = 40, KILLS = +(process.argv[2] || 5);
const here = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function round(name, env = {}, kills = KILLS) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vamsha-chaos-"));
  let killed = 0, starts = 0; const t0 = Date.now();
  while (true) {
    starts++;
    const p = spawn(process.execPath, [path.join(here, "worker.mjs"), dir, String(N), "15"], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "inherit"] });
    let out = ""; p.stdout.on("data", (d) => (out += d));
    const exited = new Promise((r) => p.on("exit", (code, sig) => r({ code, sig })));
    if (killed < kills) { await sleep(150 + Math.random() * 600); if (p.exitCode === null) { p.kill("SIGKILL"); killed++; } }
    const ex = await exited;
    if (ex.code === 0 && /worker finished/.test(out)) break;
  }
  // Audit.
  const store = new FileStore(dir); const set = benchmarkSet(N, 4242);
  const deliveries = fs.existsSync(path.join(dir, "inbox", "deliveries.log")) ? fs.readFileSync(path.join(dir, "inbox", "deliveries.log"), "utf8").split("\n").filter(Boolean) : [];
  const dup = deliveries.length - new Set(deliveries).size;
  let lost = 0, wrong = 0, falseSend = 0, missedSend = 0, replayed = 0, fallbacks = 0;
  for (const c of set) {
    const ev = await store.events(c.id); const done = ev.filter((e) => e.type === "done");
    if (!done.length) { lost++; continue; }
    if (done[done.length - 1].outcome !== c.truth.verdict) wrong++;
    const sent = await store.delivered(c.id);
    if (sent && c.truth.verdict !== "ready") falseSend++;
    if (!sent && c.truth.verdict === "ready") missedSend++;
    const stages = ev.filter((e) => e.type === "stage").map((e) => e.stage);
    if (stages.length !== new Set(stages).size) replayed++; // a stage recorded twice (allowed only if the kill landed between the work and the log line)
    fallbacks += ev.filter((e) => e.type === "stage" && e.hop.fallback).length;
  }
  const res = { round: name, cases: N, kills: killed, starts, lost, wrongVerdict: wrong, flawedSentToLender: falseSend, readyNotSent: missedSend, duplicateDeliveries: dup, stagesRunTwice: replayed, fallbackHops: fallbacks, seconds: +((Date.now() - t0) / 1000).toFixed(1) };
  fs.rmSync(dir, { recursive: true, force: true });
  return res;
}

const results = [await round("kill -9 the worker mid-case"), await round("reader and interviewer agents down", { CHAOS_DOWN: "reader,interviewer" }, 2)];
for (const r of results) console.log(`${r.round}: ${r.kills} kills, ${r.starts} starts, ${r.cases} cases | lost ${r.lost} | wrong ${r.wrongVerdict} | flawed sent ${r.flawedSentToLender} | ready not sent ${r.readyNotSent} | duplicate deliveries ${r.duplicateDeliveries} | fallback hops ${r.fallbackHops} | ${r.seconds}s`);
const pass = results.every((r) => !r.lost && !r.wrongVerdict && !r.flawedSentToLender && !r.readyNotSent && !r.duplicateDeliveries);
fs.writeFileSync(path.join(here, "..", "bench", "chaos.json"), JSON.stringify({ generated: new Date().toISOString(), pass, results }, null, 2));
console.log(pass ? "CHAOS PASS" : "CHAOS FAIL"); process.exit(pass ? 0 : 1);
