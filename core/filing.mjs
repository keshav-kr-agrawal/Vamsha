// Two drafts the café worker prepares at the desk, so the family never goes to a third party:
//  1. Nadakacheri: the family tree (vamshavruksha) certificate application, the affidavit draft behind it, the
//     application's tracking, and a check of the issued certificate against what the family declared.
//  2. The filing pack for the inheritance mutation (pauti khata): an application draft in the shape of the
//     KLR s.128 report, the heirs' declaration affidavit draft, and the papers list.
// Both are DRAFTS for a person to check, sign and file in the official channel. Neither ever carries a share.
// The exact current form layouts were not verified against the Nadakacheri portal: every draft says "confirm".
import { byKind, multi, val, officials, fmtIst } from "./case.mjs";
import { sameName } from "./text.mjs";
import { fact } from "./facts.mjs";
import { triage } from "./triage.mjs";
import { citeText } from "./law.mjs";
import { Pdf } from "./pdf.mjs";

export const NK_SERVICE = { name: "Family tree (vamshavruksha) certificate", portal: "nadakacheri.karnataka.gov.in",
  note: "Applied online by the café worker with the family's OTP. Confirm whether a café needs an operator login (Grama One-style) and the current fee and days on the portal." };

// "Relation: Name" lines, as the family said them. Parsed only; never matched to the certificate by guesswork.
export function parseHeirs(text) {
  return String(text || "").split(/\n|;/).map((l) => l.trim()).filter(Boolean).map((l) => { const m = l.match(/^([A-Za-z ]+?)\s*[:\-]\s*(.+)$/); return m ? { rel: m[1].trim(), name: m[2].trim() } : { rel: "?", name: l }; });
}
export const declaredHeirs = (st) => { const v = fact(st, "heirsDeclared"); return Array.isArray(v) ? v : v ? parseHeirs(v) : []; };

export function nkAffidavit(st, { applicant = null } = {}) {
  const death = byKind(st, "death")[0]; const heirs = declaredHeirs(st);
  const deceased = val(death, "name") || "[name of the deceased, from the death certificate]";
  const lines = [
    "DRAFT AFFIDAVIT for a family tree (vamshavruksha) certificate. For notarisation; confirm the current format at the Nadakacheri.",
    `I, ${applicant || "[applicant's name]"}, state on oath:`,
    `1. ${deceased}${val(death, "father") ? `, son/daughter of ${val(death, "father")}` : ""}, died on ${val(death, "died") || "[date of death]"} (death registration ${val(death, "reg") || "[number]"}).`,
    "2. The following are ALL the members of the family of the deceased, including every daughter, married or not, and the branch of any child who died earlier:",
    ...(heirs.length ? heirs.map((h, i) => `   ${i + 1}. ${h.rel}: ${h.name}`) : ["   [no heirs entered yet]"]),
    "3. No one has been left out. I understand that leaving out an heir is a false statement.",
    "4. Two witnesses who know the family sign below.",
    "Witness 1: ____________   Witness 2: ____________   Deponent: ____________",
  ];
  const problems = [];
  const said = fact(st, "daughtersSaid"), dDeclared = heirs.filter((h) => /daughter/i.test(h.rel)).length;
  if (said != null && +said !== dDeclared) problems.push(`The family said ${said} daughter(s); this draft lists ${dDeclared}. Fix the list before it is sworn.`);
  if (!heirs.length) problems.push("Enter every family member before drafting.");
  return { lines, problems, heirs };
}

export function nkState(st) {
  const ev = (st.nk || []);
  const last = ev[ev.length - 1] || null;
  return { applied: ev.find((e) => e.action === "applied") || null, last, events: ev, stage: last ? last.action : "not applied" };
}

// The issued certificate against what the family declared. Names are compared exactly as people typed them
// (given name), and any difference is for a person to look at: the desk never decides two names are one person.
export function certificateCheck(st) {
  const tree = byKind(st, "family_tree")[0]; const heirs = declaredHeirs(st);
  if (!tree || !heirs.length) return null;
  // Compare only once a person has dealt with every member line (R1): an unapproved line is not "missing".
  if (Object.values(tree.fields).some((f) => /^member/.test(f.key) && (f.status === "suggested" || f.status === "needs_human"))) return null;
  const members = multi(tree, "member").map((f) => ({ rel: f.label, name: f.value }));
  const missing = heirs.filter((h) => !members.some((m) => sameName(m.name, h.name)));
  const extra = members.filter((m) => !heirs.some((h) => sameName(m.name, h.name)));
  return { members, heirs, missing, extra, same: !missing.length && !extra.length };
}

