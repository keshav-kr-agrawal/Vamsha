// Triage: turns the case as it stands into GREEN / AMBER / RED / NO PATH, each finding with the rule it rests on and
// the law section behind it. Deterministic code, no AI: the Law-router agent may explain a colour, never change it.
//
//   GREEN    routine: the family can file for pauti khata (inheritance mutation). "Can file", never "approved".
//   AMBER    fixable: something must be fetched, asked, corrected or applied for first. Every UNKNOWN is AMBER.
//   RED      needs an authority or a court (dispute, contested will, court case, a daughter left out, a missing heir).
//   NO PATH  nothing to inherit by this route (deceased was not the owner, land already sold, government land).
//
// It follows the decision tree in docs/winning-plan.md section 6.4-6.5 and uses only values a person approved
// (rule R1) and facts a person recorded. A failed or missing record reads UNKNOWN, never clear.
import { byKind, officials, val, flags as caseFlags } from "./case.mjs";
import { sameName } from "./text.mjs";
import { detectTenureFlags } from "./tenure.mjs";
import { heirChecklist } from "./heirs.mjs";
import { fact, QUESTIONS } from "./facts.mjs";
import { lawRef } from "./law.mjs";

export const COLOURS = ["GREEN", "AMBER", "RED", "NO PATH"];
const worse = (a, b) => (COLOURS.indexOf(a) >= COLOURS.indexOf(b) ? a : b);
const NONE = /^(none|nil|ಇಲ್ಲ|-)$/i;
// Will flags that no one can clear (two witnesses missing, a failed check, wrong date, owner or survey, bequests that
// don't add up). "Will check not done" is not one of them: it goes away when a person marks it.
const HARD_WILL = /^(will:|x:will-|x:bequest-total$)/;

