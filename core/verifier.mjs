// The verifier. Deterministic code, no model, and the agents cannot override it.
// Every check writes its evidence and cites the document lines it used. A case reaches a lender only when every
// check passes and every living co-heir has said yes.
import { Frac, sum } from "./fraction.mjs";
import { computeShares, RULESET } from "./succession.mjs";
import { toAsciiDigits, sameName, parseExtent, parseDate, fmtExtent, normSurvey, nameKey } from "./text.mjs";

export const CHECKS = {
  CITATION: "Every field is on the line it cites",
  MISSING_DOC: "The required documents are all here",
  SURVEY_MISMATCH: "One survey number across the documents",
  EXTENT_MISMATCH: "Extents add up (1 acre = 40 guntas)",
  NAME_MISMATCH: "The owner is the same person on every document",
  DATE_ORDER: "Dates hold together",
  MISSING_HEIR: "Every heir on the family tree certificate is in the case",
  SHARES_SUM: "Heir shares add up to exactly one",
  CONSENT_REFUSED: "Every living co-heir has said yes",
};
export const REQUIRED_DOCS = [
  ["rtc", "RTC (Pahani) of the survey number"],
  ["mutation", "Mutation register extract of the last entry"],
  ["deathCert", "Death certificate of the owner on record"],
  ["genealogy", "Family tree (vamshavruksha) certificate"],
];

const flat = (s) => toAsciiDigits(String(s)).toLowerCase().replace(/\s+/g, "");
const cite = (x) => x ? `${x.doc}:${x.line}` : null;

