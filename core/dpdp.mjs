// Consent under the Digital Personal Data Protection Act 2023, before a real case takes any personal data.
// Sections read on India Code (indiacode.gov.in, Act 22 of 2023) on 19 Dec 2026:
//   s.5(1)  the notice comes with or before the consent request, and says (i) what data and why, (ii) how to
//           withdraw (s.6(4)) and complain (s.13), (iii) how to complain to the Board.  s.5(3) in English or any
//           Eighth Schedule language (Kannada is one).
//   s.6(1)  consent is free, specific, informed, unconditional, unambiguous, by a clear affirmative action, and
//           limited to the data needed.  s.6(4) withdrawal as easy as giving.  s.6(6) on withdrawal, stop
//           processing.  s.6(10) the fiduciary must be able to prove the notice and the consent.
//   s.8(7)  erase on withdrawal (or when the purpose is served), and make processors erase too.
//   s.9(1)  a child's data needs the verifiable consent of a parent or lawful guardian.
//   s.12(1) correction and erasure; s.13 grievance redressal first with the fiduciary, then the Board (s.13(3)).
// What this module does: one versioned notice (English and Kannada), its SHA-256 (so the consent event proves
// which words were shown: s.6(10)), and the case's consent state. The Kannada text is a draft that a Kannada
// speaker has not yet checked; the desk says so.
import { sha256 } from "./attest.mjs";

export const NOTICE = Object.freeze({
  version: "2026-12-27.1",
  purpose: "inheritance mutation (pauti khata) for one piece of land",
  en: [
    "This café is preparing your family's inheritance mutation (pauti khata) for one piece of land. For that, and nothing else, it will keep:",
    "· the names, relations and ages of the person who died and of every family member;",
    "· photos of your papers: death certificate, family tree certificate, RTC, deeds, will;",
    "· the land records the café fetches from Bhoomi and e-Chawadi for this survey number;",
    "· the signatures and statements of the heirs who must sign.",
    "Who sees it: the café operator and a second operator who checks the work; the Vamsha software and its AI helpers (Lyzr agents, and Sarvam for reading papers) that read and check the papers; and, only if you choose to speak instead of having it typed, the speech service of this browser or Sarvam, which turns your voice into words. The voice is not kept here. Nothing is sold or used for anything else.",
    "Children: for a family member under 18, a parent or lawful guardian gives this consent for them.",
    "Your rights: you can say no; the café will still tell you which papers you need. You can withdraw at any time, as easily as you agreed, by telling the operator. Then the café stops, and erases the case and the copies its helpers hold, unless a law requires it to keep something. You can ask to see, correct or erase your data.",
    "Complaints: tell the café first. If it does not resolve your complaint, you can complain to the Data Protection Board of India.",
  ],
  kn: [
    "ಈ ಕೇಂದ್ರವು ನಿಮ್ಮ ಕುಟುಂಬದ ಒಂದು ಜಮೀನಿನ ಪೌತಿ ಖಾತೆ (ವಾರಸು ಖಾತೆ ಬದಲಾವಣೆ) ಸಿದ್ಧಪಡಿಸುತ್ತಿದೆ. ಅದಕ್ಕಾಗಿ ಮಾತ್ರ, ಬೇರೆ ಯಾವುದಕ್ಕೂ ಅಲ್ಲ, ಇವುಗಳನ್ನು ಇಟ್ಟುಕೊಳ್ಳುತ್ತದೆ:",
    "· ಮೃತರ ಮತ್ತು ಕುಟುಂಬದ ಪ್ರತಿಯೊಬ್ಬರ ಹೆಸರು, ಸಂಬಂಧ ಮತ್ತು ವಯಸ್ಸು;",
    "· ನಿಮ್ಮ ದಾಖಲೆಗಳ ಫೋಟೋ: ಮರಣ ಪ್ರಮಾಣಪತ್ರ, ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ, ಪಹಣಿ (RTC), ಪತ್ರಗಳು, ಉಯಿಲು;",
    "· ಈ ಸರ್ವೆ ನಂಬರಿಗೆ ಭೂಮಿ ಮತ್ತು ಇ-ಚಾವಡಿಯಿಂದ ಕೇಂದ್ರ ಪಡೆಯುವ ದಾಖಲೆಗಳು;",
    "· ಸಹಿ ಮಾಡಬೇಕಾದ ವಾರಸುದಾರರ ಸಹಿ ಮತ್ತು ಹೇಳಿಕೆಗಳು.",
    "ಯಾರು ನೋಡುತ್ತಾರೆ: ಕೇಂದ್ರದ ನಿರ್ವಾಹಕರು ಮತ್ತು ಕೆಲಸವನ್ನು ಪರಿಶೀಲಿಸುವ ಎರಡನೇ ನಿರ್ವಾಹಕರು; ದಾಖಲೆಗಳನ್ನು ಓದಿ ಪರಿಶೀಲಿಸುವ ವಂಶ ತಂತ್ರಾಂಶ ಮತ್ತು ಅದರ AI ಸಹಾಯಕರು (Lyzr, ಮತ್ತು ದಾಖಲೆ ಓದಲು Sarvam); ಬರೆಸುವ ಬದಲು ನೀವು ಮಾತಾಡಲು ಒಪ್ಪಿದರೆ ಮಾತ್ರ, ನಿಮ್ಮ ಮಾತನ್ನು ಬರಹ ಮಾಡುವ ಈ ಬ್ರೌಸರ್‌ನ ಅಥವಾ Sarvam ನ ಧ್ವನಿ ಸೇವೆ. ಧ್ವನಿಯನ್ನು ಇಲ್ಲಿ ಇಟ್ಟುಕೊಳ್ಳುವುದಿಲ್ಲ. ಯಾವುದನ್ನೂ ಮಾರುವುದಿಲ್ಲ, ಬೇರೆ ಕೆಲಸಕ್ಕೆ ಬಳಸುವುದಿಲ್ಲ.",
    "ಮಕ್ಕಳು: 18 ವರ್ಷದೊಳಗಿನ ಕುಟುಂಬ ಸದಸ್ಯರ ಪರವಾಗಿ ತಂದೆ, ತಾಯಿ ಅಥವಾ ಕಾನೂನುಬದ್ಧ ಪೋಷಕರು ಈ ಒಪ್ಪಿಗೆ ನೀಡುತ್ತಾರೆ.",
    "ನಿಮ್ಮ ಹಕ್ಕುಗಳು: ನೀವು ಒಪ್ಪದೇ ಇರಬಹುದು; ಆಗಲೂ ಯಾವ ದಾಖಲೆಗಳು ಬೇಕು ಎಂದು ಕೇಂದ್ರ ತಿಳಿಸುತ್ತದೆ. ಯಾವಾಗ ಬೇಕಾದರೂ, ಒಪ್ಪಿದಷ್ಟೇ ಸುಲಭವಾಗಿ, ನಿರ್ವಾಹಕರಿಗೆ ಹೇಳಿ ಒಪ್ಪಿಗೆ ಹಿಂಪಡೆಯಬಹುದು. ಆಗ ಕೇಂದ್ರ ಕೆಲಸ ನಿಲ್ಲಿಸಿ, ಕಾನೂನು ಇಟ್ಟುಕೊಳ್ಳಲು ಹೇಳದ ಹೊರತು, ಪ್ರಕರಣವನ್ನೂ ಸಹಾಯಕರ ಬಳಿಯ ಪ್ರತಿಗಳನ್ನೂ ಅಳಿಸುತ್ತದೆ. ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ನೋಡಲು, ತಿದ್ದಲು ಅಥವಾ ಅಳಿಸಲು ಕೇಳಬಹುದು.",
    "ದೂರುಗಳು: ಮೊದಲು ಕೇಂದ್ರಕ್ಕೆ ತಿಳಿಸಿ. ಅಲ್ಲಿ ಪರಿಹಾರವಾಗದಿದ್ದರೆ ಭಾರತದ ದತ್ತಾಂಶ ಸಂರಕ್ಷಣಾ ಮಂಡಳಿಗೆ (Data Protection Board of India) ದೂರು ನೀಡಬಹುದು.",
  ],
  knChecked: false, // no Kannada speaker has checked the Kannada text yet
  law: "DPDP Act 2023 ss.5, 6, 8(7), 9(1), 12, 13",
});
export const noticeHash = (n = NOTICE) => sha256(JSON.stringify({ version: n.version, en: n.en, kn: n.kn }));

