# HANDOFF (keep current)

Updated 12 Dec 2026 by the unattended build session. Branch `claude/tender-cori-vzqcqp`, PR into `main`:
"Vamsha: final prototype, site and submission package". Prototype deadline **15 Dec 2026, 23:59 IST** (submit by 22:30).
**Never submit on HackCulture from a session; Ishaan submits.**

## State
| Part | State | Where |
|---|---|---|
| Positioning | done | `docs/positioning.md` |
| Sources (every figure opened) | done | `docs/sources.md` |
| Core: synthetic records, cited reader, verifier, exact heir shares, plan, value range, lender PDF, follow-up | done | `core/` |
| Tests (14) | pass | `npm test` |
| Benchmark | 0 of 140 flawed sent, 100 of 100 clean through, 100 of 100 misreads caught | `npm run bench` → `docs/benchmark.md` |
| Chaos | PASS: 6 × kill -9, 40 cases, 0 lost, 0 doubled; agents down → labelled fallback | `npm run chaos` → `bench/chaos.json` |
| Self-test | PASS, endpoint + button on the site and in the app | `npm run selftest`, `GET /api/selftest` |
| Local mode | done | `npm run local` |
| Website (landing) | done, measured on Farm Minerals (Awwwards SOTD 19 Feb 2026) | `web/index.html`, `docs/web-reference.md` |
| App | done | `web/app.html` |
| Lyzr | **adapter + provisioning script done; not run live (no key here)** | `core/agents.mjs`, `scripts/lyzr-provision.mjs` |
| Deploy | **not deployed: no Vercel/Cloudflare/Render credentials in this environment** | steps below |
| Submission package | done | `submission/` |

## Run it
```
npm test              # 14 tests: share maths, name matching, verifier on 240 cases, pipeline, chaos-in-process
npm run local         # one command, no installs: every stage message for all six cases
npm run bench         # benchmark → docs/benchmark.md, bench/results.json
npm run chaos         # kill -9 test → bench/chaos.json
npm run selftest      # good + bad case through every hop
npm start             # http://localhost:8080 (site, app, API)
npm run build         # dist/ = static site + app that runs the stage code in the browser
```
Node 22+ only. No `npm install` needed: zero runtime dependencies (GSAP, Lenis and the Anek Kannada font are vendored in `web/`).

## Keys and accounts Ishaan must provide (and what each unlocks)
| Key / account | Unlocks | Where it goes |
|---|---|---|
| **Lyzr API key** (Lyzr Agent Studio; event credits) | The six real Lyzr agents (reader, interviewer, caseworker, coheir, followup, valuer): reading free-form and photographed RTCs, real Kannada conversation, PII guardrails, session memory per case. Turns "local agent (no Lyzr key)" in every trace into "Lyzr agent vamsha-…". | Env `LYZR_API_KEY`, then run `LYZR_API_KEY=… node scripts/lyzr-provision.mjs` and set the printed `LYZR_AGENT_IDS` on the host. Never commit. |
| **Lyzr Voice Agent** (same account) | The phone channel: Kannada speech in and out on a basic phone (Pipeline engine: STT → LLM → TTS) instead of the browser's speech APIs. | Agent Studio → Voice; point it at `vamsha-interviewer`. |
| **Speech provider (optional)**: Sarvam, Bhashini or Google STT/TTS key | Better Kannada speech in the browser demo than the Web Speech API (which has no Kannada voice on many devices). Not wired yet; the app already labels when it falls back to English speech. | Would be a server env key; ask a session to wire it. |
| **Cloudflare account** (Pages) | A free public URL for the static site + app (`dist/`), runs fully in the browser, no key needed for the demo. | `npx wrangler login` then the command below. |
| **Render (or Railway/Fly) account** | The server build with `/api/*` and live Lyzr agents. | Connect the repo; `render.yaml` is ready; add the two Lyzr env vars. |
| GitHub repo visibility | Judges can read the code. The repo is **private** now. | Make public, or add the judges, before submitting. |

