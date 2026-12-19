// A case is an append-only log of events. The state, the flags and the report are all computed from the log,
// so every value can be traced to the person (or agent) and the moment that put it there, and a case killed
// mid-way replays to exactly the same state.
//
// Rules this file enforces (docs/v2-design.md):
//  R1 no assumption: a field only has a value if a person approved or typed it.
//  R2 a person approves every step; high-risk flags need a second person (maker-checker).
//  R3 flag, don't fix: code raises flags; only people clear the ones that can be cleared at all.
//  R4 no share calculation: bequests are copied from the will; code only checks they add up to the land.
//  R5 a copy is not proof: the family's papers are compared field by field with the official copy.
//  R6 time-stamped: every result is "true as of" the official copy's fetch time and expires after TTL_HOURS.
//  R7 identity only by a recorded video liveness check, reviewed by a person.
//  R8 a will is checked by people against a checklist; code never approves a will.
import { suggestFields, REQUIRED } from "./fields.mjs";
import { pageGate } from "./ocr.mjs";
import { nameKey, sameName, parseExtent, parseDate, fmtExtent } from "./text.mjs";
import { triage } from "./triage.mjs";
import { tenureHits } from "./deskchecks.mjs";
import { certificateCheck } from "./filing.mjs";
import { consentState } from "./esign.mjs";
import { dpdpRefuse } from "./dpdp.mjs";

export const TTL_HOURS = 72;
export const WILL_ITEMS = {
  signature: "Testator's signature compared with the reference signature, side by side",
  witnesses: "Two attesting witnesses have signed (Indian Succession Act, s.63)",
  original: "The original will was seen at the desk, not only a photo",
};
const SAME_AS_OFFICIAL = ["survey", "extent", "owner", "ownerExtent", "khata", "village", "taluk"];
const NONE = /^(none|nil|ಇಲ್ಲ|-)$/i;

// ---------- events ----------
// Every event: { type, at (ISO), by (person name, or "agent:<name>" / "code") , ... }
export function addPaperEvent({ paperId, kind, title, role, file, ocr, signals = [], by, at, ref = null, original = null, clean = null }) {
  const gate = pageGate(ocr);
  // original: the photo as taken, when the desk straightened it before reading (clean says what was done).
  return { type: "paper", paperId, kind, title, role, file, ocr, gate, suggestions: suggestFields(kind, ocr, gate), signals, ref, by, at, ...(original ? { original, clean } : {}) };
}