export function triage(st, now = new Date(), fl = null) {
  fl = fl || caseFlags(st, now);
  const open = fl.filter((f) => !f.cleared);
  const findings = [], steps = [];
  const add = (colour, rule, title, why, laws, next, { code = null, unknown = false, flag = false } = {}) =>
    findings.push({ colour, rule, title, why, law: laws.map(lawRef), next, code, unknown, flag });
  const step = (q, a, src) => steps.push({ q, a, src });
  const unknown = (rule, title, why, next, laws = []) => add("AMBER", rule, `Unknown: ${title}`, why, laws, next, { unknown: true });

  const offs = officials(st), off = offs[offs.length - 1];
  const death = byKind(st, "death")[0], will = byKind(st, "will")[0];
  const owner = val(off, "owner"), dname = val(death, "name"), dfather = val(death, "father");

  // ---------- Part A: is there anything to inherit? ----------
  // Q1 Is the deceased the owner on the official RTC?
  if (!off) { step("Is the deceased the owner on the official RTC?", "unknown", "no official RTC fetched");
    unknown("T-A1", "no official RTC", "A family's copy is not proof. Until the operator fetches the RTC from Bhoomi, nothing about the land is known.", "Fetch the RTC (Bhoomi Service2) for this survey number.", ["KLR-128"]); }
  else if (!owner || !dname) { step("Is the deceased the owner on the official RTC?", "unknown", !owner ? "owner on the official RTC not approved yet" : "name on the death certificate not approved yet");
    unknown("T-A1", "owner or deceased not confirmed", "A person must approve the owner's name on the official RTC and the name on the death certificate.", "Approve or type both names.", []); }
  else if (sameName(owner, dname)) step("Is the deceased the owner on the official RTC?", "yes", `RTC owner “${owner}”, death certificate “${dname}”`);
  else if (dfather && sameName(owner, dfather)) { step("Is the deceased the owner on the official RTC?", "no: an older ancestor", `RTC owner “${owner}” is the deceased's father`);
    add("AMBER", "T-A1-chain", "Chain case: the land is still in an older ancestor's name", `The RTC owner “${owner}” is the father of “${dname}”. Each death needs its own mutation, in order.`, ["KLR-128", "HSA-8"], "Plan two filings: first the ancestor's heirs (including the deceased), then the deceased's share to his or her heirs.", { code: "C5" }); }
  else { step("Is the deceased the owner on the official RTC?", "no: someone else", `RTC owner “${owner}”, death certificate “${dname}”`);
    const sold = open.some((f) => f.id.startsWith("recheck:")) && /sale|sold|ಕ್ರಯ/i.test(val(off, "mode") || "");
    add("NO PATH", sold ? "T-A3" : "T-A1", sold ? "The land was sold: the official RTC now shows a buyer" : "The deceased is not the owner on the official RTC",
      sold ? `The RTC changed to “${owner}” by ${val(off, "mode")}. Land sold by registered deed is not the deceased's to pass on.` : `The official RTC names “${owner}”. Heirs inherit only what the deceased held. If this is the wrong death certificate, bring the right one.`,
      sold ? ["TPA-54"] : ["HSA-8", "KLR-128"], sold ? "Explain it in Kannada; charge no fee. If the family alleges fraud, refer (RED): police and civil court." : "Explain it in Kannada and name any separate route (confirm at the office); charge no fee.", { code: sold ? "C17" : "C16" }); }

  // Tenure read from approved RTC values only.
  if (off) {
    const lines = ["mode", "liabilities", "pending"].map((k) => val(off, k)).filter(Boolean);
    for (const t of detectTenureFlags({ rtc: lines }).flags) {
      if (t.flag === "GOMALA" || t.flag === "KHARAB_B") add("NO PATH", `T-TEN-${t.flag}`, `Government land on the RTC (${t.flag.replace("_", "-").toLowerCase()})`, `${t.effect} Line: “${t.evidence.text}”.`, ["TENURE"], `${t.needs}. Explain in Kannada; charge no fee.`, { code: "C16" });
      else if (t.flag === "PENDING_PHODI") add("AMBER", "T-TEN-PHODI", "Phodi (survey sub-division) pending", t.effect, ["TENURE"], t.needs, { code: "C12" });
      else add("GREEN", `T-TEN-${t.flag}`, `Granted or restricted tenure: ${t.flag}`, `Inheritance is generally allowed; ${t.effect}`, ["TENURE"], t.needs, { code: "C13", flag: true });
    }
  }

  // Q2 Is the death registered?
  const dr = fact(st, "deathRegistered");
  if (death && val(death, "reg")) step("Is the death registered?", "yes", `registration ${val(death, "reg")}`);
  else if (dr === "no") { step("Is the death registered?", "no", "family says never registered");
    add("AMBER", "T-A2", "The death was never registered", "Without registration there is no death certificate, and no mutation.", ["RBD-13"], "Delayed registration: an order of the magistrate, then the certificate.", { code: "C2" }); }
  else if (dr === "lost") { step("Is the death registered?", "yes, certificate lost", "family");
    add("AMBER", "T-A2-copy", "The death certificate is lost", "The registration exists; a copy can be issued.", ["RBD-13"], "Search e-Janma and apply for a certified copy.", { code: "C2" }); }
  else { step("Is the death registered?", "unknown", death ? "registration number not approved yet" : "no death certificate on file");
    unknown("T-A2", "death registration", "No approved death certificate and no answer from the family.", "Add the death certificate, or record what the family says.", ["RBD-13"]); }

  // Q3 Does the EC show the land sold or given away?
  const ec = fact(st, "ec");
  if (ec === "sale") { step("EC shows the land sold or transferred?", "yes", "EC");
    add("NO PATH", "T-A3", "The EC shows a registered sale or gift by the owner", "Land transferred by a registered deed is not part of what the heirs inherit.", ["TPA-54"], "Explain it in Kannada; charge no fee.", { code: "C17" }); }
  else if (ec === "fraud") { step("EC shows the land sold or transferred?", "yes, family says forged", "EC + family");
    add("RED", "T-A3-fraud", "A sale the family says is forged", "Only a court can set aside a registered deed.", ["TPA-54"], "Refer: police complaint and civil court; DLSA free legal aid.", { code: "C17" }); }
  else if (ec === "no_transfer") step("EC shows the land sold or transferred?", "no", fmtSrc(st, "ec"));
  else { step("EC shows the land sold or transferred?", "unknown", "EC not checked");
    unknown("T-A3", "the Encumbrance Certificate is not checked", "The RTC does not show every registered sale. Until the EC is read, a sale cannot be ruled out.", "Download the EC from Kaveri with the family's OTP and record what it shows.", ["TPA-54"]); }

  // Q4 Is there a will?
  const willSaid = fact(st, "will"), accepted = fact(st, "willAccepted");
  if (will) {
    const hard = open.filter((f) => f.hard && HARD_WILL.test(f.id));
    if (hard.length) { step("Is there a will?", "yes, with a defect", hard.map((f) => f.title).join("; "));
      add("RED", "T-A4-defect", "The will has a defect the desk cannot weigh", hard.map((f) => f.title).join(". ") + ".", ["ISA-63", "HSA-30"], "Probate or a civil court decides; DLSA free legal aid. Vamsha does not judge a will.", { code: "C9" }); }
    else if (accepted === "contested") { step("Is there a will?", "yes, contested", fmtSrc(st, "willAccepted"));
      add("RED", "T-A4-contested", "The will is contested", "A contested will is decided by a court, not the revenue office.", ["HSA-30", "KLR-136"], "Probate or civil court; DLSA free legal aid.", { code: "C9" }); }
    else if (accepted === "yes") { step("Is there a will?", "yes, every heir accepts it", fmtSrc(st, "willAccepted"));
      add("GREEN", "T-A4-will", "Mutation by will", "Every heir accepts the will. Bequests are copied exactly as written; Vamsha computes nothing.", ["HSA-30", "ISA-63", "KLR-128"], "File the mutation with the will; every heir still gets notice.", { code: "C9" }); }
    else { step("Is there a will?", "yes, acceptance not recorded", "");
      unknown("T-A4", "whether every heir accepts the will", "A will that someone contests goes to court.", "Ask each heir separately and record the answer.", ["HSA-30"]); }
  } else if (willSaid === "exists") { step("Is there a will?", "family says yes, not on file", fmtSrc(st, "will"));
    add("AMBER", "T-A4-bring", "The family says there is a will, but it is not on file", "A will, if there is one, decides who inherits.", ["HSA-30"], "Bring the will (the original) to the desk.", { code: "C9" }); }
  else if (willSaid === "none") step("Is there a will?", "no", fmtSrc(st, "will"));
  else { step("Is there a will?", "unknown", "not asked");
    unknown("T-A4", "whether there is a will", "If there is a will, it decides; if not, the law decides.", "Ask the family and record the answer.", ["HSA-30", "HSA-8"]); }

  // ---------- Part B: can the heirs file cleanly? ----------
  const heirs = heirChecklist(st);
  step("Family tree certificate issued, every heir on it, daughters included?", heirs.problems.length ? "no" : heirs.questions.length ? "unknown" : "yes",
    heirs.tree ? `${heirs.members.length} member(s) on the certificate` : "no certificate on file");
  for (const p of heirs.problems) add(p.colour, `T-B5:${p.id}`, p.title, p.why, p.law.map((l) => l.id), p.next, { code: p.code });
  for (const q of heirs.questions) { const Q = QUESTIONS.find((x) => x.key === q.key);
    unknown(`T-B5:${q.key}`, Q ? Q.ask.replace(/\?$/, "") : q.key, q.why, "Ask the family and record the answer.", ["HSA-8"]); }

  // Q6 Do names, survey and extent match across the papers?
  const mism = open.filter((f) => /^(mismatch:|x:death-owner$|x:tree-death$)/.test(f.id));
  if (mism.length) { step("Names, survey, extent match across papers?", "no", mism.map((f) => f.title).join("; "));
    add("AMBER", "T-B6", "The papers do not agree", mism.map((f) => f.title).join(". ") + ". The official record stands; a family copy that differs is not used.", ["KLR-128"], "File on the official record. A name difference needs a name affidavit; a survey or extent difference goes to the survey office.", { code: "C4" }); }
  else step("Names, survey, extent match across papers?", "yes, or nothing to compare yet", "");
  const gated = open.filter((f) => f.id.startsWith("gate:"));
  if (gated.length) add("AMBER", "T-B6-read", "Pages only a person can read", `${gated.length} page(s) are old, faded or in older script. Missing ink is never filled in.`, [], "A person reads them; if a page is illegible, apply for a certified copy.", { code: "C14" });

  // Q7 Court case, attachment or loan on the RTC?
  const pend = val(off, "pending"), li = val(off, "liabilities"), court = fact(st, "court");
  if (court === "pending") { step("Court case on the land?", "yes", fmtSrc(st, "court"));
    add("RED", "T-B7-court", "A court or revenue case is pending on the land", "Any mutation now is subject to the court's decree.", ["TPA-52"], "Wait for the case; track its dates. DLSA free legal aid.", { code: "C10" }); }
  else if (court === "none") step("Court case on the land?", "none found", fmtSrc(st, "court"));
  else { step("Court case on the land?", "unknown", "e-Chawadi not checked");
    unknown("T-B7", "court or revenue case on the land", "A pending case is not always on the RTC.", "Check e-Chawadi (RCCMS) for this survey number and record the result.", ["TPA-52"]); }
  if (pend) add("AMBER", "T-B7-pending", "A mutation is already pending on the RTC", `Pending: “${pend}”.`, ["KLR-128"], "Wait for it to be decided, then re-check.", { code: "C10" });
  if (li && !NONE.test(li)) add("GREEN", "T-B7-loan", "A loan stays on the land", `RTC liabilities: “${li}”. Inheritance does not clear a loan; the heirs take the land with it.`, ["KLR-128"], "Tell the family; note the lender.", { code: "C10", flag: true });

  // Q8 Objection?
  const obj = fact(st, "objection");
  const declined = [...new Set((st.consents || []).filter((c) => c.action === "declined").map((c) => c.heir))]
    .filter((h) => { const last = [...st.consents].reverse().find((c) => c.heir === h && c.action !== "reviewed"); return last?.action === "declined"; });
  if (declined.length) add("RED", "T-B8-declined", `An heir declined to consent: ${declined.join(", ")}`, "Without every heir's consent the mutation is disputed. Vamsha takes no side and records her or his choice.", ["KLR-136"], "Explain the hearing route; refer to DLSA free legal aid.", { code: "C8" });
  if (obj === "yes") { step("Does anyone object?", "yes", fmtSrc(st, "objection"));
    add("RED", "T-B8", "An objection: this is a disputed mutation", "An appeal lies within 60 days to the officer the State prescribes (KLR s.136(2); in Karnataka that is the Assistant Commissioner), and the Deputy Commissioner can revise (s.136(3)); title goes to a civil court.", ["KLR-136"], "Prepare the hearing file; refer to DLSA free legal aid. Vamsha takes no side.", { code: "C8" }); }
  else step("Does anyone object?", "no objection recorded so far", "");

  let colour = "GREEN";
  for (const f of findings) colour = worse(colour, f.colour);
  if (colour === "GREEN" && !findings.some((f) => f.rule === "T-A4-will"))
    add("GREEN", "T-G1", "Routine pauti khata (inheritance mutation)", "Every question is answered and nothing blocks a routine filing.", ["KLR-128", willSaid === "none" ? "HSA-8" : "HSA-30"], "Collect consent from every heir, then file Form-1 at the Nadakacheri. The officer decides.", { code: "C1" });
  const order = (f) => -COLOURS.indexOf(f.colour) * 10 + (f.unknown ? 1 : 0);
  findings.sort((a, b) => order(a) - order(b));
  return { colour, label: LABEL[colour], findings, steps, heirs, unknowns: findings.filter((f) => f.unknown).length,
    note: "A colour is a referral, not a judgment. The officer decides every mutation." };
}

const LABEL = { GREEN: "GREEN: routine, the family can file", AMBER: "AMBER: fixable, do these first", RED: "RED: needs an authority or a court", "NO PATH": "NO PATH: nothing to inherit this way" };
function fmtSrc(st, key) { const f = st.facts?.[key]; return f ? `recorded by ${f.by}${f.source ? ` from ${f.source}` : ""}` : ""; }
