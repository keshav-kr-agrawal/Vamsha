# HANDOFF (keep current)


## 27 Dec 2026: photographed papers and voice (café desk)
- **Fixed, and it was serious.** Since 25 Dec the café desk could not finish reading a photo (a missing list of fields), and commit `2ed8d1a` removed the photo reader altogether. Both came from the cloud session's rewrites. Restored. `test/voice.test.mjs` now fails if a desk calls something that is not there.
- **Your own photographed papers.** Put the photos (JPG, PNG or WebP) in `local-records/papers/` on the computer that runs the desk. They show at the top of the Papers step as "Already photographed": one tap adds the paper and reads it. In practice mode, "Fill this step" (F) does the same and stays on the step. "Fill everything" (Shift F) skips them, so the rehearsed result does not change. The folder is git-ignored: never commit it.
  Optional names, in `local-records/papers/papers.json`: `{"pahani.jpg": {"kind": "rtc", "name": "Old pahani"}}` (kinds: rtc, death, will, tree, other).
  The paper used on 19 Dec was an old Kannada-only pahani (the example left in the code is survey 287, 2.17 acres). The photo itself was never in git; look in that folder on the computer used that day.
- **The two demo photographs** (from the `papers` branch, added by the team): `web/papers/photo-pahani-hassan-1935.jpg` and `photo-patta-hubballi-1977.jpg`, listed in `web/papers/photos.json`. In practice mode they show first in the Papers step; F adds both. No-key reading scores 33 to 44% on them (72% is needed), so each has a **saved reading** (typed from the photo by the cloud session; a Kannada speaker should check it) and the card says it is saved. With a Sarvam key they are read live. Tap the picture to show the whole page.
- **Do not present them as genuine records.** The 1935 page says "Government of Karnataka", a name used only from 1 Nov 1973; the 1977 page gives 50 guntas when an acre has 40. `core/doubts.mjs` points both out on the card, which is the thing to show the jury.
- **Reading without a key.** Sarvam reads first when the server has a key and answers within 45 s. Otherwise this computer reads it (Tesseract, about 3 to 5 s for a printed page) and the card says so. If it is not sure, it fills nothing in and says "Too faint". Expect that for handwriting and worn pages. The public static site can now read a photo too.
- **Voice, no key needed.** "Speak in Kannada" on the Family step and in the checking desk uses the browser's speech recognition (Chrome or Edge, needs internet and the microphone). It only fills a box; the worker reads it and presses "Make the list". The speaker button uses the browser's Kannada voice (Edge has one; Chrome on a laptop often has none and says so). Never identity, never approval. All listening is in `web/js/listen.js`.
- **Sarvam voice** is written (`core/voice.mjs`, `/api/hear`, `/api/speak`) and switches on by itself when `SARVAM_API_KEY` is set. **It has never run with a real key.** Until it has, say "browser voice today, Sarvam ready to plug in".
- The local family listener now understands Kannada ("ಹೆಂಡತಿ ಗೌರಮ್ಮ ಮಗ ಮಹೇಶ್"), not only English. The consent notice names Sarvam and the speech service (version 2026-12-27.1).
- **Not checked:** a real microphone, a real phone, the family's real photo, a Kannada speaker on the new text.

## 26 Dec 2026, one language at a time, a checking desk with a flow, a self-test you can watch (branch `claude/peaceful-pascal-npjuz9`)
- **Language.** Every page is fully Kannada or fully English, with one switch in the header that all pages and tabs share (`web/js/lang.js`, key `vamsha.lang`, Kannada first). Fixed text carries `data-kn` / `data-en`; `core/desk-kn.mjs` gives the Kannada for every text the rules produce (display only: rules, log and PDF stay English). Values read from a paper are never translated. `test/desk-kn.test.mjs` fails if a rule text has no Kannada; `test/pages.test.mjs` fails if a page misses one language or links to a missing file.
- **Checking desk** (`/app`, was "Reviewer's view"). Rewritten: a list of cases, then six steps, one decision a screen: papers → questions → who must sign → second person → result → file and track. The computer is handed from Meena to Ravi on its own screen, and "See what happens if Meena tries" shows the rule refusing. Technical parts (Lyzr helpers, live records, hash chain, log) are behind "How Vamsha worked this out". Practice cases open with a saved Tesseract reading; "Read it again, live" runs it in the browser.
- **Self-test** (`/selftest`). Runs `core/selftest.mjs` in the browser, then plays each case's real log slowly: who read, who confirmed, what was refused, the rules' questions, the answer, the 22 checks. Start, pause, one step, finish, only the result. No agent takes part in it, and the page says so.
- **Front page and story** rebuilt in both languages; the story uses the site's type and colours.
- **Not checked:** the Kannada is a draft and needs a Kannada speaker. No real phone or printer. Live Lyzr, Sarvam and Bhoomi were not run in this session. PDFs are English only.
- **Unused now, left in place:** `web/js/site.js`, `web/css/{v2,app,site,desk}.css` and the libraries only they load.

