// The verifier. Deterministic code, no model, and the agents cannot override it.
// Every check writes its evidence and cites the document lines it used. A case reaches a lender only when every
// check passes and every living co-heir has said yes.
import { Frac, sum } from "./fraction.mjs";
import { computeShares, RULESET } from "./succession.mjs";
import { toAsciiDigits, sameName, parseExtent, parseDate, fmtExtent, normSurvey, nameKey } from "./text.mjs";
import { conflicts, verifyLedger } from "./ledger.mjs";
import { checkChain } from "./chain.mjs";
import { detectTenureFlags } from "./tenure.mjs";
import { reconcilePublicRecords } from "./publicrecords.mjs";
import { inspectDeed } from "./deed.mjs";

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
  CHAIN_GAP: "Chain of title is continuous across the lookback window",
  CLAIM_CONFLICT: "No conflicting transfer claims on the parcel ledger",
  ENCUMBRANCE_OPEN: "No subsisting mortgage, charge, attachment or pending suit",
  POSSESSION_UNVERIFIED: "Possession evidence verified (sale cases)",
  TENURE_FLAG: "Tenure and grant restrictions cleared",
  SELLER_SHARE_EXCEEDS: "Seller's transferred share does not exceed heir-tree share",
  NOTICE_OBJECTION: "Statutory mutation notice period closed with no objection",
  LANGUAGE_UNATTESTED: "No unattested ambiguous or unreadable readings in critical fields",
  DOC_INCOMPLETE: "Registered deed has all required parts, seal, endorsement and pages",
};

export const REQUIRED_DOCS = [
  ["rtc", "RTC (Pahani) of the survey number"],
  ["mutation", "Mutation register extract of the last entry"],
  ["deathCert", "Death certificate of the owner on record"],
  ["genealogy", "Family tree (vamshavruksha) certificate"],
];

const flat = (s) => toAsciiDigits(String(s)).toLowerCase().replace(/\s+/g, "");
const cite = (x) => (x && x.doc ? `${x.doc}:${x.line}` : null);
const usable = (x) => x && (x.state === undefined || x.state === "CONFIRMED" || x.state === "ATTESTED") ? x.value : null;