## Deploy steps (exact)
**A. Static site + app (5 minutes, Cloudflare Pages):**
```
npm run build
npx wrangler login
npx wrangler pages deploy dist --project-name vamsha
```
The URL is `https://vamsha.pages.dev` (or the name Cloudflare gives). The app runs the stage code in the browser and says so in its header.

**B. Server with Lyzr (15 minutes, Render):** New → Blueprint → this repo (uses `render.yaml`) → set `LYZR_API_KEY` and
`LYZR_AGENT_IDS` → deploy → open `https://<name>.onrender.com/api/selftest` and check `"pass": true` and that hops say "Lyzr agent".
Or with Docker anywhere: `docker build -t vamsha . && docker run -p 8080:8080 -e LYZR_API_KEY=… -e LYZR_AGENT_IDS='…' vamsha`.

After deploying, paste the live link into `submission/README.md` (first table), `submission/form-text.md` and the deck
(slide 10), then rerun `node submission/deck/build.cjs` (see below).

## What is mocked (also on the site and in the app)
- All records and people are synthetic (`core/fixtures.mjs`), marked SYNTHETIC on line 1 of every document.
- The Nadakacheri / revenue office, the lender inbox and co-heirs' replies are simulated; no government or bank system is called.
- Without a Lyzr key a local fallback stands in for the six agents; it only understands the synthetic text layout.
- Guidance values and comparable sales are illustrative.
- The inheritance-mutation document list is common practice, not a government-published list (`docs/sources.md`).

## Left to do before 15 Dec, 23:59 IST (Ishaan)
1. Lyzr key → provision → one live run; screenshot the trace showing "Lyzr agent vamsha-reader" etc. (30 min)
2. Deploy A (and B if Lyzr works); paste links (20 min).
3. Record the demo video from `submission/demo-script.md` (2:50–2:58) and upload (60 min).
4. Fill team names/colleges in `submission/form-text.md`; make the repo public or share it.
5. Submit on HackCulture yourself by 22:30 IST.
6. Field evidence for the finale (27 Dec): one consented family story, a branch manager's view on the file, 10+ real RTCs to measure the reader.

## Lessons for the next session
- The tension/turn/depth scenes are CSS sticky + scrubbed ScrollTriggers (no pins), as measured on the reference; keep it that way.
- `em` on positioned big-type elements is the element's own size: use `var(--m)` for margins.
- SVG presentation attributes don't take `var()`: use `style="fill:var(--x)"`.

## 13 Dec 2026: website redesigned to match the film
- Landing (`web/index.html`, `web/js/site.js`, `web/js/world/*`): one fixed WebGL canvas, ten scroll chapters, a toon-shaded Karnataka cast (Mahesh, Gowramma, Lakshmi, the officer, the helper, the lender), real numbers from the stage code. Falls back to a flat page with no WebGL or reduced motion (`?gl=force` overrides for testing, `?gl=off` forces the fallback).
- Dashboard (`web/app.html`, `css/app-film.css`, `js/world/strip.js`): film palette and card style; a small 3D cast strip reacts to `vamsha:stage` events from `app.js` (idle, answer, checking, ready, refused, stopped).
- Palette and type come from the film: see `web/css/tokens.css`. `server.mjs` now gzips text assets.
- Still to do: a tree-shaken three.js bundle (the vendored build is the whole library, 748 KB), poster fallbacks, a phone pass on the story.
- The film itself lives in the gitignored `studio/` (third-party engine, licence unchecked): do not publish its code.

## 13 Dec 2026: pitch film re-directed (Ricks Clips grammar)
- `film/js/shots.js` rewritten: 58 shots (avg 2.9 s), one eased move per shot, 3 whips, 9 short dissolves, no flashes/shake (one settle on REFUSED). Rules in `film/DIRECTION.md`.
- `film/js/captions.js`: calm phrase captions in a lower-third pill. `film/js/main.js`: dissolve + soft whip transitions, handheld breath. `film/js/world/chars.js`: elbows, tapered limbs, slower acting. `film.js` rebuilt. `audio.js` untouched.
