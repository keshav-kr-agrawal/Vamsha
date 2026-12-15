// The local fallback reader: turns the lines of a record into fields, each citing the line it came from.
// Every field carries { value, doc, line, span, raw, normalised, confidence, state, alternatives }.
// state is one of: CONFIRMED | ATTESTED | AMBIGUOUS | UNREADABLE.
// Only CONFIRMED and ATTESTED may feed a share, extent, date or name comparison.
import { toAsciiDigits } from "./text.mjs";
import { normaliseScript } from "./script.mjs";
import { scanGlossary } from "./glossary.mjs";

const english = (v) => { const parts = v.split(" / "); return parts[parts.length - 1].trim(); };

function makeField(key, rawSpan, valueFn, doc, line, attestations = {}) {
  const raw = String(rawSpan ?? "").trim();
  const norm = normaliseScript(raw);
  const normalised = [];
  for (const s of norm.spans) normalised.push(`${s.from}→${s.to}`);
  if (norm.digitConverted) normalised.push("digits:kn→ascii");

  const attested = attestations[key];
  if (attested && attested.attested_by && attested.value != null) {
    return {
      value: attested.value,
      doc,
      line,
      span: raw,
      raw,
      normalised,
      confidence: 1,
      state: "ATTESTED",
      alternatives: attested.alternatives || [],
      attestedBy: attested.attested_by,
    };
  }

  if (/\[(UNREADABLE|TORN|FADED)\]/i.test(raw)) {
    return {
      value: null,
      doc,
      line,
      span: raw,
      raw,
      normalised,
      confidence: 0,
      state: "UNREADABLE",
      alternatives: [],
    };
  }

  const ambMatch = raw.match(/\[AMBIGUOUS:\s*([^\]]+)\]/i);
  if (ambMatch) {
    const alts = ambMatch[1].split("|").map((s) => s.trim()).filter(Boolean);
    return {
      value: null, // An ambiguous reading can never become a number, share, extent, date or name.
      doc,
      line,
      span: raw,
      raw,
      normalised,
      confidence: 0.4,
      state: "AMBIGUOUS",
      alternatives: alts,
    };
  }

  const val = valueFn ? valueFn(norm.normalised) : english(norm.normalised);
  const glossaryHits = scanGlossary(raw);
  const ambiguousTerm = glossaryHits.find((h) => h.needs_human && /\[NEEDS_HUMAN\]/i.test(raw));
  if (ambiguousTerm) {
    return {
      value: null,
      doc,
      line,
      span: raw,
      raw,
      normalised,
      confidence: 0.5,
      state: "AMBIGUOUS",
      alternatives: ambiguousTerm.alternatives,
    };
  }

  return {
    value: val,
    doc,
    line,
    span: raw,
    raw,
    normalised,
    confidence: 0.95,
    state: "CONFIRMED",
    alternatives: [],
  };
}

function scan(doc, lines, rules, attestations) {
  const out = {};
  (lines || []).forEach((text, i) => {
    const idx = text.indexOf(":"); if (idx < 0) return;
    const label = text.slice(0, idx); const value = text.slice(idx + 1).trim();
    for (const [key, re, fn] of rules) {
      if (re.test(label) && !(key in out)) {
        out[key] = makeField(key, value, fn, doc, i + 1, attestations);
      }
    }
  });
  return out;
}

