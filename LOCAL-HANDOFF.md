# Local handoff: run Vamsha on your own machine and take it to 9/10

Written 19 Dec 2026. Branch `ccr-8f365785-uk559s`, which includes the full build from `build/implementation-plan`.
With a fresh `npm install` on this branch, all 88 tests and all 22 self-test checks pass.

Your own machine fixes three things the cloud session couldn't do:
- It can reach the Karnataka portals, Lyzr, Sarvam and Bhashini from an Indian network.
- It can hold your API keys in a local `.env` file.
- It has the private skills in `.claude/` (hackathon-winner, ishaan-ui, author-english), which aren't in the public repo.

## 1. Set it up (10 minutes)
Install Node.js 22.5 or newer first. `node:sqlite` needs it; check with `node --version`.

```bash
git clone https://github.com/keshav-kr-agrawal/Vamsha.git
cd Vamsha
git checkout ccr-8f365785-uk559s
npm install
npm test            # expect: 88 pass, 0 fail
npm run selftest    # expect: SELF-TEST PASS (22 checks)
cp .env.example .env   # fill in keys as you get them; never commit .env
set -a; . ./.env; set +a; npm start
```

On Windows PowerShell, set each variable with `$env:NAME="value"` instead of the `set -a` line.

Then open **http://localhost:8080/app**. That's the desk: triage, heir checklist, Nadakacheri, filing, consent, tracker, value and lender file, plus the original three columns.

## 2. What's real, and what isn't yet
| Part | Real now | Waiting on |
|---|---|---|
| Triage (GREEN / AMBER / RED / NO PATH) with the law cited, heir checklist, maker-checker, 72 h expiry, case log, SQLite store, filing pack, tracker, value range, lender PDF + QR | Yes | — |
| Live Bhoomi RTC, mutation extract, e-Chawadi | Code done; `VERIFIED = false` | One real request per source from your network (step 3 below) |
| Lyzr manager + 8 sub-agents | Code done; runs on the local fallback | Your Lyzr key, plus provisioning (step 2) |
| Reader A (Sarvam Vision), reader B (Bhashini handwriting) | Agreement check is done; the adapters are not yet checked against the real APIs | Keys (step 4) |
| Aadhaar eSign | Sandbox only, labelled | An eSign provider contract (step 7) |
| Accuracy on real land papers | Only the 10 printed book pages so far (6.83% character error) | Your 3 real papers, then Real-50 (step 5) |
| Law sections marked "(confirm)" | Listed in `core/law.mjs` and `docs/sources.md` | Re-read on indiacode.nic.in (step 6) |

## 3. The road to 9/10, one step at a time
Do them in this order. Each step says what **you** do and what **Claude** (local Claude Code in this folder) does.

| # | Step | You | Claude | Criterion it lifts |
|---|---|---|---|---|
| 1 | Run it locally | Section 1 above | — | Prototype |
| 2 | Lyzr live | Put `LYZR_API_KEY` in `.env` | Provision the 8 new agents (`LYZR_ONLY=manager,intake,records,law_router,planner,consent,tracker,lender_writer node scripts/lyzr-provision.mjs`), merge the ids into `LYZR_AGENT_IDS`, confirm `/api/health` says lyzr, run one full case | Architecture, Quality of AI |
| 3 | Live government records | Give one real survey number and village (your family's) | Run one request per source, check the parse, set `VERIFIED = true` in `core/records.mjs`, and turn the RTC into an `official_rtc` paper | Prototype, Innovation |
| 4 | Two real readers | Get a Sarvam key and a Bhashini (ULCA) userID + key | Check the endpoints and response shapes in `core/readers.mjs`, then run both readers on a page | Quality of AI |
| 5 | Real papers, real numbers | Photograph your 3 papers (current RTC, old handwritten mutation entry, old deed), each 3 times. Have two people type each page. | Run `node bench/real-pages.mjs`, extend it to field accuracy for both readers, and put the numbers in `docs/benchmark.md` and the pitch page's yellow boxes | Quality of AI, Relevance |
| 6 | Law confirmed | — | Re-read every "(confirm)" section on indiacode.nic.in and drop the flag | Relevance |
| 7 | Real signatures | Sign up for an eSign provider's sandbox (a licensed CA) | Wire the CCA eSign API into `core/esign.mjs` | Innovation, Prototype |
| 8 | Market proof | Call 3 JanAI Café operators: their price per case, their pain, and a quote they agree to share | Put the quotes and unit economics in the deck | Market, Business, Jobs |
| 9 | Deploy + video | Create a Render account (the server needs disk for SQLite) | Deploy with `render.yaml`, record the demo from `docs/pitch-full-product.html` | Prototype |
| 10 | Self-score | — | Score all 9 criteria with the hackathon-winner skill; fix anything under 9 | All |

## 4. Paste this into Claude Code on your machine
> Read LOCAL-HANDOFF.md, HANDOFF.md, docs/winning-plan.md and docs/pitch-full-product.html. We're taking Vamsha to 9/10 on all nine Tech4Bharat criteria. Use the hackathon-winner skill in .claude/skills. Follow the table in LOCAL-HANDOFF.md section 3, one step at a time. Before each step, tell me exactly what I must do and what you will do, then do your part and show me the result. Never make up numbers or claim a feature works until it has run. Keep anything simulated labelled. Commit after each step.

## 5. Never
- Never commit `.env` or any key.
- Never submit on HackCulture from a session; Ishaan submits.
- Never show a feature on stage that hasn't run on your machine.
- Never put a number on a slide that didn't come from `bench/` or `docs/sources.md`.
