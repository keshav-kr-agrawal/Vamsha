// Append-only, tamper-evident claim ledger per parcel.
// No app can prevent a second paper sale deed from existing; the ledger records claims, reconciles them against
// public records (EC / Bhoomi / Kaveri), and flags overlapping transfers before anything reaches a lender.
import { sha256, canonicalJson } from "./attest.mjs";
import { normSurvey, sameName, toAsciiDigits, parseDate } from "./text.mjs";
import { Frac, sum } from "./fraction.mjs";

export const LEDGER_KINDS = ["sale", "mortgage", "inheritance", "partition", "attachment", "possession", "notice"];
export const LEDGER_SOURCES = ["public-record", "app-claim"];
export const TRANSFER_KINDS = new Set(["sale", "partition", "inheritance"]);

export const STATUS_LABELS = {
  VERIFIED: "VERIFIED IN PUBLIC RECORD",
  APP_CLAIM: "APP-SIDE CLAIM ONLY",
  ATTESTED: "ATTESTED BY A PERSON",
};

const normPart = (v) => {
  const s = Array.isArray(v) ? v[0] : v;
  return String(s || "").trim().toLowerCase().replace(/\s+/g, "-");
};

export function parcelKey(place = {}, survey = "", hissa = "") {
  const district = normPart(place.district);
  const taluk = normPart(place.taluk);
  const hobli = normPart(place.hobli);
  const village = normPart(place.village);
  const sv = normSurvey(survey);
  const fullSurvey = hissa && !sv.includes("/") ? `${sv}/${normSurvey(hissa)}` : sv;
  return `${district}|${taluk}|${hobli}|${village}|${fullSurvey}`;
}

export function appendEntry(entries, input) {
  const kind = input.kind;
  if (!LEDGER_KINDS.includes(kind)) throw new Error(`Invalid ledger kind: ${kind}`);
  const source = input.source || "app-claim";
  if (!LEDGER_SOURCES.includes(source)) throw new Error(`Invalid ledger source: ${source}`);
  const seq = entries.length;
  const prevHash = seq > 0 ? entries[seq - 1].hash : "0".repeat(64);
  const body = {
    seq,
    parcel: input.parcel,
    kind,
    assertedBy: input.assertedBy || "",
    assertedShare: input.assertedShare ?? "1",
    docHash: input.docHash || "",
    docRef: input.docRef || "",
    registeredNo: input.registeredNo || null,
    registeredAt: input.registeredAt || null,
    source,
    prevHash,
  };
  const hash = sha256(canonicalJson(body));
  return [...entries, { ...body, hash }];
}

export function verifyLedger(entries) {
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (e.seq !== i) return { ok: false, brokenAt: i, reason: `expected seq ${i}, got ${e.seq}` };
    const expectedPrev = i > 0 ? entries[i - 1].hash : "0".repeat(64);
    if (e.prevHash !== expectedPrev) return { ok: false, brokenAt: i, reason: "prevHash mismatch" };
    const { hash, ...body } = e;
    const recomputed = sha256(canonicalJson(body));
    if (hash !== recomputed) return { ok: false, brokenAt: i, reason: "hash mismatch (entry tampered)" };
  }
  return { ok: true, brokenAt: -1 };
}

const normRegNo = (s) => toAsciiDigits(String(s || "")).trim().toUpperCase().replace(/\s+/g, "");
const normDateStr = (s) => {
  if (!s) return "";
  const d = parseDate(s);
  if (d) return d.toISOString().slice(0, 10);
  return String(s).trim().slice(0, 10);
};

export function reconcile(entry, publicEntries = []) {
  const match = publicEntries.find((p) => {
    if (!p.registeredNo || !entry.registeredNo) return false;
    if (normRegNo(p.registeredNo) !== normRegNo(entry.registeredNo)) return false;
    if (!p.registeredAt || !entry.registeredAt) return false;
    if (normDateStr(p.registeredAt) !== normDateStr(entry.registeredAt)) return false;
    const pTransferor = p.transferor || p.assertedBy;
    if (!pTransferor || !entry.assertedBy) return false;
    return sameName(pTransferor, entry.assertedBy);
  });
  if (match) {
    return {
      ...entry,
      source: "public-record",
      statusLabel: STATUS_LABELS.VERIFIED,
      matchedPublicRef: match.docRef || match.registeredNo,
    };
  }
  return {
    ...entry,
    source: "app-claim",
    statusLabel: STATUS_LABELS.APP_CLAIM,
  };
}

export function conflicts(entries) {
  const out = [];
  for (let i = 0; i < entries.length; i++) {
    const a = entries[i];
    if (!TRANSFER_KINDS.has(a.kind)) continue;
    for (let j = i + 1; j < entries.length; j++) {
      const b = entries[j];
      if (!TRANSFER_KINDS.has(b.kind)) continue;
      if (a.parcel !== b.parcel) continue;

      // Check whether a registered transfer intervenes between i and j.
      const intervening = entries.slice(i + 1, j).some(
        (m) => m.parcel === a.parcel && TRANSFER_KINDS.has(m.kind) && m.source === "public-record" && m.registeredNo && m.registeredAt
      );
      if (intervening) continue;

      const sA = Frac.of(a.assertedShare || "1");
      const sB = Frac.of(b.assertedShare || "1");
      const total = sum([sA, sB]);
      const overlaps = total.n > total.d || sameName(a.assertedBy, b.assertedBy);
      if (!overlaps) continue;

      out.push({
        code: "CLAIM_CONFLICT",
        parcel: a.parcel,
        entries: [a, b],
        hashes: [a.docHash, b.docHash],
        dates: [a.registeredAt || null, b.registeredAt || null],
        shares: [sA.toString(), sB.toString()],
        evidence: `Conflicting ${a.kind}/${b.kind} claims on ${a.parcel}: ${a.assertedBy} (share ${sA}, date ${a.registeredAt || "unregistered"}, hash ${a.docHash.slice(0, 12)}…) vs ${b.assertedBy} (share ${sB}, date ${b.registeredAt || "unregistered"}, hash ${b.docHash.slice(0, 12)}…)`,
      });
    }
  }
  return out;
}