// ---------- the filing pack ----------
export function filingPack(st, now = new Date()) {
  const t = triage(st, now); const off = officials(st).slice(-1)[0]; const death = byKind(st, "death")[0]; const will = byKind(st, "will")[0];
  const tree = byKind(st, "family_tree")[0];
  const heirs = tree ? multi(tree, "member").map((f) => ({ rel: f.label, name: f.value })) : declaredHeirs(st);
  const v = (p, k, ph) => val(p, k) || `[${ph}]`;
  const ready = t.colour === "GREEN";
  const application = [
    `DRAFT: application to record an inheritance (pauti khata) under ${citeText("KLR-128")}. Confirm the current form at the Nadakacheri / Atalji Janasnehi Kendra.`,
    `To: the Tahsildar / Village Accountant, ${v(off, "taluk", "taluk")} taluk.`,
    `Land: survey no. ${v(off, "survey", "survey no.")}, village ${v(off, "village", "village")}, khata ${v(off, "khata", "khata")}, extent on record ${v(off, "ownerExtent", "extent")}.`,
    `Holder on the RTC: ${v(off, "owner", "owner")}. Died ${v(death, "died", "date of death")}, death registration ${v(death, "reg", "number")}.`,
    will ? `Succession by will dated ${v(will, "date", "date")}${val(will, "registration") ? ` (${val(will, "registration")})` : ""}; bequests as written in the will, which is attached.` : "Succession without a will: the heirs are as on the family tree certificate. The office records the shares; this application states none.",
    "Heirs (every one, daughters included):",
    ...heirs.map((h, i) => `   ${i + 1}. ${h.rel}: ${h.name}`),
    `Official RTC copy fetched ${off ? fmtIst(off.at) : "[not fetched]"}.`,
  ];
  const affidavit = [
    "DRAFT: heirs' declaration (for notarisation).",
    "We, the undersigned heirs, declare that the persons listed in the application are all the legal heirs of the deceased, that no heir has been left out, and that we have no objection to the mutation in all our names.",
    ...heirs.map((h) => `   ${h.name} (${h.rel}) signature: ____________`),
    "Any heir who wishes to give up a share must do so by a registered release deed, not by signing this.",
  ];
  const papers = ["Death certificate", "Family tree (vamshavruksha) certificate", "Official RTC (fetched, with time and SHA-256)", "Each heir's photo ID", "This application and the heirs' declaration (signed)", ...(will ? ["The will (original seen at the desk) and its checklist"] : [])];
  return { ready, colour: t.colour, banner: ready ? "DRAFT for filing: triage is GREEN. A person checks every line before it is filed. The officer decides." : `NOT FOR FILING: triage is ${t.colour}. Fix the findings first.`,
    application, affidavit, papers, office: "Nadakacheri / Atalji Janasnehi Kendra of the taluk (typically; confirm)",
    timing: "Sakala limit for an undisputed inheritance mutation: 40 working days, with a 15-day notice period (S-SAKALA). The office may take longer or ask for more.", shares: null };
}

export function filingPdf(st, now = new Date()) {
  const f = filingPack(st, now); const pdf = new Pdf();
  pdf.rect(0, 772, 595, 70, f.ready ? "#1f5a3a" : "#9a2a1c");
  pdf.text(40, 812, `Vamsha filing pack · case ${st.id} · ${fmtIst(now.toISOString())}`, { size: 11, color: "#ffffff" });
  pdf.text(40, 790, f.ready ? "DRAFT FOR FILING" : `NOT FOR FILING: TRIAGE ${f.colour}`, { size: 18, bold: true, color: "#ffffff" });
  pdf.y = 750; pdf.para(40, f.banner, { size: 10, bold: true });
  pdf.para(40, "No shares are stated anywhere in this pack. SYNTHETIC demo data where the case is a demo case.", { size: 9, color: "#555555" });
  for (const [h, lines] of [["Application", f.application], ["Heirs' declaration", f.affidavit], ["Papers", f.papers.map((p) => `- ${p}`)], ["Where and how long", [f.office, f.timing]]]) {
    pdf.y -= 6; pdf.text(40, pdf.y, h, { size: 12, bold: true }); pdf.y -= 16; for (const l of lines) pdf.para(40, l, { size: 9 });
  }
  return pdf.bytes();
}
