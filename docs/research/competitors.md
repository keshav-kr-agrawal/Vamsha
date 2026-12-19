# Tech4Bharat 2026, PS 1.2: competitor code audit (19 Dec 2026)

Method: every repo shallow-cloned into `/tmp/claude-0/s/212919032980/scratchpad/comp/` and the code read (not only READMEs). "Real" = working code that calls a real service or model. "Simulated" = code exists but returns canned or fixture data. "Claimed" = in the README or deck only, or the code is missing. "None" = absent. Anything I did not verify is marked *(unverified)*. I did not run the competitors' test suites. Test counts are `def test` / `test(` occurrences I grepped (parametrised totals can be higher).

Last commits: pauti-mitra 19 Dec 01:12 IST (active daily) · gharsetu-ai 19 Dec 10:38 IST (PS 1.1) · khata-saathi (aditee-eng) 16 Dec · bhoomisetu 30 Nov · nilam-trace 19 Nov · nelamitra 12 Nov (one upload, never updated) · Saanviey/khata-saathi 26 Nov (an older copy of aditee-eng's repo: same app, fewer tests, no docs/limits).

## New-entry search
I ran `gh api search/repositories` for: "tech4bharat land", "pahani", "pauti khata", "RTC karnataka inheritance", "tech4bharat" (sorted by updated), "tech4bharat 1.2", "land records voice agent", "khata inheritance", "bhoomi RTC", "jamabandi", "lyzr land" and others, all with `pushed:>2026-11-01`.
- **I found no new PS 1.2 entry pushed after 19 Dec 00:00 IST.** The only 1.2 repos that come up are pauti-mitra, bhoomisetu and nelamitra. nilam-trace and khata-saathi don't come up for those words, but they are known.
- Other "Tech4Bharat" repos pushed recently are for other problem statements: PashuRakshak 6.2, angatlo 6.3, SaralcreditAI 3.2, kaamsetu 8.2, BharatCredit 3.2, Maaru-Mitra 6.1, EdgeCare (MSME), SwarnaSetu 2.2, sonasetu, saakshi, paaludar 8.1, Billbo.
- **Useful non-competitor find: `guptamirnal4-netizen/bhoomimonitor`** (pushed 23 Nov, cloned to `/tmp/claude-0/s/212919032980/scratchpad/comp2/guptamirnal4-netizen_bhoomimonitor`). It is a FastAPI and MongoDB crawler of the live Bhoomi portal, about 5k lines of Python. It drives the ASP.NET WebForms postbacks (`__VIEWSTATE`, `__EVENTTARGET`) on:
  - `https://landrecords.karnataka.gov.in/Service2/` (RTC "Fetch details"; its own docstring says "No CAPTCHA in this flow (confirmed live)", unlike `rtc.karnataka.gov.in/service78/`, which has a CAPTCHA),
  - `https://landrecords.karnataka.gov.in/Service11/` (Mutation Register Extract, `MR_MutationExtract.aspx`, then `ReportPreview.aspx`),
  - plus a loan-charge parser, per-hissa reason codes (`SESSION_EXPIRED`, `SOURCE_PARSE_FAILED`), and a district health monitor.

  This is a ready reference for building our own live Bhoomi plus mutation-history adapter. Its licence is not checked *(unverified)*.

---

## 1. Pranav-error/pauti-mitra (Karnataka). THE threat. Shortlisted Top 100.
Python FastAPI, about 3.5k lines of app code, plus a PWA, Docker and a Render deploy. Live demo: https://pauti-mitra-demo.onrender.com (demo/demo). **The live demo runs `demo` adapters with made-up records**; live portals need `PAUTI_ADAPTERS=public` and a private survey index.

**Features (file → status)**
- **Live Bhoomi RTC owner lookup.** `engine/bhoomi.py`, **Real.** It walks the WebForms cascade on `https://landrecords.karnataka.gov.in/service2/RTC.aspx` (district, taluk, hobli, village, survey, surnoc, hissa, period, year, then `btnCFetchDetails`). It parses the `grdCurrentYearOwnerDetails1` grid into name, extent, category, gov_restriction, court_stay and alienated, plus the "OnGoing Mutation" and "PYKI" flags. `rtc_png()` fetches the rendered RTC image from `PreviewRTC.aspx`. There is no login or CAPTCHA, it waits 1 s between requests and retries once.
- **Live e-Chawadi blocker checks.** `engine/blockers.py`, **Real.** It POSTs JSON `{"paramObj":{Dist,Taluk,Hobli,Village,...}}` to `https://rdservices.karnataka.gov.in/echawadi/Home/` with these endpoints:
  - `GetActiveRCCMS` (pending revenue-court case, shown red),
  - `GetActiveCasesofMutationStatus` (mutation in progress, amber),
  - `GetEpoutiData` (e-Pouthi already filed, presence only).

  A failed lookup is reported as `unknown`, never green. The HTML-card parsers are dated 2026-11-27, after the portal changed from JSON to HTML.
- **Survey-number to portal-code resolution.** It needs a SQLite `survey_index` of about 9M rows from the author's own cadastral crawl. **This index is not in the repo** (`PAUTI_DB`). Without it, the public-mode `find_land` cannot resolve a village and survey. This is their real moat and their single point of failure.
- **Post-filing tracker.** `engine/tracker.py` and `server/jobs.py`, **Real** (it reads the mutation register plus RTC owners). Stages are not_started, in_progress, other_transfer (someone else's sale is pending) and done. A weekly job checks one seventh of cases each day. The README admits it has only seen sale entries live, not ಪೌತಿ/ವಾರಸು ones.
- **Heir engine.** `engine/heirs.py`, **Real, with 11 tests.**
  - Covered: Hindu Succession Act s.8 and s.10 (2005: daughters equal, predeceased son's branch, predeceased daughter's children), s.15/16 for a female owner, and the Indian Succession Act ss.33–40 for Christians.
  - Raises `NeedsReview` for: wills, disputes, ancestral land, Class II heirs, Muslim and Parsi owners.
  - Computes area on paper per heir.
- **Agent.** `engine/agent.py`, **Real.** It uses Sarvam `sarvam-105b` tool-calling with 12 tools (record_consent, record_family, find_land, check_blockers, compute_heirs, read_back, confirm_details, make_papers, track_transfer, forget_case, request_visit, ask_procedure). Facts must be spoken from code-written `say_kn` strings.
- **Voice.** `engine/voice.py`, **Real.**
  - STT: Sarvam `saaras:v4` with Kannada domain keyterms.
  - TTS: `bulbul:v4-flash`, voice `chaitra_kn_conversation`, Kannada only, with fractions spelled out before speaking.
  - Measured STT: 93–96% character match on 10 lines that bulbul spoke itself (TTS→STT round trip), not on real rural speakers.
- **WhatsApp.** `server/whatsapp.py`, **Real.**
  - Meta Cloud API at `https://graph.facebook.com/`, with HMAC signature checks, voice notes in and spoken replies out, and the PDF sent once.
  - It runs on Meta's *test number* since 18 Dec (verified numbers only).
- **Operator PWA.** `server/static/*`, **Real.**
  - Login with scrypt, roles, village scope, rate limits, supervisor dashboard, Excel work-list import.
  - Offline family drafts are kept in `localStorage` and synced later. Tested in headless Chrome.
- **Consent / read-back / confirm gates.** `server/cases.py`, **Real.** No save before consent, no confirmation before read-back, no papers before confirmation, and any change resets the read-back. Each action writes an audit row without names.
- **Papers pack.** `engine/papers.py`, **Real** (bilingual PDF via headless Chrome). It holds heirs and shares, blockers, checklist, OTP-day list, a family-tree SVG, an affidavit DRAFT and a release-deed explainer.
- **RTC photo reader.** `engine/rtc_reader.py`, **Real but not wired into any flow.** Tier 1 is Tesseract `kan+eng` plus layout rules. Tier 2 is Sarvam Document Intelligence (`tools/compare_ocr.py`).
  - Claimed results on **40 real Bhoomi RTCs**: owner names 46% for Tier 1 and 85% for Sarvam; the record is found 82.5% exact.
  - The real RTCs and their labels are **not in the repo**, so I can't reproduce it.
  - These are *printed modern RTCs*. There is nothing on handwritten or old Hale-Kannada records.
- **Lyzr.** `server/lyzr.py` and `tools/lyzr_setup.py`, **Real but narrow.** One Lyzr agent (gpt-4o) acts as a *FAQ router*: it picks one of 23 vetted answers in `kb/faq.json`, or "none". The live 40-question eval scored 40/40, 39/40 and 39/40. **Not load-bearing for the core case flow**: Sarvam does the agent work.
- **Privacy.** Phone numbers are stored hashed and Fernet-encrypted, with encrypted backups and a 90-day purge. They never ask for Aadhaar or OTPs.
- **Tests:** about 125 `def test` (README says 105 pytest tests), plus a Playwright-style e2e test.

**Identity / verification:** none of their own. OTPs happen in the government's app on visit day. There is no Kutumba, e-Janma, DigiLocker or e-KYC: they are "slots" in `server/ports.py`, not built.
**Valuation / lender file:** None.

**Weaknesses**
- The live demo is demo data only.
- The live adapters depend on an unpublished 9M-row index.
- Scraping is fragile (the portal already broke them once on 28 Oct).
- OCR is not wired into the flow, and only works on printed RTCs.
- No old-document reading, no identity verification, no valuation and no lender file.
- Lyzr is peripheral.
- No lawyer review yet.

---

## 2. suhanikoul20-gif/bhoomisetu (Karnataka). Polished scripted demo.
A static HTML/JS app of about 2.6k lines on GitHub Pages: https://suhanikoul20-gif.github.io/bhoomisetu/ ("▶ Play demo").
- **Agent loop, plan, act, re-plan, human gates.** `src/agent.js`, **Simulated.** It is a scripted state machine over 3 hard-coded families (`src/data.js`). The tool names `karnataka.bhoomi.getRTC`, `kaveri.getEC`, `civil.deaths.lookup` and `heirs.reach` are log strings over fixture data.
- **Gov data:** **None / Simulated.** The README says so: "MOCK in prototype". There are no URLs.
- **Record checks.** `src/rules.js`, Real JS rules on fixtures: deceased owner, name mismatch, area mismatch, active loan, unpartitioned land.
- **Valuation.** `src/valuation.js`, **Real logic, synthetic sales.** It adjusts sales for irrigation, road and time, blends with guidance value, gives a range plus High/Medium/Low confidence, skews conservative and deducts loans.
- **Land Trust Report / lender view.** `src/report.js`, Real rendering over fixtures.
- **Voice.** `src/voice.js`, browser Web Speech API (`SpeechRecognition`, `speechSynthesis`) in kn/hi/en. **Real but device-dependent.** Kannada ASR in Chrome only, and no Kannada TTS voice on most Android phones.
- **Lyzr.** `backend/main.py` → `https://agent-prod.studio.lyzr.ai/v3/inference/chat/`. **Optional and decorative.** It is used only as an intent classifier (BORROW/SELL/INHERIT/QUESTION) when the rules miss.
- **OCR:** None. **Identity:** co-heir OTP consent is simulated. **Heir share computation:** fixture-driven. **Tests:** 17. **Offline:** yes (static single file).

**Weaknesses:** everything is synthetic, there is no backend, no real data and no OCR. Strong storytelling (valuation range, lender view), weak substance.

---

## 3. aditee-eng/khata-saathi (Uttar Pradesh). The best engineering among the others. (Saanviey/khata-saathi is an older copy of the same app.)
FastAPI, SQLModel and React/TS. About 228 `def test`; the README claims 426 counting parametrised cases. No deploy URL found; it runs locally on macOS.
- **Two-reader OCR.** `backend/app/extract/vision_reader.py` (Groq `qwen/qwen3.8-27b` vision via `https://api.groq.com/openai/v1/chat/completions`) plus `extract/ocr_reader.py` (Tesseract `hin`+`eng` with OpenCV cell finding), compared in `extract/compare.py`. **Real.**
  - Disagreements go to the operator. Arithmetic checks (area totals) catch errors even when both readers agree.
  - Benchmark `scripts/accuracy.py` on **24 made-up photos**: 0 wrong values got through, 61 sent to a person. **Synthetic** documents.
- **Triage into 4 tiers** (`triage.py`), **share rules** (`shares.py` plus `rules/up_v1.yaml`, UP Revenue Code s.108, with citations), **paper cross-checks** (`papers.py`, Devanagari↔Latin name matching with schwa deletion in `names.py`). All **Real** code.
- **State machine.** `state_machine.py`, Real: 20 states and 29 transitions. Filing needs every heir's approval of *this exact draft*. Objections can't be removed. The event log is append-only and the DB refuses edits.
- **Per-heir consent on their own phone.** `consent.py`, a private link plus a one-time code. Real logic, but the **OTP is SIMULATED** (the code is shown on the page).
- **Valuation.** `valuation.py`, Real: circle rate plus nearby sales, a 0–10 confidence score, and "not pledgeable yet" if the mutation is not done. Sales data is made up (`data/sales.csv`).
- **Bank file.** `bank.py` plus the `drafting/templates/dossier.html` PDF (WeasyPrint), **Real.**
- **Tracking.** `tracking.py`, Real logic over a **simulated** tehsil status feed (`sim/`). The new record is re-read and checked.
- **Hindi explanation.** Groq `openai/gpt-oss-120b`, rejected if it contains any number not in the record. **Real.**
- **Voice:** TTS only, via the macOS `say` voice "Lekha" (`tts.py`), with gTTS opt-in. **No ASR.** Not viable on Android.
- **Gov data:** all **Simulated** (`backend/app/sim/`). No portal URLs.
- **Lyzr:** **None** (no reference anywhere).
- **Identity:** last 4 digits of Aadhaar kept. No e-KYC or e-Sign.

**Weaknesses:** UP only, no Lyzr (the sponsor platform), no voice input, Mac-only TTS, simulated government data, synthetic OCR test set.

---

## 4. jax1343/nelamitra (Karnataka). Broken upload.
The repo has only `app.py` (Streamlit, 176 lines), `demo_cli.py`, a README and RESEARCH.md. **`app.py` imports `nelamitra.llm`, `nelamitra.orchestrator` and others, but the `nelamitra/` package, `tests/`, `samples/`, `kb/` and `config/` folders are not in the repo, so it cannot run.**
- Claimed only: a deterministic heir engine (HSA 2005), checklist, mismatch checks, a packet PDF, a *simulated* 15-day tracker, Claude (`claude-haiku-5-5`) for RTC extraction and explanations, Sarvam STT, and 32 tests.
- Gov data: none (README: "No live Bhoomi / Nadakacheri integration"). Lyzr: none.

**Threat: low,** unless they push the missing code.

---

## 5. bhargava562/nilam-trace (Tamil Nadu)
Next.js frontend plus a FastAPI backend on Vercel: https://nilam-trace.vercel.app/. 13 tests.
- **Document extraction.** `api/services/pdf_extractor.py` uses the PyMuPDF/pypdf **text layer only, with no OCR**. `ai_extractor.py` uses Groq `llama-3.3-70b` with a regex fallback. Sample docs are generated PDFs.
- **Human verification gate.** Every key field must be confirmed before export. The officer approval "MFA OTP" is the hard-coded `1234`, so it is **Simulated.**
- **Voice:** `web/components/Act1MissedCallPhone.tsx` shows a **canned transcript** (simulated intake) and plays browser `speechSynthesis` TTS.
- **400 KB e-Sevai PDF squeezer** (`pdf_compressor.py`), **Real.** This is a nice practical touch.
- **Fee comparison** (joint patta vs release deed), **4-digit case pocket code**, and a **dossier PDF**. Real, but static rules.
- **Gov data:** none, by design ("zero scraping"). **Lyzr:** none. **Heir computation:** none, by design (an informational tree only).

**Threat: low** (wrong state and shallow), but its framing is honest.

---

## 6. MG782469/gharsetu-ai (PS 1.1, adjacent). Engineering benchmark to beat.
FastAPI, LangGraph (`langgraph==0.6.11`, `app/agents/graph.py`), Postgres/SQLite. About 386 `def test`. Live at https://gharsetu-ai.onrender.com.
- **LLM:** Gemini, for understanding and vision OCR of Aadhaar and khatiyan. Public demo specimens use labelled fixture data.
- **Voice:** Gnani/Vachana STT at `https://api.vachana.ai/stt/v3` and TTS at `https://api.vachana.ai/api/v1/tts/inference`, with Gemini as fallback. Hindi and English. **Real.**
- **WhatsApp Cloud API** (`app/channel/whatsapp.py`, `meta.py`). Real code, but a simulated channel in the demo.
- **Version-bound consent ("Haan").** Approval is void if the case changes. **Real.**
- **Ed25519-signed W3C Verifiable Credential "Housing Readiness Passport"** with a QR code and a `/verify` page (`app/domain/credential.py`, `passport.py`). **Real.** A lender-verifiable artifact.
- **Stage-photo fraud check** (`domain/photo_check.py`): perceptual hash reuse, EXIF GPS distance and date. **Real.**
- **7 role phones** (family, café operator, panchayat, block, bank, mason, district), with server-side field-level visibility and OTP plus HMAC role tokens (OTP shown on screen).
- **RAG** over PIB and myScheme texts (`app/ai/rag.py`).
- **Lyzr:** **None.** Gov actions: all **SIMULATED** (labelled).

---

## Comparison matrix
Legend: **R** = Real · **S** = Simulated/fixture · **C** = Claimed only / code missing · **–** = None · **R\*** = real code that is not wired into the user flow, or needs a private asset.

| # | Feature (from the PS 1.2 brief) | Pauti Mitra (KA) | BhoomiSetu (KA) | Khata Saathi (UP) | NelaMitra (KA) | NilamTrace (TN) | GharSetu (1.1) | **Vamsha (KA)** |
|---|---|---|---|---|---|---|---|---|
| 1 | Live Bhoomi RTC current-owner fetch | **R\*** (needs private 9M index) | S | S | – | – | – | – (manual entry) |
| 2 | Pending court case / mutation / e-Pouthi check (e-Chawadi) | **R** | S | S | – | – | – | – |
| 3 | Mutation history / chain of title | – (pending only) | S | – | – | – | – | R (EC chain logic, manual input) |
| 4 | Encumbrance / loan (Kaveri EC, CERSAI) | – | S | – | – | – | – | manual adapter |
| 5 | Post-filing tracking against real register | R (sale entries only seen) | S | S | C | – | S | – |
| 6 | OCR of land-record photo | R\* (Tesseract kn + Sarvam DI, unwired) | – | **R** (Groq vision + Tesseract hi) | C | – (text-layer PDF + LLM) | R (Gemini vision) | **R** (Tesseract kn+en, browser) |
| 7 | OCR benchmark on *real* documents | Claimed (40 real RTCs, data not in repo) | – | – (24 synthetic) | – | – | – | – (180 synthetic) |
| 8 | Two-reader / disagreement to human | – | – | **R** | – | R (verify gate) | – | **R** (Lyzr reader + maker-checker) |
| 9 | Old / handwritten / Hale-Kannada reading | – | – | – | – | – | – | – (gated to human only) |
| 10 | Forgery check vs official copy | – (owner-name match only) | – | R (cross-paper checks) | C | – | R (photo pHash) | **R** (field diff vs official RTC) |
| 11 | Heir and share computation by tested rules | **R** (HSA + Christian, 11 tests) | S | **R** (UP s.108) | C | – | n/a | – (deliberately none) |
| 12 | Refer-out (will, dispute, ancestral, Muslim) | **R** | R (DLSA referral) | **R** (4 tiers) | C | – | n/a | R (strictness only) |
| 13 | Vernacular voice input (ASR) | **R** (Sarvam saaras v4, kn) | R (Web Speech, browser) | – | C | S (canned) | **R** (Gnani, hi) | – |
| 14 | Vernacular voice output (TTS) | **R** (Sarvam bulbul, kn) | R (browser, device-dependent) | R (macOS only, hi) | – | R (browser) | **R** | – |
| 15 | WhatsApp channel | R (Meta test number) | – | S | – | – | R code / S demo | – |
| 16 | JanAI Café / operator desk | **R** (PWA, roles, village scope) | S | **R** (operator app) | C | R | R (dashboard) | **R** |
| 17 | Consent gate before data saved | **R** | S | R | C | – | **R** (version-bound) | R *(per maker-checker; verify)* |
| 18 | Each heir consents on own phone | – (OTP-day list only) | S | R logic / S OTP | – | – | R logic / S OTP | – |
| 19 | Aadhaar e-KYC / e-Sign / video KYC / DigiLocker | – | – | – | – | – | – | – |
| 20 | Read-back confirmation to family | **R** (code-written kn) | – | R (Hindi read-aloud) | C | – | R (number read-back) | – |
| 21 | Papers pack / affidavit / application draft PDF | **R** | R (report) | **R** (6 templates) | C | R (+400 KB squeeze) | R | R (report + s.57 copy application) |
| 22 | Valuation with range and confidence | – | **R** logic / S data | **R** logic / S data | – | – | n/a (cost estimate) | – |
| 23 | Lender-ready file | – | R (over fixtures) | **R** | – | – | **R** (signed VC + QR) | – |
| 24 | Signed / verifiable output | – | – | append-only log | – | – | **R** (Ed25519 VC) | R (SHA-256 freeze, ledger) |
| 25 | LLM agent with tool calling | **R** (Sarvam-105b, 12 tools) | S (scripted) | R (case manager, rules) | C | – | **R** (LangGraph) | R (4 Lyzr agents, narrow) |
| 26 | **Lyzr load-bearing** | Partial (FAQ router only) | Decorative (optional intent) | **–** | – | – | – | **R** (4 agents in OCR and review path) |
| 27 | Offline / intermittent support | R (offline drafts) | R (static) | R (no-key mode) | – | – | R (sw.js) | **R** (IndexedDB, vendored OCR) |
| 28 | Live public demo URL | R (demo data) | R (Pages) | – | – | R (Vercel) | R | *(verify)* |
| 29 | Tests (grep count) | ~125 + e2e | 17 | ~228 (claims 426) | 0 in repo (claims 32) | 13 | ~386 | 36 |
| 30 | Uses real data anywhere | **Yes** (live portals, 40 real RTCs locally) | No | No | No | No | No | No |

## Top 10 we must match or beat (priority order)
1. **Live Bhoomi RTC plus mutation-register fetch.** Use the no-CAPTCHA `landrecords.karnataka.gov.in/Service2/` (RTC) and `/Service11/` (MR extract). Solve survey→code resolution *without* a private 9M index, by walking the cascade dropdowns live. This beats Pauti's dependency, and Service11 gives the mutation **history** Pauti lacks.
2. **e-Chawadi blocker checks**: `rdservices.karnataka.gov.in/echawadi/Home/GetActiveRCCMS`, `GetActiveCasesofMutationStatus` and `GetEpoutiData`. This is parity with Pauti. A failure must read "unknown", never green.
3. **Kannada voice in and out on Sarvam** (saaras v4 with keyterms, bulbul): parity with Pauti. **Measure it on real human recordings**, not a TTS round trip.
4. **Heir/share engine as tested code** (HSA 2005 s.8/10/15/16, Christian ISA), with refer-out for wills, ancestral land and Muslim owners. This is Pauti's core. Our current "no share computation" stance loses on the brief's "who inherits". At minimum, compute *who must be on the application* (every Class I heir, married daughters included) and show default shares as "default, not a ruling" (Khata Saathi's framing).
5. **OCR wired into the flow and benchmarked on real documents**, including old, handwritten and damaged ones. **No competitor does real old or handwritten records.** This is our clearest open lane if we can obtain real samples (with permission).
6. **Per-heir consent on the heir's own phone with real OTP/e-Sign** (Aadhaar e-Sign via a licensed ESP, or DigiLocker). Everyone else simulates this. Real e-KYC/e-Sign or recorded video consent would be unique.
7. **Read-back and code-written vernacular statements** (Pauti's `say_kn`), plus a family-facing PDF pack with an affidavit draft and a family-tree certificate checklist.
8. **WhatsApp channel** (Meta Cloud API) for the family between café visits, at parity with Pauti.
9. **Lender-ready output with a conservative valuation range and confidence**, signed as a verifiable credential with a QR code (GharSetu's Ed25519 VC is the bar; Khata Saathi and BhoomiSetu have the range logic).
10. **Make Lyzr genuinely load-bearing and post-filing tracking real.** No competitor uses Lyzr centrally, which is our sponsor edge, and Pauti's tracker is the only real one. Also aim for a test count of 150 or more, and a live demo that runs on *live* public data, which Pauti's public demo does not.
