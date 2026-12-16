// Field suggestions from OCR lines (the local reader; the Lyzr vamsha-reader agent proposes the same shape).
// A suggestion is only a suggestion: it needs a person to approve it before it exists (rule R2).
// A field is SUGGESTED only when (a) its line is on a page that passed the gate, (b) every word of the value is at
// least WORD_MIN confident, and (c) the value passes the format check for that field. Otherwise it is
// NEEDS_HUMAN: boxed on the image with the reason, and no value is filled in (rule R1).
import { WORD_MIN, SIGNATURE_LINE } from "./ocr.mjs";
import { toAsciiDigits } from "./text.mjs";

const NAME = /^[A-Za-z][A-Za-z.]+( [A-Za-z][A-Za-z.]*)*( bin [A-Za-z][A-Za-z.]+( [A-Za-z][A-Za-z.]+)*)?$/;
const V = {
  name: (v) => NAME.test(v) && !/\b[A-Za-z]\b/.test(v.replace(/\b[A-Z]\./g, "")) || "not a clean name in Latin letters",
  place: (v) => /^[A-Za-z][A-Za-z ]{2,}$/.test(v) || "not a place name in Latin letters",
  survey: (v) => /^\d{1,4}(\/\d{1,3})?[A-Z]?(\/\d{1,3})?$/.test(v) || "not a survey number like 112/3",
  extent: (v) => /^\d{1,3}-[0-3]\d$/.test(v) || "not an extent like 4-00 (acres-guntas, guntas below 40)",
  digits: (v) => /^\d{1,6}$/.test(v) || "not a number",
  date: (v) => /^\d{2}\/\d{2}\/\d{4}$/.test(v) || "not a date like 14/03/2025",
  datetime: (v) => /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(v) || "not a date and time",
  text: (v) => v.length >= 2 || "empty",
  reg: (v) => /^[A-Z]-\d{4}-\d{3,6}$/.test(v) || "not a registration number",
  bequest: (v) => /^\d{1,3}-[0-3]\d to [A-Za-z][A-Za-z .]+( \([a-z ]+\))?$/.test(v) || "not 'extent to name (relation)'",
};

// [key, label regex, check, which part of a bilingual value to keep]
const RTC = [
  ["village", /Village/, "place", "en"], ["taluk", /Taluk/, "place", "en"], ["survey", /Survey No/, "survey"],
  ["extent", /Total extent/, "extent"], ["owner", /^.*Khatedar:/, "name", "en"], ["ownerExtent", /Khatedar extent/, "extent"],
  ["khata", /Khata No/, "digits"], ["mode", /Mode/, "text"], ["liabilities", /Liabilities/, "text"], ["pending", /Pending mutation/, "text"],
];
export const SPECS = {
  rtc: RTC,
  official_rtc: [...RTC, ["generated", /Generated on/, "datetime"]],
  death: [["name", /Name/, "name", "en"], ["father", /Father/, "name", "en"], ["died", /Date of death/, "date"], ["reg", /Reg/, "reg"]],
  family_tree: [["deceased", /Deceased/, "name", "en"], ["member", /^(Wife|Husband|Son|Daughter|Mother|Father)\b/, "name", "en", true]],
  will: [["testator", /Testator/, "name"], ["date", /Date of will/, "date"], ["survey", /Survey No/, "survey"],
    ["bequest", /^Bequest \d+/, "bequest", null, true], ["witness", /^Witness \d+/, "name", null, true], ["registration", /^Registration/, "text"]],
  ref_signature: [["document", /^Document/, "text"], ["name", /^Name/, "name"]],
  // Old records and unknown papers have no machine-readable layout: everything on them is read by a person.
  old_record: [],
  other: [],
};
// Fields a paper must have before it is any use; a missing one is a flag.
export const REQUIRED = {
  rtc: ["survey", "owner", "ownerExtent"], official_rtc: ["survey", "owner", "ownerExtent", "generated"],
  death: ["name", "died"], family_tree: ["deceased"], will: ["testator", "date", "survey"], ref_signature: ["name"],
};

const clean = (s) => toAsciiDigits(s).replace(/[‌‍]/g, "").replace(/\s+/g, " ").trim();
function splitLine(line) {
  const k = line.text.indexOf(":"); if (k < 0) return null;
  // Which words belong to the value: everything after the word that holds the colon.
  const wi = line.words.findIndex((w) => w.text.includes(":"));
  return { label: line.text.slice(0, k), value: line.text.slice(k + 1).trim(), valueWords: wi >= 0 ? line.words.slice(wi + 1) : line.words };
}

// ocr: normalise() output; gate: pageGate() output. Returns [{key, value, raw, line, bbox, conf, status, reason}]
export function suggestFields(kind, ocr, gate) {
  const spec = SPECS[kind] || [];
  const out = []; const seen = {};
  for (const line of ocr.lines) {
    if (SIGNATURE_LINE.test(line.text)) continue;
    const sp = splitLine(line); if (!sp) continue;
    for (const [key, re, check, part, multi] of spec) {
      if (!re.test(sp.label + ":")) continue;
      if (!multi && seen[key]) continue;
      seen[key] = (seen[key] || 0) + 1;
      const k = multi ? `${key}${seen[key]}` : key;
      let raw = sp.value; let words = sp.valueWords;
      if (part === "en" && raw.includes(" / ")) { raw = raw.split(" / ").pop(); const n = raw.split(" ").length; words = words.slice(-n); }
      const value = clean(raw);
      const conf = words.length ? Math.min(...words.map((w) => w.conf)) : 0;
      const ok = V[check](value);
      let status = "suggested", reason = null;
      if (!gate.readable) { status = "needs_human"; reason = "Page did not pass the reading gate"; }
      else if (conf < WORD_MIN) { status = "needs_human"; reason = `Lowest word confidence ${conf}% is below ${WORD_MIN}%`; }
      else if (ok !== true) { status = "needs_human"; reason = `Read as “${value}”, which is ${ok}`; }
      const bbox = words.length ? { x0: Math.min(...words.map((w) => w.bbox.x0)), y0: Math.min(...words.map((w) => w.bbox.y0)), x1: Math.max(...words.map((w) => w.bbox.x1)), y1: Math.max(...words.map((w) => w.bbox.y1)) } : line.bbox;
      // R1: a value that did not pass is NOT kept as the field's value. Only the box and the reason are.
      out.push({ key: k, label: sp.label.split(" / ").pop().trim(), value: status === "suggested" ? value : null, seen: value, line: line.i, bbox, conf, status, reason, check });
      break;
    }
  }
  return out;
}

export const checks = V;
