# Self-score (strict judge), 12 Dec 2026

The weights aren't published, so each of the nine Tech4Bharat criteria counts equally (5 points each, out of 45). The bar from the playbook is 4.5 out of 5 (9/10) on every criterion. Anything below 4 (8/10) needed a fix round, and anything still short is flagged for Ishaan below.

| # | Criterion | Score | Evidence | What keeps it from 5 |
|---|---|---|---|---|
| 1 | Architecture | 4.5 | Stages with a case log, resume after kill -9, deliver-once inbox, the same modules in the server, tests and browser (`core/pipeline.mjs`, `core/node-store.mjs`) | Not running on a public host yet |
| 2 | Quality of AI | 4.0 | Six Lyzr agents with one job each, a code verifier they can't override, 100/100 planted misreads caught | **Lyzr hasn't run live (no key in this environment).** Local fallbacks only understand the synthetic layout. |
| 3 | Working prototype | 4.5 | Case desk, Kannada interview with speech, consent toggles, lender PDF, journey, self-test; 14 tests; static build runs in the browser | Needs a live link and a recorded video |
| 4 | Innovation | 4.5 | The refusal with the law's shares shown instead; exact fractions; every check cites its line | — |
| 5 | Problem relevance | 4.5 | 48 lakh dead owners still on Karnataka's records (IIHS, sourced); built around statement 1.2's own words | No family met in the field, so no origin story with a face |
| 6 | Market | 4.0 | Lenders, NBFCs and cooperatives turn away land they can't verify; 50.2% of farm households are in debt (NSO, sourced) | No branch manager has seen the file yet |
| 7 | Business model | 4.0 | Lender pays per complete file; family pays little or nothing; operators earn per case | Prices untested |
| 8 | Scalability | 4.5 | Same agents and verifier; a state adds a reading adapter and its rules; rule set labelled on every share | One rule set built |
| 9 | Job creation | 4.0 | Document writers and JanAI Café staff as paid operators | Not yet tested with an operator |
| | **Total** | **38.5 / 45** | | Below the 40.5 bar (4.5 average) |

## Fix rounds done in this session
- Every figure on the site, deck and form traced to `docs/sources.md`; the 48 lakh figure added to the deck with its source.
- The deck's "how we will prove it" slide replaced with what we measured, with its honest limit on the slide.
- A prototype slide with a real screenshot, so no slide stands in for the product.
- The static build, so the live link works without a server or a key.

## Short, and only Ishaan can fix it before 15 Dec
1. **Quality of AI (4.0 → 4.5):** get the Lyzr key, run `scripts/lyzr-provision.mjs`, run one case live and keep the trace screenshot. Without it, don't say Lyzr ran.
2. **Working prototype (4.5 → 5):** deploy (HANDOFF, step A takes five minutes) and record the video.
3. **Market, business model, job creation (4.0 → 4.5):** one call with a bank or cooperative branch manager and one with a document writer, each quoted with consent. Even two real quotes move all three.
4. **Problem relevance:** one family's story, with consent, for the first 15 seconds of the pitch.

## Playbook gate
| Playbook item | State |
|---|---|
| Verifier first, model proposes and code proves | done |
| Proof stack: benchmark, kill -9 chaos, live self-test | done |
| The clock is measured, not decorative | done: the stopwatch measures the sitting, the machine time is shown in ms |
| Jury path: number, failure result, live link, "For the jury" | done, except the live link |
| Sponsor visibly central | built, not yet live (item 1) |
| One command, no installs | done (`npm run local`) |
| Spectacle last, on a frozen core | done |
| Labelled mocks, synthetic data marked | done |
| Video fills 2:50-2:58 | script ready, not recorded |
| A complete submission by T-3 h | Ishaan to submit by 22:30 IST on 15 Dec |
