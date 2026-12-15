# Vamsha 2.0

**Vamsha is the JanAI Café operator's desk for inheritance land papers. It reads what it can, says plainly what it can't, holds every paper against the official record, stamps each check with the time it was true, and nothing moves until two people sign.**

When a farmer in Karnataka dies, the RTC can keep his name for years. Press figures from the Revenue Department put it at about 48 to 52 lakh dead landowners still on the records ([sources](../docs/sources.md)). The family arrives at the desk with a pile of papers: some old, some unreadable, and some possibly fake. Vamsha is built for that moment and for the person behind the counter.

Tech4Bharat 2026 · Theme 1, Real Estate and Land · Statement 1.2 · built on Lyzr agents.

## Why version 2 exists
A mentor broke version 1 in an afternoon. It trusted an image-generated RTC, its checks never expired, it read Hale Kannada as confident nonsense, it split land equally when a will can leave it to anyone, it took voice as proof, and its agents made decisions. We rebuilt Vamsha around those findings. The design, with each problem, its fix and how we prove it, is in [docs/v2-design.md](../docs/v2-design.md).

## The rules, enforced in code and tests
| | Rule | Where it lives |
|---|---|---|
| R1 | **No assumption.** A value is suggested only if every word is confident and it has the right shape; otherwise the box goes to a person and no value is kept. | `core/ocr.mjs`, `core/fields.mjs` |
| R2 | **A person approves every field.** High-risk flags, will checks and identity need a second person who approved no fields (maker-checker). | `core/case.mjs` `refuse()` |
| R3 | **Flag, don't fix.** Mismatches with the official record, a changed record on re-check, a will with one witness: no one can clear these. | `core/case.mjs` `flags()` |
| R4 | **No share calculation.** Bequests are copied from the will as written; code only checks they add up to the land. | `core/case.mjs` |
| R5 | **A copy is not proof.** The family's RTC is compared field by field with the official copy the operator fetched. | `core/case.mjs` |
| R6 | **True as of a time.** Every result carries "true as of" and expires after 72 hours; a re-check names what changed. | `core/case.mjs` `freshness()` |
| R7 | **Identity by video only**, like RBI's video KYC: random head turns and a random phrase, reviewed by a person. No voice input anywhere. | `web/js/desk.js` |
| R8 | **Wills: people check, software never approves.** A checklist, with the signature shown beside an earlier registered one. | `core/case.mjs`, `web/js/desk.js` |

## The numbers (real OCR on 180 synthetic pages, `npm run bench`)
- **0 of 1,410** values the machine suggested on its own were wrong. **225** fields went to a person instead of being guessed.
- **30 of 30** forged family copies were flagged against the official copy; **0 of 60** genuine copies were falsely flagged.
- **20 of 20** old, degraded pages were gated for human reading, with nothing suggested from them.

Method and limits: [docs/benchmark.md](../docs/benchmark.md).

## Run it
Node 22 or newer.
```bash
npm install
```
```bash
npm start
```
Then open http://localhost:8080 (the site) and http://localhost:8080/app (the desk). Everything else:
```bash
npm test          # 19 rule tests
npm run selftest  # five demo cases through every rule
npm run bench     # the benchmark (needs Playwright to render pages)
npm run build     # dist/: a static copy, OCR and rules run in the browser
```

## The four Lyzr agents
`vamsha-reader` (a second reader: disagreement sends a field to a person), `vamsha-skeptic` (raises checks to look at), `vamsha-will-checker` (lists the will's witnesses and bequests as written) and `vamsha-explainer` (a note for the family, from the open flags only, read by the operator first). **Each can make a case stricter; none can make it looser or approve anything.** With `LYZR_API_KEY` and `LYZR_AGENT_IDS` set on the server (`node scripts/lyzr-provision.mjs`), they run on Lyzr; otherwise a labelled local fallback runs, and every log line says which.

## What is real and what is not
- **Real:** OCR (Tesseract, Kannada + English, in the browser), the gate, fields, flags, maker-checker, expiry, re-check, will checklist, signature panel, video capture, desk report, audit log, tests and benchmark.
- **Synthetic:** every paper, name and survey number. Each page says SYNTHETIC.
- **Simulated:** the official RTC copies. In real use the operator fetches them from the land records portal; Vamsha has no portal API and does not pretend to.
- **Not done, on purpose:** forgery detection from pixels, share division, Aadhaar face matching (needs UIDAI licensing), and a Raspberry Pi booth (weighed, no real gain).

Vamsha helps a desk check papers. Ownership is decided by the revenue authorities and courts.