## 25 Dec 2026, café desk rebuilt for the café worker (branch `claude/peaceful-pascal-npjuz9`)
The desk at /cafe now fits its reader (a café worker in a taluk, Kannada first, cheap phone or shared laptop, a grieving family
across the table), and the workflow is visible from the first question to the new RTC. /app is unchanged.
- **Look (second pass, same day):** the land record (pahani) lies on a turmeric table and fills in as the family talks; the line being
  asked about is lit; heirs hang from the owner's name and turn from grey to black once they agree and their Aadhaar is seen; a signature
  lands as a violet stamp. It always says "our note, not a government copy". Red is only for "stop". On a phone the record opens from the top.
  Kannada leads, English is the small second line, one tap swaps them. One stylesheet, `web/css/cafe.css`. No mascots or speech bubbles.
- **Home:** eight pictures of why a family comes; tapping one starts the case. Practice mode starts with a made-up worker (Meena);
  real mode asks for the worker's name and place first.
- **Order of work:** Listen (problem, land), The family (who died, will, family), Papers and agreement, What to do. One question is
  open at a time; answered ones fold and can be changed; any can be left for later. No step opens before the family says yes to the notice.
- **Result page:** the answer, ONE next action, what is left grouped by where it gets done, the signature, print, then the road from
  today to the new RTC with ticks. Each problem has its own road (`JOURNEYS`, `journey()`, `nextAction()` in `core/wizard.mjs`).
- **Rules fixed:** a child's guardian and an out-of-state heir's e-KYC plan can now be recorded, so those families can reach green. A
  photographed paper that differs from Bhoomi is an amber finding; a person can clear only a spelling difference in a name. An objection is red.
  Ticking the road no longer wipes the signature.
- **Consent notice** now says the reading software (AI) sees the papers. The old "deleted after 90 days" line is gone because
  nothing did that; "Delete this case" is in the steps list instead (it removes the case from this browser).