export function verify(kase, extraction, family, opts = {}) {
  const docs = kase.docs;
  const f = extraction;
  const checks = [];
  const add = (code, status, evidence, cites = []) =>
    checks.push({ code, name: CHECKS[code], status, evidence, cites: cites.filter(Boolean) });

  // 1. Citations: the value must literally appear on the line the reader cited.
  const bad = [];
  const each = (key, x) => {
    if (!x || x.value == null || x.value === "") return;
    if (x.state === "ATTESTED") return; // human-attested resolution may differ from raw literal
    const line = docs[x.doc]?.[x.line - 1];
    if (!line || !flat(line).includes(flat(x.value))) bad.push(`${key} "${x.value}" is not on ${x.doc} line ${x.line}`);
  };
  for (const [k, v] of Object.entries(f)) if (v && v.doc) each(k, v);
  (f.owners || []).forEach((o, i) => ["name", "extent", "khata"].forEach((k) => each(`owner${i + 1}.${k}`, o[k])));
  (f.genealogy || []).forEach((g) => each(`heir ${g.name}`, { value: g.name, doc: g.doc, line: g.line }));
  add("CITATION", bad.length ? "fail" : "pass", bad.length ? bad.join("; ") : `${countCited(f)} fields, each found on its cited line`);

  // 2. Documents.
  const missing = REQUIRED_DOCS.filter(([k]) => !docs[k] || !docs[k].length);
  add("MISSING_DOC", missing.length ? "fail" : "pass", missing.length ? `Missing: ${missing.map((m) => m[1]).join("; ")}` : "RTC, mutation extract, death certificate and family tree certificate are all present");

  // 3. Survey number.
  if (f.survey && f.mutSurvey) {
    const sv = usable(f.survey);
    const msv = usable(f.mutSurvey);
    if (sv != null && msv != null) {
      const same = normSurvey(sv) === normSurvey(msv);
      add("SURVEY_MISMATCH", same ? "pass" : "fail", same ? `Sy. No. ${sv} on the RTC and the mutation extract` : `RTC says ${sv}, mutation extract says ${msv}`, [cite(f.survey), cite(f.mutSurvey)]);
    }
  }

  // 4. Extents.
  {
    const totVal = usable(f.totalExtent);
    const khVal = f.kharab ? usable(f.kharab) : "0-00";
    const ownerExtents = (f.owners || []).map((o) => usable(o.extent));
    if (totVal != null && khVal != null && ownerExtents.every((v) => v != null)) {
      const t = parseExtent(totVal), k = parseExtent(khVal || "0-00");
      const owners = ownerExtents.map((v) => parseExtent(v));
      const probs = [];
      if (!t || !t.valid) probs.push(`total extent "${totVal}" is not a valid acres-guntas figure`);
      owners.forEach((o, i) => { if (!o || !o.valid) probs.push(`holder ${i + 1} extent "${ownerExtents[i]}" has 40 or more guntas`); });
      if (!probs.length) {
        const held = owners.reduce((a, o) => a + o.total, 0);
        const cult = t.total - (k?.total || 0);
        if (held !== cult) probs.push(`holders' extents add to ${fmtExtent(held)} but total ${fmtExtent(t.total)} minus kharab ${fmtExtent(k?.total || 0)} is ${fmtExtent(cult)}`);
      }
      add("EXTENT_MISMATCH", probs.length ? "fail" : "pass", probs.length ? probs.join("; ") : `Holders' extents add to the total minus kharab (${totVal} − ${khVal || "0-00"})`, [cite(f.totalExtent), cite(f.kharab), ...(f.owners || []).map((o) => cite(o.extent))]);
    }
  }

  // 5. Names.
  {
    const owner = usable(f.owners?.[0]?.name);
    const probs = [];
    const seen = [];
    const cmp = (label, x) => {
      const val = usable(x);
      if (!val || !owner) return;
      seen.push(label);
      if (!sameName(owner, val)) probs.push(`RTC names "${owner}", ${label} names "${val}"`);
    };
    cmp("death certificate", f.deathName);
    cmp("mutation extract", f.mutTo);
    cmp("family tree certificate", f.genDeceased);
    if (family?.owner?.name && owner) {
      seen.push("the family");
      if (!sameName(owner, family.owner.name)) probs.push(`RTC names "${owner}", the family named "${family.owner.name}"`);
    }
    if (owner) {
      add("NAME_MISMATCH", probs.length ? "fail" : "pass", probs.length ? probs.join("; ") : `"${owner}" matches ${seen.join(", ")} (spelling variants allowed: key "${nameKey(owner)}")`, [cite(f.owners?.[0]?.name), cite(f.deathName), cite(f.mutTo), cite(f.genDeceased)]);
    }
  }

  // 6. Dates.
  {
    const mutVal = usable(f.mutDate), certVal = usable(f.deathDate);
    const mut = mutVal ? parseDate(mutVal) : null;
    const cert = certVal ? parseDate(certVal) : null;
    const app = parseDate(kase.application?.date);
    const told = family?.owner?.died ? new Date(family.owner.died + "T00:00:00Z") : null;
    const probs = [];
    const death = cert || told;
    const deathStr = certVal || (told ? told.toISOString().slice(0, 10) + " (as the family said)" : "");
    if (mut && death && mut >= death) probs.push(`land entered in his name on ${mutVal}, after his death on ${deathStr}`);
    if (death && app && death >= app) probs.push(`death date ${deathStr} is not before the application date ${kase.application.date}`);
    if (cert && told && cert.getTime() !== told.getTime()) probs.push(`certificate says ${certVal}, the family said ${told.toISOString().slice(0, 10)}`);
    add("DATE_ORDER", probs.length ? "fail" : "pass", probs.length ? probs.join("; ") : `Mutation ${mutVal || "?"} → death ${certVal || family?.owner?.died || "?"} → application ${kase.application?.date}`, [cite(f.mutDate), cite(f.deathDate)]);
  }

  // 7. Heirs.
  {
    const g = f.genealogy || [];
    const told = family?.members || [];
    const probs = [];
    for (const p of g) if (!told.some((t) => sameName(t.name, p.name))) probs.push(`${p.name} (${p.relation.replace("_", "'s ")}, genealogy line ${p.line}) is missing from the family's account`);
    for (const t of told) if (g.length && !g.some((p) => sameName(t.name, p.name))) probs.push(`${t.name} is not on the family tree certificate`);
    add("MISSING_HEIR", probs.length ? "fail" : g.length ? "pass" : "fail", probs.length ? probs.join("; ") : g.length ? `${g.length} people on the certificate, all in the family's account` : "No family tree certificate to check the heirs against", g.map((p) => `genealogy:${p.line}`));
  }

  // 8. Shares.
  const basis = familyFromGenealogy(f, family) || family;
  const law = computeShares(basis);
  {
    const probs = [];
    if (!law.ok) probs.push(`computed shares sum to ${law.total ?? "nothing"}${law.routed.length ? "; " + law.routed.map((r) => r.why).join("; ") : ""}`);
    if (kase.claimed?.length) {
      const total = sum(kase.claimed.map((c) => Frac.of(c.share)));
      if (!total.isOne()) probs.push(`the draft gives ${kase.claimed.map((c) => `${c.name} ${c.share}`).join(", ")}, which adds up to ${total}, not 1`);
      else {
        const diff = law.shares.filter((s) => { const c = kase.claimed.find((x) => sameName(x.name, s.name)); return !c || !Frac.of(c.share).eq(s.share); });
        if (diff.length) probs.push(`the draft differs from the law for ${diff.map((d) => `${d.name} (law ${d.share})`).join(", ")}`);
      }
    }
    const ev = probs.length ? probs.join("; ") : `${law.shares.map((s) => `${s.name} ${s.share}`).join(" + ")} = ${law.total} exactly`;
    add("SHARES_SUM", probs.length ? "fail" : "pass", ev);
  }

  // 9. Language attestation check (Case 2): ambiguous critical fields block until attested.
  {
    const critical = [
      ["survey", f.survey],
      ["totalExtent", f.totalExtent],
      ["kharab", f.kharab],
      ["mutDate", f.mutDate],
      ["deathDate", f.deathDate],
      ["deathName", f.deathName],
      ["mutTo", f.mutTo],
      ["genDeceased", f.genDeceased],
      ...(f.owners || []).flatMap((o, i) => [[`owner${i + 1}.name`, o.name], [`owner${i + 1}.extent`, o.extent]]),
    ];
    const unattested = critical.filter(([, x]) => x && x.state === "AMBIGUOUS");
    if (unattested.length) {
      const desc = unattested.map(([k, x]) => `${k} ("${x.span}", alternatives: ${x.alternatives.join(" / ")})`).join("; ");
      add("LANGUAGE_UNATTESTED", "fail", `Ambiguous reading requires signed attestation sheet: ${desc}`, unattested.map(([, x]) => cite(x)));
    }
  }

  // 10. Deed completeness (Case 3): missing parts, torn/unreadable pages, or missing endorsement -> incomplete.
  if (kase.deed) {
    const d = inspectDeed(kase.deed);
    if (!d.complete) {
      const reasons = [
        ...d.missingParts.map((m) => `Missing ${m.label} (${m.consequence})`),
        ...d.missingPages.map((p) => `Page ${p.pageNo} ABSENT (${p.reason})`),
        ...d.unreadablePages.map((p) => `Page ${p.pageNo} UNREADABLE (${p.reason})`),
      ];
      add("DOC_INCOMPLETE", "fail", reasons.join("; "));
    } else {
      add("DOC_INCOMPLETE", "pass", "Registered deed has all parts, pages, seal and sub-registrar endorsement");
    }
  }

  // 11. Ledger claim conflicts (Case 1).
  if (kase.ledger) {
    const chainOk = verifyLedger(kase.ledger);
    const pairs = conflicts(kase.ledger);
    if (!chainOk.ok) {
      add("CLAIM_CONFLICT", "fail", `Ledger integrity broken at index ${chainOk.brokenAt}: ${chainOk.reason}`);
    } else if (pairs.length) {
      add("CLAIM_CONFLICT", "fail", pairs.map((p) => p.evidence).join("; "));
    } else {
      add("CLAIM_CONFLICT", "pass", `${kase.ledger.length} ledger entries verified; no conflicting transfers`);
    }
  }

  // 12. Chain of title (Case 1).
  if (kase.chain) {
    const ch = checkChain(kase.chain.transfers, {
      lookbackYears: kase.chain.lookbackYears ?? 30,
      searchedYears: kase.chain.searchedYears,
      searchWindow: kase.chain.searchWindow,
      holes: kase.chain.holes,
      parcelExtent: usable(f.totalExtent) || kase.chain.parcelExtent,
    });
    add("CHAIN_GAP", ch.ok ? "pass" : "fail", ch.evidence);
  }

  // 13. Public record reconciliation: encumbrances, e-Courts, and notice period (Case 1).
  if (kase.publicRecords) {
    const pub = reconcilePublicRecords(kase.ledger || [], kase.publicRecords);
    if (pub.openEncumbrances.length || pub.pendingLitigation) {
      const parts = [
        ...pub.openEncumbrances.map((e) => `${e.source} (${e.ref}): ${e.detail}`),
        ...(pub.pendingLitigation ? [`e-Courts (${pub.pendingLitigation.caseNo}): ${pub.pendingLitigation.detail}`] : []),
      ];
      add("ENCUMBRANCE_OPEN", "fail", `${parts.join("; ")} [${pub.adapterLabel}]`);
    } else {
      add("ENCUMBRANCE_OPEN", "pass", `No open encumbrances or pending litigation [${pub.adapterLabel}]`);
    }
    if (kase.publicRecords.notice) {
      add("NOTICE_OBJECTION", pub.noticeOpen ? "fail" : "pass", pub.noticeOpen ? pub.noticeOpen.detail : "Statutory mutation notice period closed with no objection");
    }
  }

  // 14. Possession check (sale cases only).
  if (kase.application?.mode === "sale" || kase.sale) {
    const ok = !!kase.possession?.verified;
    add("POSSESSION_UNVERIFIED", ok ? "pass" : "fail", ok ? `Possession verified (${kase.possession.evidence || "panchanama / tax receipt"})` : "Possession unverified for sale transfer (TPA s.53A risk)");
  }

  // 15. Seller share check (sale cases).
  if (kase.sale?.seller && kase.sale?.share) {
    const reqShare = Frac.of(kase.sale.share);
    const heir = law.shares.find((s) => sameName(s.name, kase.sale.seller));
    const avail = heir ? heir.share : kase.sale.availableShare ? Frac.of(kase.sale.availableShare) : Frac.of("0");
    const exceeds = reqShare.n * avail.d > avail.n * reqShare.d;
    add("SELLER_SHARE_EXCEEDS", exceeds ? "fail" : "pass", exceeds ? `${kase.sale.seller} purports to transfer ${reqShare}, exceeding heir-tree share ${avail}` : `${kase.sale.seller} transfer share ${reqShare} is within heir-tree share ${avail}`);
  }

  // 16. Tenure and grant restrictions.
  {
    const t = detectTenureFlags(docs, { satisfiedFlags: kase.satisfiedTenureFlags });
    if (t.unsatisfied.length) {
      add("TENURE_FLAG", "fail", t.unsatisfied.map((x) => `${x.flag} (${x.evidence.doc}:${x.evidence.line}): ${x.effect} Needs: ${x.needs}`).join("; "), t.unsatisfied.map((x) => `${x.evidence.doc}:${x.evidence.line}`));
    } else if (t.flags.length) {
      add("TENURE_FLAG", "pass", `${t.flags.length} tenure flag(s) cleared`);
    }
  }

  const fails = checks.filter((c) => c.status === "fail");
  const isIncomplete = fails.some((c) => c.code === "DOC_INCOMPLETE") && fails.every((c) => c.code === "DOC_INCOMPLETE");

  // Consent: only asked once the record is clean. Any "no" stops the case and routes it to a person.
  const heirs = law.shares.map((s) => s.name);
  const consent = opts.consent || {};
  const refused = heirs.filter((h) => consent[h] === "disagree");
  const pending = heirs.filter((h) => consent[h] !== "agree" && consent[h] !== "disagree");
  if (!fails.length) {
    add("CONSENT_REFUSED", refused.length ? "stop" : pending.length ? "pending" : "pass",
      refused.length ? `${refused.join(", ")} said no. Vamsha stops here and offers mediation; it never pushes` : pending.length ? `Waiting for ${pending.join(", ")}` : `All ${heirs.length} co-heirs said yes by voice note`);
  }

  const verdict = isIncomplete ? "incomplete" : fails.length ? "refused" : refused.length ? "stopped" : pending.length ? "waiting" : "ready";
  return {
    verdict,
    checks,
    codes: fails.map((c) => c.code).sort(),
    shares: law.shares.map((s) => ({ ...s, share: s.share.toString() })),
    sharesTotal: law.total?.toString(),
    ruleset: RULESET,
    basis: f.genealogy ? "family tree certificate" : "family's account",
  };
}

function countCited(f) {
  let n = 0;
  for (const v of Object.values(f)) if (v?.doc) n++;
  n += (f.owners || []).length * 3 + (f.genealogy || []).length;
  return n;
}

function familyFromGenealogy(f, family) {
  if (!f.genealogy?.length) return null;
  const died = usable(f.deathDate) ? parseDate(usable(f.deathDate)) : (family?.owner?.died ? new Date(family.owner.died) : null);
  const members = f.genealogy.map((g, i) => ({
    id: "g" + i,
    name: g.name,
    relation: g.relation,
    alive: g.alive,
    died: g.died ? parseDate(g.died)?.toISOString().slice(0, 10) : undefined,
    of: g.of,
  }));
  for (const m of members) if (m.of) m.parent = members.find((x) => sameName(x.name, m.of))?.id;
  return { owner: { name: usable(f.owners?.[0]?.name), died: died ? died.toISOString().slice(0, 10) : null }, members };
}
