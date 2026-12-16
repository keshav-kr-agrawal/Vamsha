// The desk report: everything a second person, the family or the office needs to see what was checked, by
// whom, and as of when. Never a title opinion, never "approved". Same bytes in Node and in the browser.
import { Pdf } from "./pdf.mjs";
import { status, fmtIst, WILL_ITEMS, TTL_HOURS } from "./case.mjs";

export function reportPdf(st, now = new Date()) {
  const s = status(st, now); const fr = s.freshness; const pdf = new Pdf();
  const green = "#1f5a3a", red = "#9a2a1c";
  pdf.rect(0, 772, 595, 70, s.cleared ? green : red);
  pdf.text(40, 812, `Vamsha desk report · case ${st.id}`, { size: 11, color: "#ffffff" });
  pdf.text(40, 790, s.label, { size: 18, bold: true, color: "#ffffff" });
  pdf.y = 750;
  pdf.para(40, `True as of ${fmtIst(fr.asOf)} against ${fr.source || "no official copy"}. Expires ${fmtIst(fr.expires)} (${TTL_HOURS} hours). After that the land may have changed: fetch the official record again before anyone relies on this.`, { size: 10, bold: true });
  pdf.para(40, "This is a record of what people at the desk checked. It is not a title opinion, does not decide who owns the land, and does not divide the land. SYNTHETIC demo data.", { size: 9, color: "#555555" });
  pdf.y -= 6;
  pdf.text(40, pdf.y, "People", { size: 12, bold: true }); pdf.y -= 16;
  pdf.para(40, `Approved or typed fields (maker): ${[...st.makers].join(", ") || "none"}. Everyone who acted: ${[...st.people].join(", ")}.`, { size: 9 });
  pdf.y -= 4; pdf.text(40, pdf.y, "Flags", { size: 12, bold: true }); pdf.y -= 16;
  if (!s.flags.length) pdf.para(40, "None.", { size: 9 });
  for (const f of s.flags) pdf.para(40, `${f.cleared ? "CLEARED" : "OPEN"} · ${f.severity} · ${f.title}. ${f.detail}${f.cleared ? ` Cleared by ${f.cleared.by}, ${fmtIst(f.cleared.at)}: ${f.cleared.reason}` : ` To resolve: ${f.fix}`}`, { size: 8.5, color: f.cleared ? "#333333" : red });
  pdf.y -= 4; pdf.text(40, pdf.y, "Papers and fields", { size: 12, bold: true }); pdf.y -= 16;
  for (const id of st.order) {
    const p = st.papers[id];
    pdf.para(40, `${p.title} (${p.role}${p.ref ? `, ref ${p.ref}` : ""}, added ${fmtIst(p.at)} by ${p.by})${p.gate.readable ? "" : " · NEEDS HUMAN READING"}`, { size: 9.5, bold: true });
    for (const f of Object.values(p.fields)) pdf.para(52, `${f.label}: ${f.value ?? "(no value)"} · ${f.status}${f.by ? ` by ${f.by}` : ""}${f.src === "human" ? " · typed by a person" : f.conf != null ? ` · OCR ${f.conf}%` : ""}`, { size: 8.5 });
  }
  if (Object.keys(st.will).length) { pdf.y -= 4; pdf.text(40, pdf.y, "Will checklist", { size: 12, bold: true }); pdf.y -= 16;
    for (const [k, t] of Object.entries(WILL_ITEMS)) { const m = st.will[k]; pdf.para(40, `${t}: ${m ? `${m.mark} by ${m.by} (${m.note || ""})` : "not marked"}`, { size: 8.5 }); } }
  const ids = Object.values(st.identities);
  if (ids.length) { pdf.y -= 4; pdf.text(40, pdf.y, "Identity (video liveness, reviewed by a person)", { size: 12, bold: true }); pdf.y -= 16;
    for (const i of ids) pdf.para(40, `${i.name}: recorded ${fmtIst(i.at)} by ${i.by}; prompts ${i.order.join(", ")}; phrase “${i.phrase}”; review: ${i.review ? `${i.review.mark} by ${i.review.by}` : "not reviewed"}. The video stays on the desk computer and is not in this report.`, { size: 8.5 }); }
  pdf.y -= 4; pdf.text(40, pdf.y, "Agents (they suggest and flag; they cannot approve)", { size: 12, bold: true }); pdf.y -= 16;
  for (const a of st.agents) pdf.para(40, `${fmtIst(a.at)} · ${a.component} · ${a.job}${a.paperId ? ` on ${a.paperId}` : ""}`, { size: 8.5 });
  return pdf.bytes();
}
