// The case pipeline. Each stage is a hop with a named component (a Lyzr agent, the local fallback, or code).
// Stages are idempotent: a finished stage is recorded in the case log and replayed, never re-run, so a case
// killed mid-way resumes where it stopped and never sends a lender file twice.
import { runAgent, lyzrConfig } from "./agents.mjs";
import { verify } from "./verifier.mjs";
import { buildPlan, valueRange } from "./plan.mjs";
import { lenderFilePdf, lenderFileModel } from "./lenderfile.mjs";
import { maskIds } from "./text.mjs";
import { freezeDocument } from "./attest.mjs";
import { buildAttestationSheet } from "./glossary.mjs";
import { inspectDeed, certifiedCopyApplication } from "./deed.mjs";

export const STAGES = ["intake", "read", "interview", "verify", "plan", "consent", "value", "lenderFile"];
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export class MemoryStore {
  constructor() { this.logs = new Map(); this.inbox = new Map(); }
  async events(id) { return this.logs.get(id) || []; }
  async append(id, ev) { if (!this.logs.has(id)) this.logs.set(id, []); this.logs.get(id).push(ev); }
  async deliver(id, bytes) { if (this.inbox.has(id)) return false; this.inbox.set(id, bytes); return true; }
  async delivered(id) { return this.inbox.has(id); }
}