// ---------- reduce ----------
export function reduce(log) {
  const st = { id: null, papers: {}, order: [], agents: [], will: {}, identities: {}, clears: {}, facts: {}, records: [], nk: [], track: [], consents: [], dpdp: [], real: false, makers: new Set(), people: new Set(), errors: [] };
  for (const e of log) {
    if (e.by && !String(e.by).includes(":") && e.by !== "code") st.people.add(e.by);
    switch (e.type) {
      case "open": st.id = e.caseId; st.opened = e.at; st.real = e.real === true; break;
      case "dpdp": st.dpdp.push(e); break; // notice shown + consent given / withdrawn / case erased (core/dpdp.mjs)
      case "paper": {
        const fields = {};
        for (const s of e.suggestions) fields[s.key] = { ...s, src: "ocr", by: null, at: null };
        st.papers[e.paperId] = { id: e.paperId, kind: e.kind, title: e.title, role: e.role, file: e.file, ocr: e.ocr, gate: e.gate, fields, signals: e.signals, ref: e.ref, at: e.at, by: e.by, original: e.original || null, clean: e.clean || null };
        st.order.push(e.paperId); break;
      }
      case "field": {
        const p = st.papers[e.paperId]; if (!p) break;
        const f = p.fields[e.key] || { key: e.key, label: e.label || e.key, line: null, bbox: e.bbox || null, conf: null, src: "human" };
        if (e.action === "approve") { if (f.value == null) { st.errors.push(`${e.key}: nothing to approve; type the value instead`); break; } Object.assign(f, { status: "approved", by: e.by, at: e.at }); }
        if (e.action === "correct") Object.assign(f, { status: "corrected", value: String(e.value).trim(), src: "human", by: e.by, at: e.at, note: e.reason || null });
        if (e.action === "reject") Object.assign(f, { status: "rejected", value: null, by: e.by, at: e.at, note: e.reason || null });
        p.fields[e.key] = f; st.makers.add(e.by); break;
      }
      case "agent": {
        st.agents.push(e);
        // The second reader can only make a field stricter: where it disagrees with the OCR, or says the value
        // looks misread, the field goes to a person and loses its suggested value.
        const p = st.papers[e.paperId];
        if (e.job === "reader" && p) for (const r of e.out.fields || []) {
          const f = p.fields[r.key]; if (!f || f.status !== "suggested") continue;
          const norm = (x) => String(x ?? "").replace(/\s+/g, " ").trim().toLowerCase();
          // Papers print "ಕನ್ನಡ / English"; the OCR value is the English side. A two-language answer agrees only if
          // one side matches the OCR value exactly. Anything else is a disagreement.
          const sides = (x) => [norm(x), ...String(x ?? "").split(" / ").map(norm)];
          if (r.value == null || !sides(r.value).includes(norm(f.value))) Object.assign(f, { status: "needs_human", seen: f.value, value: null,
            reason: r.value == null ? `${e.component} says this looks misread` : `${e.component} read “${r.value}”, OCR read “${f.value}”: they disagree` });
        }
        break;
      }
      case "will_mark": st.will[e.item] = { mark: e.mark, note: e.note, by: e.by, at: e.at }; break;
      case "identity": st.identities[e.personId] = { ...e, review: null }; break;
      case "identity_review": if (st.identities[e.personId]) st.identities[e.personId].review = { mark: e.mark, note: e.note, by: e.by, at: e.at }; break;
      case "clear": st.clears[e.flagId] = e; break;
      // A fact the operator recorded from what the family said or from a record they looked at (EC, e-Chawadi).
      // Only a named person can record one (refuse() below); an agent's answer never becomes a fact.
      // A public record fetched for this case (core/records.mjs), stamped with time and SHA-256. Evidence only.
      case "record": st.records.push(e); break;
      case "nk": st.nk.push(e); break;
      case "consent": st.consents.push(e); break; // per heir: requested / signed / declined / reviewed (core/esign.mjs)        // Nadakacheri application: applied / status / issued / rejected
      case "track": st.track.push(e); break;  // mutation after filing: filed / notice / objection / certified / rtc_updated / rejected
      case "fact": st.facts[e.key] = { value: e.value, source: e.source || null, by: e.by, at: e.at }; break;
    }
  }
  return st;
}

// Validates an action against the rules BEFORE it is appended. Returns null or a reason it is refused.
export function refuse(log, e, now = new Date()) {
  const st = reduce(log);
  if (!e.by || String(e.by).includes(":")) return "Only a named person can do this; agents and code cannot approve anything.";
  const dp = dpdpRefuse(st, e); if (dp) return dp;
  if (["clear", "will_mark", "identity_review"].includes(e.type)) {
    if (e.type === "clear") {
      const f = flags(st, now).find((x) => x.id === e.flagId);
      if (!f) return "That flag is not open.";
      if (!f.clearable) return `This flag cannot be cleared by anyone: ${f.fix}`;
      if (!e.reason || e.reason.trim().length < 8) return "Write the reason you are clearing it (at least a few words).";
      if (f.severity === "high" && st.makers.has(e.by)) return makerChecker(e.by);
    } else if (st.makers.has(e.by)) return makerChecker(e.by);
    if (e.type === "will_mark" && e.mark === "ok" && !e.note) return "Say what you checked.";
  }
  if (e.type === "field" && e.action === "correct" && !String(e.value || "").trim()) return "Type the value exactly as it is written on the paper.";
  if (e.type === "track" && e.stage === "filed") { const s = status(st, now); if (!s.cleared) return `Not for filing yet: ${s.label}.`;
    const c = consentState(st, now); if (!c.all) return `Not for filing yet: consent counted for ${c.rows.filter((r) => r.counts).length} of ${c.rows.length} heirs who must sign (${c.rows.filter((r) => !r.counts).map((r) => `${r.name}: ${r.state}`).join("; ")}).`;
    if (!String(e.ack || "").trim()) return "Type the acknowledgement number the office gave."; }
  if (e.type === "consent" && e.action === "reviewed") {
    const signed = [...st.consents].reverse().find((c) => c.heir === e.heir && c.action === "signed" && c.mode === "in_person");
    if (!signed) return "There is no in-person signature for this heir to review.";
    if (signed.by === e.by) return `Maker-checker: ${e.by} recorded this signature, so a second person must review it.`;
    if (!String(e.note || "").trim()) return "Say what you reviewed (the recorded statement, the ID).";
  }
  if (e.type === "consent" && e.action === "signed" && e.mode === "esp" && !String(e.txn || "").startsWith("ESP-")) return "An eSign signature needs the ESP transaction; the sandbox cannot produce one.";
  if (e.type === "nk" && e.action === "applied" && !String(e.ack || "").trim()) return "Type the Nadakacheri application number.";
  if (e.type === "track" && e.stage === "rejected" && !String(e.reason || "").trim()) return "Type the reason exactly as the order states it.";
  if (e.type === "fact" && (e.value == null || String(e.value).trim() === "")) return "Record an answer, or leave the question unanswered (it stays unknown).";
  return null;
}
const makerChecker = (who) => `Maker-checker: ${who} approved or typed fields in this case, so a second person must do this.`;

