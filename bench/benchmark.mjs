// The benchmark: real Tesseract OCR on rendered SYNTHETIC papers, through the same gate, fields and flags as the desk.
// It answers three questions honestly:
//  1. Silent misreads: of the values Vamsha SUGGESTED (before any person looked), how many were wrong?
//  2. Fakes: when a family's RTC differs from the official copy, is the difference flagged? (people type what
//     the machine could not read, exactly as printed, as they would at the desk)
//  3. Degraded and old pages: are they gated for human reading, and does anything get suggested from them?
// Run: npm run bench   (needs Playwright to render the pages; writes docs/benchmark.md and bench/results.json)
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { renderPapers } from "../scripts/make-papers.mjs";
import { ocrFile, closeOcr } from "../core/node-ocr.mjs";
import { addPaperEvent, reduce, flags } from "../core/case.mjs";
import { KINDS } from "../core/papers.mjs";
import { printed } from "../core/selftest.mjs";
import { rng } from "../core/rng.mjs";
import { WORD_MIN, PAGE_MEAN_MIN, LINE_MIN } from "../core/ocr.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "bench/papers");
const N = { clean: 20, fake: 30, blur: 20, old: 20 };
const M = [["Ramaiah", "ರಾಮಯ್ಯ"], ["Ningappa", "ನಿಂಗಪ್ಪ"], ["Siddappa", "ಸಿದ್ದಪ್ಪ"], ["Basavaraju", "ಬಸವರಾಜು"], ["Manjunatha", "ಮಂಜುನಾಥ"], ["Chikkanna", "ಚಿಕ್ಕಣ್ಣ"], ["Nagaraju", "ನಾಗರಾಜು"], ["Shivanna", "ಶಿವಣ್ಣ"], ["Ravi", "ರವಿ"], ["Suresh", "ಸುರೇಶ್"], ["Girish", "ಗಿರೀಶ್"], ["Kempaiah", "ಕೆಂಪಯ್ಯ"], ["Thimmaiah", "ತಿಮ್ಮಯ್ಯ"], ["Lokesh", "ಲೋಕೇಶ್"]];
const PL = [[["Hosahalli", "ಹೊಸಹಳ್ಳಿ"], ["Doddaballapura", "ದೊಡ್ಡಬಳ್ಳಾಪುರ"]], [["Kodihalli", "ಕೋಡಿಹಳ್ಳಿ"], ["Devanahalli", "ದೇವನಹಳ್ಳಿ"]], [["Bettahalli", "ಬೆಟ್ಟಹಳ್ಳಿ"], ["Nelamangala", "ನೆಲಮಂಗಲ"]], [["Kalluru", "ಕಲ್ಲೂರು"], ["Magadi", "ಮಾಗಡಿ"]]];
const FAKE = ["owner", "survey", "ownerExtent", "khata"];

function rtcData(r) {
  const pick = (a) => a[Math.floor(r() * a.length)]; const a = pick(M); let b; do b = pick(M); while (b === a);
  const g = 20 + Math.floor(r() * 180); const ext = `${Math.floor(g / 40)}-${String(g % 40).padStart(2, "0")}`; const pl = pick(PL);
  return { village: pl[0], taluk: pl[1], survey: `${10 + Math.floor(r() * 180)}/${1 + Math.floor(r() * 4)}`, extent: ext,
    owner: [`${a[0]} bin ${b[0]}`, `${a[1]} ಬಿನ್ ${b[1]}`], ownerExtent: ext, khata: String(100 + Math.floor(r() * 800)), mode: `MR ${1 + Math.floor(r() * 30)}/1994-95 inheritance`, liabilities: "None" };
}
function forge(d, what, r) {
  const x = { ...d };
  if (what === "owner") { const o = M.find((m) => !d.owner[0].startsWith(m[0])); x.owner = [`${o[0]} bin ${d.owner[0].split(" ")[0]}`, `${o[1]} ಬಿನ್ ${d.owner[1].split(" ")[0]}`]; }
  if (what === "survey") x.survey = d.survey.replace(/\/(\d)$/, (_, h) => "/" + ((+h % 4) + 1));
  if (what === "ownerExtent") { const [ac, gu] = d.ownerExtent.split("-").map(Number); x.ownerExtent = `${ac + 1}-${String(gu).padStart(2, "0")}`; x.extent = x.ownerExtent; }
  if (what === "khata") x.khata = String(+d.khata + 1 + Math.floor(r() * 50));
  return x;
}