export function verify(kase, extraction, family, opts = {}) {
  const docs = kase.docs; const f = extraction; const checks = [];
  const add = (code, status, evidence, cites = []) => checks.push({ code, name: CHECKS[code], status, evidence, cites: cites.filter(Boolean) });

  // 1. Citations: the value must literally appear on the line the reader cited.
  const bad = [];
  const each = (key, x) => { if (!x || x.value == null || x.value === "") return; const line = docs[x.doc]?.[x.line - 1];
    if (!line || !flat(line).includes(flat(x.value))) bad.push(`${key} "${x.value}" is not on ${x.doc} line ${x.line}`); };
  for (const [k, v] of Object.entries(f)) if (v && v.doc) each(k, v);
  (f.owners || []).forEach((o, i) => ["name", "extent", "khata"].forEach((k) => each(`owner${i + 1}.${k}`, o[k])));
  (f.genealogy || []).forEach((g) => each(`heir ${g.name}`, { value: g.name, doc: g.doc, line: g.line }));
  add("CITATION", bad.length ? "fail" : "pass", bad.length ? bad.join("; ") : `${countCited(f)} fields, each found on its cited line`);

  // 2. Documents.
  const missing = REQUIRED_DOCS.filter(([k]) => !docs[k] || !docs[k].length);
  add("MISSING_DOC", missing.length ? "fail" : "pass", missing.length ? `Missing: ${missing.map((m) => m[1]).join("; ")}` : "RTC, mutation extract, death certificate and family tree certificate are all present");

  // 3. Survey number.
  if (f.survey && f.mutSurvey) {
    const same = normSurvey(f.survey.value) === normSurvey(f.mutSurvey.value);
    add("SURVEY_MISMATCH", same ? "pass" : "fail", same ? `Sy. No. ${f.survey.value} on the RTC and the mutation extract` : `RTC says ${f.survey.value}, mutation extract says ${f.mutSurvey.value}`, [cite(f.survey), cite(f.mutSurvey)]);
  }

  // 4. Extents.
  { const t = parseExtent(f.totalExtent?.value), k = parseExtent(f.kharab?.value || "0-00");
    const owners = (f.owners || []).map((o) => parseExtent(o.extent.value));
    const probs = [];
    if (!t || !t.valid) probs.push(`total extent "${f.totalExtent?.value}" is not a valid acres-guntas figure`);
    owners.forEach((o, i) => { if (!o || !o.valid) probs.push(`holder ${i + 1} extent "${f.owners[i].extent.value}" has 40 or more guntas`); });
    if (!probs.length) { const held = owners.reduce((a, o) => a + o.total, 0); const cult = t.total - (k?.total || 0);
      if (held !== cult) probs.push(`holders' extents add to ${fmtExtent(held)} but total ${fmtExtent(t.total)} minus kharab ${fmtExtent(k?.total || 0)} is ${fmtExtent(cult)}`); }
    add("EXTENT_MISMATCH", probs.length ? "fail" : "pass", probs.length ? probs.join("; ") : `Holders' extents add to the total minus kharab (${f.totalExtent?.value} − ${f.kharab?.value || "0-00"})`, [cite(f.totalExtent), cite(f.kharab), ...(f.owners || []).map((o) => cite(o.extent))]);
  }

  // 5. Names: the owner on the RTC must be the person on the death certificate, the mutation entry, the family tree and in the family's own words.
  { const owner = f.owners?.[0]?.name?.value; const probs = []; const seen = [];
    const cmp = (label, x) => { if (!x?.value || !owner) return; seen.push(label); if (!sameName(owner, x.value)) probs.push(`RTC names "${owner}", ${label} names "${x.value}"`); };
    cmp("death certificate", f.deathName); cmp("mutation extract", f.mutTo); cmp("family tree certificate", f.genDeceased);
    if (family?.owner?.name) { seen.push("the family"); if (!sameName(owner, family.owner.name)) probs.push(`RTC names "${owner}", the family named "${family.owner.name}"`); }
    add("NAME_MISMATCH", probs.length ? "fail" : "pass", probs.length ? probs.join("; ") : `"${owner}" matches ${seen.join(", ")} (spelling variants allowed: key "${nameKey(owner)}")`, [cite(f.owners?.[0]?.name), cite(f.deathName), cite(f.mutTo), cite(f.genDeceased)]);
  }

  // 6. Dates: the owner got the land before he died, died before the application, and the family and the certificate agree.
  { const mut = parseDate(f.mutDate?.value), cert = parseDate(f.deathDate?.value), app = parseDate(kase.application?.date);
    const told = family?.owner?.died ? new Date(family.owner.died + "T00:00:00Z") : null; const probs = [];
    const death = cert || told; const deathStr = f.deathDate?.value || (told ? told.toISOString().slice(0, 10) + " (as the family said)" : "");
    if (mut && death && mut >= death) probs.push(`land entered in his name on ${f.mutDate.value}, after his death on ${deathStr}`);
    if (death && app && death >= app) probs.push(`death date ${deathStr} is not before the application date ${kase.application.date}`);
    if (cert && told && cert.getTime() !== told.getTime()) probs.push(`certificate says ${f.deathDate.value}, the family said ${told.toISOString().slice(0, 10)}`);
    add("DATE_ORDER", probs.length ? "fail" : "pass", probs.length ? probs.join("; ") : `Mutation ${f.mutDate?.value || "?"} → death ${f.deathDate?.value || family?.owner?.died || "?"} → application ${kase.application?.date}`, [cite(f.mutDate), cite(f.deathDate)]);
  }

  // 7. Heirs: the family tree certificate is the authority; every person on it must be in the family's account, and the reverse.
  { const g = f.genealogy || []; const told = family?.members || []; const probs = [];
    for (const p of g) if (!told.some((t) => sameName(t.name, p.name))) probs.push(`${p.name} (${p.relation.replace("_", "'s ")}, genealogy line ${p.line}) is missing from the family's account`);
    for (const t of told) if (g.length && !g.some((p) => sameName(t.name, p.name))) probs.push(`${t.name} is not on the family tree certificate`);
    add("MISSING_HEIR", probs.length ? "fail" : g.length ? "pass" : "fail", probs.length ? probs.join("; ") : g.length ? `${g.length} people on the certificate, all in the family's account` : "No family tree certificate to check the heirs against", g.map((p) => `genealogy:${p.line}`));
  }

  // 8. Shares: computed by the rule set from the certificate (or the family's account if there is none), in exact fractions.
  const basis = familyFromGenealogy(f, family) || family;
  const law = computeShares(basis);
  { const probs = []; let ev;
    if (!law.ok) probs.push(`computed shares sum to ${law.total ?? "nothing"}${law.routed.length ? "; " + law.routed.map((r) => r.why).join("; ") : ""}`);
    if (kase.claimed?.length) {
      const total = sum(kase.claimed.map((c) => Frac.of(c.share)));
      if (!total.isOne()) probs.push(`the draft gives ${kase.claimed.map((c) => `${c.name} ${c.share}`).join(", ")}, which adds up to ${total}, not 1`);
      else { const diff = law.shares.filter((s) => { const c = kase.claimed.find((x) => sameName(x.name, s.name)); return !c || !Frac.of(c.share).eq(s.share); });
        if (diff.length) probs.push(`the draft differs from the law for ${diff.map((d) => `${d.name} (law ${d.share})`).join(", ")}`); }
    }
    ev = probs.length ? probs.join("; ") : `${law.shares.map((s) => `${s.name} ${s.share}`).join(" + ")} = ${law.total} exactly`;
    add("SHARES_SUM", probs.length ? "fail" : "pass", ev);
  }

  const fails = checks.filter((c) => c.status === "fail");
  // 9. Consent: only asked once the record is clean. Any "no" stops the case and routes it to a person.
  const heirs = law.shares.map((s) => s.name);
  const consent = opts.consent || {};
  const refused = heirs.filter((h) => consent[h] === "disagree");
  const pending = heirs.filter((h) => consent[h] !== "agree" && consent[h] !== "disagree");
  if (!fails.length) add("CONSENT_REFUSED", refused.length ? "stop" : pending.length ? "pending" : "pass",
    refused.length ? `${refused.join(", ")} said no. Vamsha stops here and offers mediation; it never pushes` : pending.length ? `Waiting for ${pending.join(", ")}` : `All ${heirs.length} co-heirs said yes by voice note`);

  const verdict = fails.length ? "refused" : refused.length ? "stopped" : pending.length ? "waiting" : "ready";
  return { verdict, checks, codes: fails.map((c) => c.code).sort(), shares: law.shares.map((s) => ({ ...s, share: s.share.toString() })), sharesTotal: law.total?.toString(), ruleset: RULESET, basis: f.genealogy ? "family tree certificate" : "family's account" };
}

function countCited(f) { let n = 0; for (const v of Object.values(f)) if (v?.doc) n++; n += (f.owners || []).length * 3 + (f.genealogy || []).length; return n; }

function familyFromGenealogy(f, family) {
  if (!f.genealogy?.length) return null;
  const died = parseDate(f.deathDate?.value) || (family?.owner?.died ? new Date(family.owner.died) : null);
  const members = f.genealogy.map((g, i) => ({ id: "g" + i, name: g.name, relation: g.relation, alive: g.alive, died: g.died ? parseDate(g.died)?.toISOString().slice(0, 10) : undefined, of: g.of }));
  for (const m of members) if (m.of) m.parent = members.find((x) => sameName(x.name, m.of))?.id;
  return { owner: { name: f.owners?.[0]?.name?.value, died: died ? died.toISOString().slice(0, 10) : null }, members };
}
