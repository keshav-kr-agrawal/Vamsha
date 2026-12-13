// The local fallback reader: turns the lines of a record into fields, each citing the line it came from.
// With a Lyzr key the vamsha-reader agent does this job (see agents.mjs); both outputs go through the same
// citation check in the verifier, so a value that is not on its cited line never gets through.
import { toAsciiDigits } from "./text.mjs";

const english = (v) => { const parts = v.split(" / "); return parts[parts.length - 1].trim(); };
function scan(doc, lines, rules) {
  const out = {};
  (lines || []).forEach((text, i) => {
    const idx = text.indexOf(":"); if (idx < 0) return;
    const label = text.slice(0, idx); const value = text.slice(idx + 1).trim();
    for (const [key, re, fn] of rules) if (re.test(label) && !(key in out)) out[key] = { value: fn ? fn(value) : english(value), doc, line: i + 1 };
  });
  return out;
}

export function readRecords(docs) {
  const f = {};
  Object.assign(f, scan("rtc", docs.rtc, [
    ["village", /Village/], ["hobli", /Hobli/], ["taluk", /Taluk/], ["district", /District/],
    ["survey", /Survey No/, (v) => toAsciiDigits(v).trim()],
    ["totalExtent", /Total extent/, (v) => toAsciiDigits(v).trim()],
    ["kharab", /Kharab/, (v) => toAsciiDigits(v).trim()],
    ["mode", /Mode of acquisition/, (v) => v.trim()],
    ["liabilities", /Liabilities/], ["crop", /Crop/],
  ]));
  f.owners = [];
  (docs.rtc || []).forEach((text, i) => {
    if (!/Khatedar/.test(text)) return;
    const v = text.slice(text.indexOf(":") + 1);
    const [names, extent, khata] = v.split("·").map((x) => x.trim());
    f.owners.push({
      name: { value: english(names).replace(/\s+bin\s+.*/i, "").trim(), doc: "rtc", line: i + 1 },
      father: { value: (english(names).match(/bin\s+(.*)$/i) || [, ""])[1].trim(), doc: "rtc", line: i + 1 },
      extent: { value: toAsciiDigits(extent || ""), doc: "rtc", line: i + 1 },
      khata: { value: toAsciiDigits((khata || "").replace(/Khata/i, "")).trim(), doc: "rtc", line: i + 1 },
    });
  });
  Object.assign(f, scan("mutation", docs.mutation, [
    ["mutMr", /MR No/, (v) => v.trim()], ["mutDate", /Date/, (v) => toAsciiDigits(v).trim()],
    ["mutSurvey", /Survey No/, (v) => toAsciiDigits(v).trim()], ["mutFrom", /From/], ["mutTo", /To\b/],
  ]));
  if (docs.deathCert) Object.assign(f, scan("deathCert", docs.deathCert, [
    ["deathName", /Name/], ["deathFather", /Father/], ["deathDate", /Date of death/, (v) => toAsciiDigits(v).trim()], ["deathReg", /Reg/],
  ]));
  if (docs.genealogy) {
    f.genealogy = [];
    const REL = { Wife: "widow", Son: "son", Daughter: "daughter", Mother: "mother", "Son's widow": "son_widow", Grandson: "grandson", Granddaughter: "granddaughter" };
    docs.genealogy.forEach((text, i) => {
      const m = text.match(/\/ ([A-Za-z' ]+):\s*(.*)$/); if (!m) return;
      if (/Deceased/.test(m[1])) { f.genDeceased = { value: m[2].replace(/\s*\(d\..*$/, "").trim(), doc: "genealogy", line: i + 1 }; return; }
      const rel = REL[m[1].trim()]; if (!rel) return;
      const [who, status] = m[2].split("·").map((x) => x.trim());
      const name = english(who).replace(/\s*\(of .*\)$/, "").trim();
      const of = (who.match(/\(of ([^)]+)\)/) || [])[1] || null;
      f.genealogy.push({ name, relation: rel, alive: /alive/.test(status), died: (status.match(/died (.*)/) || [])[1] || null, of, doc: "genealogy", line: i + 1 });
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
