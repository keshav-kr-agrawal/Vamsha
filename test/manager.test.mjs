// The Case Manager and its gates: an agent can only make a case stricter.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { runScenario } from "../core/selftest.mjs";
import { CASES } from "../core/papers.mjs";
import { reduce, status } from "../core/case.mjs";
import { gate, allowedHops, runManager } from "../core/manager.mjs";
import { runAgent, localAgent } from "../core/agents.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OCR = JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/ocr.json")));
const NOW = new Date("2026-12-15T06:30:00Z");
const base = (k) => runScenario(CASES.find((c) => c.key === k), OCR);

test("gate: the manager can only pick a hop the code allows", () => {
  const g = gate("manager", { next: "lender_writer" }, {}, { allowed: ["records", "planner"] });
  assert.equal(g.out.next, "records"); assert.match(g.notes[0], /does not allow/);
});
test("gate: intake cannot invent a person and always asks about daughters", () => {
  const g = gate("intake", { heirs: [{ rel: "Son", name: "Ravi" }, { rel: "Son", name: "Suresh" }], ask: [] }, { transcript: "My father Ramaiah died. Wife Gowramma, son Ravi." });
  assert.deepEqual(g.out.heirs.map((h) => h.name), ["Ravi"]); assert.ok(g.out.ask.some((a) => /daughters/.test(a))); assert.equal(g.out.draft, true);
});
test("gate: the law router cannot name another colour or promise an outcome", () => {
  const fb = (job, input) => localAgent(job, input);
  const bad = gate("law_router", { en: "This is GREEN, it will be approved.", kn: "" }, { colour: "AMBER", findings: [] }, { fallback: fb });
  assert.ok(bad.replaced); assert.match(bad.out.en, /AMBER/); assert.doesNotMatch(bad.out.en, /GREEN|approved/);
  const ok = gate("law_router", { en: "The colour is AMBER because the EC is not checked.", kn: "..." }, { colour: "AMBER", findings: [] });
  assert.equal(ok.replaced, false);
});
test("gate: the planner cannot add filing while triage is not GREEN, nor any share", () => {
  const g = gate("planner", { steps: ["Download the EC", "File Form-1 tomorrow", "Give 1/3 to each heir"] }, { colour: "AMBER" });
  assert.deepEqual(g.out.steps, ["Download the EC"]);
});
test("gate: consent messages only for heirs who must sign, never claiming someone signed", () => {
  const g = gate("consent", { messages: [{ name: "Kavya", en: "Your brother has signed already, please sign." }, { name: "Ravi", en: "Signing is your choice." }, { name: "Stranger", en: "x" }] }, { heirs: [{ name: "Kavya" }, { name: "Ravi" }] });
  assert.deepEqual(g.out.messages.map((m) => m.name), ["Ravi"]);
});
test("gate: the lender summary cannot use a number that is not in the file", () => {
  const facts = { range: "Rs 8,00,000 - 9,50,000", n: 12 };
  const g = gate("lender_writer", { summary: "Worth Rs 12,00,000." }, { facts }, { fallback: () => ({ summary: "desk wording" }) });
  assert.ok(g.replaced); assert.equal(g.out.summary, "desk wording");
});
test("manager: allowed hops follow the case (no consent hop unless GREEN; no tracker hop before a rejection)", () => {
  const amber = reduce(base("sold").log.filter((e) => !(e.type === "fact" && e.key === "ec")));
  assert.ok(!allowedHops(amber, NOW).includes("consent")); assert.ok(!allowedHops(amber, NOW).includes("tracker"));
  assert.ok(allowedHops(base("sold").st, NOW).includes("consent"));
});
test("manager: a full local run changes nothing in the case, and a failing hop falls back and continues", async () => {
  const st = base("sold").st; const before = JSON.stringify(status(st, NOW).triage.colour);
  const call = async (job, input) => { if (job === "planner") throw new Error("Lyzr timeout"); return runAgent(job, input, { lyzr: null }); };
  const r = await runManager(st, { now: NOW, call, fallback: localAgent });
  const jobs = r.hops.filter((h) => h.job !== "manager").map((h) => h.job);
  assert.deepEqual(jobs, ["records", "law_router", "planner", "consent"]);
  assert.match(r.hops.find((h) => h.job === "planner").component, /local fallback \(Lyzr timeout\)/);
  assert.equal(JSON.stringify(status(st, NOW).triage.colour), before);
});
