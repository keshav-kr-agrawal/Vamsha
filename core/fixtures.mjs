// SYNTHETIC Karnataka-style land records for the demo, tests and benchmark.
// Every person, village record, number and document here is invented. Formats follow the public layout of an
// RTC (Pahani, Form 16), a mutation register extract, a death certificate and a family tree (vamshavruksha)
// certificate, but none of it is a real record. Every document carries "SYNTHETIC" on its first line.
import { toKannadaDigits } from "./text.mjs";

const NAMES_M = [["Ramaiah", "ರಾಮಯ್ಯ"], ["Ningappa", "ನಿಂಗಪ್ಪ"], ["Siddappa", "ಸಿದ್ದಪ್ಪ"], ["Basavaraju", "ಬಸವರಾಜು"],
  ["Manjunatha", "ಮಂಜುನಾಥ"], ["Chikkanna", "ಚಿಕ್ಕಣ್ಣ"], ["Nagaraju", "ನಾಗರಾಜು"], ["Puttaswamy", "ಪುಟ್ಟಸ್ವಾಮಿ"],
  ["Shivanna", "ಶಿವಣ್ಣ"], ["Ravi", "ರವಿ"], ["Suresh", "ಸುರೇಶ್"], ["Girish", "ಗಿರೀಶ್"], ["Mallesh", "ಮಲ್ಲೇಶ್"],
  ["Hanumanthappa", "ಹನುಮಂತಪ್ಪ"], ["Kempaiah", "ಕೆಂಪಯ್ಯ"], ["Thimmaiah", "ತಿಮ್ಮಯ್ಯ"], ["Lokesh", "ಲೋಕೇಶ್"]];
const NAMES_F = [["Gowramma", "ಗೌರಮ್ಮ"], ["Lakshmamma", "ಲಕ್ಷ್ಮಮ್ಮ"], ["Sarojamma", "ಸರೋಜಮ್ಮ"], ["Kavya", "ಕಾವ್ಯ"],
  ["Shilpa", "ಶಿಲ್ಪ"], ["Rekha", "ರೇಖಾ"], ["Mahadevamma", "ಮಹಾದೇವಮ್ಮ"], ["Jayamma", "ಜಯಮ್ಮ"], ["Anitha", "ಅನಿತಾ"],
  ["Deepa", "ದೀಪಾ"], ["Pushpa", "ಪುಷ್ಪ"], ["Savitha", "ಸವಿತಾ"], ["Nethra", "ನೇತ್ರ"]];
// Spellings a clerk might use for the same person; the verifier must accept these (no false refusal).
const VARIANTS = { Ramaiah: ["Ramayya", "RAMAIAH", "K. Ramaiah"], Thimmaiah: ["Thimmayya"], Kempaiah: ["Kempayya"],
  Ningappa: ["Ningappa N."], Siddappa: ["Sidappa"], Chikkanna: ["Chikanna"], Hanumanthappa: ["Hanumantappa"], Girish: ["Gireesh K"] };
// A different person with a similar name; the verifier must refuse these.
const WRONG = { Ramaiah: "Ramappa", Thimmaiah: "Thimmappa", Kempaiah: "Kempanna", Ningappa: "Nagappa", Siddappa: "Siddaiah",
  Chikkanna: "Chikkaiah", Hanumanthappa: "Hanumaiah", Basavaraju: "Basavanna", Shivanna: "Shivappa", Nagaraju: "Nagesh",
  Puttaswamy: "Puttaraju", Manjunatha: "Manjappa", Mallesh: "Mahesh", Lokesh: "Lingesh", Ravi: "Raghu", Suresh: "Ramesh", Girish: "Ganesh" };
