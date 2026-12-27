# Vamsha 2.0: design document (approved 15 Dec 2026)

## 1. Context: why v2
After the mentor review, Vamsha v1 doesn't hold up in the real world:
1. **Fake papers pass.** A document made with an image generator (Nano Banana and the like) is read and treated as genuine. v1 only checks that the papers agree with each other, not that they are real.
2. **Verification goes stale.** v1 checks papers once. If the land is sold tomorrow, the file still says "ready" the day after. A result only means something with a cut-off time attached.
3. **No person in the loop.** Agents read, interview, decide shares, collect consent and send a lender file without anyone checking. These are sensitive papers, and land scams are common in India.
4. **Too many features, none in depth.** There are eight stages, six agents, a value range and a lender PDF, and they only work on our synthetic text, not on real paper.
5. **Real papers fail.** We tested v1 on real family property papers at home. It couldn't read them because they were in Hale Kannada (old Kannada) or old print or handwriting. v1 never saw an image, only typed text lines.
6. **It assumes shares.** v1 splits land equally by the Hindu Succession Act. In reality the owner can leave it by will to anyone, in any proportion, including people outside the family. Software must never guess a split.
7. **Voice is not proof.** A voice answer or a voice "will" can be forced or faked. The only identity checks we use are the ones the government already uses, like the video KYC liveness check (turn up, down, left, right, then say a given phrase).
8. **The demo video oversells.** It shows things that don't work on real paper.

**v2 in one line:** Vamsha decides nothing. It shows a trained person exactly what each paper says, what it couldn't read, what doesn't match, and when each check was true, and nothing moves without that person's signed approval.

## 2. Product rules (non-negotiable, enforced in code and tests)
- **R1. No assumption.** If a value isn't read with high confidence from a paper, it stays empty and gets flagged. We never guess, fill in, or invent.
- **R2. A person approves every step.** AI may only suggest and flag. Each field and each step needs a named reviewer's action (approve, correct, reject), and every action is logged. High-risk flags need a second, different reviewer (maker-checker).
- **R3. Flag, don't fix.** Anything unreadable, old-script, handwritten, mismatched or suspicious becomes a flag for a person. The system never resolves a flag itself.
- **R4. No share calculation.** We never compute heir shares. Shares are typed by the reviewer exactly as written in a legal instrument (registered will, partition deed, court decree, or the mutation order), with the page cited. Code only checks that what was typed adds up and matches the land extent, and flags it if not.
- **R5. A copy is not proof.** An uploaded image is never treated as genuine. A paper counts as checked only after a field-by-field diff against the official copy the operator fetched, with its reference and time recorded. Any difference is a flag.
- **R6. Time-stamped and expiring.** Every result reads "true as of <date, time IST> against <source>" and shows an expiry (default 72 h). After that it is marked stale and has to be checked again. No result says "ready" without a date.
- **R7. Only government-grade identity.** Identity uses a video liveness check modelled on RBI's video KYC (V-CIP): random head turns plus a random phrase, recorded and reviewed by a person. There is no voice-only input, and no voice "consent" or "will".
- **R8. Wills: check, don't judge.** For a will, the system shows the signature and the witness blocks next to reference signatures, with a checklist (signed, two attesting witnesses, registered or not, probate needed or not). Only a person marks each item. The system never approves a will.

