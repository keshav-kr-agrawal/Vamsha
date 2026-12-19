// After filing: the tracker. A person records each status change (from e-Chawadi mutation status, Service11 or a
// call to the office); the tracker says what that means, when to look again, and on a rejection turns the reason
// into a fix plan. It waits on the office and says so. It never marks anything approved on its own.
import { citeText } from "./law.mjs";

export const STAGES = [["filed", "Filed, acknowledgement received"], ["notice", "Notice issued (objection window open)"], ["objection", "An objection was raised"],
  ["certified", "Mutation certified by the officer"], ["rtc_updated", "New RTC shows the heirs"], ["rejected", "Rejected"]];

// Rejection reasons as offices commonly write them, mapped to the fix. Matching is by keyword; an unmatched reason
// goes to a person with "read the order", never a guess.
const RECOVERY = [
  [/family\s*tree|vamsha|ವಂಶವೃಕ್ಷ|heir.*(missing|left)/i, "The family tree certificate was not accepted or an heir is missing", ["Re-apply at the Nadakacheri with the corrected heir list (desk: Nadakacheri step).", "Check every daughter and any predeceased child's branch is on it.", "Re-file with the new certificate."], "C3"],
  [/death|ಮರಣ/i, "The death certificate was not accepted", ["Get a certified copy (e-Janma) or the delayed-registration order.", "Check the name matches the RTC exactly; if not, a name affidavit."], "C2"],
  [/sign|consent|no.?objection|ಸಹಿ/i, "A signature or consent is missing", ["Collect the missing heir's consent (eSign link to their own phone, or in person).", "A second operator reviews the statement before re-filing."], "C6"],
  [/survey|extent|boundar|hissa|phodi|ಸರ್ವೆ/i, "Survey number, extent or sub-division does not match", ["Apply to the survey office (ADLR) for the sketch / phodi.", "Re-file once the RTC and the papers agree."], "C12"],
  [/court|stay|injunction|suit|ನ್ಯಾಯಾಲಯ/i, "A court case or stay on the land", ["The mutation waits on the court.", "Refer the family to DLSA free legal aid; track the hearing dates."], "C10"],
  [/objection|dispute|ಆಕ್ಷೇಪ/i, "Treated as a disputed mutation", ["Prepare the hearing file for the appeal officer (the Assistant Commissioner in Karnataka; KLR s.136(2)), within 60 days.", "Refer to DLSA free legal aid; Vamsha takes no side."], "C8"],
  [/document|paper|missing|incomplete|ದಾಖಲೆ/i, "Papers missing or incomplete", ["List the papers the order names; collect them; re-file."], "C1"],
];

export function recoveryPlan(reason) {
  const r = String(reason || "");
  for (const [re, what, steps, code] of RECOVERY) if (re.test(r)) return { matched: true, what, steps, code, law: code === "C8" ? citeText("KLR-136") : code === "C10" ? citeText("TPA-52") : citeText("KLR-128") };
  return { matched: false, what: "Reason not recognised", steps: ["Read the rejection order with the family and type the exact reason.", "A person decides the next step; the desk will not guess."], code: null, law: null };
}

const DAY = 86400e3;
export function trackState(st, now = new Date()) {
  const ev = st.track || [];
  const filed = ev.find((e) => e.stage === "filed"); const last = ev[ev.length - 1] || null;
  const out = { events: ev, stage: last?.stage || "not filed", ack: filed?.ack || null, filedAt: filed?.at || null, plan: null, next: null };
  if (!last) { out.next = "Not filed yet. File once triage is GREEN and every heir has consented."; return out; }
  const days = Math.floor((now - new Date(filed?.at || last.at)) / DAY);
  out.daysSinceFiling = filed ? days : null;
  if (last.stage === "rejected") { out.plan = recoveryPlan(last.reason); out.next = "Work through the fix plan, then re-file (a new acknowledgement)."; }
  else if (last.stage === "rtc_updated") out.next = "Done at the office. Fetch the new RTC, compare it with the filing, then the lender file can be made.";
  else if (last.stage === "objection") out.next = "Disputed: appeal within 60 days to the Assistant Commissioner (the prescribed officer, KLR s.136(2)). Refer to DLSA free legal aid.";
  else out.next = `Check e-Chawadi mutation status daily. ${filed ? `Day ${days} since filing; the Sakala limit for an undisputed inheritance mutation is 40 working days (S-SAKALA).` : ""}${filed && days > 56 ? " Past about 8 calendar weeks (40 working days): the family can raise it under Sakala." : ""}`;
  return out;
}