const PLACES = [
  { village: ["Hosahalli", "ಹೊಸಹಳ್ಳಿ"], hobli: ["Kasaba", "ಕಸಬಾ"], taluk: ["Doddaballapura", "ದೊಡ್ಡಬಳ್ಳಾಪುರ"], district: ["Bengaluru Rural", "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ"] },
  { village: ["Kodihalli", "ಕೋಡಿಹಳ್ಳಿ"], hobli: ["Kundana", "ಕುಂದಾಣ"], taluk: ["Devanahalli", "ದೇವನಹಳ್ಳಿ"], district: ["Bengaluru Rural", "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ"] },
  { village: ["Bettahalli", "ಬೆಟ್ಟಹಳ್ಳಿ"], hobli: ["Sompura", "ಸೋಂಪುರ"], taluk: ["Nelamangala", "ನೆಲಮಂಗಲ"], district: ["Bengaluru Rural", "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ"] },
  { village: ["Doddamaralawadi", "ದೊಡ್ಡಮರಳವಾಡಿ"], hobli: ["Harohalli", "ಹಾರೋಹಳ್ಳಿ"], taluk: ["Kanakapura", "ಕನಕಪುರ"], district: ["Ramanagara", "ರಾಮನಗರ"] },
  { village: ["Kalluru", "ಕಲ್ಲೂರು"], hobli: ["Kudur", "ಕುದೂರು"], taluk: ["Magadi", "ಮಾಗಡಿ"], district: ["Ramanagara", "ರಾಮನಗರ"] },
];
const CROPS = [["Ragi", "ರಾಗಿ"], ["Maize", "ಮೆಕ್ಕೆಜೋಳ"], ["Mulberry", "ಹಿಪ್ಪುನೇರಳೆ"], ["Coconut", "ತೆಂಗು"], ["Tur dal", "ತೊಗರಿ"]];

// Small deterministic PRNG so every run of the benchmark sees the same cases.
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const pad = (n) => String(n).padStart(2, "0");
const date = (d, m, y) => `${pad(d)}/${pad(m)}/${y}`;
const fakeAadhaar = (r) => Array.from({ length: 3 }, () => String(1000 + Math.floor(r() * 9000))).join(" ");

export const FAULTS = ["SHARES_SUM", "MISSING_HEIR", "NAME_MISMATCH", "SURVEY_MISMATCH", "EXTENT_MISMATCH", "DATE_ORDER", "MISSING_DOC", "CONSENT_REFUSED"];

