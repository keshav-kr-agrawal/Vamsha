// Self-test: one good case and one bad case through every stage, each hop naming the component that handled it.
// Used by GET /api/selftest, the "Check every stage" button in the app, and `npm run selftest`.
import { showcase } from "./fixtures.mjs";
import { runCase, MemoryStore } from "./pipeline.mjs";
import { followCase } from "./journey.mjs";

export async function selfTest(opts = {}) {
  const t0 = Date.now(); const store = new MemoryStore();
  const good = showcase("clean"), bad = showcase("shares");
  const g = await runCase({ ...good, id: good.id + "-ST" }, { ...opts, store });
  const j = await followCase(g, opts);
  const b = await runCase({ ...bad, id: bad.id + "-ST" }, { ...opts, store });
  const checks = [
    { name: "Good case reaches 'ready'", pass: g.outcome === "ready" },
    { name: "Good case: lender PDF delivered once", pass: await store.delivered(g.caseId) && store.inbox.size === 1 },
    { name: "Good case: shares sum to exactly 1", pass: g.verdict.sharesTotal === "1" },
    { name: "Good case: rejection notice read and case re-planned", pass: j.events.some((e) => e.kind === "recovery" && e.parsed.missing.length) },
    { name: "Bad case (shares add up to more than 1) refused", pass: b.outcome === "refused" && b.verdict.codes.includes("SHARES_SUM") },
    { name: "Bad case: nothing sent to co-heirs or the lender", pass: !(await store.delivered(b.caseId)) && !b.hops.some((h) => h.stage === "consent") },
  ];
  return { pass: checks.every((c) => c.pass), seconds: +((Date.now() - t0) / 1000).toFixed(2), checks,
    good: { caseId: g.caseId, outcome: g.outcome, hops: g.hops, journey: j.events.filter((e) => e.kind === "recovery").map((e) => ({ stage: "followup", component: e.who, summary: e.what })) },
    bad: { caseId: b.caseId, outcome: b.outcome, hops: b.hops, refusedWith: b.verdict.checks.filter((c) => c.status === "fail").map((c) => c.evidence) },
    lyzr: !!(opts.lyzr ?? null) };
}
