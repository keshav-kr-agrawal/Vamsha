# Benchmark (real OCR, synthetic pages)

Run: `npm run bench`. 180 synthetic page images rendered with Playwright, read by Tesseract 5 (tesseract.js 7, Kannada + English, `best_int` models), in 140 s. Every page is synthetic. Thresholds: word ≥ 70%, page mean ≥ 72%, every line ≥ 50%, plus a format check per field.

## 1. Silent misreads (the number that matters)
Of **1410** values Vamsha suggested before any person looked, **0** were wrong.
**225** of 1635 fields (14%) were sent to a person to read instead of being guessed (most often owner names, where Tesseract turns Latin names into digits with high confidence).

| Pages | Cases | Family page gated for human reading | Values suggested from a gated page | Suggested (family + official page) | Wrong suggestions | Sent to a person |
|---|---|---|---|---|---|---|
| Clean print | 20 | 0 | 0 | 362 | 0 | 2 |
| Forged family copy | 30 | 0 | 0 | 511 | 0 | 19 |
| Blurred, tilted photo | 20 | 0 | 0 | 349 | 0 | 18 |
| Old, degraded page | 20 | 20 | 0 | 188 | 0 | 186 |

## 2. Forged family copies against the official copy
**30 of 30** forged copies were flagged as not matching the official record (owner, survey number, extent or khata changed, in turn). A flag like this cannot be cleared by anyone.
False "does not match" flags on genuine copies: **0** of 60.

## 3. What this does not show
- These are synthetic, printed pages. Real phone photos, handwriting and real Hale Kannada records are harder; the gate is designed to fail safe (send to a person), and we report the share sent to a person rather than hide it.
- The forgery result depends on the operator fetching the real official copy. Vamsha does not detect forgeries from pixels, and says so.
- People were simulated as reading the printed value correctly. At a real desk, a person can also misread; that is why high-risk flags need a second person.


## Readers: Sarvam Vision vs Tesseract (19 Dec 2026, `npm run bench:readers`)
Character error rate against the exact text each SYNTHETIC demo page was drawn with (`bench/readers.json`).

| Pages | Characters | Sarvam Vision (Document AI Parse) | Tesseract kan+eng (the desk's) |
|---|---|---|---|
| All 23 demo pages | 6,319 | **0.3%** | 4.0% |
| The old, degraded page (older Kannada letters) | 206 | **2.9%** | 32.5% |

Synthetic pages only: real family papers are step 5. The two readers make different mistakes (on the old page
Sarvam read the survey number right and Tesseract misread it; Tesseract read "ಸಹಿ" right and Sarvam did not), which
is why only words both readers agree on count as read.
