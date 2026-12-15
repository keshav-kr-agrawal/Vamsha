// SYNTHETIC papers for the demo, tests and benchmark. Every person, survey number and document here is invented.
// Layouts follow the public shape of a Karnataka RTC (Pahani), death certificate, family tree certificate and a will,
// but none of them is a real record, and every page says SYNTHETIC on its first line.
// scripts/make-papers.mjs renders these lines to PNG images; the app and the benchmark only ever see the images.

export const KINDS = {
  rtc: "RTC (Pahani), family's copy",
  official_rtc: "RTC (Pahani), official copy fetched by the operator",
  death: "Death certificate",
  family_tree: "Family tree (vamshavruksha) certificate",
  will: "Will",
  ref_signature: "Earlier registered document (signature page)",
  old_record: "Old record",
};

const rtcLines = (d, official) => [
  `ಪಹಣಿ (RTC) · ನಮೂನೆ 16 · SYNTHETIC${official ? " · OFFICIAL COPY (SIMULATED)" : ""}`,
  `ಗ್ರಾಮ / Village: ${d.village[1]} / ${d.village[0]}`,
  `ತಾಲ್ಲೂಕು / Taluk: ${d.taluk[1]} / ${d.taluk[0]}`,
  `ಸರ್ವೆ ನಂಬರ್ / Survey No: ${d.survey}`,
  `ಒಟ್ಟು ವಿಸ್ತೀರ್ಣ / Total extent: ${d.extent}`,
  `ಖಾತೆದಾರರು / Khatedar: ${d.owner[1]} / ${d.owner[0]}`,
  `Khatedar extent: ${d.ownerExtent}`,
  `Khata No: ${d.khata}`,
  `ಹಕ್ಕು ಬಂದ ವಿಧ / Mode: ${d.mode}`,
  `ಋಣಗಳು / Liabilities: ${d.liabilities}`,
  ...(d.pending ? [`Pending mutation: ${d.pending}`] : []),
  ...(official ? [`Generated on: ${d.generated}`] : []),
];

export function paperLines(p) {
  const d = p.data;
  switch (p.kind) {
    case "rtc": return rtcLines(d, false);
    case "official_rtc": return rtcLines(d, true);
    case "death": return [
      "ಮರಣ ಪ್ರಮಾಣ ಪತ್ರ / Death certificate · SYNTHETIC",
      `ಹೆಸರು / Name: ${d.name[1]} / ${d.name[0]}`,
      `ತಂದೆ / Father: ${d.father[1]} / ${d.father[0]}`,
      `Date of death: ${d.died}`,
      `Reg. No: ${d.reg}`,
    ];
    case "family_tree": return [
      "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣ ಪತ್ರ / Family tree certificate · SYNTHETIC",
      `ಮೃತರು / Deceased: ${d.deceased[1]} / ${d.deceased[0]}`,
      ...d.members.map((m) => `${m.rel}: ${m.name[1]} / ${m.name[0]}`),
    ];
    case "will": return [
      "ಉಯಿಲು / Will · SYNTHETIC",
      `Testator: ${d.testator}`,
      `Date of will: ${d.date}`,
      `Survey No: ${d.survey}`,
      ...d.bequests.map((b, i) => `Bequest ${i + 1}: ${b.extent} to ${b.to}`),
      ...d.witnesses.map((w, i) => `Witness ${i + 1}: ${w}`),
      `Registration: ${d.registration}`,
      "Signature of testator:",
    ];
    case "ref_signature": return [
      "Earlier registered document · signature page · SYNTHETIC",
      `Document: ${d.doc}`,
      `Name: ${d.name}`,
      "Signature:",
    ];
    case "old_record": return d.lines;
    default: return [];
  }
}

const RAMAIAH = ["Ramaiah bin Siddappa", "ರಾಮಯ್ಯ ಬಿನ್ ಸಿದ್ದಪ್ಪ"];
const base = {
  village: ["Hosahalli", "ಹೊಸಹಳ್ಳಿ"], taluk: ["Doddaballapura", "ದೊಡ್ಡಬಳ್ಳಾಪುರ"], survey: "112/3", extent: "4-00",
  owner: RAMAIAH, ownerExtent: "4-00", khata: "431", mode: "MR 7/1994-95 inheritance", liabilities: "None",
};
const death = { name: ["Ramaiah", "ರಾಮಯ್ಯ"], father: ["Siddappa", "ಸಿದ್ದಪ್ಪ"], died: "14/03/2025", reg: "D-2025-4417" };
const tree = { deceased: ["Ramaiah", "ರಾಮಯ್ಯ"], members: [
  { rel: "Wife", name: ["Gowramma", "ಗೌರಮ್ಮ"] }, { rel: "Son", name: ["Ravi", "ರವಿ"] }, { rel: "Daughter", name: ["Kavya", "ಕಾವ್ಯ"] }] };
