# HANDOFF (keep current)

## 19 Dec 2026, branch `build/implementation-plan` (building the winning plan)
Run: `npm start` → http://localhost:8080/app · `npm test` (66 pass) · `npm run selftest` (22 pass).

**Done today (in build order):**
| Item | Where | State |
|---|---|---|
| Triage GREEN / AMBER / RED / NO PATH, each finding with rule id, case code (C1–C18) and law section | `core/triage.mjs`, `core/law.mjs`, `test/triage.test.mjs` | Real. Follows plan §6.4–6.5. Any unanswered question or missing record is UNKNOWN → AMBER, never GREEN. `status()` now needs triage GREEN for CLEARED (stricter only). |
| Triage questions a person answers (EC, e-Chawadi, will, heirs, daughters asked directly) | `core/facts.mjs`, `fact` events | Real. Agents cannot record facts. |
| Heir checklist (HSA s.8 / s.15, daughters included) vs the family tree certificate and the family's own count | `core/heirs.mjs` | Real. Default shares only for a Hindu man's intestate case, shown as the s.10 rule, labelled "what the law gives if there is no will, not a ruling", `filed: false`. Never in the filing pack. |
| Kept modules as desk flags | `core/deskchecks.mjs` | Tenure words → clearable flags; glossary hits, hash-chained ledger of official fetches, 30-year chain (UNKNOWN without EC rows), case SHA-256 → "Record checks" panel. |
| Live fetch layer: Bhoomi Service2/Service11, e-Chawadi GetActiveRCCMS / GetActiveCasesofMutationStatus / GetEpoutiData | `core/records.mjs`, `/api/records/:kind` (server + Vercel) | Built and tested with injected responses. One request per case per source per 10 min; time + SHA-256 on every copy; any failure reads UNKNOWN; "0 rows" is never read as "no case". **Not verified live:** this build environment's network blocks the portals (proxy 403/503). Request parameters for e-Chawadi are a guess until someone runs one real request per source and sets `VERIFIED = true`. Competitor repos (pauti-mitra, bhoomimonitor) were **not** read: this session's GitHub access is scoped to this repo. |
| Durable case store | `core/store.mjs`, `/api/cases/:id` | node:sqlite, append-only (UPDATE/DELETE blocked by triggers), hash-chained, server re-checks every event against the desk rules. Desk syncs in the background; file `vamsha.db` (gitignored). Vercel has no durable disk: there the store is off and the desk says so. |
| Nadakacheri step (café worker applies for the family tree certificate) | `core/filing.mjs`, desk panel | Family's heir list → affidavit draft → application number and status → issued certificate checked against the list (high flag on a difference). Portal login model for cafés: **confirm**. |
| Filing pack (application draft in the shape of the KLR s.128 report, heirs' declaration, papers list) | `core/filing.mjs` (`filingPdf`) | Draft only, "confirm the current form". NOT FOR FILING unless triage is GREEN. No shares. |
| Tracker with rejection recovery | `core/tracker.mjs` | Filing refused unless the case is cleared and an ack no. is typed. Rejection reason → fix plan by keyword; unknown reason → a person. Sakala 40 working days from S-SAKALA. |

**Law sources:** new sections in `core/law.mjs` marked `confirm: true` (HSA s.15/s.30, KLR s.136, Registration Act s.17, RBD Act s.13, BSA s.111, HMGA s.8, personal law) are listed in `docs/sources.md` but were **not re-read** (indiacode.nic.in and prsindia.org are blocked here). The desk shows "(confirm)" next to each. A person must open each link and remove the flag.

**Hosts this environment needs for the live layer:** landrecords.karnataka.gov.in, rdservices.karnataka.gov.in (and indiacode.nic.in, prsindia.org to verify law text).


## 19 Dec 2026 update (session ccr-8f365785-uk559s)
- **The plan to win:** `docs/winning-plan.md` / `.pdf`. It covers the problem with data, what software can and can't solve, the competitor matrix from their code, the 9-step pipeline, flowcharts, the GREEN/AMBER/RED/BLACK decision tree, cases C1–C18, the 9 criteria to 9/10, and the keys needed.
- **Repo map:** `docs/repo-map.md`. **Research:** `docs/research/` (competitors, government process, real Kannada documents; the government and reading-tech notes were partly taken from search-result snippets, so check them before using).
- **First number on real pages:** `node bench/real-pages.mjs <dir>`. Stock Tesseract `kan` on 10 real MILE-IISc printed pages: CER 6.83%, WER 29.44%. The pages are not committed because they carry no licence.

Updated 15 Dec 2026, 12:45 IST. Branch `claude/sleepy-ptolemy-gj80tr`. This is **Vamsha 2.0**, rebuilt after the mentor
review; the plan is `docs/v2-design.md`. Prototype deadline **15 Dec 2026, 23:59 IST** (submit by 22:30).
**Never submit on HackCulture from a session; Ishaan submits.**

## What v2 is
The JanAI Café operator's desk for an inheritance case. It reads Kannada and English papers in the browser (Tesseract),
suggests a value only when every word is confident and the format is valid, gates old or garbled pages for a person,
diffs the family's RTC against the official copy the operator fetched, stamps every result "true as of" a time that
expires in 72 h, and needs a second person for anything risky. Four Lyzr agents (reader, skeptic, will checker,
explainer) can only make a case stricter. No share calculation, no voice input, no lender file.

## State
| Part | State | Where |
|---|---|---|
| Design (approved) | done | `docs/v2-design.md` |
| Rules R1–R8 in code | done | `core/case.mjs` (event log → flags → status), `core/ocr.mjs`, `core/fields.mjs` |
| Desk | done | `web/app.html`, `web/js/desk.js` (open `/app`) |
| Landing page | done | `web/index.html`, `web/js/site.js`, `web/css/v2.css` |
| Synthetic papers (23 page images) | done | `npm run papers` → `web/papers/`, `test/fixtures/ocr.json` |
| Tests | 34 of 34 pass (19 v2 rules + 15 from Keshav's modules) | `npm test` |
| Self-test | 18 of 18 pass, on the site and the desk | `npm run selftest` |
| Benchmark (real OCR, 180 pages) | 0 of 1,410 suggestions wrong; 225 sent to a person; 30/30 forgeries; 0/60 false flags; 20/20 old pages gated | `npm run bench` → `docs/benchmark.md` |
| Sources (every figure and legal claim) | done | `docs/sources.md` |
| Deck (12 slides) | done | `submission/Vamsha-Tech4Bharat-2026.pdf`, source `submission/deck/deck.html`, `node scripts/deck.mjs` |
| Form text, demo script, README | done | `submission/` |
| Static build | done, checked in a browser | `npm run build` → `dist/` |
| Lyzr | **live, 16 Dec**: four v2 agents created in the Lyzr account (named `vamsha-*-v2`), one full case run through them; screenshot `submission/img/desk-lyzr-live.png` | `core/agents.mjs`, `scripts/lyzr-provision.mjs` |
| Deploy | static build pushed to branch `gh-pages`; **GitHub Pages must be switched on once** (Settings → Pages → Deploy from a branch → `gh-pages` / root) → https://keshav-kr-agrawal.github.io/Vamsha/ . Server with live Lyzr (Render) not deployed | steps below |
| v1 material | kept for the record | `docs/v1/`, `docs/round1/` |

## Vercel (production host)
The Vercel project `vamshaa` deploys this repo on every push to `main`. `vercel.json` sets the build to `npm run build` and
serves `dist/`, and `api/health.js`, `api/agent/[job].js` and `api/selftest.js` are Vercel functions that call Lyzr
server-side. In Vercel → Project → Settings → Environment Variables, set `LYZR_API_KEY` (the real key) and
`LYZR_AGENT_IDS` (below), then redeploy. Check `/api/health`: it should say `"agents":"lyzr"`.

## Run it
```
npm install           # only tesseract.js, used by the OCR scripts and the benchmark (the desk uses the vendored copy)
npm start             # http://localhost:8080 (site) and /app (desk)
npm test
npm run selftest
npm run bench         # about 2-3 minutes
npm run build         # dist/
node scripts/deck.mjs # rebuild the deck PDF
```

## Keys and accounts Ishaan must provide
| Key / account | Unlocks | How |
|---|---|---|
| **Lyzr API key** | The four real Lyzr agents; the desk then says "Lyzr agent vamsha-…" instead of "local (no Lyzr key)" | `LYZR_API_KEY=… node scripts/lyzr-provision.mjs`, then set `LYZR_API_KEY` and the printed `LYZR_AGENT_IDS` on the server. Never commit. |
| **Cloudflare** (Pages) | Free public link; desk and self-test run fully in the browser with local agents | Deploy A |
| **Render** | Server with live Lyzr agents | Deploy B |
| GitHub visibility | Judges can read the code | Make `keshav-kr-agrawal/Vamsha` public, or add the judges |

## Deploy
**A. Static (5 min):**
```
npm run build
npx wrangler login
npx wrangler pages deploy dist --project-name vamsha
```
**B. Server with Lyzr (15 min):** Render → New → Blueprint → this repo (`render.yaml`) → set `LYZR_API_KEY` and
`LYZR_AGENT_IDS` → deploy → open `/api/selftest` and check `"pass": true`. Or Docker:
`docker build -t vamsha . && docker run -p 8080:8080 -e LYZR_API_KEY=… -e LYZR_AGENT_IDS='…' vamsha`.

Then paste the live link into `submission/form-text.md`, `submission/README.md`, `README.md` and the last slide of
`submission/deck/deck.html` (replace `[deployed URL]`), and run `node scripts/deck.mjs`.

## What is simulated (also stated in the desk's banner)
- Every paper is synthetic and says so. No real person's land.
- The official RTC copy is simulated; in real use the operator fetches it from the land records portal.
- Identity clips are recorded with the real camera but compared by a person; no face match.
- Without a Lyzr key, local agents stand in and are labelled.

## Left to do today (Ishaan)
1. Lyzr: done. Agent ids (not secret): `LYZR_AGENT_IDS='{"reader":"6b22cf0156bc823e55abfdc1","skeptic":"6b22cf018c744df3c9e518a3","will_checker":"6b22cf01fed9a4ee464226c4","explainer":"6b22cf0156bc823e55abfdc3"}'`.
   On Render, set these and the real `LYZR_API_KEY`. In this cloud session the key is a proxy-injected network secret, so
   scripts here run with `LYZR_API_KEY=proxy-injected NODE_USE_ENV_PROXY=1`. The six v1 agents (13 Dec) are still in the account, unused.
2. Switch on GitHub Pages (above). Links are already in the form, READMEs and deck. To update the site: `npm run build`, then push `dist/` to `gh-pages`. Optional: Render for live Lyzr online.
3. Record the video from `submission/demo-script.md` (about 2:50). Show only what the screen does.
4. Fill team details in `submission/form-text.md`; make the repo public or share it.
5. Submit on HackCulture yourself by 22:30 IST.

## Keshav's branch `keshav/three-hard-questions` (merged 15 Dec)
Built on v1, so it was merged like this:
- **Kept, in `core/`, with tests:** `attest` (SHA-256, freeze, timestamp request), `capture` (page states), `chain` (30-year
  chain from EC rows), `deed` (deed parts, s.57 certified-copy application), `glossary` + `script` (obsolete Kannada,
  attestation sheet), `ledger` + `publicrecords` (tamper-evident claim ledger, manual/stub adapters), `tenure` (PTCL,
  Inam and other flags). `core/fraction.mjs` came back for ledger/chain, which only compare shares as written; the R4 test
  now enforces that.
- **Not carried over:** his edits to v1 files that v2 removed (`pipeline`, `reader`, `verifier`, `plan`, `fixtures`,
  `web/js/app.js`, `scripts/local.mjs`, `bench/chaos.json`) and his v1 benchmark changes. They remain on his branch.
- Two tests that ran through the v1 pipeline were rewritten to call the modules directly.
- **Not yet wired into the desk.** Next step: show tenure flags and glossary hits as desk flags, and hash each case export.
- Watch: `deed.mjs` fills a missing book number with "Book I" and `ledger.mjs` treats a missing share as "1". Both are
  assumptions; under R1 they should become flags before they reach the desk.

## Decisions to keep
- No Raspberry Pi: OCR already runs offline in the browser; a Pi 3 is slower; fraud is stopped by the diff and two people.
- Never compute shares. Never take voice as input. Never let an agent clear or approve anything.
- Old-script or garbled pages are gated whole; misread names are caught by format checks, not trusted on confidence.

## Lessons for the next session
- Tesseract gives high confidence to wrong answers (ೞ read as ಲ at 93%; Latin names read as digits). Confidence alone is
  not a gate; the line minimum, the garbled-letter check and per-field format checks are what made 0 wrong.
- Long benchmark runs need to go in the background (over 2 minutes).
