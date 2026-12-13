# Vamsha — final build brief (Tech4Bharat 2026, GAVS hackathon)

Owner: Ishaan. Work runs unattended in a cloud session; he is offline. Today is 12 Dec 2026.
**Hard deadline: prototype round closes 15 Dec 2026, 23:59 IST.** Grand Finale 27 Dec, Bangalore Palace.
Submission is on HackCulture (hackculture.io/hackathons/tech4bharat-gavs-hackathon). Do not submit anything; Ishaan submits.
Shortlist status after 23 Nov is not recorded here; build as if shortlisted.

## 0. Read first (in this order)
1. `.claude/skills/hackathon-winner/SKILL.md`, especially **"The proven playbook"** (Golden Hour, grand winner of
   Configure 2026), then `references/winning-patterns.md` patterns 29, 38, 44 and **45–54**,
   `references/studies/golden-hour-configure-2026.md`, `references/build-rules.md`, `templates/readme.md`.
2. `.claude/skills/hackathon-winner/events/2026-11-20-tech4bharat-gavs.md` and `-plan.md` (event facts, rubric, plan).
3. `docs/round1/` — what was submitted in Round 1 (idea doc, form answers, 17-slide deck + its generator `deck/build.js`).
4. `docs/ishaan-global-rules.md` — his global rules. They apply. Key ones: no AI-default palettes (method in
   `.claude/skills/ishaan-motion/references/palette.md`), `author-english` for all copy, score work against the skill
   and show nothing under 8/10, full paths for every delivered file.
5. `.claude/skills/ishaan-ui/` (incl. `references/global-site-rules.md`) before building the website.

## 1. Re-check and sharpen the positioning (write `docs/positioning.md`, ~1 page)
Re-score Vamsha against the proven playbook, item by item, honestly, with a /10 for each and a fix for anything under 8:
- **One-line problem, clear cut.** Draft candidates and pick one. Direction: *a farming family that inherits land
  cannot borrow against it, sell it or get a scheme on it until the record is in their name — and fixing that takes
  months of office visits.* Make it a sentence a judge repeats.
- **The clock as hero (pattern 47).** Find Vamsha's measured time-to-help number (e.g. minutes from RTC photo to a
  verified heir tree + lender-ready file, vs the weeks/visits today). It must be *measured* in the build, never a
  decorative countdown. Name, UI and pitch repeat it.
- **Verifier first (48).** The refused false positive is the trust claim: e.g. "0 of N files with shares that don't sum
  to 1 / mismatched survey numbers / missing co-heir were sent to a lender." Build the benchmark that produces N.
- **Sponsor is the product (45).** Lyzr agents must be load-bearing; removing Lyzr removes the product. If no Lyzr key
  is available in the environment, build behind a clean adapter with a labelled local fallback, and say so.
- **Device everyone owns (46):** a basic Android phone + WhatsApp-style voice in Kannada; JanAI Café assisted path.
- Keep everything true: no invented statistics; any figure needs a source link in `docs/sources.md`, or is labelled
  as an estimate. Synthetic records are labelled synthetic.
Update the one-liner, pitch and name usage everywhere after this step.

## 2. Build the product end to end (order: spine → proof → deploy → spectacle, pattern 52)
Monorepo here. Choose the stack yourself (write two alternatives, say why the pick wins). Must have:
- **Spine:** RTC/Pahani + mutation extract (image/PDF) → cited extraction (each field links to its line) → deterministic
  verifier (names, survey no., extents, dates, heir shares sum to exactly 1, required documents) → voice interview
  (Kannada + English; speech in/out) → heir tree → case plan (which office, which form, which documents, what next) →
  co-heir consent by voice note → follow-up over weeks → rejection recovery → value range with stated confidence →
  **lender-ready file (PDF)**.
- Realistic **synthetic** Karnataka-style records (clearly marked) as fixtures, including bad ones the verifier must
  refuse (4/3 shares, name mismatch, missing heir, survey-number mismatch).
- **Proof (49):** (a) offline benchmark over the fixture set scored against ground truth, with the numbers written to
  `docs/benchmark.md`; (b) a chaos/robustness test (kill a stage or the model mid-case, show recovery, nothing lost or
  doubled); (c) a **live self-test endpoint + button** that runs one good and one bad case through every stage and
  names the component (Lyzr agent / verifier / etc.) that handled each hop.
- **Local mode (50):** one command, no installs beyond the repo's own, that runs the real stage code and prints each
  message between stages.
- Tests for the verifier and the share maths.
- Keep `HANDOFF.md` current (pattern 51): state, how to run, what's mocked, what's left.

## 3. The website (marketing/landing + the live app)
- Pick one **Awwwards / FWA / CSSDA award-winning** site whose subject is close (land, maps, agriculture, civic
  documents, public-interest tech). Record the site, its award and why it was chosen in `docs/web-reference.md`.
- Use it as a **close layout and motion reference** — measure its grid, type scale, spacing, section rhythm, scroll
  choreography and transitions, and match that structure closely. **Do not copy its text, images, logos, brand, code
  or fonts that aren't freely licensed**; all content, art and palette are Vamsha's own (palette from the subject,
  per the rules — the Round 1 deck used moss ink 13291D / paper F3F7F2 / ochre B8893A / stamp red C23B22 for
  blockers only; re-score it against two alternatives).
- **Ishaan's clarification (12 Dec):** "pixel by pixel" means use the `ishaan-ui` method for absorbing a reference
  site (`references/recreate.md`, the 90–95% reference rebuild path, plus `scroll.md`, `motion.md`, `loaders.md`):
  map the reference's style, animations, effects and scroll-triggered sequences section by section, then tailor them to
  Vamsha's story and content. Write that map in `docs/web-reference.md` before building. None of the reference's
  assets.
- Follow `ishaan-ui` fully: concept (five ideas, build the fifth), loader, transitions, smooth scroll, GSAP scroll
  sections, custom icons/art, spacious minimal copy, mobile-first, fast, accessible. The hero shows the clock number and
  the verifier claim. Include a **"For the jury"** path (54): live demo with no login, what to press, the self-test.

## 4. Deploy
Deploy the site + app if credentials exist in this environment (Vercel/Cloudflare/other). If not, make it deployable
with one command and write the exact steps in `HANDOFF.md`. Never put secrets in the repo.

## 5. Submission package (in `submission/`)
- README with the pattern-54 first table (number, failure result, live link, For the jury).
- Updated deck: regenerate from `docs/round1/deck/build.js` (pptxgenjs) with the sharpened positioning, real benchmark
  numbers and product screenshots → `.pptx` + `.pdf`.
- A 2–3 minute demo video script (author-english) and a shot list; record a screen capture of the app if tooling allows.
- Updated HackCulture form text (Brief / Detailed explanation / links).
- Self-score against the 9 Tech4Bharat criteria (/45) and the proven playbook; fix anything under 8/10 before stopping.

## 6. Close out
- Log lessons into `.claude/skills/hackathon-winner` here (event file, history row → "prototype built", new patterns
  only if genuinely new; bump VERSION/CHANGELOG). Ishaan will sync these back to his skill repo.
- Commit often with clear messages; push to the session branch; open a PR into `main` titled
  "Vamsha: final prototype, site and submission package". Final message: what is done, live links, what is mocked,
  what Ishaan must do before 15 Dec 23:59 IST.
