// The Case Manager: a Lyzr manager agent picks the next sub-agent; code decides which hops are allowed, builds each
// hop's input from the case, and gates each hop's output before anyone sees it. Gates can only remove or replace
// what an agent said; nothing an agent says can approve, clear, file, record a fact or loosen the triage colour.
// If a hop fails, the manager re-plans: the hop falls back to its labelled local version and the run continues.
import { triage } from "./triage.mjs";
import { SOURCES } from "./records.mjs";
import { trackState } from "./tracker.mjs";
import { fact } from "./facts.mjs";
import { citeText } from "./law.mjs";
import { lenderData } from "./lender.mjs";

export const HOPS = ["intake", "records", "law_router", "planner", "consent", "tracker", "lender_writer"];
const COLOUR_WORDS = /\b(GREEN|AMBER|RED|NO PATH)\b/g;
const LOOSE = /\b(approved|guarantee[sd]?|clear title|certainly|definitely will)\b/i;

export function caseSummary(st, now = new Date()) {
  const t = triage(st, now);
  return { colour: t.colour, unknowns: t.findings.filter((f) => f.unknown).map((f) => f.title).slice(0, 8), findings: t.findings.length,
    fetched: [...new Set((st.records || []).filter((r) => r.status === "fetched").map((r) => r.kind))], stage: trackState(st, now).stage };
}

// Which hops the code allows now, in the plan's order. The manager may pick among these and nothing else.
export function allowedHops(st, now = new Date(), ran = []) {
  const t = triage(st, now); const tr = trackState(st, now); const out = [];
  if (fact(st, "intakeTranscript") && !ran.includes("intake")) out.push("intake");
  if (!ran.includes("records")) out.push("records");
  if (!ran.includes("law_router")) out.push("law_router");
  if (!ran.includes("planner")) out.push("planner");
  if (t.colour === "GREEN" && t.heirs.rows.some((r) => r.mustSign) && !ran.includes("consent")) out.push("consent");
  if (tr.stage === "rejected" && !ran.includes("tracker")) out.push("tracker");
  if (tr.stage === "rtc_updated" && lenderData(st, now).data.value?.ok && !ran.includes("lender_writer")) out.push("lender_writer");
  return out;
}

export function hopInput(job, st, now = new Date()) {
  const t = triage(st, now);
  switch (job) {
    case "intake": return { transcript: String(fact(st, "intakeTranscript") || "").slice(0, 4000) };
    case "records": return { summary: caseSummary(st, now) };
    case "law_router": return { colour: t.colour, findings: t.findings.slice(0, 6).map((f) => ({ title: f.title, law: f.law.map((l) => citeText(l.id)) })) };
    case "planner": return { colour: t.colour, findings: t.findings.slice(0, 8).map((f) => ({ title: f.title, next: f.next })) };
    case "consent": return { heirs: t.heirs.rows.filter((r) => r.mustSign).map((r) => ({ name: r.name, rel: r.rel })) };
    case "tracker": { const tr = trackState(st, now); return { reason: tr.events.slice(-1)[0]?.reason || "", plan: tr.plan?.steps || [] }; }
    case "lender_writer": return { facts: lenderData(st, now).lenderFacts };
    default: return {};
  }
}