// ---------- values that people approved ----------
export const val = (p, key) => { const f = p?.fields[key]; return f && (f.status === "approved" || f.status === "corrected") ? f.value : null; };
export const multi = (p, prefix) => p ? Object.values(p.fields).filter((f) => f.key.startsWith(prefix) && /\d+$/.test(f.key) && (f.status === "approved" || f.status === "corrected")).map((f) => f) : [];
export const byKind = (st, kind, role) => st.order.map((id) => st.papers[id]).filter((p) => p.kind === kind && (!role || p.role === role));
export const officials = (st) => byKind(st, "official_rtc").sort((a, b) => a.at.localeCompare(b.at));
const sameValue = (k, a, b) => k === "owner" ? nameKey(a) === nameKey(b) : String(a).replace(/\s+/g, "").toLowerCase() === String(b).replace(/\s+/g, "").toLowerCase();
export const parseBequest = (v) => { const m = String(v).match(/^(\d{1,3}-[0-3]\d) to (.+?)(?: \(([^)]+)\))?$/); return m ? { extent: m[1], to: m[2].trim(), relation: m[3] || null } : null; };

// A stable fingerprint of a flag's evidence: a clearance only holds while the evidence it was given for is unchanged.
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

// ---------- flags ----------
export function flags(st, now = new Date()) {
  const out = [];
  const add = (id, severity, title, detail, { clearable = false, fix = "", cites = [] } = {}) => {
    // hard: no person can clear it; it only goes away if the facts change. Otherwise a non-clearable flag goes away
    // when the missing action is done (a paper added, a check marked).
    const f = { id, severity, title, detail, clearable, hard: !clearable && /^No one can clear this/.test(fix), fix, cites, evidence: hash(title + detail) };
    const c = st.clears[id];
    if (c && c.evidence === f.evidence) { f.cleared = { by: c.by, at: c.at, reason: c.reason }; }
    out.push(f);
  };
  const papers = st.order.map((id) => st.papers[id]);
  const offs = officials(st); const off = offs[offs.length - 1];

  for (const p of papers) {
    if (!p.gate.readable) add(`gate:${p.id}`, "high", `${p.title}: needs human reading`, `Vamsha did not suggest anything from this page. ${p.gate.reasons.join(". ")}.`,
      { clearable: true, fix: "A person reads the page (use the enhanced view), types any field that matters, and a second person clears this.", cites: [{ paper: p.id }] });
    for (const f of Object.values(p.fields)) {
      if (f.status === "needs_human") add(`read:${p.id}:${f.key}`, "normal", `${p.title}: ${f.label} needs a person to read it`, f.reason, { fix: "Type the value exactly as written, or reject the field.", cites: [{ paper: p.id, bbox: f.bbox }] });
    }
    for (const k of REQUIRED[p.kind] || []) if (!p.fields[k] || p.fields[k].status === "rejected")
      add(`missing:${p.id}:${k}`, "normal", `${p.title}: ${k} not found`, "The field was not found on the page. Read the paper and type it, or note why it is absent.", { fix: "Type the value from the paper.", cites: [{ paper: p.id }] });
    if (p.role === "family") for (const s of p.signals || [])
      add(`signal:${p.id}:${s.code}`, "normal", `${p.title}: ${s.title}`, s.detail, { clearable: true, fix: "Note where this image came from. This is a hint only; the official-copy comparison is what decides.", cites: [{ paper: p.id }] });
  }

  // Tenure words on any page (PTCL, Inam, Gomala, B-kharab, phodi, non-alienation): a person confirms at the office.
  for (const t of tenureHits(st)) add(`tenure:${t.paper}:${t.flag}`, t.flag === "GOMALA" || t.flag === "KHARAB_B" ? "high" : "normal", `${t.title}: ${t.flag.replace(/_/g, " ").toLowerCase()} on the page`,
    `${t.effect} Seen on line ${t.evidence.line}: “${t.evidence.text}”.`, { clearable: true, fix: `${t.needs}. Confirm the current restriction at the office and note it.`, cites: [{ paper: t.paper }] });

  // The issued family tree certificate against what the family declared at the desk (Nadakacheri step).
  const cc = certificateCheck(st);
  if (cc && !cc.same) add("nk:certificate", "high", "The family tree certificate differs from what the family declared",
    `${cc.missing.length ? `Declared but not on the certificate: ${cc.missing.map((h) => `${h.name} (${h.rel})`).join(", ")}. ` : ""}${cc.extra.length ? `On the certificate but not declared: ${cc.extra.map((m) => `${m.name} (${m.rel})`).join(", ")}.` : ""}`,
    { fix: "Find out why with the family. A missing heir means the certificate must be corrected; the desk never decides two names are one person.", cites: [{ paper: byKind(st, "family_tree")[0].id }] });

  // An inheritance case needs these papers at minimum; a missing one cannot be cleared away.
  for (const [k, t] of [["death", "Death certificate of the owner"], ["family_tree", "Family tree (vamshavruksha) certificate"]])
    if (!byKind(st, k).length) add(`case:missing:${k}`, "high", `${t} is not on file`, "An inheritance case cannot go to the office without it.", { fix: "Add the paper." });

  // R5: one official copy is required, and the family's RTC must match it field by field.
  if (!off) add("official:none", "high", "No official copy of the RTC", "The operator has not fetched the RTC from the official land records portal. A paper the family brought is a copy, not proof, so nothing in this case can be cleared.", { fix: "Fetch the RTC from the official portal and add it as the official copy." });
  if (off) {
    for (const fam of byKind(st, "rtc", "family")) for (const k of SAME_AS_OFFICIAL) {
      const a = val(fam, k), b = val(off, k);
      if (a != null && b != null && !sameValue(k, a, b)) add(`mismatch:${fam.id}:${k}`, "high", `Family copy does not match the official record: ${k}`,
        `The family's paper says “${a}”, the official copy says “${b}”. A paper that differs from the official record is not accepted, however genuine it looks.`,
        { fix: "No one can clear this. The family must explain the difference at the Taluk office; the official record stands.", cites: [{ paper: fam.id, bbox: fam.fields[k].bbox }, { paper: off.id, bbox: off.fields[k].bbox }] });
    }
    // R6: a later fetch of the official record is compared with the earlier one.
    if (offs.length > 1) { const prev = offs[offs.length - 2];
      const changed = SAME_AS_OFFICIAL.concat(["mode", "liabilities", "pending"]).filter((k) => { const a = val(prev, k), b = val(off, k); return a != null && b != null && !sameValue(k, a, b); });
      if (changed.length) add(`recheck:${off.id}`, "high", "The official record changed since the last check",
        changed.map((k) => `${k}: “${val(prev, k)}” → “${val(off, k)}”`).join("; ") + `. Earlier copy fetched ${fmtIst(prev.at)}${val(prev, "generated") ? ` (portal date ${val(prev, "generated")})` : ""}, this one ${fmtIst(off.at)}${val(off, "generated") ? ` (portal date ${val(off, "generated")})` : ""}.`,
        { fix: "No one can clear this. Everything checked before this change is void; start the case again on the current record.", cites: [{ paper: prev.id }, { paper: off.id }] });
    }
    const li = val(off, "liabilities"), pend = val(off, "pending");
    if (li && !NONE.test(li)) add(`encumbrance:${off.id}`, "high", "The official RTC shows a liability", `Liabilities: “${li}”.`, { clearable: true, fix: "Note the liability with the lender or co-operative named; a second person clears it with the reason." });
    if (pend) add(`pending:${off.id}`, "high", "A mutation is pending on the official RTC", `Pending: “${pend}”.`, { fix: "No one can clear this. Wait for the pending mutation to be decided." });
  }

  // Cross-paper checks on approved values only.
  const death = byKind(st, "death")[0], tree = byKind(st, "family_tree")[0], will = byKind(st, "will")[0];
  const owner = val(off, "owner");
  if (death && owner && val(death, "name") && !sameName(owner, val(death, "name"))) add("x:death-owner", "high", "Death certificate names someone else", `Official owner “${owner}”, death certificate “${val(death, "name")}”.`, { fix: "No one can clear this. Bring the right certificate." });
  if (tree && death && val(tree, "deceased") && val(death, "name") && !sameName(val(tree, "deceased"), val(death, "name"))) add("x:tree-death", "high", "Family tree certificate is for someone else", `Tree: “${val(tree, "deceased")}”, death certificate: “${val(death, "name")}”.`, { fix: "No one can clear this." });

  // R4 + R8: the will. Code copies and adds up; it never divides land and never approves a will.
  // Without a will, the succession is by law and the office records the shares. The desk only needs a person to
  // record that the family says there is no will; the heir checklist (core/heirs.mjs) then decides who must sign.
  if (death && !will && st.facts.will?.value !== "none") add("instrument:none", "high", st.facts.will?.value === "exists" ? "The family says there is a will, but it is not on file" : "Not yet asked: is there a will?",
    "Vamsha never divides land on its own. If there is a will, it decides; if there is none, the law that applies to this family decides and the revenue office records the shares, not this desk.",
    { fix: st.facts.will?.value === "exists" ? "Add the will." : "Ask the family and record the answer in the triage questions." });
  if (will) {
    const wsv = val(will, "survey"), osv = val(off, "survey");
    if (wsv && osv && !sameValue("survey", wsv, osv)) add("x:will-survey", "high", "The will names a different survey number", `Will: ${wsv}, official RTC: ${osv}.`, { fix: "No one can clear this." });
    const t = val(will, "testator");
    if (t && owner && !sameValue("owner", t, owner)) add("x:will-owner", "high", "The testator is not the owner on the official record", `Will: “${t}”, official RTC: “${owner}”.`, { fix: "No one can clear this." });
    const wd = parseDate(val(will, "date") || ""), dd = parseDate(val(death, "died") || "");
    if (wd && dd && wd > dd) add("x:will-date", "high", "The will is dated after the death", `Will ${val(will, "date")}, death ${val(death, "died")}.`, { fix: "No one can clear this." });
    const beq = multi(will, "bequest").map((f) => ({ f, b: parseBequest(f.value) }));
    const land = parseExtent(val(off, "ownerExtent") || "");
    if (beq.length && land) {
      const total = beq.reduce((a, x) => a + (parseExtent(x.b?.extent || "")?.total || 0), 0);
      if (total !== land.total) add("x:bequest-total", "high", "The bequests do not add up to the land on record",
        `The will gives ${beq.map((x) => x.b?.extent).join(" + ")} = ${fmtExtent(total)}; the official RTC has ${fmtExtent(land.total)}.`, { fix: "No one can clear this. Vamsha will not adjust shares; the family needs legal advice." });
    }
    const members = tree ? multi(tree, "member").map((f) => f.value) : [];
    for (const { b } of beq) if (b && tree && !members.some((m) => sameName(m, b.to)))
      add(`x:beneficiary:${nameKey(b.to)}`, "normal", `${b.to} is not on the family tree certificate`, `A will may leave land to anyone. This person (${b.relation || "relation not stated"}) is not a family member on the certificate, so their identity needs the same video check.`, { clearable: true, fix: "Confirm who they are; note it." });
    for (const m of members) if (beq.length && !beq.some((x) => x.b && sameName(x.b.to, m)))
      add(`x:left-out:${nameKey(m)}`, "normal", `${m} gets nothing under the will`, "This is the testator's choice and can be valid, but heirs left out often contest. The family should know before they file.", { clearable: true, fix: "Note that the family was told." });
    const wit = multi(will, "witness");
    const willPending = Object.values(will.fields).some((f) => f.status === "suggested" || f.status === "needs_human");
    if (!willPending && wit.length < 2) add("will:witnesses", "high", `The will shows ${wit.length} attesting witness${wit.length === 1 ? "" : "es"}`, "The Indian Succession Act (s.63) needs two attesting witnesses.", { fix: "No one can clear this. Bring a properly attested will or a court order." });
    const reg = val(will, "registration");
    if (reg && /not registered/i.test(reg)) add("will:unregistered", "normal", "The will is not registered", "Registering a will is optional in law, but an unregistered will gets more scrutiny and is easier to dispute.", { clearable: true, fix: "Note it; a second person clears it." });
    for (const [item, text] of Object.entries(WILL_ITEMS)) {
      const m = st.will[item];
      if (!m) add(`will:${item}`, "high", `Will check not done: ${text}`, "A person must look and mark it.", { fix: "Open the will checklist and mark it (a second person, not the one who approved the fields)." });
      else if (m.mark === "problem") add(`will:${item}:problem`, "high", `Will check failed: ${text}`, `${m.by}: ${m.note || "marked as a problem"}`, { fix: "No one can clear this." });
    }
  }

  // R7: identity of the person at the desk, by a recorded liveness video that a person reviewed.
  const ids = Object.values(st.identities);
  if (!ids.length) add("id:none", "high", "No identity check recorded", "Record the applicant's video identity check (turn the head as asked, then read the phrase).", { fix: "Record it in the identity panel." });
  for (const i of ids) {
    if (!i.review) add(`id:${i.personId}`, "high", `${i.name}: identity video not reviewed`, "A second person watches the clip against the photo ID and marks it.", { fix: "Review the clip." });
    else if (i.review.mark !== "match") add(`id:${i.personId}:${i.review.mark}`, "high", `${i.name}: identity ${i.review.mark === "redo" ? "to be recorded again" : "did not match"}`, `${i.review.by}: ${i.review.note || ""}`, { fix: "No one can clear this. Record a new check." });
  }

  // The skeptic agent's checks: it can only add these, and a person notes what they found.
  for (const id of st.order) {
    const sk = [...st.agents].reverse().find((a) => a.job === "skeptic" && a.paperId === id);
    for (const c of sk?.out.checks || []) add(`skeptic:${id}:${hash(c.title)}`, "normal", `${st.papers[id].title}: ${c.title}`, `${c.why} (raised by ${sk.component})`, { clearable: true, fix: "Look, then note what you found.", cites: [{ paper: id }] });
  }

  // R6: freshness.
  const f = freshness(st, now);
  if (f.stale) add("stale", "high", "This check has expired", `The official copy was fetched ${fmtIst(f.asOf)}; checks expire after ${TTL_HOURS} hours. The land may have changed since.`, { fix: "Fetch the official RTC again (re-check)." });
  return out;
}

