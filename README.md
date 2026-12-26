# Vamsha 2.0

**A checking desk for inheritance land papers in Karnataka. It reads the papers, says clearly what it cannot read,
compares them with the government record, and lets nothing go forward until two people have checked it.**

Tech4Bharat 2026 · Theme 1, Real Estate and Land · Problem statement 1.2 · AI partner: Lyzr

| | |
|---|---|
| **Live site** | https://keshav-kr-agrawal.github.io/Vamsha/ (desk: [/app.html](https://keshav-kr-agrawal.github.io/Vamsha/app.html)) |
| **Full description** (English + ಕನ್ನಡ) | [PROJECT-DESCRIPTION.md](PROJECT-DESCRIPTION.md) |
| **Demo video script** | [submission/demo-script.md](submission/demo-script.md) |
| **Deck** | [submission/Vamsha-Tech4Bharat-2026.pdf](submission/Vamsha-Tech4Bharat-2026.pdf) |
| **Design and proof** | [docs/v2-design.md](docs/v2-design.md) · [docs/benchmark.md](docs/benchmark.md) · [docs/sources.md](docs/sources.md) |

![The Vamsha desk](submission/img/desk-read.png)

## The problem
When a farmer dies, his name often stays on the land record (RTC / *pahani*) for years. About **48 to 52 lakh** dead
landowners are still on Karnataka's records (Revenue Department figures in the press, [sources](docs/sources.md)).
Until the name changes, the family cannot borrow against the land, sell it fairly, or get schemes. The papers they
bring are often old, hard to read, or fake. An AI tool can now make a real-looking RTC in a minute.

## The solution
Vamsha is the desk of the **JanAI Café operator**, the first person who sees these papers.

1. **Read:** reads Kannada and English in the browser (Tesseract).
2. **Doubt:** if it is not sure, it says "a person must read this" and guesses nothing.
3. **Approve:** the operator approves or types every value, and her name is recorded.
4. **Compare:** the family's RTC is checked against the official RTC from the portal. Any difference is a red flag
   no one can clear. That is how fakes are caught.
5. **Cross-check:** death certificate, family tree and will. Do names, survey number and land size match?
6. **Identity:** a 15-second video (turn the head, read a random phrase), like bank video KYC, reviewed by a person.
7. **Second person:** risky items need a different person, with a written reason.
8. **Result:** "CLEARED" or "NOT CLEARED", **true as of** a time, and it **expires after 72 hours**, because land
   can be sold tomorrow.

**What Vamsha never does:** guess a value, divide land, approve a will or an identity, judge a paper by its looks,
or decide who owns the land.