const items = []; const cases = [];
const r = rng(2026);
for (const [kind, n] of Object.entries(N)) for (let i = 0; i < n; i++) {
  const d = rtcData(r); const id = `${kind}-${i}`;
  const off = { id: "official", kind: "official_rtc", data: { ...d, generated: "15/12/2026 10:42" } };
  const what = kind === "fake" ? FAKE[i % FAKE.length] : null;
  const fam = { id: "rtc", kind: "rtc", data: what ? forge(d, what, r) : d };
  items.push({ paper: fam, file: `${id}-rtc.png`, degrade: kind === "blur" || kind === "old" ? kind : null });
  items.push({ paper: off, file: `${id}-official.png` });
  cases.push({ id, kind, what, fam, off });
}
console.log(`rendering ${items.length} synthetic pages…`);
await renderPapers(items, dir);
const res = { thresholds: { WORD_MIN, PAGE_MEAN_MIN, LINE_MIN }, suggested: 0, suggestedWrong: [], toPerson: 0, fields: 0, byKind: {} };
const t0 = Date.now();
for (const c of cases) {
  const log = [{ type: "open", caseId: c.id, at: "2026-12-15T05:00:00Z", by: "bench" }];
  for (const [p, file] of [[c.fam, `${c.id}-rtc.png`], [c.off, `${c.id}-official.png`]])
    log.push(addPaperEvent({ paperId: p.id, kind: p.kind, title: KINDS[p.kind], role: p.kind === "official_rtc" ? "official" : "family", file, ocr: await ocrFile(path.join(dir, file)), by: "bench", at: "2026-12-15T05:01:00Z" }));
  let st = reduce(log);
  const k = res.byKind[c.kind] ||= { n: 0, gated: 0, suggestedFromGated: 0, caught: 0, falseMismatch: 0, suggested: 0, wrong: 0, toPerson: 0 }; k.n++;
  const fam = st.papers.rtc;
  if (!fam.gate.readable) { k.gated++; k.suggestedFromGated += Object.values(fam.fields).filter((f) => f.value != null).length; }
  for (const p of [st.papers.rtc, st.papers.official]) for (const f of Object.values(p.fields)) {
    res.fields++; const truth = printed(p.id === "rtc" ? c.fam : c.off, f.key);
    if (f.status === "suggested") { res.suggested++; k.suggested++; if (truth != null && f.value !== truth.replace(/\s+/g, " ")) { res.suggestedWrong.push({ case: c.id, key: f.key, read: f.value, truth }); k.wrong++; } }
    else { res.toPerson++; k.toPerson++; }
    // The desk: a person approves what is right and types what the machine could not read, exactly as printed.
    const e = f.status === "suggested" && f.value === truth ? { action: "approve" } : truth ? { action: "correct", value: truth } : { action: "reject" };
    log.push({ type: "field", paperId: p.id, key: f.key, ...e, by: "Meena (operator)", at: "2026-12-15T05:02:00Z" });
  }
  st = reduce(log);
  const mism = flags(st, new Date("2026-12-15T06:00:00Z")).filter((f) => f.id.startsWith("mismatch:"));
  if (c.kind === "fake") { if (mism.some((f) => f.id.endsWith(":" + c.what) || (c.what === "ownerExtent" && f.id.endsWith(":extent")))) k.caught++; }
  else if (mism.length) k.falseMismatch++;
}
await closeOcr();
res.ms = Date.now() - t0; res.pages = items.length;
fs.writeFileSync(path.join(root, "bench/results.json"), JSON.stringify(res, null, 1));
const K = res.byKind;
const md = `# Benchmark (real OCR, synthetic pages)

Run: \`npm run bench\`. ${res.pages} synthetic page images rendered with Playwright, read by Tesseract 5 (tesseract.js 7, Kannada + English, \`best_int\` models), in ${(res.ms / 1000).toFixed(0)} s. Every page is synthetic. Thresholds: word ≥ ${WORD_MIN}%, page mean ≥ ${PAGE_MEAN_MIN}%, every line ≥ ${LINE_MIN}%, plus a format check per field.

## 1. Silent misreads (the number that matters)
Of **${res.suggested}** values Vamsha suggested before any person looked, **${res.suggestedWrong.length}** were wrong.${res.suggestedWrong.length ? ` They were: ${res.suggestedWrong.map((w) => `${w.key} read “${w.read}” for “${w.truth}”`).join("; ")}. A suggestion still needs a person's approval, which is why every field is approved by a person against the image.` : ""}
**${res.toPerson}** of ${res.fields} fields (${Math.round((100 * res.toPerson) / res.fields)}%) were sent to a person to read instead of being guessed (most often owner names, where Tesseract turns Latin names into digits with high confidence).

| Pages | Cases | Family page gated for human reading | Values suggested from a gated page | Suggested (family + official page) | Wrong suggestions | Sent to a person |
|---|---|---|---|---|---|---|
${Object.entries(K).map(([k, v]) => `| ${{ clean: "Clean print", fake: "Forged family copy", blur: "Blurred, tilted photo", old: "Old, degraded page" }[k]} | ${v.n} | ${v.gated} | ${v.suggestedFromGated} | ${v.suggested} | ${v.wrong} | ${v.toPerson} |`).join("\n")}

## 2. Forged family copies against the official copy
**${K.fake.caught} of ${K.fake.n}** forged copies were flagged as not matching the official record (owner, survey number, extent or khata changed, in turn). A flag like this cannot be cleared by anyone.
False "does not match" flags on genuine copies: **${(K.clean.falseMismatch + K.blur.falseMismatch + K.old.falseMismatch)}** of ${K.clean.n + K.blur.n + K.old.n}.

## 3. What this does not show
- These are synthetic, printed pages. Real phone photos, handwriting and real Hale Kannada records are harder; the gate is designed to fail safe (send to a person), and we report the share sent to a person rather than hide it.
- The forgery result depends on the operator fetching the real official copy. Vamsha does not detect forgeries from pixels, and says so.
- People were simulated as reading the printed value correctly. At a real desk, a person can also misread; that is why high-risk flags need a second person.
`;
fs.writeFileSync(path.join(root, "docs/benchmark.md"), md);
console.log(md);