export function freshness(st, now = new Date()) {
  const offs = officials(st); const off = offs[offs.length - 1];
  if (!off) return { asOf: null, expires: null, stale: false };
  const asOf = new Date(off.at); const expires = new Date(asOf.getTime() + TTL_HOURS * 3600e3);
  return { asOf: asOf.toISOString(), expires: expires.toISOString(), stale: now > expires, source: off.ref || "official land records portal (operator's fetch)" };
}

export function pendingFields(st) {
  const out = [];
  for (const id of st.order) for (const f of Object.values(st.papers[id].fields)) if (f.status === "suggested") out.push({ paper: id, key: f.key });
  return out;
}

// The verdict. Never "ready" or "approved": at best the family may take this file to the office, as of a time.
export function status(st, now = new Date()) {
  const fl = flags(st, now); const open = fl.filter((f) => !f.cleared); const pending = pendingFields(st); const fr = freshness(st, now);
  // The triage colour can only make the verdict stricter: anything but GREEN keeps the case NOT CLEARED.
  const tr = triage(st, now, fl);
  const cleared = !open.length && !pending.length && fr.asOf && !fr.stale && tr.colour === "GREEN";
  const why = [open.length ? `${open.length} open flag${open.length === 1 ? "" : "s"}` : "", pending.length ? `${pending.length} field${pending.length === 1 ? "" : "s"} awaiting approval` : "", tr.colour !== "GREEN" ? `triage ${tr.colour}` : ""].filter(Boolean).join(", ");
  return { cleared, label: cleared ? "CLEARED FOR FILING" : fr.stale ? "STALE: CHECK AGAIN" : `NOT CLEARED: ${why || "no official copy"}`,
    open: open.length, high: open.filter((f) => f.severity === "high").length, pending: pending.length, freshness: fr, flags: fl, triage: tr };
}

export function fmtIst(iso) {
  if (!iso) return "—";
  const d = new Date(new Date(iso).getTime() + 330 * 60e3);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} IST`;
}