> **ಕನ್ನಡದಲ್ಲಿ:** ರೈತರು ತೀರಿಕೊಂಡ ನಂತರವೂ ಪಹಣಿಯಲ್ಲಿ ಅವರ ಹೆಸರೇ ಇರುತ್ತದೆ. ವಂಶ JanAI Café ಆಪರೇಟರ್‌ಗೆ ಕುಟುಂಬದ
> ಕಾಗದಗಳನ್ನು ಪರಿಶೀಲಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ: ಓದುತ್ತದೆ, ಓದಲು ಆಗದಿದ್ದರೆ ಹೇಳುತ್ತದೆ, ಸರ್ಕಾರಿ ಪಹಣಿಯ ಜೊತೆ ಹೋಲಿಸಿ ನಕಲಿಯನ್ನು
> ಹಿಡಿಯುತ್ತದೆ. ಇಬ್ಬರು ವ್ಯಕ್ತಿಗಳು ಒಪ್ಪುವವರೆಗೆ ಯಾವುದೂ ಮುಂದೆ ಹೋಗುವುದಿಲ್ಲ. ಭೂಮಿಯನ್ನು ಹಂಚುವುದಿಲ್ಲ, ಊಹಿಸುವುದಿಲ್ಲ.
> ವಿವರ: [PROJECT-DESCRIPTION.md](PROJECT-DESCRIPTION.md#ಕನ್ನಡದಲ್ಲಿ-ವಂಶ-20).

## Why "2.0"
A mentor broke our first version. It accepted an AI-made fake RTC, its checks never expired, it misread old
Kannada with confidence, it split land equally (a will can give land to anyone), it took voice as proof, and its AI
made decisions. Version 2 fixes each of these with a rule in the code and a test. See [docs/v2-design.md](docs/v2-design.md).

## Lyzr AI agents
| Agent | Job | Limit |
|---|---|---|
| `vamsha-reader` | Second reader of each paper | If it disagrees, the value goes to a person |
| `vamsha-skeptic` | Lists what to double-check | Can only add checks |
| `vamsha-will-checker` | Lists witnesses and gifts exactly as written | Marks nothing, calculates nothing |
| `vamsha-explainer` | Short note for the family in Kannada and English | Uses only the open flags; operator reads it first |

**AI can make a case stricter, never looser.** No agent can approve or clear anything.

**How they are connected:**
```
Browser (desk) ──► Vamsha server (server.mjs) ──► Lyzr Agent API (agent-prod.studio.lyzr.ai)
                   POST /api/agent/<job>            POST /v3/inference/chat/   (x-api-key, session per case)
```
The key stays on the server and never reaches the browser. The server needs `LYZR_API_KEY` and `LYZR_AGENT_IDS`
(template: [.env.example](.env.example)). `node scripts/lyzr-provision.mjs` creates the four agents and prints their
IDs. Lyzr ran live on 16 Dec 2026 ([screenshot](submission/img/desk-lyzr-live.png)). Without a key, built-in agents
run and the screen says "local". The GitHub Pages site has no server, so it always uses the built-in agents.

## What we measured
Real OCR on 180 test pages ([details](docs/benchmark.md)):
- **0 wrong** out of 1,410 values Vamsha suggested on its own. **225** values were sent to a person instead of guessed.
- **30 / 30** fake copies caught. **0 / 60** genuine copies wrongly flagged.
- **20 / 20** old, faded pages handed to a person, with nothing guessed.
- **35 tests** and an **18-step self-test** pass. The self-test runs in one click on the site.

## Business model
JanAI Cafés and document writers pay a small fee **per case**. It protects them from fake papers and rework. The
family pays little or nothing. Banks and revenue offices can rely on the signed two-person record. A new state adds
its own paper layouts and rules, and everything else stays the same.

## Run it
Node 22 or newer.
```bash
npm install
```
```bash
npm start
```
Open http://localhost:8080 (site), http://localhost:8080/cafe (the café worker's desk, Kannada first; add `?demo=1` to practise with sample answers) and http://localhost:8080/app (the detailed reviewer's desk). With Lyzr:
```bash
cp .env.example .env
```
```bash
set -a; . ./.env; set +a; npm start
```
Other commands:
```bash
npm test          # 35 tests
npm run selftest  # five demo cases through every rule
npm run bench     # the OCR benchmark (about 3 minutes)
npm run build     # dist/: static site, used for GitHub Pages
```

## Project layout
| Path | What it is |
|---|---|
| `core/case.mjs` | The rules: case log, flags, two-person rule, expiry, re-check |
| `core/ocr.mjs`, `core/fields.mjs` | Reading confidence check and value format checks |
| `core/agents.mjs` | The four Lyzr agents and their safe built-in versions |
| `core/papers.mjs`, `scripts/make-papers.mjs` | The synthetic test papers |
| `core/ledger.mjs`, `chain.mjs`, `deed.mjs`, `glossary.mjs`, `tenure.mjs` | Extra checks (claim ledger, 30-year chain, deed s.57, old Kannada, tenure flags); not yet shown on the desk |
| `web/` | Front page (`index.html`), scroll story (`story.html`), café desk (`cafe.html`), checking desk (`app.html`), self-test you can watch (`selftest.html`). All in Kannada or English, one switch |
| `server.mjs` | Small Node server: site, desk, `/api/agent/*`, `/api/selftest` |
| `test/`, `bench/` | Tests and benchmark |

## What is real and what is not
- **Real:** reading, doubt check, approvals, flags, two-person rule, expiry, re-check, will checklist, signature
  comparison, video capture, desk report, audit log, Lyzr agents, tests and benchmark.
- **Made up for testing:** every paper, name and survey number. Each page says SYNTHETIC.
- **Simulated:** the official RTC copy. In real use the operator downloads it from the land records portal.

Vamsha helps a desk check papers. Who owns the land is decided by the revenue office and the courts.