- **For the stage:** F and Shift+F work only in practice mode: open `/cafe?demo=1` (the website's "Open the desk" links do) or tick
  it on the home page; `?demo=0` turns it off. A case filled this way prints "SAMPLE FAMILY".
- **Practice notice:** "this is a practice record" stays on the list but is no longer counted as work or shown as the next step while real work is left.
- **Website:** a new front page (`web/index.html`, `web/css/home.css`) in the desk's own look, Kannada first. The scroll story moved,
  with a readable header, to `/story.html` and is linked at the bottom. To put it back as the front page, swap the two files.
- **NOT CHECKED: the Kannada.** It is a draft and needs a Kannada speaker before a real family sees it. Findings: `core/wizard-kn.mjs`
  (set `KN_CHECKED = true` after). Questions and buttons: `web/js/wizard.js`. Roads and route questions: `core/wizard.mjs`.
- **Still open:** Form-1 and the family statement print mostly in English. An unregistered will, a government restriction or a
  pending mutation keeps Form-1 a draft with no way to clear it on this desk. The helpers' own notes come back in English.
- **Tested:** `npm test` (121), `npm run selftest` (22), build, and a browser walk: the inheritance case at phone and laptop size, the other seven problems at phone size.
  **Not tested here:** live Bhoomi and e-Chawadi, live Sarvam and Lyzr from this desk, a real phone, a real printer, read-aloud.


## 19 Dec 2026, Lyzr orchestration you can show in Agent Studio
- `vamsha-orchestrator` (Lyzr id 6b2659b7ecd9a9f2e839177c) is a manager agent with the other 11 Vamsha agents attached
  as managed agents, each with a one-line "when to use" (`scripts/lyzr-orchestrator.mjs`; re-running creates another).
- Live test on a fictional case: it called intake, reader, law-router, records, planner and consent-coordinator in turn
  (30k tokens, 31 s) and replied with a numbered summary and "Still needed". It still called the reader with no OCR lines.
- The desk does NOT use it: the desk calls each agent itself so code gates sit between every step. This is for showing
  the orchestration inside Lyzr. The 12 desk agents were not changed.

## 19 Dec 2026, café desk at /cafe, first version (look, steps and helpers replaced on 25 Dec, see above)
A one-question-at-a-time desk for the JanAI Café worker. The detailed desk at /app is untouched.
- Starts with "What brought them in?": owner died, bought the land, gift, partition, wrong RTC entry, stuck application, sale/loan check, dispute. Only "owner died" asks who died; for the rest it asks which RTC owner and whether that owner is alive (never assumed). If the owner has died, one button switches the case to the inheritance steps.
- Steps follow the problem: died = Problem, Land, Who died, Will, Family, Heirs agree, Result; others = Problem, Land, Details, Result. Details questions and their red/amber findings are in core/wizard.mjs (ROUTE_QS, routeItems).
- Land: live Bhoomi RTC and e-Chawadi through /api/records (test RTC and "type from their copy" fall-backs). Helpers use /api/agent with the local fallback.
- Rules kept: R2 a person signs every result, a red result needs a second person; R6 "true as of <IST>", expires in 72h, any edit clears the sign-off; R4 shares only in words ("1 of 5 equal shares"); R7 voice only fills the "what the family says" box; never identity, never approval.
- Five helpers, each a different shape and colour: Land checker (green hill, glasses), Fake spotter (violet pill, doubtful eyes), Family listener (peach, ears), Route planner (blue triangle, one eye), Note writer (yellow flower). A laptop shows only while one is working.
- Samples on the home page: father died with no will; land bought on stamp paper only (red); two brothers dividing.

## 19 Dec 2026, branch `build/implementation-plan` (the winning plan, built in its order)
**Run:** `npm install` · `npm start` → http://localhost:8080/app · `npm test` (88 pass) · `npm run selftest` (22 pass) · `npm run build` → `dist/`.
The new desk panels sit in a band above the old three columns: triage (left), heir checklist + Nadakacheri + filing/consent/tracking + value/lender (middle), questions + intake/manager + live records + record checks (right).

### Done
| Item | Where | State and honest limit |
|---|---|---|
| Triage GREEN / AMBER / RED / NO PATH; each finding has a rule id, case code (C1–C18) and law section | `core/triage.mjs`, `core/law.mjs` | Real; follows plan §6.4–6.5. Every unanswered question or missing record is UNKNOWN → AMBER. `status()` needs triage GREEN for CLEARED (stricter only). |
| Triage questions (EC, e-Chawadi, will, heirs, daughters asked directly) | `core/facts.mjs` | A person records each answer with its source; agents can't. |
| Heir checklist (HSA s.8 / s.15) vs the family tree certificate | `core/heirs.mjs` | Real. Default shares only for a Hindu man's intestate case, as the s.10 rule, labelled "not a ruling", `filed: false`, never in any filing output. Other personal laws → AMBER, a person lists heirs. |
| Kept modules wired as desk flags | `core/deskchecks.mjs` | Tenure → clearable flags; glossary, ledger of official fetches, 30-year chain (UNKNOWN without EC rows), case SHA-256 → "Record checks" panel. |
| Live fetch layer (Service2, Service11, e-Chawadi ×3) | `core/records.mjs`, `/api/records/:kind` | One request per case per source per 10 min, time + SHA-256, any failure → UNKNOWN, "0 rows" never read as "no case". **Unverified live** (network here blocks the portals); `VERIFIED = false` until a person runs one real request per source. Competitor repos were not read (GitHub scope is this repo only). |
| Durable case store | `core/store.mjs`, `/api/cases/:id` | node:sqlite, append-only (triggers), hash-chained, server re-checks every event. Off on Vercel (no disk); the desk says so. |
| Nadakacheri step | `core/filing.mjs` | Family's own heir list → affidavit draft → application no./status → issued certificate checked against the list (high flag on a difference). Café login model on the portal: **confirm**. |
| Filing pack | `core/filing.mjs` | Application draft (shape of the KLR s.128 report), heirs' declaration, papers, office, Sakala days. Draft, "confirm the form". NOT FOR FILING unless GREEN. No shares. |
| Consent per heir | `core/esign.mjs` | **eSign is a SANDBOX, labelled everywhere; a sandbox signature never counts.** In person counts after a second operator reviews it. Filing refused until every heir who must sign is counted. A decline → RED. |
| Tracker + rejection recovery | `core/tracker.mjs` | Status changes recorded by a person; reason → fix plan by keyword; unknown reason → a person. |
| Lyzr Case Manager + 8 sub-agents, code gates between hops | `core/agents.mjs`, `core/manager.mjs` | Gates: no invented heirs, no other colour or promised outcome, no filing steps unless GREEN, no shares, no "already signed", no numbers outside the lender file. Failing hop → labelled local fallback, run continues. **Runs locally here** (Lyzr returned 403 from this session). |
| Two readers + word agreement | `core/readers.mjs`, `/api/read` | Agreement code real and tested. Sarvam / Bhashini calls are adapters with **unverified** endpoints; without keys Tesseract stands in for reader A and reader B is "absent" (nothing agreed, all to a person). |
| Kannada voice | café desk Family step, checking desk | Browser speech recognition (kn-IN) only fills a text box a person reads; read-aloud uses the browser's Kannada voice. Never identity. Sarvam speech is wired but has not run with a key. |
| Value range + lender PDF with QR | `core/value.mjs`, `core/lender.mjs` | Guidance floor + EC sales + leave-one-out conformal (80%), leans low, sample size shown, no range under 4 sales, 72 h expiry. Every input typed by the operator; **no figures shipped**. QR = case id + SHA-256 (decoded in tests with jsQR). NOT A LENDER FILE until the new RTC. |


### Lyzr: live (19 Dec, afternoon)
The Lyzr key is saved as a network secret on the cloud environment "Vamsha". In this cloud environment, run scripts with `LYZR_API_KEY=proxy-injected NODE_USE_ENV_PROXY=1`. On a laptop, put the real key in `.env`.
The 8 new agents were created. One full case ("sold") ran end to end on live Lyzr agents: manager, law-router, records, planner, consent.
These agent ids are not secret:
`LYZR_AGENT_IDS='{"reader":"6b22cf0156bc823e55abfdc1","skeptic":"6b22cf018c744df3c9e518a3","will_checker":"6b22cf01fed9a4ee464226c4","explainer":"6b22cf0156bc823e55abfdc3","manager":"6b2640db07b97d4d33aaccf1","intake":"6b2640db2b0c87d76f3f3b22","records":"6b2640dbecd9a9f2e8391703","law_router":"6b2640db07b97d4d33aaccf3","planner":"6b2640db2b0c87d76f3f3b24","consent":"6b2640dbecd9a9f2e8391705","tracker":"6b2640dc07b97d4d33aaccf5","lender_writer":"6b2640dc2b0c87d76f3f3b26"}'`
Still to do in Agent Studio: turn on Responsible AI (PII redaction) for each new agent.
**Duplicate set (note from the local session):** at the same time, the local session on Ishaan's laptop also provisioned the 8 agents (ids `6b26383…`, listed under "local step 2" above), and *those* are the ids in the laptop's `.env`. The cloud set above (`6b2640d…`) is a second copy of the same 8 agents and is unused by the laptop. Use one set everywhere (Render, Vercel) and delete the other in Agent Studio.
Government portals: landrecords.karnataka.gov.in and rdservices.karnataka.gov.in did not answer from the cloud even with the hosts allowed (likely blocked outside India). Test them from a laptop in India.

### Simulated or unverified (also labelled on screen)
Papers and official copies in the demo cases (synthetic) · eSign (sandbox) · live portal parameters (unverified) · Sarvam/Bhashini endpoints (unverified) · three law entries still marked "(confirm)" (personal law, tenure, mutation papers; see local step 6 below). The single-section entries were read on 19 Dec.

### Keys and access needed
| Need | Unlocks | How |
|---|---|---|
| Network: landrecords.karnataka.gov.in, rdservices.karnataka.gov.in | Live RTC / mutation / e-Chawadi fetch | Allow the hosts in the environment; run one request per source, check the parse, set `VERIFIED = true` in `core/records.mjs`. |
| `LYZR_API_KEY` (+ agent ids) | The manager and 8 new sub-agents on Lyzr | `LYZR_API_KEY=… LYZR_ONLY=manager,intake,records,law_router,planner,consent,tracker,lender_writer node scripts/lyzr-provision.mjs`, then merge the printed ids with the four existing ids below into `LYZR_AGENT_IDS`. |
| `SARVAM_API_KEY` (+ `SARVAM_VISION_URL` if different) | Reader A | Server env. Check the endpoint and answer shape in `core/readers.mjs`. |
| `BHASHINI_API_KEY`, `BHASHINI_USER_ID` (+ `BHASHINI_URL`, `BHASHINI_HTR_MODEL`) | Reader B (handwriting) | Server env; check the payload. |
| `ESIGN_ASP_ID`, `ESIGN_URL` + ESP contract | Real Aadhaar eSign | Not built beyond the adapter switch; the ESP integration (CCA eSign API) is the next piece. |
| `VAMSHA_DB` (optional) | Where the SQLite file lives | Defaults to `./vamsha.db`. |

### Next
1. Verify the live endpoints (one request each), then add the parse for the RTC page fields into an `official_rtc` paper.
2. (Done 19 Dec: law sections read, local step 6.) 3. Provision the Lyzr agents. 4. Real-50 pages for the readers.

## 19 Dec 2026, local step 4 (half done): Sarvam is live
- Sarvam key in `.env`; the Document AI Parse adapter worked first time (submit, poll, results). `verified: true`.
- `npm run bench:readers` (23 synthetic pages, replies cached in `bench/sarvam-cache/`): CER Sarvam 0.3% vs
  Tesseract 4.0%; old degraded page 2.9% vs 32.5%. Written up in `docs/benchmark.md`.
- `/api/read` now returns Sarvam as reader A. Reader B (Bhashini) still needs `BHASHINI_USER_ID` + `BHASHINI_API_KEY`.
- Not yet: Sarvam on real pages (the MILE-IISc set isn't on this machine; step 5 papers).

## 19 Dec 2026, the four missing pieces (built, tested, run)
`npm test` 113 pass · `npm run selftest` 22 pass.
- **Service11 mutation extract** (`mutationExtract` in `core/bhoomi.mjs`). The public /Service11/ page keeps its
  Fetch button disabled. The RTC page's MR link posts `UserName=User` to `MR_MutationExtract.aspx`, and that form
  works: survey number posted first, then Fetch. For Basavapura surveys 1, 6, 9 and 15 its panel came back empty,
  in a real browser too, so an empty panel reads UNKNOWN ("not proof of no mutations"). The RTC's View
  (`PreviewRTC.aspx`) is a PNG of the official RTC, MR numbers included; reading it needs the real readers.
  `walk()` can now press another button and follow a page in the same session.
- **DPDP consent** (`core/dpdp.mjs`). A new case is `real: true` and takes nothing (papers, records, facts) until the
  family agrees to a versioned English/Kannada notice. Its SHA-256 is stored with the consent (s.6(10)). The desk
  records who agreed, how the notice was read, and a guardian for minors. Withdrawal stops everything; erasure
  deletes the case's key. The server store now encrypts every event with a per-case key (AES-256-GCM), so erasure
  leaves the hash chain verifying but the data unreadable. Erasure also drops the case's Lyzr reply cache and lists
  the Lyzr sessions to delete by hand. Sections read on India Code: ss.5, 6, 8(7), 9(1), 12, 13.
  **Open: a Kannada speaker must check the Kannada notice** (`knChecked: false`; the desk says so).
- **Straightening** (`core/dewarp.mjs`, pure JS). Finds the page's corners, undoes the perspective, then levels
  tilted text, before Tesseract reads the photo. The photo as taken is kept on the paper ("Photo as taken" button).
  Synthetic check on one demo RTC (words matching the clean page, of 47): 3° 37→44, 7° 25→45. Not flattened: curls.
- **PII redaction** (`core/redact.mjs`). Lyzr's Responsible AI policies are UI-only (no documented API), have no
  Aadhaar type, and their "Names" redaction would blank the heirs. So every message is redacted in code before it
  leaves: Aadhaar (Verhoeff-checked, so a Bhoomi Land ID isn't caught), mobile numbers, email, PAN. Ran live:
  Lyzr answered "Aadhaar information is absent". Optional: also turn on Lyzr's policy for phones and emails in
  Agent Studio.

## 19 Dec 2026, local step 6: law citations read against the statute text
India Code moved to **indiacode.gov.in** (DSpace 9); the old indiacode.nic.in links now land on its home page, so
`docs/sources.md` carries the new act-page and PDF links. Each section was read in the Act's PDF; KLR from the PRS copy.
`npm test` 99 pass · `npm run selftest` 22 pass. Changed: `core/law.mjs`, `docs/sources.md`, this file.

| Entry | Result | Read at |
|---|---|---|
| HSA-15 | **Corrected wording**: cite s.15 → s.15(1)(a), s.15(2); the parents'-property rule applies when she leaves no child *or child of a predeceased child*, and s.15(2)(b) (husband's/father-in-law's property → husband's heirs) added | https://indiacode.gov.in/act/3371dabc-b1ab-4bb1-874d-0411dd1c44bd |
| HSA-30 | Confirmed as written | same |
| KLR-136 | **Corrected**: s.136 → s.136(2)-(3). The Act sends the appeal (60 days) to "such officer as may be prescribed" and lets the DC revise; it does not name the AC, so the line no longer says it does. (`core/triage.mjs` T-B8 and `core/tracker.mjs` still say "Assistant Commissioner", backed by the court rulings in `docs/research/govt-research.md`, not by the Act text.) | https://prsindia.org/files/bills_acts/acts_states/karnataka/1964/1964KR12.pdf |
| REG-17 | **Corrected**: s.17(1)(b) → s.17(1)(b), s.49; Rs 100 threshold added; "a signature on a form does not do it" now rests on s.49 (unregistered, it does not affect the land) | https://indiacode.gov.in/act/1930ffdb-10f3-4d71-bc42-f91303dae14e |
| RBD-13 | **Corrected**: s.13 → s.13(3), (3A). Since 1 Oct 2026 (Act 12 of 2026): one to two years late, an executive magistrate's order; after two years, a Judicial Magistrate first class | https://indiacode.gov.in/act/f8696654-4d13-4754-a060-1e5816bfeee6 |
| BSA-111 | **Corrected wording**: section number right (s.111, formerly Evidence Act s.108), but s.111 shifts the burden of proof; it does not say "presumed dead only when a court so finds". New line says that, and that it is a rule of evidence for a court | https://indiacode.gov.in/act/9e461245-2c13-4171-9d9d-267425c01e1d |
| HMGA-8 | **Corrected**: s.8 → s.8(2)-(3); "a guardian" → "a natural guardian"; gift and exchange added; voidable without permission | https://indiacode.gov.in/act/b522ea80-7cb1-42e2-87fe-c8408ea7c12f |
| PERSONAL-LAW | **Still flagged**: several Acts, not one section; confirm by reading Shariat Act 1937 s.2 and ISA 1925 ss.31-56 against the line | — |
| TENURE | **Still flagged**: PTCL Act 1978 plus each grant's own conditions; confirm per survey number at the Taluk / AC office | — |
| MUTATION-DOCS | **Still flagged**: an office practice list, not a statute; confirm at the Nadakacheri / Bhoomi service page | — |

Flagged entries now carry a `confirmBy` note in `core/law.mjs` saying what would confirm them.

## 19 Dec 2026, local step 4 (prepared, waiting on keys): two real readers
- `core/readers.mjs` rewritten to the providers' published docs (both old adapters were wrong):
  - Sarvam: Document AI **Parse** is an async job: `POST /doc-ai/v1/job/parse` (multipart `file`, `language=kn-IN`,
    `output_format=json`, `content_type` from `SARVAM_CONTENT_TYPE`, default `mixed`), poll `/job/{id}/status`, then
    `/job/{id}/results` (blocks in `reading_order`). PNG or JPEG only.
  - Bhashini: config call to `getModelsPipeline` (`userID` + `ulcaApiKey`) → `callbackUrl` + `inferenceApiKey`, then
    the OCR compute call with `serviceId: bhashini/iiith-ocr-hw-all`, `sourceLanguage: kn`. The config call's
    `pipelineId` isn't on the doc pages read: the default is an assumption, overridable with `BHASHINI_PIPELINE_ID`.
- Still `verified: false` for both until they run with real keys. Put `SARVAM_API_KEY`, `BHASHINI_USER_ID` and
  `BHASHINI_API_KEY` (the ulcaApiKey) in `.env`, restart, and send one page through `/api/read`.

## 19 Dec 2026, local step 3 (in progress): live government records
- `core/bhoomi.mjs` walks Bhoomi Service2 the way a person does (district → taluk → hobli → village → survey →
  surnoc → hissa → period → Fetch details), one full ASP.NET postback per choice, with an honest user-agent. The portal
  refuses *partial* postbacks to a non-browser client, so the walker uses full postbacks. Names are matched to the
  portal's own option text; ambiguity or no match stops with the real choices. Checked live from Ishaan's machine
  through the village list (Mandya › Mandya › Basaralu-1: 31 villages), and through `/api/records/rtc`.
- e-Chawadi: the real calls are JSON `{paramObj:{Dist,Taluk,Hobli,Village,...}}` and they are **per village**, not per
  survey. District/taluk/hobli/village codes are Bhoomi's, but `Village` must be `<LGD code>_<village code>`
  (`605757_3`); a bare code gets HTTP 500 even from the portal's own page. One `LoadVillage` call finds the LGD code.
  Answers are HTML cards (or "No Records Found"); `parseEchawadi` keeps cards whose "Survey No." is this survey.
- **Live run, 19 Dec 2026, government land** (no private owner): Basavapura, Talya hobli, Holalkere, Chitradurga,
  Sy. No. 6. It's named as gomala in Karnataka HC, *B T Shivaprakash v. State* (6 Dec 2013). RTC: 5 owner rows, all
  government bodies, incl. ಸರ್ಕಾರಿ ಗೋಮಾಳ 85.5.0 and 98.21.0 (the HC order's "98 acres 21 guntas"); no ongoing mutation.
  e-Chawadi: mutation status "No Records Found"; RCCMS 10 pending in the village, none on Sy. 6; e-Pauti 42 pending,
  none on Sy. 6. Trimmed page in `test/fixtures/bhoomi-rtc-gomala.html`.
- The desk's "Use as the official RTC" turns a live RTC into an `official_rtc` paper (portal text, not OCR; a person
  still approves each field; a Kannada owner name goes to a person to type).
- The fetched RTC page goes to `local-records/` (git-ignored), never to the case log.
- **Bhoomi RTC verified by a person** (19 Dec 2026): Ishaan opened Basavapura Sy. No. 6 on Bhoomi in his own browser;
  every field the desk parsed matched, and the RTC's own total extent 197.02.00.00 matched the desk's sum.
  `VERIFIED` is now per source: `rtc: true`, the three e-Chawadi lookups still `false` (checked by Claude against the
  portal's own page, not yet by a person), Service11 `false` (not built).
- Not done: Service11 mutation-extract walker (returns UNKNOWN, says so); a person comparing e-Chawadi.

## 19 Dec 2026, local step 2: Lyzr live on Ishaan's machine
- Keys load from a git-ignored `.env` (`server.mjs` calls `process.loadEnvFile`), so `npm start` needs no shell variables.
- The 8 new agents now exist in the Lyzr account. All 12 ids (not secret):
  `LYZR_AGENT_IDS='{"reader":"6b22cf0156bc823e55abfdc1","skeptic":"6b22cf018c744df3c9e518a3","will_checker":"6b22cf01fed9a4ee464226c4","explainer":"6b22cf0156bc823e55abfdc3","manager":"6b263835e3d521bee00605e5","intake":"6b263837e3d521bee00605e7","records":"6b263837ecd9a9f2e83916e2","law_router":"6b26383812fe1618d111fda8","planner":"6b26383907b97d4d33aaccc9","consent":"6b26383907b97d4d33aacccb","tracker":"6b26383ae3d521bee00605e9","lender_writer":"6b26383ae3d521bee00605eb"}'`
- Live replies are cached in `.lyzr-cache.json` (git-ignored) and capped at `LYZR_MAX_CALLS` (default 40) per server run, to save credits.
- `/api/health` says `"agents":"lyzr"`. One run of the case manager on the "clean" case took 6 hops (manager → law_router → manager → records → manager → planner), all of them on Lyzr with no local fallback. Intake, consent, tracker and lender_writer haven't run live yet: this AMBER case doesn't reach them.
- Still to do: turn on Responsible AI (PII redaction) for each agent in Agent Studio.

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
| Self-test | 22 of 22 pass; watch it at `/selftest` | `npm run selftest` |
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
