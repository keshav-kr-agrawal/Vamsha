// Follow-up over weeks, on a simulated calendar against a MOCK revenue office (no government system is called).
// The timings used for the mock office come from Karnataka's published Sakala service limits for an
// undisputed mutation (see docs/sources.md, S-SAKALA): a 15-day notice period for unregistered transfers such as
// inheritance, and a 40 working-day service limit. The returned notice is a scripted example.
import { runAgent, lyzrConfig } from "./agents.mjs";

export const MOCK_OFFICE = { noticeDays: 15, serviceLimitWorkingDays: 40, label: "Mock Nadakacheri (simulated, not a government system)" };

export async function followCase(st, opts = {}) {
  const ctx = { caseId: st.caseId, lyzr: opts.lyzr === undefined ? lyzrConfig() : opts.lyzr, chaos: opts.chaos || {} };
  const events = []; const ev = (day, who, what, extra = {}) => events.push({ day, who, what, ...extra });
  const returnOnce = opts.returnNotice !== false;
  ev(0, "family + operator", "Mutation application filed at the Nadakacheri with the documents in the plan", { office: MOCK_OFFICE.label });
  ev(0, "code: scheduler", "Reminders set for day 5, day 20 and day 35");
  let day = 6;
  if (returnOnce) {
    const notice = `Application returned (deficiency). Survey No. ${st.extraction.survey?.value}. The copy of the death certificate is not attested. Resubmit with an attested copy.`;
    ev(day, "mock office", notice, { kind: "notice" });
    const r = await runAgent("followup", { notice }, ctx);
    ev(day, r.component, `Read the notice: ${r.out.status}. Missing: ${r.out.missing.join(", ") || "nothing"}. Next: ${r.out.nextStep}`, { kind: "recovery", parsed: r.out });
    ev(day, "family (voice)", "ಸರಿ, ನಾಳೆ ದೃಢೀಕೃತ ಪ್ರತಿ ತರುತ್ತೇವೆ (Fine, we will bring the attested copy tomorrow)");
    day += 2; ev(day, "family + operator", "Same application resubmitted with the attested copy");
  }
  ev(day + 1, "mock office", `Notice issued; ${MOCK_OFFICE.noticeDays} days for objections`, { kind: "notice" });
  ev(day + 1 + MOCK_OFFICE.noticeDays, "mock office", "No objection received in the notice period");
  ev(day + 4 + MOCK_OFFICE.noticeDays, "mock office", "Mutation entry certified; RTC updated in the heirs' names", { kind: "approved" });
  ev(day + 4 + MOCK_OFFICE.noticeDays, "code: lender file", "Lender file moved from pre-check to final with the new RTC");
  return { events, office: MOCK_OFFICE, simulated: true, totalDays: day + 4 + MOCK_OFFICE.noticeDays };
}