// Builds one synthetic case. opts.faults: subset of FAULTS; opts.variants: true to use tolerated spelling/digit variants.
export function makeCase(seed, opts = {}) {
  const r = rng(seed * 7919 + 17);
  const faults = new Set(opts.faults || []);
  const place = pick(r, PLACES);
  const crop = pick(r, CROPS);
  const usedM = new Set(), usedF = new Set();
  const nm = (list, used) => { let x; do x = pick(r, list); while (used.has(x[0])); used.add(x[0]); return x; };
  const owner = nm(NAMES_M, usedM); const father = nm(NAMES_M, usedM);
  const deathY = 2004 + Math.floor(r() * 18), deathM = 1 + Math.floor(r() * 12), deathD = 1 + Math.floor(r() * 27);
  const mrY = 1980 + Math.floor(r() * 20);
  const appY = 2026, appDate = date(2 + Math.floor(r() * 20), 11, appY);

  // Family
  const members = [];
  let idn = 0; const nid = () => "h" + (++idn);
  const widowAlive = r() < 0.75;
  if (widowAlive) { const w = nm(NAMES_F, usedF); members.push({ id: nid(), name: w[0], kn: w[1], relation: "widow", alive: true }); }
  const nKids = 2 + Math.floor(r() * 3);
  for (let i = 0; i < nKids; i++) {
    const son = r() < 0.55; const x = son ? nm(NAMES_M, usedM) : nm(NAMES_F, usedF);
    members.push({ id: nid(), name: x[0], kn: x[1], relation: son ? "son" : "daughter", alive: true });
  }
  if (!members.some((m) => m.relation === "daughter")) { const x = nm(NAMES_F, usedF); members.push({ id: nid(), name: x[0], kn: x[1], relation: "daughter", alive: true }); }
  if (r() < 0.35) { // a son who died before the owner, leaving a widow and a child
    const s = nm(NAMES_M, usedM); const sid = nid();
    members.push({ id: sid, name: s[0], kn: s[1], relation: "son", alive: false, died: date(1 + Math.floor(r() * 27), 1 + Math.floor(r() * 12), deathY - 2 - Math.floor(r() * 5)) });
    const sw = nm(NAMES_F, usedF); members.push({ id: nid(), name: sw[0], kn: sw[1], relation: "son_widow", alive: true, parent: sid });
    const g = r() < 0.5 ? nm(NAMES_M, usedM) : nm(NAMES_F, usedF);
    members.push({ id: nid(), name: g[0], kn: g[1], relation: NAMES_M.includes(g) ? "grandson" : "granddaughter", alive: true, parent: sid });
  }
  if (r() < 0.15) { const mo = nm(NAMES_F, usedF); members.push({ id: nid(), name: mo[0], kn: mo[1], relation: "mother", alive: true }); }
  members.forEach((m) => { m.idNo = fakeAadhaar(r); });

  // Land
  const totalG = 40 + Math.floor(r() * 200); const kharab = Math.floor(r() * 6);
  const extentStr = (g) => `${Math.floor(g / 40)}-${pad(g % 40)}`;
  const surveyNo = `${10 + Math.floor(r() * 180)}/${1 + Math.floor(r() * 4)}`;
  const khata = 100 + Math.floor(r() * 800);
  const mrNo = `${1 + Math.floor(r() * 40)}/${mrY}-${String(mrY + 1).slice(2)}`;
  const variants = !!opts.variants;
  const dig = (s) => (variants && r() < 0.6 ? toKannadaDigits(s) : s);
  const spell = (n) => (variants && VARIANTS[n] ? pick(r, VARIANTS[n]) : n);

  let ownerExtentG = totalG - kharab;
  if (faults.has("EXTENT_MISMATCH")) ownerExtentG += r() < 0.5 ? 4 + Math.floor(r() * 8) : -(3 + Math.floor(r() * 6));
  const liab = r() < 0.3 ? [`PACS crop loan Rs ${(3 + Math.floor(r() * 9)) * 10000} (${2015 + Math.floor(r() * 8)})`, "ಸಹಕಾರ ಸಂಘ ಬೆಳೆ ಸಾಲ"] : ["None", "ಇಲ್ಲ"];

  const rtc = [
    "ಪಹಣಿ (RTC) · ನಮೂನೆ 16 · SYNTHETIC DEMO RECORD, NOT A REAL RECORD",
    `ಗ್ರಾಮ / Village: ${place.village[1]} / ${place.village[0]}`,
    `ಹೋಬಳಿ / Hobli: ${place.hobli[1]} / ${place.hobli[0]}`,
    `ತಾಲ್ಲೂಕು / Taluk: ${place.taluk[1]} / ${place.taluk[0]}`,
    `ಜಿಲ್ಲೆ / District: ${place.district[1]} / ${place.district[0]}`,
    `ಸರ್ವೆ ನಂಬರ್ / Survey No: ${dig(surveyNo)}`,
    `ಒಟ್ಟು ವಿಸ್ತೀರ್ಣ / Total extent (A-G): ${dig(extentStr(totalG))}`,
    `ಖರಾಬು / Kharab (A-G): ${dig(extentStr(kharab))}`,
    `ಖಾತೆದಾರರು / Khatedar: ${owner[1]} ಬಿನ್ ${father[1]} / ${owner[0]} bin ${father[0]} · ${dig(extentStr(ownerExtentG))} · Khata ${dig(khata)}`,
    `ಹಕ್ಕು ಬಂದ ವಿಧ / Mode of acquisition: MR ${mrNo} · ಪೌತಿ / inheritance`,
    `ಋಣಗಳು / Liabilities: ${liab[1]} / ${liab[0]}`,
    `ಬೆಳೆ / Crop: ${crop[1]} / ${crop[0]}`,
  ];
  // Guntas >= 40 is impossible on a real record; one flavour of extent fault writes it that way.
  if (faults.has("EXTENT_MISMATCH") && r() < 0.3) rtc[8] = rtc[8].replace(/· ([0-9೦-೯]+)-([0-9೦-೯]+) ·/, (_, a) => `· ${a}-4${Math.floor(r() * 9) + 1} ·`);

  const mrDate = faults.has("DATE_ORDER") && (faults.has("MISSING_DOC") || r() < 0.5) ? date(3, 4, deathY + 1) : date(1 + Math.floor(r() * 27), 1 + Math.floor(r() * 12), mrY + 1);
  const mutSurvey = faults.has("SURVEY_MISMATCH") ? surveyNo.replace(/\/(\d+)$/, (_, h) => "/" + (+h === 4 ? 1 : +h + 1)) : surveyNo;
  const mutation = [
    "ಮ್ಯುಟೇಶನ್ ರಿಜಿಸ್ಟರ್ ಉದ್ಧೃತ / Mutation register extract · SYNTHETIC",
    `MR No: ${mrNo}`,
    `ದಿನಾಂಕ / Date: ${mrDate}`,
    `ಸರ್ವೆ ನಂಬರ್ / Survey No: ${dig(mutSurvey)}`,
    "ವಿಧ / Type: ಪೌತಿ / Inheritance",
    `ಇಂದ / From: ${father[1]} / ${father[0]}`,
    `ಗೆ / To: ${owner[1]} / ${spell(owner[0])}`,
    "ಆದೇಶ / Order: certified (synthetic)",
  ];

  const deathStr = date(deathD, deathM, deathY);
  const deathOnCert = faults.has("DATE_ORDER") && !mrDate.endsWith(String(deathY + 1)) ? date(5, 12, appY) : deathStr;
  const certName = faults.has("NAME_MISMATCH") ? (WRONG[owner[0]] || owner[0] + "appa") : spell(owner[0]);
  const deathCert = faults.has("MISSING_DOC") ? null : [
    "ಮರಣ ಪ್ರಮಾಣ ಪತ್ರ / Death certificate · SYNTHETIC",
    `ಹೆಸರು / Name: ${certName}`,
    `ತಂದೆ / Father: ${spell(father[0])}`,
    `ಮರಣ ದಿನಾಂಕ / Date of death: ${deathOnCert}`,
    `ಸ್ಥಳ / Place: ${place.village[0]}`,
    `ನೋಂದಣಿ ಸಂಖ್ಯೆ / Reg. No: D-${deathY}-${String(Math.floor(r() * 9000) + 1000)}`,
  ];

  const relKn = { widow: "ಹೆಂಡತಿ / Wife", son: "ಮಗ / Son", daughter: "ಮಗಳು / Daughter", mother: "ತಾಯಿ / Mother", son_widow: "ಸೊಸೆ / Son's widow", grandson: "ಮೊಮ್ಮಗ / Grandson", granddaughter: "ಮೊಮ್ಮಗಳು / Granddaughter" };
  const genealogy = [
    "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣ ಪತ್ರ / Family tree certificate · SYNTHETIC",
    `ಮೃತರು / Deceased: ${owner[0]} (d. ${deathStr})`,
    ...members.map((m) => {
      const parent = m.parent ? members.find((p) => p.id === m.parent) : null;
      return `${relKn[m.relation]}: ${m.kn} / ${m.name}${parent ? ` (of ${parent.name})` : ""} · ${m.alive ? "alive" : "died " + m.died}`;
    }),
  ];

  // What the family says in the voice interview. A missing-heir fault drops a daughter (the most common real omission).
  let told = members.map((m) => ({ ...m }));
  let omitted = null;
  if (faults.has("MISSING_HEIR")) { omitted = told.find((m) => m.relation === "daughter"); told = told.filter((m) => m !== omitted); }
  const interview = [
    { q_en: "Whose name is on the record?", q_kn: "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?", a_en: owner[0], a_kn: owner[1] },
    { q_en: "When did he pass away?", q_kn: "ಅವರು ಯಾವಾಗ ತೀರಿಕೊಂಡರು?", a_en: deathStr, a_kn: toKannadaDigits(deathStr) },
    ...told.map((m) => { const par = m.parent ? members.find((p) => p.id === m.parent) : null; return { q_en: "Who else is in the family?", q_kn: "ಕುಟುಂಬದಲ್ಲಿ ಇನ್ನೂ ಯಾರಿದ್ದಾರೆ?", a_en: `${m.name}, ${m.relation.replace("_", "'s ")}${par ? " of " + par.name : ""}${m.alive ? ", alive" : ", died " + m.died}. ID ${m.idNo}`, a_kn: `${m.kn}, ${relKn[m.relation].split(" / ")[0]}${par ? " (" + par.kn + ")" : ""}${m.alive ? "" : ", ತೀರಿಕೊಂಡಿದ್ದಾರೆ " + toKannadaDigits(m.died)}` }; }),
  ];
  const family = { owner: { name: owner[0], died: isoOf(deathStr) }, members: told.map(({ kn, idNo, ...m }) => ({ ...m, died: m.died ? isoOf(m.died) : undefined })) };

  // The document writer's draft of who gets what. Wrong in two common ways: shares that don't add up, or daughters left out.
  let claimed = null;
  if (faults.has("SHARES_SUM")) {
    const living = told.filter((m) => m.alive && ["widow", "son", "daughter", "mother"].includes(m.relation));
    claimed = living.map((m) => ({ name: m.name, share: living.length >= 3 ? `1/${living.length - 1}` : "2/3" }));
  }

  const consent = {};
  members.forEach((m) => { if (m.alive) consent[m.name] = "agree"; });
  if (faults.has("CONSENT_REFUSED")) { const who = members.filter((m) => m.alive && m.relation !== "widow").pop(); if (who) consent[who.name] = "disagree"; }

  const guidancePerAcre = { Doddaballapura: 2400000, Devanahalli: 4200000, Nelamangala: 3000000, Kanakapura: 1800000, Magadi: 1500000 }[place.taluk[0]];
  const comparables = Array.from({ length: 2 + Math.floor(r() * 4) }, () => Math.round(guidancePerAcre * (1.1 + r() * 0.9) / 10000) * 10000);

  const codes = [...faults].filter((f) => f !== "CONSENT_REFUSED");
  const verdict = codes.length ? "refused" : faults.has("CONSENT_REFUSED") ? "stopped" : "ready";
  return {
    id: `SYN-${String(seed).padStart(4, "0")}`, synthetic: true,
    title: `${place.village[0]}, Sy. No. ${surveyNo} (synthetic)`,
    language: "kn",
    docs: { rtc, mutation, deathCert, genealogy },
    interview, family, claimed, consent,
    application: { date: appDate, type: "Mutation by inheritance (pauti khata)" },
    market: { guidancePerAcre, comparables, note: "Illustrative numbers for the demo, not official guidance values" },
    truth: {
      verdict, codes: codes.sort(), omitted: omitted?.name || null,
      fields: { survey: surveyNo, totalExtent: extentStr(totalG), owner: owner[0], village: place.village[0], taluk: place.taluk[0], deathDate: deathStr },
      heirs: members.map((m) => m.name),
    },
  };
}
function isoOf(ddmmyyyy) { const [d, m, y] = ddmmyyyy.split("/"); return `${y}-${m}-${d}`; }

