# Vamsha

**The land is the family's, but the record still names a man who died, and until it changes they can't borrow on it, sell it or claim a scheme.** About 48 lakh owners named on Karnataka's land records have died without the land moving to their heirs ([source](./docs/sources.md)). Vamsha is a voice-first case worker in Kannada that reads the record, finds what blocks it, works out who inherits and how much, and refuses to send a file to a lender until code has checked every line.

Tech4Bharat 2026 · Theme 1, Real Estate and Land · Statement 1.2 · built on Lyzr agents.

## For the jury

| | |
|---|---|
| **The number** | **0 of 140** flawed files reached a lender in our 240-case benchmark, while **100 of 100** clean files went through ([benchmark](./docs/benchmark.md)) |
| **What it does when it fails** | It refuses, says why, and cites the line: shares that add up to 5/4 are stopped and the law's 1/5 each is shown instead. Kill the worker mid-case and nothing is lost or sent twice ([chaos](./bench/chaos.json)). If a Lyzr agent is down, a labelled local fallback takes the hop and the trace says so. |
| **Live link** | *Paste after deploy (see [HANDOFF](./HANDOFF.md)).* Locally: `npm start`, then http://localhost:8080 and http://localhost:8080/app.html |
| **Check it yourself in one click** | "For the jury" in the app opens the self-test: a good case and a bad case through every stage, in about a second. `GET /api/selftest` returns the same as JSON. |

![The case desk refusing a file whose shares add up to 5/4](./submission/img/app-refused.png)

Everything in the demo is synthetic and says so on line 1 of every document. The revenue office, the lender's inbox and the co-heirs' replies are simulated. No real person's land is shown.

## Run it in ten minutes

Node 22 or newer. There is nothing to install: the code has no runtime dependencies.

```bash
git clone https://github.com/Ishaan-Gpt/gavs-hackathon && cd gavs-hackathon
```
```bash
npm run local      # every stage, for all six demo cases, in the terminal
```
```bash
npm test           # 14 tests
```
```bash
npm run bench      # the 240-case benchmark → docs/benchmark.md
```
```bash
npm run chaos      # kill -9 the worker mid-case, then take two agents down
```
```bash
npm start          # site, case desk and API on http://localhost:8080
```

To run the six agents on Lyzr, set `LYZR_API_KEY`, run `node scripts/lyzr-provision.mjs`, and set the `LYZR_AGENT_IDS` it prints. Without a key the same stages run locally, and every hop in the trace says which one ran.

## Why Lyzr is load-bearing

| What the family needs | What does it | Lyzr part |
|---|---|---|
| Someone to read a Kannada RTC and say which line every fact comes from | `vamsha-reader` | Agent with a structured output; each field returns `{value, doc, line}` |
| A conversation in Kannada, not a form | `vamsha-interviewer` | Agent (and Lyzr Voice for the phone channel) |
| The right application, papers, office and days | `vamsha-caseworker` | Agent with case memory: `session_id` is the case id |
| Co-heirs asked in their own language, and a stop if one says no | `vamsha-coheir` | Agent, approval-gated |
| A returned application read and re-planned weeks later | `vamsha-followup` | Agent with the same case memory |
| A value a lender can trust | `vamsha-valuer` | Agent, range plus confidence, leaning low |
| A promise that the model can't push a wrong share through | **the verifier** | Deliberately *not* an agent: plain code the agents cannot override |

## How it works

```
voice / photo ──► reader ──► interviewer ──► VERIFIER (code) ──► case plan ──► co-heir consent ──► valuer ──► lender file
                 (Lyzr)       (Lyzr)          8 checks, exact       (Lyzr)          (Lyzr)            (Lyzr)      once only
                                              fractions, cites
                                              every line
```

The verifier checks that every finding cites a real line, that the required papers are there, that one survey number and one set of extents (1 acre = 40 guntas) run through every document, that the owner is the same person across Kannada and English spellings, that dates run in order, that every heir on the family tree certificate is in the case, and that the shares follow the Hindu Succession Act and add up to exactly one. Shares are exact fractions, not decimals. A co-heir who says no stops the case before anything is filed.

Every stage writes to a case log, so a case picks up where it stopped after a crash, a stage is never run twice, and the lender file is delivered once.

## Why this stack

| Option | Why not |
|---|---|
| **Chosen: zero-dependency Node, the same modules in the server, the tests and the browser** | One verifier, run everywhere. The static build runs a whole case in the judge's browser with no server, and the chaos test can kill a real process. Nothing to install. |
| Python (FastAPI) + React | Two languages means the browser demo would need its own copy of the verifier, or a server that is always up. |
| Next.js on a serverless host | Good for the site, but serverless functions don't keep a worker you can kill and resume, which is the thing the chaos test proves. |

## Limits, plainly

- **No app can prevent a second paper sale.** Vamsha cannot stop a seller from executing two paper deeds; it records claims in a tamper-evident ledger, reconciles them against typed-in or stubbed public records (EC, CERSAI, e-Courts), and refuses to send any conflicting or unverified file to a lender.
- **What is real:** the append-only SHA-256 claim ledger and conflict rules, 30-year chain-of-title checks, manual public-record reconciliation logic, historical Kannada script normalisation and glossary, four-state reading model and bilingual attestation sheet, deed anatomy and s.57 certified-copy application, all 18 deterministic verifier checks, and the refusal.
- **What is fixture or manual:** all records in the demo are synthetic (`core/fixtures.mjs`). The EC, CERSAI, e-Courts, Nadakacheri/sub-registrar, lender inbox, and co-heirs' replies are simulated or manual-entry. Licensed timestamps require `TSA_URL` (without it, the label is `hash: yes, licensed timestamp: no`).
- **Out of scope:** preventing a double sale, adjudicating title (ownership decisions stay with the revenue authorities and courts), palm-leaf manuscripts, documents before ~1900, non-Kannada scripts (e.g. Marathi/Urdu records), handwriting recognition accuracy claims without a consented annotated dataset, and automatic translation of legal effect.
- One succession rule set: Hindu Succession Act, male intestate, separate property. Other cases are routed to a person.
- The value range uses illustrative guidance values and comparable sales.

## Rubric

| Criterion | Where to look |
|---|---|
| Architecture | `core/pipeline.mjs` (stages, case log, deliver-once), `core/agents.mjs` (Lyzr), the diagram above |
| Quality of AI | Six agents, each with one job; the verifier that keeps them honest (`core/verifier.mjs`) |
| Working prototype | The case desk, the self-test button, `npm run local` |
| Innovation | The refusal: a file the code can't prove never reaches a lender, and the law's shares are shown instead |
| Problem relevance | 48 lakh dead owners still on the record ([sources](./docs/sources.md)) |
| Market | Lenders, banks, NBFCs and cooperatives, who turn away land they can't verify, while half of farm households are in debt (50.2%, NSO, [sources](./docs/sources.md)) |
| Business model | Lenders pay per complete file; families pay little or nothing; operators earn per case |
| Scalability | Same agents and verifier; each state adds a reading adapter and its rules |
| Job creation | Document writers and JanAI Café staff become paid operators |

More: [positioning](./docs/positioning.md) · [sources](./docs/sources.md) · [website reference map](./docs/web-reference.md) · [deck](./submission/Vamsha-Tech4Bharat-2026.pdf) · [demo script](./submission/demo-script.md)