const will = { testator: "Ramaiah bin Siddappa", date: "02/08/2021", survey: "112/3",
  bequests: [{ extent: "3-00", to: "Ravi bin Ramaiah (son)" }, { extent: "1-00", to: "Kempaiah bin Thimmaiah (neighbour)" }],
  witnesses: ["Nagaraju bin Chikkanna", "Suresh bin Mallesh"], registration: "Registered, Doc 2291/2021-22, SRO Doddaballapura" };
const ref = { doc: "Sale deed 1188/1994-95, SRO Doddaballapura", name: "Ramaiah bin Siddappa" };
const OLD = ["ಹಳೆಯ ದಾಖಲೆ · SYNTHETIC · simulated old, degraded page",
  "ಗ್ರಾಮ ಹೊಸಹಳ್ಳಿ ಸರ್ವೆ ೧೧೨/೩ ಖಾತೆ ೪೩೧",
  "ಸಿದ್ದಪ್ಪನ ಮಗ ರಾಮಯ್ಯನಿಗೆ ೪ ಎಕರೆ ಪೌತಿ ಖಾತೆ ಮಾಡಲಾಗಿದೆ",
  "ಶಾನುಭೋಗರ ಸಹಿ ೧೯೭೮ ನೇ ಇಸವಿ ಮಾಘ ಮಾಸ",
  "ಪಾೞು ಭೂಮಿ ಱ ಕೆರೆಯ ಬಳಿ ಎರಡು ಎಕರೆ"];

// Each demo case is what a family brings to the desk, plus the official copy the operator fetches.
// `later` holds an official copy the operator fetches at re-check time (case: sold after the check).
// `sig` names the signature drawn on a page: the same seed means the same hand.
export const CASES = [
  { key: "clean", label: "A will to a son and a neighbour (all papers consistent)", papers: [
    { id: "rtc", kind: "rtc", data: base },
    { id: "official", kind: "official_rtc", data: { ...base, generated: "15/12/2026 10:42" } },
    { id: "death", kind: "death", data: death },
    { id: "tree", kind: "family_tree", data: tree },
    { id: "will", kind: "will", data: will, sig: "ramaiah" },
    { id: "refsig", kind: "ref_signature", data: ref, sig: "ramaiah" },
  ] },
  { key: "fake", label: "A family copy made with an image generator (owner and extent changed)", papers: [
    { id: "rtc", kind: "rtc", data: { ...base, owner: ["Ravi bin Ramaiah", "ರವಿ ಬಿನ್ ರಾಮಯ್ಯ"], ownerExtent: "5-00", extent: "5-00" } },
    { id: "official", kind: "official_rtc", data: { ...base, generated: "15/12/2026 10:42" } },
    { id: "death", kind: "death", data: death },
    { id: "tree", kind: "family_tree", data: tree },
  ] },
  { key: "old", label: "An old, degraded record in older Kannada", papers: [
    { id: "old", kind: "old_record", data: { lines: OLD }, degrade: "old" },
    { id: "official", kind: "official_rtc", data: { ...base, generated: "15/12/2026 10:42" } },
  ] },
  { key: "sold", label: "Land sold after the first check (re-check catches it)", papers: [
    { id: "rtc", kind: "rtc", data: base },
    { id: "official", kind: "official_rtc", data: { ...base, generated: "15/12/2026 10:42" } },
    { id: "death", kind: "death", data: death },
    { id: "tree", kind: "family_tree", data: tree },
  ], later: { id: "official2", kind: "official_rtc", data: { ...base, owner: ["Basavaraju bin Kempaiah", "ಬಸವರಾಜು ಬಿನ್ ಕೆಂಪಯ್ಯ"], mode: "MR 14/2026-27 sale", generated: "18/12/2026 09:15" } } },
  { key: "will", label: "A will with one witness and a different signature", papers: [
    { id: "rtc", kind: "rtc", data: base },
    { id: "official", kind: "official_rtc", data: { ...base, generated: "15/12/2026 10:42" } },
    { id: "death", kind: "death", data: death },
    { id: "tree", kind: "family_tree", data: tree },
    { id: "will", kind: "will", data: { ...will, witnesses: ["Nagaraju bin Chikkanna"], registration: "Not registered",
      bequests: [{ extent: "4-00", to: "Lokesh bin Hanumanthappa (friend)" }] }, sig: "forged" },
    { id: "refsig", kind: "ref_signature", data: ref, sig: "ramaiah" },
  ] },
];