// opts: { store, lyzr, chaos, onHop(hop), stopAfter, crashAt(stage) }
export async function runCase(kase, opts = {}) {
  const store = opts.store || new MemoryStore();
  const ctx = { caseId: kase.id, lyzr: opts.lyzr === undefined ? lyzrConfig() : opts.lyzr, chaos: opts.chaos || {} };
  const prior = await store.events(kase.id);
  const done = new Map(prior.filter((e) => e.type === "stage").map((e) => [e.stage, e]));
  const st = { caseId: kase.id, title: kase.title, synthetic: true, hops: [], resumed: done.size > 0 };
  const t0 = done.get("intake")?.t0 ?? Date.now();
  const tStart = now();

  const hop = async (stage, component, fn) => {
    if (done.has(stage)) { const e = done.get(stage); Object.assign(st, e.patch); st.hops.push({ ...e.hop, replayed: true }); opts.onHop?.({ ...e.hop, replayed: true }); return; }
    opts.crashAt?.(stage, "before");
    if (opts.slowMs) await new Promise((r) => setTimeout(r, opts.slowMs)); // chaos test: widen the window a kill can land in
    const t = now(); const r = await fn();
    const h = { stage, component: r.component || component, ms: +(now() - t).toFixed(2), summary: r.summary, fallback: !!r.fallback };
    st.hops.push(h); Object.assign(st, r.patch);
    await store.append(kase.id, { type: "stage", stage, hop: h, patch: r.patch, t0, at: Date.now() });
    opts.onHop?.(h);
    opts.crashAt?.(stage, "after");
  };

  await hop("intake", "code: intake", async () => {
    const integrity = freezeDocument(kase.docs);
    return {
      patch: { opened: new Date(t0).toISOString(), consentToProcess: true, integrity },
      summary: `Case ${kase.id} opened with consent; ${Object.keys(integrity.pages).length} docs hashed (${integrity.label})`,
    };
  });

  await hop("read", "", async () => {
    const r = await runAgent("reader", { docs: kase.docs }, ctx);
    const n = Object.values(r.out).filter((v) => v?.doc).length + (r.out.owners?.length || 0) * 3 + (r.out.genealogy?.length || 0);
    const attestationSheet = buildAttestationSheet({ ...kase, docHash: st.integrity?.documentHash }, r.out, kase.attestation || null);
    return { component: r.component, fallback: r.fallback, patch: { extraction: r.out, attestationSheet }, summary: `${n} fields read, each with the line it came from` };
  });

  await hop("interview", "", async () => {
    const r = await runAgent("interviewer", { interview: kase.interview }, ctx);
    return { component: r.component, fallback: r.fallback, patch: { family: r.out, transcript: kase.interview.map((t) => ({ ...t, a_en: maskIds(t.a_en) })) }, summary: `${r.out.members.length} family members from ${kase.interview.length} spoken answers` };
  });

  // Consent is collected before the final verify so the verifier sees the replies; the co-heir agent drafts and classifies.
  await hop("verify", "code: verifier", async () => {
    const pre = verify(kase, st.extraction, st.family, { consent: {} });
    const patch = { preVerdict: pre };
    if (pre.verdict === "incomplete" && kase.deed) {
      patch.gapReport = inspectDeed(kase.deed).gapReport;
      patch.certifiedCopyApp = certifiedCopyApplication(kase.deed, kase);
    }
    const label = pre.verdict === "incomplete" ? `INCOMPLETE: ${pre.codes.join(", ")}` : pre.codes.length ? `REFUSED: ${pre.codes.join(", ")}` : `All record checks pass; shares ${pre.shares.map((s) => s.share).join(" + ")} = ${pre.sharesTotal}`;
    return { patch, summary: label };
  });

  await hop("plan", "", async () => {
    const plan = buildPlan(kase, st.preVerdict);
    const r = await runAgent("caseworker", { plan, findings: st.preVerdict.checks.filter((c) => c.status === "fail") }, ctx);
    return { component: `code: planner + ${r.component}`, fallback: r.fallback, patch: { plan: { ...plan, spoken: r.out } }, summary: `${plan.steps.length} steps; first: ${plan.steps[0].title}` };
  });

  if (st.preVerdict.codes.length) { // refused or incomplete: nothing goes to co-heirs or lenders
    st.verdict = st.preVerdict;
    return finish(st, kase, tStart, opts, store);
  }

  await hop("consent", "", async () => {
    const replies = {}; const notes = {}; let comp = "";
    for (const s of st.preVerdict.shares) {
      const draft = await runAgent("coheir", { heir: s.name, share: s.share }, ctx);
      const said = kase.consent?.[s.name] === "disagree" ? "ಇಲ್ಲ, ನಾನು ಒಪ್ಪುವುದಿಲ್ಲ (No, I do not agree)" : kase.consent?.[s.name] === "agree" ? "ಹೌದು, ಒಪ್ಪಿಗೆ ಇದೆ (Yes, I agree)" : null;
      notes[s.name] = { ...draft.out, reply: said };
      if (said) { const c = await runAgent("coheir", { heir: s.name, reply: said }, ctx); replies[s.name] = c.out.label; comp = c.component; }
    }
    return { component: comp, patch: { consent: replies, consentNotes: notes }, summary: Object.entries(replies).map(([k, v]) => `${k}: ${v}`).join(", ") };
  });

  await hop("value", "", async () => {
    const verdict = verify(kase, st.extraction, st.family, { consent: st.consent });
    const value = valueRange(kase, st.extraction, verdict);
    const r = await runAgent("valuer", { value }, ctx);
    return { component: `code: value range + ${r.component}`, patch: { verdict, value: { ...value, spoken: r.out } }, summary: verdict.verdict === "ready" ? `Rs ${(value.low / 1e5).toFixed(1)}-${(value.high / 1e5).toFixed(1)} lakh, ${value.confidence} confidence` : `Not valued for lending: ${verdict.verdict}` };
  });

  if (st.verdict.verdict === "ready") {
    await hop("lenderFile", "code: lender file + mock lender inbox", async () => {
      const bytes = lenderFilePdf(st);
      const fresh = await store.deliver(kase.id, bytes);
      return { patch: { lenderFile: { bytes: bytes.length, delivered: true, duplicateBlocked: !fresh } }, summary: `${bytes.length} byte PDF delivered to the family's chosen lender (mock inbox)${fresh ? "" : "; already there, not sent twice"}` };
    });
  }
  return finish(st, kase, tStart, opts, store);
}

async function finish(st, kase, tStart, opts, store) {
  st.clockMs = +(now() - tStart).toFixed(1);
  st.outcome = st.verdict.verdict;
  await store.append(kase.id, { type: "done", outcome: st.outcome, at: Date.now() });
  return st;
}
export { lenderFilePdf, lenderFileModel };