export function readRecords(docs, opts = {}) {
  const att = opts.attestations || {};
  const f = {};
  Object.assign(f, scan("rtc", docs.rtc, [
    ["village", /Village/], ["hobli", /Hobli/], ["taluk", /Taluk/], ["district", /District/],
    ["survey", /Survey No/, (v) => toAsciiDigits(v).trim()],
    ["totalExtent", /Total extent/, (v) => toAsciiDigits(v).trim()],
    ["kharab", /Kharab/, (v) => toAsciiDigits(v).trim()],
    ["mode", /Mode of acquisition/, (v) => v.trim()],
    ["liabilities", /Liabilities/], ["crop", /Crop/],
  ], att));
  f.owners = [];
  let ownerIdx = 0;
  (docs.rtc || []).forEach((text, i) => {
    if (!/Khatedar/.test(text)) return;
    const v = text.slice(text.indexOf(":") + 1);
    const [names, extent, khata] = v.split("·").map((x) => x.trim());
    const idx = ownerIdx++;
    f.owners.push({
      name: makeField(`owners[${idx}].name`, names, (s) => english(s).replace(/\s+bin\s+.*/i, "").trim(), "rtc", i + 1, att),
      father: makeField(`owners[${idx}].father`, names, (s) => (english(s).match(/bin\s+(.*)$/i) || [, ""])[1].trim(), "rtc", i + 1, att),
      extent: makeField(`owners[${idx}].extent`, extent || "", (s) => toAsciiDigits(s), "rtc", i + 1, att),
      khata: makeField(`owners[${idx}].khata`, khata || "", (s) => toAsciiDigits(s.replace(/Khata/i, "")).trim(), "rtc", i + 1, att),
    });
  });
  Object.assign(f, scan("mutation", docs.mutation, [
    ["mutMr", /MR No/, (v) => v.trim()], ["mutDate", /Date/, (v) => toAsciiDigits(v).trim()],
    ["mutSurvey", /Survey No/, (v) => toAsciiDigits(v).trim()], ["mutFrom", /From/], ["mutTo", /To\b/],
  ], att));
  if (docs.deathCert) Object.assign(f, scan("deathCert", docs.deathCert, [
    ["deathName", /Name/], ["deathFather", /Father/], ["deathDate", /Date of death/, (v) => toAsciiDigits(v).trim()], ["deathReg", /Reg/],
  ], att));
  if (docs.genealogy) {
    f.genealogy = [];
    const REL = { Wife: "widow", Son: "son", Daughter: "daughter", Mother: "mother", "Son's widow": "son_widow", Grandson: "grandson", Granddaughter: "granddaughter" };
    docs.genealogy.forEach((text, i) => {
      const m = text.match(/\/ ([A-Za-z' ]+):\s*(.*)$/); if (!m) return;
      if (/Deceased/.test(m[1])) { f.genDeceased = makeField("genDeceased", m[2], (s) => s.replace(/\s*\(d\..*$/, "").trim(), "genealogy", i + 1, att); return; }
      const rel = REL[m[1].trim()]; if (!rel) return;
      const [who, status] = m[2].split("·").map((x) => x.trim());
      const name = english(who).replace(/\s*\(of .*\)$/, "").trim();
      const of = (who.match(/\(of ([^)]+)\)/) || [])[1] || null;
      f.genealogy.push({
        name, relation: rel, alive: /alive/.test(status),
        died: (status.match(/died (.*)/) || [])[1] || null, of,
        doc: "genealogy", line: i + 1, span: text, raw: text, normalised: [], confidence: 0.95, state: "CONFIRMED", alternatives: [],
      });
    });
  }
  return f;
}

// The local fallback interviewer: turns the family's spoken answers into a family structure.
export function readInterview(interview) {
  const REL = { widow: "widow", son: "son", daughter: "daughter", mother: "mother", "son's widow": "son_widow", grandson: "grandson", granddaughter: "granddaughter" };
  const owner = { name: interview[0]?.a_en?.trim(), died: null };
  const d = (interview[1]?.a_en || "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (d) owner.died = `${d[3]}-${d[2]}-${d[1]}`;
  const members = []; let n = 0;
  for (const turn of interview.slice(2)) {
    const m = turn.a_en.match(/^([^,]+),\s*([a-z' ]+?)(?:\s+of\s+([^,]+))?,\s*(alive|died (\d{2})\/(\d{2})\/(\d{4}))/i);
    if (!m) continue;
    members.push({ id: "h" + (++n), name: m[1].trim(), relation: REL[m[2].trim().toLowerCase()] || m[2].trim(), alive: /alive/i.test(m[4]),
      died: m[5] ? `${m[7]}-${m[6]}-${m[5]}` : undefined, parentName: m[3]?.trim() || null });
  }
  for (const x of members) if (x.parentName) { const p = members.find((y) => y.name === x.parentName); if (p) x.parent = p.id; }
  return { owner, members };
}