## 2b. Each problem → the fix → its real impact → how we prove it
| # | Problem | Fix (what actually changes) | Real-world impact | Proof (test or benchmark, in the repo) |
|---|---|---|---|---|
| 1 | AI-made fake papers pass | **Source diff.** A paper is never "checked" on how it looks. The operator opens the official record (Bhoomi / Land Records portal) by survey number and uploads or saves that copy. Vamsha diffs the family's paper against the official copy field by field, and any difference is a red flag. Image signals (missing camera EXIF, editing-software tags, C2PA/AI content credentials if present) are extra flags only, never a pass. | However real a generated fake looks, it can't match the official record, so it fails on content, not looks. | Bench: 30 synthetic fakes (changed owner, survey number, extent, a new name). Target: 30/30 flagged, 0 passed. A clean paper with a matching official copy isn't falsely flagged; we report the rate honestly. |
| 2 | A check stays "valid" after the land is sold | **Snapshot + expiry + re-check diff.** Every check stores the official copy and its time. The report reads "true as of <IST time>" and expires (default 72 h, configurable). **Re-check** fetches the new official copy and shows exactly what changed (new owner, new mutation, new liability). RTC columns for pending mutation, liabilities and court cases raise flags. | A sale or loan entered after the check shows up at re-check. An expired report can't be printed as current. | Test: a snapshot, then a changed official copy, gives a CHANGED flag naming the field. A report after expiry renders "STALE". The test fails if any code path prints a report without an as-of time. |
| 3 | No person in the loop | **Maker-checker** (the bank control, applied here). Operator 1 approves fields. High-risk flags (source mismatch, will, identity, unreadable page) need a **second, different reviewer** to clear. Every action is signed with name, time and reason in an append-only log (reusing v1's idempotent case log). | No single person, and no AI, can push a risky case through alone. Every decision can be traced to a person. | Tests: report blocked with any unapproved field; a high-risk flag can't be cleared by the same user who approved the fields; the log replays exactly after a kill -9 (v1's chaos test, reused). |
| 4 | Hale Kannada and old papers misread | **Confidence + script gate.** Tesseract word confidence plus Lyzr reader agreement plus a script/glyph check. Below the threshold, or old script, means the region is boxed as "Needs human reading" and **no field is extracted**. The operator gets an upscaled, contrast-boosted view beside the original and types the value themselves, marked "human-read". | Zero silent misreads: the system says "I can't read this" instead of guessing, which is what failed on your home papers. | Bench: 20 degraded or old-style pages (blur, low light, Hale-Kannada-style glyphs, handwriting). Target: **0 fields auto-extracted from gated regions**. We also report how many were readable, honestly. |
| 5 | Shares assumed equal | **No share engine.** `succession.mjs` is deleted. Shares can only be typed from a legal instrument (will, partition deed, decree, mutation order), with the page cited. Code only checks that they total the land extent and that every name on the instrument is accounted for. Beneficiaries can be anyone, including people outside the family. | Matches the law and real wills, and never invents an entitlement. | A grep test that no share computation exists. A test where a will leaves 4 acres 3:1 to a non-relative is accepted as typed, and a typed total of 5 acres on 4 acres is flagged. |
| 6 | Weak will checks | **Will checklist** (signature, two attesting witnesses, date, registered or not, beneficiaries and shares as written, probate note) drafted by the Lyzr `vamsha-will-checker` and marked only by people (maker-checker). **Signature panel:** the will's signature cropped beside the testator's signatures from other papers, at the same scale, for the reviewer to compare. | Wills, the most-forged paper, always get two people's eyes and a structured check. | Test: a will missing a witness can't be cleared without a second reviewer's written reason. |
| 7 | Voice used as proof | **Removed.** Identity uses only a video KYC-style liveness check (random head-turn order and a random phrase), recorded and reviewed by a person against the ID card photo. There's no voice input of facts, no voice consent and no voice will. | Uses the same kind of check RBI allows for video KYC; nothing weaker. | A grep or UI test that no speech-to-text feeds a case field. A clip with a mismatched phrase is marked by the reviewer, never auto-passed. |
| 8 | Demo oversells | **Grounded video:** a single take of real interactions on synthetic paper images; every claim on screen is shown working. A limits slide says what Vamsha doesn't do. | Judges see what works, and it holds up when they try it. | The demo script is cross-checked against the self-test; every step is listed in `npm run selftest`. |

## 2c. Hardware (Raspberry Pi 3): decided **not to include** for reading papers
**Update, 27 Dec 2026:** this still holds for reading papers and catching fraud. The Pi now has a different job, the Vamsha
Box: carrying cases, encrypted, to places with no internet. See `docs/vamsha-box.md`.

We considered a Pi 3 as an offline booth or document camera at the JanAI Café. It gives no meaningful gain:
- **Privacy:** Tesseract already runs offline in the browser, so papers never leave the operator's machine except for Lyzr calls, which need internet whichever device runs them.
- **Speed:** a Pi 3 (1 GB RAM) runs Kannada OCR far slower than the operator's laptop or phone.
- **Capture:** a ₹300 phone stand with even lighting matches a Pi camera rig.
- **Security:** maker-checker and the official-source diff are what stop fraud, not a device.

We'd only revisit this if a café has no computer at all. That's out of scope today, and we'll say so in the limits slide.

## 3. Scope: two features, in depth
The niche (decided): **the JanAI Café operator's desk for a mutation-by-inheritance case.** A family brings their papers to the operator before going to the Nada Kacheri. The operator decides what goes forward; Vamsha only helps them see.

### The Lyzr agents (load-bearing for sponsor points; none of them can decide)
| Agent | Job | Gate it passes through |
|---|---|---|
| `vamsha-reader` (vision) | Reads a page image and suggests fields with their boxes. Says "can't read" for low-confidence, old-script or handwritten regions. | Must agree with Tesseract's text and confidence in the cited box, or it becomes a flag. The operator approves each field. |
| `vamsha-skeptic` | For every paper, lists what could be wrong: the forgery tells to check, a mismatch, a date that doesn't fit. In Kannada and English. | It can only add flags, never clear them. |
| `vamsha-will-checker` | Pulls the will's checklist (signature, witnesses, registration, beneficiaries and shares as written, with the page) for the operator to mark. | Never marks an item. Shares are only copied from the text, never computed. |
| `vamsha-explainer` | Explains the open flags and next steps to the family in plain Kannada, from approved data only. | Can't add facts. Its output is shown to the operator before the family sees it. |

Lyzr's guardrails (PII masking) are on for every agent. Each call is logged in the audit trail with its agent name. Without a Lyzr key, a labelled local fallback runs (Tesseract plus rules), and the UI says so. **Needs your Lyzr API key today** for the live agents.

### Feature A: Paper reading with honest confidence (the core)
1. **Upload a photo or PDF** of an RTC, mutation extract, death certificate, family tree certificate or will. Real images, not typed text.
2. **Image clean-up for the human:** deskew, contrast, 2× upscale. The original is always shown beside it, and the clean-up is labelled as an aid, not a correction.
3. **OCR with per-word confidence:** Tesseract (Kannada + English), vendored and offline, gives the ground-truth confidence. The Lyzr `vamsha-reader` vision agent suggests the fields, and the two must agree box by box (see the agent table).
4. **Script and legibility gate:** if confidence is low, the script looks old (Hale Kannada or unusual glyphs), or the text is handwritten, the whole page or region is flagged "**Needs human reading**". Nothing is extracted from it, only the region is boxed for the reviewer.
5. **Field suggestions with box citations:** each suggested field links to the box on the image it came from. The reviewer approves, corrects or rejects each one. Unapproved fields don't exist.
6. **Cross-paper checks (reused from v1's verifier):** survey number, extent, names (with v1's spelling-variant matching), date order, and the shares typed under R4. Each failure becomes a flag with both cited boxes side by side.
7. **Official-source match (R5):** for each paper, a reviewer step: "Opened the official record (Bhoomi / Land Records portal), reference no. ___, matches yes/no, at <time>". In the prototype this is a manual step with a link and a form, not a live API. This is honest, because there's no public API we can use.

### Feature B: Video liveness identity check for each claimant (R7)
1. The browser camera records about 15 seconds. The prompts come in a random order (look up, down, left, right), then a random 4-word Kannada/English phrase is shown and spoken.
2. Decided: **capture plus human review only**. There's no automatic pass and no head-direction AI. A simple "face present" hint may show, but it is never a decision.
3. **A reviewer watches the clip** against the claimant's ID card photo and marks match / no match / redo. **No Aadhaar face matching** in the prototype: that needs UIDAI licensing, and we say so.
4. Clips stay in the browser or case store, masked in exports, and can be deleted.

### Output: the reviewer's case report (replaces v1's "lender file")
A PDF with every paper, every field, who approved it, every open flag, the liveness reviews, and a header: **"Reviewed by <name> · true as of <date, time IST> · expires <date> · this is not a title opinion."** If any flag is open, the report is marked **"NOT CLEARED: n open flags"**.

## 4. What changes in the code
**Keep (reuse):**
- `core/text.mjs`: Kannada digits, name matching, extents and dates
- `core/fraction.mjs`: exact sums for the R4 check
- The checks in `core/verifier.mjs`: survey, extent, name, date and citation checks, changed to cite image boxes and to raise flags rather than give verdicts
- `core/pdf.mjs`: the PDF writer
- The idempotent case log in `core/pipeline.mjs` and `node-store.mjs`, which becomes the audit log of reviewer actions
- `server.mjs`, the build, Docker and render setup
- Design tokens, fonts and site styles from `web/css`
- The Lyzr adapter shape in `core/agents.mjs`, cut down to one reader agent that only suggests

**Remove:**
- `core/succession.mjs`: share calculation (R4)
- The interviewer, co-heir, valuer and follow-up agents
- The voice interview, the value range, the lender file and mock lender, the journey simulation
- The "one sitting" clock framing
- The "0 of 140" claim, which rested on synthetic text and assumed shares

**New:**
- `core/ocr.mjs`: Tesseract wrapper, per-word confidence, script and legibility gate
- `core/flags.mjs`: flag model (type, evidence boxes, status, resolver, time)
- `core/review.mjs`: reviewer actions, approvals and the audit log; enforces R2 (no output without approvals)
- `core/freshness.mjs`: "as of" stamps, expiry and stale state
- `core/will.mjs`: will checklist and signature side-by-side model (no auto-verdict)
- `web/review.html` + `web/js/review.js`: the reviewer desk (image with boxes | fields to approve | flags queue)
- `web/js/liveness.js`: the video KYC-style capture
- Vendored `tesseract.js` with `kan` and `eng` data, so it runs with no network
- **Test papers (synthetic only, decided):** synthetic RTC images rendered in modern Kannada, plus deliberate failures: a blurred copy, a Hale-Kannada-style page, a handwritten region, an AI-style fake with a mismatched survey number, and a will with a missing witness. Every image is marked SYNTHETIC. No real family papers are used.
- `scripts/lyzr-provision.mjs`: rewritten for the 4 new agents.

**Tests and benchmark (rewritten to prove the rules, not the happy path):**
- R1: an unreadable or low-confidence region never yields a field
- R2: no report without approvals
- R4: no code path computes shares
- R6: a stale result can't be shown as current
- R3: every injected flaw is flagged, and a person has to clear it
- Benchmark reports "flagged for a person: x of y bad papers; wrongly passed: 0" and separately "false flags on clean papers: z", honestly.

## 5. Website, deck, video
- **Site:** rewrite the copy around "decides nothing, flags everything, stamped with a time". Remove the claims about shares, lenders and the clock.
- **Deck:** a new slide on what the mentor found and what we changed (judges like an honest pivot), the rules R1–R8, the two features, and the limits.
- **Video (fully grounded):** only real interactions in one take:
  - upload a real-style RTC image, then fields with boxes, then the reviewer approves
  - upload a Hale-Kannada-style page, then "Needs human reading", with nothing guessed
  - the fake paper's survey number doesn't match, so it's flagged
  - the will's missing witness is flagged, with no share split
  - a liveness clip is recorded and the reviewer marks it
  - the report shows "true as of 18:42 IST · expires" and "NOT CLEARED" while flags are open

  No voice-over claim that the screen doesn't show.
- Every figure and legal claim gets checked and cited in `docs/sources.md` before use: RBI V-CIP, Indian Succession Act s.63 witnesses, Registration Act on wills, Bhoomi RTC verification.

## 6. Timeline for today (IST; submit by 22:30, Ishaan submits)
| Time | Work |
|---|---|
| 11:30–12:00 | Merge the local folder (needs your push or Remote Control); write `docs/v2-design.md` from this plan |
| 12:00–15:30 | Feature A: OCR, gate, flags, review desk, cross-paper checks, freshness, report PDF |
| 15:30–17:00 | Feature B: liveness capture and reviewer marking; will checklist |
| 17:00–18:00 | Test papers, tests, benchmark, remove the old features |
| 18:00–19:30 | Site copy, deck, README, form text, `HANDOFF.md` |
| 19:30–20:30 | Deploy (needs your Cloudflare/Render login), self-test on the live link |
| 20:30–21:30 | Record the grounded video (you), using the new demo script |
| 21:30–22:30 | Buffer, then Ishaan submits |
Lyzr agents are built from 12:00 inside Feature A; we need the Lyzr key by about 14:00 to test them live. If time runs short, cut in this order: `vamsha-explainer`, then the will checklist UI. Never cut a rule (R1–R8) and never cut the operator's approval step.

## 7. Verification
- `npm test` (new rule tests), `npm run bench` (new honest benchmark), `npm run selftest`
- `npm start`, then use Playwright to upload each test paper and screenshot the desk: confirm the Hale-Kannada page shows no fields, the fake is flagged, the report says NOT CLEARED, and the "as of" time and expiry show
- Grep check: no `computeShares`, no lender delivery, and no voice input used as an answer
- Update `HANDOFF.md`, commit and push to `claude/sleepy-ptolemy-gj80tr`
