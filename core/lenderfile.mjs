// The lender-ready file. Built only when the verifier passed and every living co-heir said yes.
// Personal ID numbers are masked; the file says plainly what is synthetic and what is mocked.
import { Pdf } from "./pdf.mjs";
import { maskIds } from "./text.mjs";
import { fmtLakh } from "./agents.mjs";

export function lenderFileText(state) { return JSON.stringify(lenderFileModel(state)); }
export function lenderFileModel(st) {
  const f = st.extraction, r = st.verdict, v = st.value;
  return {
    fileId: `VAMSHA-${st.caseId}`, synthetic: true,
    parcel: { village: f.village?.value, hobli: f.hobli?.value, taluk: f.taluk?.value, district: f.district?.value, survey: f.survey?.value, extent: f.totalExtent?.value, kharab: f.kharab?.value, khata: f.owners?.[0]?.khata?.value },
    titleChain: [`${f.mutFrom?.value} -> ${f.mutTo?.value} (MR ${f.mutMr?.value}, ${f.mutDate?.value})`, `${f.owners?.[0]?.name?.value} died ${f.deathDate?.value} (death certificate ${f.deathReg?.value})`, `Heirs per ${r.basis}: ${r.shares.map((s) => `${s.name} ${s.share}`).join(", ")}`],
    encumbrances: f.liabilities?.value, checks: r.checks.map((c) => ({ check: c.name, status: c.status, evidence: maskIds(c.evidence) })),
    consent: Object.fromEntries(r.shares.map((s) => [s.name, st.consent?.[s.name] || "pending"])),
    mutation: st.mutation?.status || "to be filed", value: v,
  };
}

export function lenderFilePdf(st) {
  const m = lenderFileModel(st); const p = new Pdf();
  const ink = "#13291d", moss = "#4a6f55", stamp = "#9c2f1c", rule = "#c9d3c9";
  p.rect(0, 812, 595, 30, ink).text(40, 823, "VAMSHA  -  LENDER PRE-CHECK FILE", { size: 11, bold: true, color: "#f3f7f2" }).text(390, 823, "SYNTHETIC DEMO, NOT A REAL RECORD", { size: 8, bold: true, color: "#e8c98d" });
  p.y = 780;
  p.text(40, p.y, m.fileId, { size: 18, bold: true, color: ink }); p.y -= 18;
  p.text(40, p.y, `Sy. No. ${m.parcel.survey}, ${m.parcel.village}, ${m.parcel.hobli} hobli, ${m.parcel.taluk} taluk, ${m.parcel.district}`, { size: 10, color: moss }); p.y -= 14;
  p.text(40, p.y, `Extent ${m.parcel.extent} (acres-guntas), kharab ${m.parcel.kharab}, khata ${m.parcel.khata}. Mutation: ${m.mutation}.`, { size: 10, color: moss }); p.y -= 22;
  const h = (t) => { p.line(40, p.y + 12, 555, p.y + 12, rule); p.text(40, p.y, t, { size: 11, bold: true, color: ink }); p.y -= 16; };
  h("Verifier result (code, not a model)");
  for (const c of m.checks) { p.text(40, p.y, c.status.toUpperCase(), { size: 8, bold: true, color: c.status === "pass" ? moss : stamp }); p.text(90, p.y, c.check, { size: 9, bold: true, color: ink }); p.y -= 11; p.para(90, c.evidence, { size: 8, width: 460, gap: 3, color: "#3d4a40" }); p.y -= 3; }
  p.y -= 6; h("Title chain");
  for (const t of m.titleChain) p.para(40, t, { size: 9, width: 510 });
  p.y -= 6; h("Heirs, shares and consent");
  for (const s of st.verdict.shares) { p.text(40, p.y, s.name, { size: 9, bold: true }); p.text(200, p.y, s.relation.replace("_", "'s "), { size: 9 }); p.text(320, p.y, s.share, { size: 9, bold: true }); p.text(380, p.y, m.consent[s.name], { size: 9, color: m.consent[s.name] === "agree" ? moss : stamp }); p.y -= 13; }
  p.para(40, `Rule set: ${st.verdict.ruleset}. Shares sum to ${st.verdict.sharesTotal} exactly.`, { size: 8, color: moss });
  p.y -= 6; h("Encumbrances on the RTC"); p.para(40, m.encumbrances || "None recorded", { size: 9 });
  p.y -= 6; h("Value range");
  const v = m.value; p.para(40, `Rs ${fmtLakh(v.low)} to Rs ${fmtLakh(v.high)} for ${v.acres} acres, ${v.confidence} confidence (${v.comparables} comparables, floored at the guidance value). Lender view: Rs ${fmtLakh(v.lenderView)}. ${v.note}.`, { size: 9 });
  p.y -= 10; p.para(40, "Vamsha prepares cases; ownership is decided by the revenue authorities and courts. This file was shared only with the lender the family chose. ID numbers are masked. All data in this file is synthetic and the government and bank systems are mocked.", { size: 8, color: "#5b6b5f" });
  return p.bytes();
}