// The benchmark set: a fixed mix of clean cases (half with tolerated spelling and digit variants), single faults,
// paired faults and refused consents.
export function benchmarkSet(n = 240, seed = 2026) {
  const r = rng(seed); const out = [];
  for (let i = 0; i < n; i++) {
    const k = r(); let faults = [];
    if (k < 0.40) faults = [];
    else if (k < 0.85) faults = [pick(r, FAULTS)];
    else { const a = pick(r, FAULTS.slice(0, 7)); let b; do b = pick(r, FAULTS.slice(0, 7)); while (b === a || (a === "MISSING_DOC" && b === "NAME_MISMATCH") || (b === "MISSING_DOC" && a === "NAME_MISMATCH")); faults = [a, b]; }
    out.push(makeCase(seed + i, { faults, variants: r() < 0.5 }));
  }
  return out;
}

// The showcase cases the app opens with.
export const SHOWCASE = [
  { key: "clean", label: "A clean case, ready for a lender", seed: 11, faults: [], variants: true },
  { key: "shares", label: "Shares that add up to more than the land", seed: 23, faults: ["SHARES_SUM"] },
  { key: "heir", label: "A daughter left out", seed: 31, faults: ["MISSING_HEIR"] },
  { key: "name", label: "The certificate names someone else", seed: 47, faults: ["NAME_MISMATCH"] },
  { key: "survey", label: "Two survey numbers", seed: 59, faults: ["SURVEY_MISMATCH"] },
  { key: "consent", label: "A co-heir says no", seed: 71, faults: ["CONSENT_REFUSED"] },
];
export const showcase = (key) => { const s = SHOWCASE.find((x) => x.key === key) || SHOWCASE[0]; const c = makeCase(s.seed, s); c.label = s.label; c.key = s.key; return c; };