// Gates. Each returns { out, notes } where notes say what the gate removed. `fallback(job, input)` supplies the
// local, rule-written output when a gate has to replace an agent's answer wholesale.
export function gate(job, out, input, ctx = {}) {
  const notes = []; const o = JSON.parse(JSON.stringify(out || {}));
  switch (job) {
    case "manager": {
      const allowed = ctx.allowed || [];
      if (o.next !== "done" && !allowed.includes(o.next)) { notes.push(`manager chose “${o.next}”, which the code does not allow now`); o.next = allowed[0] || "done"; }
      break; }
    case "intake": {
      const said = String(input.transcript || "").toLowerCase();
      const before = o.heirs?.length || 0;
      o.heirs = (o.heirs || []).filter((h) => said.includes(String(h.name).toLowerCase().split(/\s+/)[0]));
      if (o.heirs.length < before) notes.push(`${before - o.heirs.length} name(s) not in what the family said were removed (no invented people)`);
      if (!o.heirs.some((h) => /daughter/i.test(h.rel)) && !(o.ask || []).some((a) => /daughter/i.test(a))) { o.ask = [...(o.ask || []), "Ask directly: did the deceased have any daughters, married or not?"]; notes.push("added the daughters question"); }
      o.draft = true; break; }
    case "records": {
      const before = o.fetch?.length || 0; o.fetch = (o.fetch || []).filter((k) => SOURCES[k]);
      if (o.fetch.length < before) notes.push("unknown sources removed"); break; }
    case "law_router": {
      const words = [...`${o.en || ""} ${o.kn || ""}`.matchAll(COLOUR_WORDS)].map((m) => m[1]);
      if (words.some((w) => w !== input.colour) || LOOSE.test(`${o.en} ${o.kn}`) || !String(o.en || "").includes(input.colour)) {
        notes.push("the explanation named another colour, promised an outcome or left out the colour; replaced with the desk's own wording");
        return { out: ctx.fallback ? ctx.fallback(job, input) : { en: "", kn: "" }, notes, replaced: true }; }
      break; }
    case "planner": {
      const before = o.steps?.length || 0;
      o.steps = (o.steps || []).filter((x) => !/\bshares?\b|\d+\s*\/\s*\d+/i.test(x) && (input.colour === "GREEN" || !/\b(file|filing|submit)\b/i.test(x)));
      if (o.steps.length < before) notes.push(input.colour === "GREEN" ? "steps about shares removed" : "filing steps removed: triage is not GREEN"); break; }
    case "consent": {
      const names = new Set((input.heirs || []).map((h) => h.name));
      const before = o.messages?.length || 0;
      o.messages = (o.messages || []).filter((m) => names.has(m.name) && !/\b(has|have) (signed|agreed)\b/i.test(`${m.en} ${m.kn}`) && !LOOSE.test(m.en || ""));
      if (o.messages.length < before) notes.push("messages for unknown people, or saying someone already signed, were removed"); break; }
    case "tracker": { o.extra = (o.extra || []).filter((x) => !LOOSE.test(x)); break; }
    case "lender_writer": {
      const allowedNums = new Set(JSON.stringify(input.facts || {}).match(/\d[\d,.]*/g) || []);
      const nums = String(o.summary || "").match(/\d[\d,.]*/g) || [];
      if (LOOSE.test(o.summary || "") || /\bprice\b/i.test(o.summary || "") || nums.some((n) => !allowedNums.has(n))) {
        notes.push("the summary used a number not in the file or a word like approved/price; replaced with the desk's wording");
        return { out: ctx.fallback ? ctx.fallback(job, input) : { summary: "" }, notes, replaced: true }; }
      break; }
  }
  return { out: o, notes, replaced: false };
}

// Runs the manager loop. `call(job, input)` runs one agent (Lyzr or local) and returns { out, component }.
export async function runManager(st, { now = new Date(), call, fallback, maxHops = HOPS.length } = {}) {
  const ran = [], hops = [];
  for (let i = 0; i < maxHops; i++) {
    const allowed = allowedHops(st, now, ran); if (!allowed.length) break;
    let pick;
    try { const m = await call("manager", { summary: caseSummary(st, now), allowed }); pick = gate("manager", m.out, {}, { allowed }); hops.push({ job: "manager", component: m.component, out: pick.out, notes: pick.notes }); }
    catch (e) { pick = { out: { next: allowed[0], why: `manager failed (${e.message}); code picked the next hop` }, notes: ["manager failed; re-planned in code"] }; hops.push({ job: "manager", component: "code", ...pick }); }
    const job = pick.out.next; if (job === "done") break;
    ran.push(job);
    const input = hopInput(job, st, now);
    let r; try { r = await call(job, input); } catch (e) { r = { out: fallback(job, input), component: `local fallback (${e.message})` }; }
    const g = gate(job, r.out, input, { fallback });
    hops.push({ job, component: r.component, out: g.out, notes: g.notes, replaced: g.replaced });
  }
  return { hops, note: "Advice only. Every hop's output passed a code gate; nothing here changes the case until a person acts." };
}
