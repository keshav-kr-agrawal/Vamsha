// The case plan is built by code from the verifier's findings, so offices, forms and documents never come from a
// model. The caseworker agent only says it aloud. Source ids refer to docs/sources.md.
export function buildPlan(kase, result) {
  const steps = []; const codes = new Set(result.codes);
  const s = (title, title_kn, detail, office, docs = [], source) => steps.push({ title, title_kn, detail, office, docs, source });
  if (codes.has("CITATION")) s("Re-read the record", "ದಾಖಲೆಯನ್ನು ಮತ್ತೆ ಓದಿಸಿ", "A field could not be found on the line it cited, so a person checks the record before anything else.", "Vamsha operator", [], "S-VERIFIER");
  if (codes.has("MISSING_DOC")) s("Get the missing documents", "ಕಾಣೆಯಾದ ದಾಖಲೆಗಳನ್ನು ಪಡೆಯಿರಿ", result.checks.find((c) => c.code === "MISSING_DOC").evidence, "Registrar of births and deaths (death certificate); Nadakacheri (family tree certificate)", [], "S-MUTATION-DOCS");
  if (codes.has("NAME_MISMATCH")) s("Settle the name before applying", "ಹೆಸರಿನ ವ್ಯತ್ಯಾಸ ಸರಿಪಡಿಸಿ", result.checks.find((c) => c.code === "NAME_MISMATCH").evidence + ". Ask the Tahsildar's office how they want the difference explained before the mutation is filed.", "Taluk office (Tahsildar)", ["Both documents", "ID proof of the applicant"], "S-MUTATION-DOCS");
  if (codes.has("SURVEY_MISMATCH")) s("Match the survey number", "ಸರ್ವೆ ನಂಬರ್ ಹೊಂದಿಸಿ", result.checks.find((c) => c.code === "SURVEY_MISMATCH").evidence + ". Get the correct mutation extract for this survey number.", "Village Accountant / Nadakacheri", ["Mutation register extract for the right survey number"], "S-RTC");
  if (codes.has("EXTENT_MISMATCH")) s("Reconcile the extent", "ವಿಸ್ತೀರ್ಣ ಹೊಂದಿಸಿ", result.checks.find((c) => c.code === "EXTENT_MISMATCH").evidence + ". Ask for the survey sketch and a correction of the RTC entry.", "Survey office / Taluk office", ["Survey sketch (tippani / atlas)"], "S-RTC");
  if (codes.has("DATE_ORDER")) s("Check the dates", "ದಿನಾಂಕಗಳನ್ನು ಪರಿಶೀಲಿಸಿ", result.checks.find((c) => c.code === "DATE_ORDER").evidence, "Vamsha operator with the family", [], "S-VERIFIER");
  if (codes.has("MISSING_HEIR")) s("Add every heir", "ಎಲ್ಲಾ ವಾರಸುದಾರರನ್ನು ಸೇರಿಸಿ", result.checks.find((c) => c.code === "MISSING_HEIR").evidence + ". Every heir on the certificate is part of the case, daughters included.", "Family, then Nadakacheri", [], "S-HSA");
  if (codes.has("SHARES_SUM")) s("Fix the shares", "ಪಾಲುಗಳನ್ನು ಸರಿಪಡಿಸಿ", result.checks.find((c) => c.code === "SHARES_SUM").evidence + ". Vamsha uses the shares the law gives, shown in the tree.", "Document writer", [], "S-HSA");
  const ready = !result.codes.length;
  s("Apply for mutation by inheritance", "ಪೌತಿ ಖಾತೆಗೆ ಅರ್ಜಿ ಹಾಕಿ", "File the application in the heirs' names with the documents below; the office issues a notice so anyone can object before the entry is made.", "Nadakacheri (Atalji Janasnehi Kendra) of the hobli",
    ["RTC of the survey number", "Death certificate", "Family tree (vamshavruksha) certificate", "ID proof of each heir (masked in every copy Vamsha makes)", "Co-heirs' consent"], "S-MUTATION");
  s("Follow the notice period", "ಆಕ್ಷೇಪಣೆ ಅವಧಿಯನ್ನು ಗಮನಿಸಿ", "Vamsha reminds the family before each date and reads any notice that comes back.", "Revenue Inspector / Tahsildar", [], "S-MUTATION");
  s("Updated RTC in the heirs' names", "ವಾರಸುದಾರರ ಹೆಸರಿನಲ್ಲಿ ಹೊಸ ಪಹಣಿ", "Once the entry is certified, the new RTC goes into the lender file as the final title proof.", "Bhoomi", [], "S-RTC");
  return { ready, steps, office: `Nadakacheri, ${kase.docs.rtc[2]?.split(" / ").pop()} hobli` };
}

// Value range with a stated confidence. Numbers in the synthetic cases are illustrative; the method is what matters:
// comparables per acre, floored at the guidance value, a range not a number, and the lender view at the low end.
export function valueRange(kase, extraction, result) {
  const ext = extraction.owners?.reduce((a, o) => { const m = String(o.extent.value).match(/(\d+)-(\d+)/); return a + (m ? +m[1] + +m[2] / 40 : 0); }, 0) || 0;
  const g = kase.market.guidancePerAcre; const comps = [...kase.market.comparables].sort((a, b) => a - b);
  const q = (p) => comps[Math.min(comps.length - 1, Math.max(0, Math.round(p * (comps.length - 1))))];
  const lowPA = Math.max(g, q(0.25)), highPA = Math.max(lowPA, q(0.75));
  const spread = (highPA - lowPA) / lowPA;
  const confidence = comps.length >= 4 && spread < 0.3 ? "high" : comps.length >= 3 ? "medium" : "low";
  const lendable = result.verdict === "ready";
  return { acres: +ext.toFixed(3), guidancePerAcre: g, comparables: comps.length, low: Math.round(lowPA * ext), high: Math.round(highPA * ext), lenderView: Math.round(lowPA * ext), confidence, lendable,
    note: "Illustrative synthetic market data, not an official guidance value or an appraisal" };
}