// A real case (opened with real: true) takes no personal data before consent. The demo cases are synthetic.
export const isReal = (st) => st.real === true;
export function dpdpState(st) {
  const evs = st.dpdp || []; const last = evs[evs.length - 1] || null;
  const active = !!last && last.action === "given";
  return { required: isReal(st), active, withdrawn: last?.action === "withdrawn", erased: evs.some((e) => e.action === "erased"), last, events: evs,
    label: !isReal(st) ? "Demo case: synthetic papers, no personal data" : active ? `Consent given by ${last.principal} (${last.lang === "kn" ? "Kannada" : "English"} notice, ${last.method === "read_aloud" ? "read aloud to them" : "read by them"})` : last?.action === "withdrawn" ? `Consent withdrawn by ${last.principal}: nothing more is taken; erase the case` : "No consent yet: nothing is taken" };
}
// Event types that carry the family's personal data on a real case.
export const NEEDS_CONSENT = new Set(["paper", "record", "fact", "identity", "consent", "nk"]);
export function dpdpRefuse(st, e) {
  if (e.type === "dpdp") {
    if (!String(e.principal || "").trim()) return "Type the name of the person giving or withdrawing consent.";
    if (e.action === "given") {
      if (e.noticeHash !== noticeHash()) return "This consent is for a different notice text; show the current notice again.";
      if (!["kn", "en"].includes(e.lang)) return "Say which language the notice was shown in.";
      if (!["read_by_them", "read_aloud"].includes(e.method)) return "Say whether they read the notice or it was read aloud to them.";
      if (e.minorsFor && !String(e.guardian || "").trim()) return "For a child, name the parent or lawful guardian giving consent.";
      if (dpdpState(st).erased) return "This case was erased; open a new case.";
    }
    if (e.action === "withdrawn" && !dpdpState(st).active) return "There is no consent in force to withdraw.";
    if (e.action === "erased" && !dpdpState(st).withdrawn) return "Erase after consent is withdrawn (or open a new case).";
    return null;
  }
  if (isReal(st) && NEEDS_CONSENT.has(e.type) && !dpdpState(st).active)
    return dpdpState(st).withdrawn ? "Consent was withdrawn: take nothing more, erase the case." : "Show the family the consent notice first (DPDP Act s.5–6): nothing is taken before they agree.";
  return null;
}
