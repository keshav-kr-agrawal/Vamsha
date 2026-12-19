// The lender file: after the mutation, what a bank or co-operative needs to see. It is a LENDER FILE only when the
// tracker shows the new RTC names the heirs and a value range exists; otherwise it prints NOT A LENDER FILE and why.
// A QR on the page carries the case id and the SHA-256 of the file's data, so anyone can check the printout was not
// edited (verifyLenderQr). A hash proves the data is unchanged, not that it is true, and not title.
import { Pdf } from "./pdf.mjs";
import qrcode from "./vendor/qrcode.mjs";
import { sha256, canonicalJson } from "./attest.mjs";
import { officials, val, fmtIst } from "./case.mjs";
import { trackState } from "./tracker.mjs";
import { fact } from "./facts.mjs";
import { valueRange, inr } from "./value.mjs";

export function valuation(st, now = new Date()) {
  const v = fact(st, "valuation"); const off = officials(st).slice(-1)[0];
  if (!v) return null;
  if (!val(off, "ownerExtent")) return { ok: false, n: (v.sales || []).length, floor: null, reason: "the extent on the official RTC is not approved by a person yet (rule R1)" };
  return valueRange({ extent: val(off, "ownerExtent"), guidancePerAcre: v.guidancePerAcre, sales: v.sales || [], asOf: now });
}

export function lenderData(st, now = new Date()) {
  const off = officials(st).slice(-1)[0]; const tr = trackState(st, now); const vr = valuation(st, now);
  const why = [];
  if (tr.stage !== "rtc_updated") why.push(`the mutation is not done (tracker: ${tr.stage})`);
  if (!vr) why.push("no value inputs (guidance value and EC sales)"); else if (!vr.ok) why.push(vr.reason);
  const data = { kind: "vamsha-lender-file-v1", caseId: st.id, made: now.toISOString(),
    land: { survey: val(off, "survey"), village: val(off, "village"), taluk: val(off, "taluk"), extent: val(off, "ownerExtent"), owner: val(off, "owner"), liabilities: val(off, "liabilities") },
    rtcAsOf: off?.at || null, rtcRef: off?.ref || null, mutation: { stage: tr.stage, ack: tr.ack },
    value: vr ? { ok: vr.ok, low: vr.low ?? null, high: vr.high ?? null, floor: vr.floor, n: vr.n, method: vr.method, expires: vr.expires, reason: vr.reason || null } : null,
    guidanceSource: fact(st, "valuation")?.guidanceSource || null };
  const hash = sha256(canonicalJson(data));
  return { ready: !why.length, why, data, hash, qr: `VAMSHA1|${st.id}|${hash}`,
    lenderFacts: { asOf: fmtIst(data.rtcAsOf), heirs: data.land.owner || "—", range: vr?.ok ? `${inr(vr.low)} - ${inr(vr.high)}` : "none", n: vr?.n ?? 0, method: vr?.method || "", expires: vr ? fmtIst(vr.expires) : "—" } };
}

export const verifyLenderQr = (qr, data) => { const [tag, id, h] = String(qr).split("|"); return tag === "VAMSHA1" && id === data.caseId && h === sha256(canonicalJson(data)); };

export function qrMatrix(text) { const q = qrcode(0, "M"); q.addData(text); q.make(); const n = q.getModuleCount(); return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c))); }

export function lenderPdf(st, now = new Date(), summary = null) {
  const L = lenderData(st, now); const d = L.data; const pdf = new Pdf();
  pdf.rect(0, 772, 595, 70, L.ready ? "#1f5a3a" : "#9a2a1c");
  pdf.text(40, 812, `Vamsha lender file · case ${st.id} · made ${fmtIst(d.made)}`, { size: 11, color: "#ffffff" });
  pdf.text(40, 790, L.ready ? "LENDER FILE" : "NOT A LENDER FILE", { size: 18, bold: true, color: "#ffffff" });
  pdf.y = 750;
  if (!L.ready) pdf.para(40, `Why not: ${L.why.join("; ")}.`, { size: 10, bold: true, color: "#9a2a1c" });
  pdf.para(40, "Not a title opinion and not a price. A range from official inputs typed by the operator, valid for 72 hours. SYNTHETIC demo data where the case is a demo case.", { size: 9, color: "#555555" });
  pdf.y -= 4; pdf.text(40, pdf.y, "Land", { size: 12, bold: true }); pdf.y -= 16;
  pdf.para(40, `Survey ${d.land.survey || "—"}, ${d.land.village || "—"} village, ${d.land.taluk || "—"} taluk. Extent ${d.land.extent || "—"}. On the RTC: ${d.land.owner || "—"}. Liabilities: ${d.land.liabilities || "—"}. RTC fetched ${fmtIst(d.rtcAsOf)} (${d.rtcRef || "—"}).`, { size: 9.5 });
  pdf.para(40, `Mutation: ${d.mutation.stage}${d.mutation.ack ? `, acknowledgement ${d.mutation.ack}` : ""}.`, { size: 9.5 });
  pdf.y -= 4; pdf.text(40, pdf.y, "Value range (leans low)", { size: 12, bold: true }); pdf.y -= 16;
  if (d.value?.ok) { pdf.para(40, `Low end ${inr(d.value.low)}. Range ${inr(d.value.low)} to ${inr(d.value.high)}. Guidance value floor ${inr(d.value.floor)}.`, { size: 11, bold: true });
    pdf.para(40, `${d.value.method}. Sample size: ${d.value.n} sale(s). Expires ${fmtIst(d.value.expires)}. The coverage level is a property of the method if the sales are comparable; it is not a measured accuracy.`, { size: 9 }); }
  else pdf.para(40, d.value ? `No range: ${d.value.reason} Guidance floor ${inr(d.value.floor)}.` : "No value inputs.", { size: 9.5 });
  if (d.guidanceSource) pdf.para(40, `Guidance value source: ${d.guidanceSource}.`, { size: 9 });
  if (summary) { pdf.y -= 4; pdf.text(40, pdf.y, "Summary (lender-file writer agent, gated)", { size: 12, bold: true }); pdf.y -= 16; pdf.para(40, summary, { size: 9.5 }); }
  // QR: case id + SHA-256 of the data above.
  const m = qrMatrix(L.qr); const cell = 3, x0 = 595 - 40 - m.length * cell, y0 = 90;
  pdf.rect(x0 - 6, y0 - 6, m.length * cell + 12, m.length * cell + 12, "#ffffff");
  m.forEach((row, r) => row.forEach((dark, c) => { if (dark) pdf.rect(x0 + c * cell, y0 + (m.length - 1 - r) * cell, cell, cell, "#000000"); }));
  pdf.text(40, 110, "Check this file: the QR holds the case id and the SHA-256 of its data.", { size: 8.5 });
  pdf.text(40, 98, `SHA-256 ${L.hash.slice(0, 32)}`, { size: 8 }); pdf.text(40, 88, `        ${L.hash.slice(32)}`, { size: 8 });
  pdf.text(40, 70, "A hash proves the data is unchanged since it was made; it does not prove it is true or prove title.", { size: 8, color: "#555555" });
  return pdf.bytes();
}
