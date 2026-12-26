# Vamsha repo map (as of 19 Dec 2026)

This map covers branch `ccr-8f365785-uk559s`, which is at `main` plus one commit (the inheritance PDF).
`npm test` passes: 34 tests, 0 failing.

## What the product is today (v2)
Vamsha v2 is a desk for a JanAI Café operator handling an inheritance case.

1. The operator uploads the family's papers.
2. Tesseract (Kannada + English) reads them in the browser.
3. A value is only suggested when every word is confident and the field passes a format check. Old-script or garbled pages go to a person.
4. The operator approves each field.
5. The family's RTC is compared field by field with the official copy. That copy is **simulated** today.
6. Every result says "true as of" a time and expires after 72 hours.
7. Risky flags need a second person to clear them (maker-checker).
8. Four Lyzr agents (reader, skeptic, will checker, explainer) can only make a case stricter.

v2 has no voice input, no share computation, no valuation, no lender file, and no live government fetch.

## Layout
| Path | What it is | State |
|---|---|---|
| `core/case.mjs` (248 lines) | Append-only case log, then reduce, flags, status, maker-checker, expiry. Enforces rules R1–R8. | Real, tested |
| `core/ocr.mjs`, `core/fields.mjs`, `core/text.mjs` | Page gate (word ≥70, page mean ≥72, line ≥50, garbled/old-letter regexes), per-field specs and format checks, name/extent/date parsing | Real |
| `core/agents.mjs` | 4 Lyzr agents over `POST /v3/inference/chat/`, output sanitised, labelled local fallback | Real (live run 16 Dec) |
| `core/script.mjs`, `core/glossary.mjs` | Normalises obsolete Kannada letters (ಱ ೞ), Kannada digits, old money; revenue glossary; bilingual attestation sheet | Real, **not wired into the desk** |
| `core/ledger.mjs`, `core/chain.mjs`, `core/attest.mjs` | Hash-chained parcel ledger, 30-year chain from EC rows, SHA-256 plus RFC 3161 timestamp request | Real, **not wired into the desk** |
| `core/publicrecords.mjs` | EC / CERSAI / e-Courts adapters: `manual` (operator types the data) and `stub` (synthetic) | Interface only, no live fetch |
| `core/tenure.mjs`, `core/deed.mjs`, `core/capture.mjs` | Flags for PTCL/Inam/Gomala and similar tenure, deed anatomy plus certified-copy application, capture-quality heuristic | Real, mostly not wired |
| `core/papers.mjs`, `scripts/make-papers.mjs` | Generates the 23 **synthetic** page images in `web/papers/` | Synthetic |
| `core/report.mjs`, `core/pdf.mjs` | Desk report PDF | Real |
| `core/selftest.mjs`, `scripts/selftest.mjs`, `api/selftest.js` | 18-check self-test (good and bad cases) | Real |
| `bench/benchmark.mjs` → `docs/benchmark.md` | 180 **synthetic** pages read by real OCR: 0 of 1,410 suggestions wrong, 30/30 forgeries flagged, 0/60 false flags | Real OCR, synthetic paper |
| `web/app.html`, `web/js/desk.js` | The checking desk, six steps, two people | Real |
| `web/selftest.html`, `web/js/selftest.js` | The self-test, played step by step from its real log | Real |
| `web/js/lang.js`, `core/desk-kn.mjs` | One language at a time, one switch; Kannada for every text the rules produce | Kannada unchecked by a speaker |
| `web/index.html`, `web/story.html` | Front page; the scroll story | Real |
| `server.mjs`, `api/*.js`, `vercel.json`, `render.yaml`, `Dockerfile` | Static server, Vercel functions for Lyzr, deploy configs | Real |
| `test/*.test.mjs` | 34 tests: rules, ledger, chain, deed, glossary, attest | Pass |
| `docs/` | PROJECT.md (problem and mechanism), v2-design.md (rules R1–R8), sources.md (every figure, with URL), benchmark.md, positioning.md | Current to 15 Dec |
| `submission/` | Deck PDF, form text, demo script, self-score (39/45) | Round-1 / prototype round |

## Honest gaps (what a judge can find)
1. **Every paper is synthetic.** No real RTC, mutation order, deed or handwriting has been measured.
2. **The government record is simulated.** There is no Bhoomi, mutation-status, EC, guidance-value or e-Janma fetch.
3. **No voice.** The organiser requires the solution to be voice-first and vernacular.
4. **No valuation and no lender file**, which the statement asks for explicitly (D5–D8).
5. **No case plan and no tracking.** Which office, which form, what next, and the follow-up over weeks are all missing.
6. **Heirs and consent.** There is no structured family tree, and no per-heir consent or identity flow beyond the video clip review.
7. **Kept modules are not wired** (ledger, chain, tenure, glossary, attest), so the desk does not show them.
8. **Stock Tesseract.** The `kan_ft_ofl4` model is not swapped in, and there is no handwriting reader.
9. **Not available in this checkout:** the hackathon-winner, ishaan-ui and author-english skills (`.claude/` is gitignored).
