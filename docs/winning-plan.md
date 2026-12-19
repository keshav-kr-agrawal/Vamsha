# Vamsha: the winning plan (clarity first)

Prepared 19 Dec 2026 from four things:
1. A full read of this repo (`docs/repo-map.md`).
2. Your build document of 19 Dec (problem 1.2, read clause by clause).
3. Fresh reads of every competitor's **code**, not just their READMEs.
4. Research on how the state actually runs inheritance mutation.

Every figure has a source. Anything taken only from a search snippet, because this session's network blocks the site, is marked **(confirm)** and must be opened in a browser before it goes on a slide.

> **Timing.** Your build document says the jury round is **today, Saturday 19 Dec, 4 to 7 pm IST**, and the finale is 27 Dec. Section 12 splits the work into "before 4 pm today" and "before the finale".

---

## 0. The whole thing on one page

**The problem, in one sentence a judge will repeat.**
About 49 lakh plots in Karnataka are still recorded in the name of an owner who has died. Until the heirs' names are on the record, the family cannot borrow against the land, sell it fairly or claim a scheme on it. The office is not the slow part: once a case is filed it takes weeks. The slow part is everything **before** filing: the right papers, matching names, every heir agreeing, and reading old papers. That work falls on the family.

**What Vamsha is.**
It is the JanAI Café operator's case desk. A team of Lyzr agents does the legwork:
- fetch the official records,
- read the family's papers, old and handwritten ones included,
- check everything against the official copy,
- sort the case honestly into **routine / fixable / needs an authority / no path**,
- prepare the exact filing pack for the state's own channel,
- collect each heir's signed consent,
- track the case to the new RTC,
- then produce a lender-ready file with a cautious value range.

The operator approves every step. The officer decides.

**What Vamsha is not.** It is not a judge of ownership, not an Aadhaar authenticator, and not a replacement for the village accountant's e-Pauti check. It never promises land it cannot get.

**The four claims no competitor can make together:**
1. **No false hope.** Every case gets one of four colours with the law that decides it. A family with no lawful path is told so on day one and pays nothing.
2. **It reads the papers families actually have,** including old print, handwriting and Hale Kannada, through two independent readers. A person reads whatever they disagree on, and the result says which words could not be read.
3. **A copy is never proof.** Every paper is checked against the official record, fetched live, stamped with a time, and expires after 72 hours.
4. **Nothing moves on one person's word.** Each heir signs their own consent with Aadhaar eSign through a licensed provider. Risky steps need a second operator.

---

## 1. What the problem statement and the event demand

Problem 1.2, from the organiser's challenges page and brochure (quoted in your build doc, p.2):
- **Problem:** ownership, inheritance, mutation and boundary records are hard to understand. Rural land can't be valued credibly, so lenders stay away.
- **Boundary:** "the system prepares the case while ownership decisions stay with revenue authorities and courts, and every valuation carries a stated range and confidence."
- **Conditions on every solution:**
  - Agentic AI that plans, acts in external systems, keeps memory of the case, recovers when something fails, and asks a human before money, a legal commitment or personal data.
  - Voice-first and vernacular, on an entry-level Android phone, with intermittent connectivity.
  - An **assisted path through a JanAI Café**, with explicit consent and data limited to the task.
  - **Simulated integrations disclosed.**
- **Lyzr** is the sponsor platform and comes with credits. A judge will check that the agents are load-bearing, not decorative.

**The judging parameters (nine, in two halves, no weights published):**

| Half | Criteria |
|---|---|
| Technical | 1 Architecture · 2 Quality of AI · 3 Working prototype · 4 Innovation |
| Entrepreneurial | 5 Problem relevance · 6 Market · 7 Business model · 8 Scalability · 9 Job creation |

The statement makes **14 demands** (your build doc, D1–D14). Today Vamsha **covers 4, half-covers 6, and misses 4**. The missing four are valuation, no overestimates, the lender file, and handling few comparable sales. Section 9 takes every criterion to 9/10.

---

## 2. The real problem, backed by data

| Fact | Figure | Source |
|---|---|---|
| Plots whose recorded owner is dead (found by Aadhaar-seeding the RTCs) | **49.06 lakh** (another report: 51 lakh; older press: 48–52 lakh) | Revenue Minister, Deccan Herald (confirm): https://www.deccanherald.com/india/karnataka/kin-denying-women-land-share-karnataka-minister-krishna-byre-gowda-3895511 · IIHS evaluation for DoLR (read): https://cdnbbsr.s3waas.gov.in/s3d69116f8b0140cdeb1f99a4d5096ffe4/uploads/2025/07/20250730596089689.pdf |
| Moved to heirs so far under the state's drive | **about 12 lakh** | same DH interview (confirm) |
| Pauti cases stalled because male relatives deny daughters their share | **about 30%** (minister's estimate, method not given) | same (confirm) |
| One district alone | 97,525 records still in dead people's names | https://www.deccanherald.com/india/karnataka/97k-land-records-still-in-dead-peoples-names-in-district-3651179 (confirm) |
| Revenue-court cases pending, state | about 65,000 of 6.45 lakh; Bengaluru Urban 16,355 | Government draft 2025 (confirm) · https://propnewstime.com/latestnewsstories/MTA3MzI=/bengaluru-urban-district-faces-critical-backlog-of-16-355-land-dispute-cases-in-revenue-courts |
| Civil land disputes pending in Karnataka's district courts | 3,76,622 (28 Feb 2022) | Rajya Sabha answer: https://rsdebate.nic.in/bitstream/123456789/726049/1/PQ_256_24032022_U2507_p390_p391.pdf |
| Office speed once filed | Sakala limit 40 working days (unregistered); 2024 average 17.5 days | IIHS report (read) |
| Penalty for not reporting a death in 3 months | Rs 2, up to Rs 10 after a year | Karnataka Land Revenue Act s.128–129 (read) |
| Rejected or stuck mutations, by reason | **No published figure found** | Measure it in the pilot (section 12) |

**Why it is still unsolved.** These are mechanisms, not blame:
1. **Nothing starts the case.** A death triggers no record change, and the late fee is a few rupees.
2. **The papers sit in five offices.** The RTC is on Bhoomi, the mutation register on Bhoomi or e-Chawadi, the EC on Kaveri, the death certificate on e-Janma, and the family tree certificate at the Nadakacheri. No one assembles them for the family.
3. **The papers disagree.** Names are spelled differently, and survey or extent figures don't match.
4. **Old papers can't be read.** Old print, handwriting and Hale Kannada are legible only to a few people.
5. **Family conflict.** Daughters are left out (about 30% of stalled cases), heirs live away, or someone objects.
6. **Nobody is paid to finish the case.** The deed writer, the lawyer and the bank are each paid for one slice.

**What the state already does, and what that means for us.**
The Revenue Department runs a drive in which the **village accountant visits the home and records an Aadhaar e-KYC OTP from each heir on the e-Pauti website**. A July 2026 circular reportedly also requires a notarised affidavit with two witnesses and the applicant's Aadhaar e-KYC for the family tree certificate (confirm: https://www.thehansindia.com/karnataka/govt-launches-special-campaign-to-transfer-land-records-to-heirs-942796 · https://propresolve.com/vamshavruksha-certificate-in-bangalore/).

So the state has the identity step and the decision. It does **not** have someone who prepares a complete, consistent, consented file **before** the village accountant arrives, or who catches the cases that will fail. That is Vamsha's lane, and it makes the 12-of-49-lakh drive go faster instead of competing with it.

---

## 3. Can software genuinely solve this? An honest split

| Part of the problem | Can software solve it? | How Vamsha does it | Who still decides |
|---|---|---|---|
| Not knowing what to do, where or which form | **Yes** | Case plan per case type: office, form, papers, fee, days | — |
| Papers scattered across portals | **Mostly** | Live fetch of RTC, mutation history, court and pending-mutation flags. EC and death record are fetched by the operator through their own login or OTP. | — |
| Names and numbers that disagree | **It can find them, not fix them** | Field-by-field diff with both boxes shown, plus the correction route | Tahsildar / survey office |
| Old and handwritten papers | **Partly** | Clean-up, two readers, a person for anything unsure. Missing ink stays missing. | Operator attests |
| Who the heirs are | **It can check, not certify** | Heir checklist from the law (Class I, daughters included) checked against the family tree certificate | Nadakacheri / Tahsildar |
| Heir identity and consent | **It can collect real signatures, not authenticate Aadhaar** | Aadhaar eSign through a licensed eSign provider, plus the state's own e-KYC in e-Pauti | Village accountant |
| Disputes, contested wills, daughters pressured out | **No** | Detect, record, refer (AC / civil court / free legal aid), never take a side | AC, courts |
| Land the deceased never owned | **No** | Say so on day one, charge nothing | — |
| Value of the land | **A range, not a price** | Guidance value floor plus registered sales from the EC, conformal interval leaning low, sample size shown | Lender |
| Getting a loan | **It can prepare, not lend** | Lender-ready file, true as of a time | Bank |

---

## 4. The competitors, from their code

Six entries were checked by cloning and reading the code. No new problem-1.2 entry was pushed after 19 Dec 00:00 IST.
In the table, R = real, S = simulated, C = claimed in the README only, – = none, R\* = real but unwired or dependent on a private asset.

| Feature | Pauti Mitra (KA) | BhoomiSetu (KA) | Khata Saathi (UP) | NelaMitra | NilamTrace (TN) | **Vamsha today** | **Vamsha plan** |
|---|---|---|---|---|---|---|---|
| Live Bhoomi owner lookup | R\* (private 9M-row survey index) | S | S | – | – | – | **R**: walk the portal dropdowns live, no private index |
| Mutation history (chain) | – | S | – | – | – | typed in by hand | **R**: Service11 mutation extract |
| Court-case and pending-mutation check | R (e-Chawadi) | S | S | – | – | – | **R**: same e-Chawadi endpoints, "unknown" never green |
| Reads real old, handwritten or Hale Kannada papers | – | – | – | – | – | – | **R**: two readers plus a person, measured on real pages |
| Accuracy measured on real documents | C (data not in repo) | – | – | – | – | – (synthetic only) | **R**: real Kannada pages measured today; Real-50 set |
| Two readers, disagreement to a person | – | – | R | – | – | R | **R** |
| Check against the official copy | – | – | R | C | – | R (simulated official copy) | **R**: live copy |
| Heir checklist from the law | R (computes shares) | S | R | C | – | – | **R**: who must sign, daughters included; default shares shown as "not a ruling" |
| Kannada voice in and out | R (Sarvam) | browser | – | C | S | – | **R**: Sarvam / Bhashini, for intake and explanation only |
| Each heir consents on their own phone | – | S | R/S (OTP shown on screen) | – | – | – | **R**: Aadhaar eSign (licensed provider) + SMS link |
| Identity check | – | – | – | – | hard-coded OTP | video clip, person reviews | **R**: eSign + state e-KYC hand-off + recorded statement |
| Triage that refuses hopeless cases | partial refer-out | – | routine vs dispute | refer | – | – | **R**: GREEN / AMBER / RED / BLACK with citations |
| Valuation with range and confidence | – | R/S | R/S | – | – | – | **R**: guidance value + EC sales + conformal |
| Lender file | – | R | R | – | – | – | **R**, signed with a QR to verify |
| Tracking after filing | R | S | S | C | – | – | **R**: daily status on e-Chawadi / Service11 |
| Lyzr doing central work | picks 1 of 23 FAQ answers | optional classifier | **none** | none | none | 4 advisory agents | **Lyzr Manager + 9 sub-agents run the case** |
| Results expire, maker-checker | – | – | – | – | – | **R** | **R** |
| Tests | ~125 | 17 | ~228 | 0 (app can't run) | 13 | 34 | 150+ |

**Where we win outright:** reading real old papers, the no-false-hope triage, real heir signatures, expiring results with two people, the live mutation **history**, and Lyzr as the actual engine.
**Where we must reach parity:** live Bhoomi and e-Chawadi, Kannada voice, the heir checklist, valuation, the lender file and tracking.
**The one to beat:** Pauti Mitra. Its live lookup needs a private survey index that isn't in its repo, and its public demo runs on made-up records. Ours must run on the live portal in front of the judges.

---

## 5. The solution in 9 steps

```mermaid
mindmap
  root((Vamsha case desk))
    S0 Consent and intake
      DPDP consent in Kannada
      Kannada voice intake
      Lyzr Intake agent
    S1 Official records
      Bhoomi RTC live
      Mutation history live
      e-Chawadi court + pending flags
      EC + guidance value via operator login
      time + hash on every copy
    S2 Capture and clean-up
      3 frames + quality score
      dewarp, deskew, contrast
      original always kept
    S3 Reading
      Reader A printed: Tesseract kan + Sarvam Vision
      Reader B handwriting: Bhashini HTR
      agreement check word by word
      Hale Kannada: glossary + person
    S4 Verifier, code not AI
      family copy vs official
      names, survey, extent, dates
      heir checklist vs family tree
      typed shares sum to 1
    S5 Triage
      GREEN routine
      AMBER fixable
      RED authority or court
      BLACK no path
    S6 Heirs confirm
      Aadhaar eSign via licensed ESP
      state e-KYC in e-Pauti
      recorded statement + 2nd operator
    S7 Plan and filing pack
      office, form, fee, days
      pre-filled Form-1 + affidavit draft
      operator files, ack no.
    S8 Track and recover
      daily status check
      notice window + objections
      rejection reason to fix plan
    S9 After mutation
      new RTC diff
      value range + confidence
      lender file with QR
```

The table gives each step: its source, the real technology, the agent, the operator's part and the honest limit. **Live** = runs now. **Needs key** = real service, waiting for a key from you. **Built** = code exists in the repo.

| Step | Source of truth | Real technology | Lyzr agent | Operator does | Honest limit |
|---|---|---|---|---|---|
| S0 Consent and intake | The family | Consent screen (DPDP Act 2023 s.5–6), Sarvam saaras speech-to-text (needs key), Bhashini ASR fallback (needs key) | **Intake**: turns speech into a draft family list and the facts of the case | Reads the consent aloud, taps once | Voice is for intake and explanation, **never identity** |
| S1 Official records | Bhoomi `landrecords.karnataka.gov.in/Service2/` (RTC) and `/Service11/` (mutation extract); e-Chawadi `rdservices.karnataka.gov.in/echawadi/Home/GetActiveRCCMS`, `GetActiveCasesofMutationStatus`, `GetEpoutiData` (endpoints read from competitor and open crawler code); Kaveri EC and guidance value; e-Janma | Server-side fetcher, one request per case, no bulk crawling. Each copy saved with time + SHA-256. EC and death record fetched by the operator in their own browser with their login or OTP, then uploaded. | **Records**: plans which records to fetch for this case, parses them, says what is missing | Enters survey no. and village; does the OTP portals | No official API exists. Per-case fetch is the honest path; scale needs a Revenue Dept MoU. If a portal is down, the result says "unknown", never green. |
| S2 Capture | Family's papers | Browser camera, 3 frames, quality score (`core/capture.mjs`, built), OpenCV.js dewarp and contrast | – | Photographs | Clean-up is an aid; the original is always shown |
| S3 Reading | The image | Printed: Tesseract `kan` in the browser (live; measured today on real pages, section 8) and Sarvam Vision as reader A (needs key, Rs 0.50/page). Handwriting: Bhashini `iiith-ocr-hw-all` as reader B (needs key). Offline fallback: IIT Bombay indic-trocr word model (your script; needs the huggingface.co host). | **Reader-B**: a vision second reader that must cite the box it read | Reads and types anything the two readers disagree on; marked "human-read" with name and time | Missing ink is never filled in. The screen lists what could not be read and points to a certified copy |
| S4 Verifier | Approved fields + official copies | Deterministic code (`core/case.mjs`, built) plus heir-checklist rules with statute citations | **Skeptic**: can only add checks | Clears low-risk flags; high-risk flags need a second operator | Code checks; it never decides title |
| S5 Triage | Verifier result + law | Rules engine: each colour has a cited rule (HSA s.8/15, KLR Act s.128/136, TPA s.52) | **Law-router**: explains the colour in Kannada from a Lyzr knowledge base of the statutes; cannot change the colour | Confirms the colour with the family | RED and BLACK are referrals, not judgments |
| S6 Heirs confirm | Each heir | **Aadhaar eSign** through a licensed eSign Service Provider (CCA API v3.3; Vamsha as the ASP; needs a contract and key). SMS link to each heir's own phone. Recorded statement reviewed by a second operator. The state's own Aadhaar e-KYC happens in e-Pauti with the village accountant. | **Consent coordinator**: tracks who has signed, reminds the rest, explains in Kannada | Second operator reviews each statement | Vamsha **cannot** run Aadhaar authentication itself (UIDAI allows only approved AUAs/KUAs). It hands off to the state channel. |
| S7 Plan and filing | Case type + checklist | Templated Form-1 and affidavit draft (ready for notarisation), papers list, fee, days (Sakala) | **Planner** | Files in the official channel; stores the acknowledgement number | The office may ask for more; the plan says "typically" |
| S8 Track and recover | e-Chawadi mutation status, Service11 | Scheduled check every day (Lyzr scheduled run or a cron) | **Tracker**: turns a rejection reason into a fix plan | Calls the family when something changes | It waits on the office, and says so |
| S9 After mutation | New RTC, EC, guidance value | RTC diff proves the heirs are named. Value range: guidance value floor + EC sales, MAPIE conformal interval leaning low, sample size shown. Lender PDF with a QR that verifies its hash. | **Lender-file writer** | Signs the file | A range, never a price. It expires in 72 hours. |

**Lyzr is the engine.** A **Lyzr Manager agent** ("Case Manager") holds the case memory under the case id and calls the 9 sub-agents in order. It re-plans when a step fails, for example a portal timeout (retry, then mark "unknown"), a rejection (Tracker → Planner) or a disagreement (Reader-B → person).

Code gates sit between every hop, so an agent can only make a case stricter. Every action that touches money, a legal commitment or personal data waits for the operator's tap, exactly as the statement defines agentic.

**What the operator does, and what the software does for them:**

| Operator | Software |
|---|---|
| Taps consent; types survey no. and village | Fetches the RTC, mutation history, court and pending flags, and stamps each with a time |
| Does the OTP portals (EC, e-Janma) | Says which ones, parses the download |
| Applies for the family tree certificate and other Nadakacheri certificates on the online Nadakacheri portal, with the family's OTP | Drafts the affidavit and tree, tracks the application, checks the issued certificate against the draft. The family does not visit the taluk office (confirm whether a café needs a Grama One-style operator login) |
| Photographs papers | Cleans, reads twice, boxes every value, lists what it couldn't read |
| Reads only the words the readers disagree on | Diffs every field against the official copy, lists every mismatch with the fix route |
| Confirms the colour with the family | Decides the colour from rules, explains it in Kannada, refuses hopeless cases |
| Second operator reviews risky flags and statements | Sends each heir an eSign link, chases the unsigned ones |
| Files in the official channel | Pre-fills the form and affidavit, lists papers, fee and days |
| Calls the family when told | Checks status daily, turns a rejection into a fix plan |
| Signs the lender file | Builds the value range and the file with a QR |

---

## 6. Flowcharts

### 6.1 The journey, part 1: walk-in to papers read

```mermaid
flowchart TD
  A([Family at the JanAI Café: father died, land still in his name]) --> B[Consent screen in Kannada: purpose, who sees it, purge after 90 days. One tap, time recorded]
  B --> C[Family speaks in Kannada. Speech-to-text, Lyzr Intake agent drafts the family list]
  C --> D[Operator enters survey no. + village]
  D --> E[Live fetch: Bhoomi RTC + mutation history + e-Chawadi court and pending flags. Each copy stamped with time + hash]
  E --> F[Operator fetches EC and death record with own OTP, uploads them]
  F --> G[Photograph family papers: 3 frames each, quality score]
  G --> H[Clean-up: dewarp, deskew, contrast. Original kept]
  H --> I{What kind of page?}
  I -- modern print --> R1[Reader A: Tesseract kan in browser + Sarvam Vision]
  I -- handwriting --> R2[Reader A: Bhashini handwriting OCR]
  I -- Hale Kannada or torn --> R3[Glossary + archaic-letter normaliser, region boxed for a person]
  R1 --> J[Reader B: Lyzr vision reader must cite the box]
  R2 --> J
  J --> K{Readers agree word by word and the field format is valid?}
  K -- yes --> L[Value suggested, boxed on the image]
  K -- no --> P[Person reads and types it: human-read, name, time]
  R3 --> P
  L --> M[Operator approves, corrects or rejects]
  P --> M
  M --> N([Go to part 2: verify and triage])
```

### 6.2 The journey, part 2: verify, triage, consent, file

```mermaid
flowchart TD
  N([Approved fields + official copies]) --> V[VERIFIER, code not AI: family copy vs official copy, names, survey, extent, dates, every heir in the family tree, typed shares sum to 1]
  V --> T{Triage colour, each with the rule that decides it}
  T -- GREEN routine --> PL[Case plan: office, Form-1, papers, fee, days. Affidavit draft ready for the notary]
  T -- AMBER fixable --> FX[Fix list: death certificate, vamshavruksha, name affidavit, certified copy, survey sketch. Each with office and steps]
  FX --> RE[Family brings the fix] --> V
  T -- RED needs an authority --> RF[Prepared file + referral: Tahsildar, AC, the prescribed appeal officer under KLR s.136(2), civil court, DLSA free legal aid. Vamsha takes no side]
  T -- BLACK no lawful path --> BK[Honest stop: why, in Kannada, the law cited, what else they may be entitled to. No fee]
  PL --> CS[Each heir gets an SMS link and signs consent with Aadhaar eSign on their own phone]
  CS --> Q{All heirs signed, daughters included?}
  Q -- no, one refuses --> RF
  Q -- not yet --> CH[Consent coordinator reminds, explains in Kannada] --> Q
  Q -- yes --> SR[Second operator reviews risky flags and recorded statements]
  SR --> FL[Operator files in the state's channel. Acknowledgement no. saved]
  FL --> VA[Village accountant visits, takes Aadhaar e-KYC of each heir in e-Pauti: the state's own check]
  VA --> TR([Go to part 3: track])
```

### 6.3 The journey, part 3: track, recover, lend

```mermaid
flowchart TD
  TR([Filed]) --> S[Tracker checks e-Chawadi mutation status every day]
  S --> W{What happened?}
  W -- notice period running --> S
  W -- objection filed --> RF[RED: hearing file prepared for the AC, DLSA referral, hearing dates tracked]
  W -- rejected with a reason --> RC[Tracker reads the reason, Planner writes the fix plan] --> FX[Family fixes, operator refiles] --> S
  W -- mutation done --> NR[Fetch the new RTC. Diff proves the heirs are now named]
  NR --> VL[Value range: guidance value floor + registered sales from the EC, conformal interval leaning low, sample size shown]
  VL --> LF[Lender-ready file: what the bank asks for, what was checked, by whom, true as of a time, expires in 72 h, QR verifies it]
  LF --> BK([Family takes it to the bank. The bank decides])
```

### 6.4 The decision tree, part A: is there anything to inherit?

```mermaid
flowchart TD
  S([Start]) --> Q1{Is the deceased the owner on the official RTC?}
  Q1 -- no, an older ancestor --> CH[Chain case: one mutation per death, in order] --> Q2
  Q1 -- no, someone else or government land --> B1[BLACK: inheritance cannot pass land the deceased did not own. Name any separate route, confirm at the office]
  Q1 -- yes --> Q2{Is the death registered?}
  Q2 -- no --> A1[AMBER: delayed registration order under the RBD Act s.13]
  Q2 -- yes --> Q3{EC shows the land sold or transferred by registered deed?}
  Q3 -- yes --> B2[BLACK: nothing left to inherit. If fraud is alleged: RED, refer]
  Q3 -- no --> Q4{Is there a will?}
  Q4 -- yes, every heir accepts it --> G2[GREEN: mutation by will. Shares copied from the will]
  Q4 -- yes, contested --> R1[RED: probate or civil court]
  Q4 -- no --> P2([Go to part B])
```

### 6.5 The decision tree, part B: can the heirs file cleanly?

```mermaid
flowchart TD
  P2([From part A]) --> Q5{Family tree certificate issued, every heir on it, daughters included?}
  Q5 -- not yet --> A2[AMBER: apply for vamshavruksha. Affidavit with 2 witnesses, e-KYC]
  Q5 -- a daughter left out --> R2[RED flag: she must be included. A release needs a registered deed]
  Q5 -- heir missing 7+ years --> R3[RED: court declaration needed first]
  Q5 -- yes --> Q6{Names, survey, extent match across papers?}
  Q6 -- no --> A3[AMBER: name affidavit, RTC correction or survey office]
  Q6 -- yes --> Q7{RTC shows a court case or attachment?}
  Q7 -- court case pending --> R4[RED: waits on the court, TPA s.52]
  Q7 -- loan only --> G3[GREEN with flag: loan stays on the land]
  Q7 -- clear --> Q8{All heirs sign consent?}
  Q8 -- someone objects --> R5[RED: dispute, AC, the prescribed appeal officer under KLR s.136(2), DLSA aid]
  Q8 -- yes --> Q9{Granted land: PTCL, Darkhast, Inam?}
  Q9 -- yes --> G4[GREEN with flag: inheritance allowed, sale may need permission]
  Q9 -- no --> G1[GREEN: routine pauti khata]
```

---

## 7. Every case: scenario, how many people face it, how Vamsha handles it

"How many" uses a published figure only where one exists. Otherwise it says so. We do not estimate one.

| Code | Colour | Scenario | How many (source) | What Vamsha does | What it will not promise |
|---|---|---|---|---|---|
| C1 | GREEN | Owner died without a will, papers fine, all heirs agree | Part of the 49 lakh (no split published) | Fetch, read, verify, eSign, pre-filled Form-1, track to the new RTC | Approval: the officer decides |
| C2 | AMBER | Death not registered or certificate lost | No published figure | e-Janma search, or the delayed-registration route under the RBD Act s.13, with papers and office | Cannot create proof of death |
| C3 | AMBER | No family tree certificate yet | No published figure | Draft tree from the spoken account, affidavit draft in the July 2026 model format (confirm), every daughter and absent heir flagged | The certificate is the state's finding |
| C4 | AMBER | Names or numbers disagree | No published figure | Every mismatch boxed on both papers; spelling vs different person vs survey difference; route to correct | Never decides two names are one person |
| C5 | AMBER | Two deaths stacked (grandfather still on the RTC) | No published figure | Chain view, one mutation per death in order | Shares come from each order |
| C6 | AMBER/RED | Heir away, abroad or missing | No published figure; Aug 2026 rule change for heirs outside the state (confirm: moggs.in) | Remote eSign on their own phone, or a power of attorney; a missing heir needs a court declaration | An absent heir is never dropped |
| C7 | RED flag | Pressure to drop a daughter | **About 30% of stalled pauti cases** (minister, DH, confirm) | The tree can't be completed without every daughter; private explainer for her; a release only by registered deed | Cannot stop coercion at home; makes it visible and recorded |
| C8 | RED | An heir objects or the family disputes | Revenue courts: about 65,000 pending statewide (confirm); civil land suits 3.77 lakh (RS 2022) | Hearing file, timeline, DLSA free legal aid referral, dates tracked | Takes no side, predicts nothing |
| C9 | GREEN/RED | A will exists | No published figure | Will checklist for two people; shares copied from the will with the page cited | Never says a will is valid |
| C10 | RED/flag | Loan, attachment or court case on the RTC | No published figure | Flag from the RTC columns and e-Chawadi RCCMS | A transfer during a suit is subject to the decree |
| C11 | AMBER | Family wants the land divided | — | Keeps inheritance and partition separate; partition is listed as the next step | Partition needs a deed or a court |
| C12 | AMBER/RED | Extent or boundary mismatch | — | Flags it, gives the survey office route | Boundaries are the survey office's call |
| C13 | GREEN + flag | Granted land: PTCL, Darkhast, Inam | — | Tenure flag (`core/tenure.mjs`, built) | "Confirm the current restriction at the office" |
| C14 | AMBER | Only old, handwritten or torn papers | No published figure | Two readers, a person, the glossary, the certified-copy route | Missing ink stays missing |
| C15 | AMBER | Minor heirs | — | Guardian flag; a later sale needs court permission | — |
| C16 | BLACK | Deceased wasn't the owner (another name, government, gomala or forest land) | — | Says so on day one, names any separate route, no fee | No inheritance path |
| C17 | BLACK/RED | Land already sold by registered deed | — | The EC shows it; nothing to inherit; alleged fraud is RED and referred | — |
| C18 | per law | Muslim, Christian or Parsi family, or a woman owner (HSA s.15) | — | The heir checklist follows the applicable law, with citations | Shares only as the office records them |

Per-case mini flows for C1–C18 are in the appendix (section 14).

---

## 8. Reading real papers: what is measured, and how we get real land papers

**Measured today, on real pages, by us.**
Real-page test: 10 real scanned printed Kannada pages with ground truth from MILE-IISc (https://github.com/MILE-IISc/Kannada-OCR-test-images-with-ground-truth; no licence file, so internal evaluation only), read by our **current** reader (stock Tesseract `kan`, the same vendored model the desk uses):

| Pages | Characters | Character error | Word error |
|---|---|---|---|
| 10 real printed pages | 14,119 | **6.83%** | **29.44%** |

**What this proves.** One page reported **89% confidence but had 9.4% character error**. Confidence alone is not a gate. That is why the two-reader rule and the format checks exist.

The worst page (27.5% error) reported 64% confidence. Our page gate (mean below 72 goes to a person) sends it to a person.

Script to reproduce: `node bench/real-pages.mjs <dir>` (pages not committed; prepare them from the MILE-IISc repo as the script header says). The scoring is character and word edit distance after Unicode NFC normalisation.

**Published numbers we can cite (not ours):**
- openkannada benchmark (your build doc, p.6): stock Tesseract 10.2% error on pre-1950 print, `kan_ft_ofl4` 6.9%, Surya 4.7%.
- Sarvam Vision: 90.54 word accuracy on its own benchmark (self-reported, confirm: https://www.sarvam.ai/blogs/sarvam-vision-2-1).
- No one publishes a handwritten-Kannada error rate for land papers. Bhashini, IIT Bombay TrOCR, Gemini and Surya publish none.

**How we get REAL land papers. Legitimate routes only, ranked:**
1. **Your own family's papers.** The v2 design notes the team tried v1 on real family property papers at home. With written consent from the family, photograph them at 300 dpi. This is the fastest real source.
2. **Certified copies from the taluk office and Bhu Suraksha scans.** Bhu Suraksha is the state's scanning of original mutation records and handwritten pahanis. Copies are requested per survey number for land the team's families own.
3. **Bhoomi i-RTC and mutation extracts,** including old-year RTCs, downloaded per survey number with consent.
4. **Consented papers from 2–3 JanAI Cafés** during a one-week pilot (consent under DPDP s.5–6, Kannada notice).
5. **Public real handwriting, not land papers,** to test handwriting reading only:
   - IIIT-INDIC-HW-WORDS Kannada (73,517 train / 15,730 test word crops; licence to confirm).
   - ICDAR-2025 Indic HDR.
   - The Tübingen OpenDigi handwritten Kannada court records.

**Building "Real-50" (one week):**
1. 50 consented pages: RTCs, mutation orders, deeds, family tree certificates, 10 or more handwritten, 10 or more pre-1960.
2. Two Kannada readers type each page independently; a third resolves disagreements; anything unreadable is written `[illegible]`.
3. Redact Aadhaar and phone numbers; pseudonymise names; keep the mapping offline.
4. Score field accuracy and CER per reader and for the two-reader pipeline.
5. Publish the method and the numbers, not the papers.

---

## 9. The nine criteria: today → 9/10

| # | Criterion | Today | What gets it to 9 | Evidence a judge can touch |
|---|---|---|---|---|
| 1 | Architecture | 6 | Lyzr Manager + 9 sub-agents; code gates between hops; durable case store (SQLite event log, already shaped as an append-only log); live fetch layer with "unknown" on failure | Architecture slide; `/api/selftest` names the component on each hop |
| 2 | Quality of AI | 4 | Two readers measured on **real** pages (today: 6.83% CER for reader A alone); handwriting reader; Kannada ASR; conformal value range; agents that can only make a case stricter | Real-page benchmark table, reproducible script |
| 3 | Working prototype | 5 | One case end to end on the **live** Bhoomi portal: fetch → read → verify → colour → eSign (sandbox) → filing pack → tracker → lender file | Live link, single-take video, self-test button |
| 4 | Innovation | 6 | The no-false-hope triage with law citations; expiry + maker-checker; reading old papers honestly | A BLACK case refused on screen, with the reason |
| 5 | Problem relevance | 5 | 14 of 14 demands covered or answered with a stated limit; the 49-lakh / 12-lakh / 30% numbers; works *with* the state's e-Pauti drive | Demand table on one slide |
| 6 | Market | 4 | 3 JanAI Café operators interviewed (consented quotes); 49 lakh plots as the case base | Quotes slide |
| 7 | Business model | 4 | Operator per-case fee; lender pays per verified file; state pays per completed pauti case in a pilot; arithmetic with assumptions labelled | One-page unit economics |
| 8 | Scalability | 6 | State pack = field map + statute rules + portal adapters; show a second state's config stub | Config diff |
| 9 | Job creation | 4 | Operator + second-checker role per café; a "land case assistant" training checklist | Role card + checklist |

---

## 10. What we need from you: keys, access, permissions

| Need | Unlocks | Who / how |
|---|---|---|
| **Network access in this environment** for `landrecords.karnataka.gov.in`, `rdservices.karnataka.gov.in`, `huggingface.co`, `thegavshackathon.com`, `api.sarvam.ai`, `dhruva-api.bhashini.gov.in`, `agent-prod.studio.lyzr.ai`, `archive.org` | Live Bhoomi / e-Chawadi from the server; the IITB handwriting model; Sarvam; Bhashini; Lyzr; reading the event pages verbatim | You approve the environment card |
| **Sarvam API key** | Kannada speech in and out; Sarvam Vision reader A | dashboard.sarvam.ai |
| **Bhashini (ULCA) userID + ulcaApiKey** | Government handwriting OCR (reader B) and ASR | bhashini.gov.in → profile → generate key |
| **Lyzr API key** (exists) | Manager + sub-agents | already in your account |
| **eSign provider sandbox** (an eSign Service Provider such as a licensed CA) | Real heir signatures | ASP onboarding with an ESP; sandbox first |
| **Consent to use your family's real papers** + 2–3 café pilots | Real-50, real numbers | you, in writing |
| Optional: Gemini or Google Document AI key | A third reader for comparison | Google Cloud |
| Later: Revenue Dept / Bhoomi Monitoring Cell MoU | Fetching at scale | after the finale |

---

## 11. What we must never claim

- That Vamsha authenticates Aadhaar, or that its video statement has legal force.
- Any accuracy on handwriting or land papers before Real-50 is measured.
- That any portal has an official API. The truth: "a per-case fetch of public pages, an MoU for scale."
- That a value is a price, or that a case is "approved".
- Any figure marked (confirm) above until it has been opened in a browser.

---

## 12. The build plan

### Before 4 pm today (jury round). Only things that change a score in the room.

| # | Change | Time | Score it moves |
|---|---|---|---|
| 1 | Add the **real-page benchmark** (MILE pages): script + one slide. Replace "0 of 1,410 on synthetic pages" with "6.83% CER on real pages, and why our gate catches the bad ones" | 30 min | Quality of AI |
| 2 | **Triage screen**: GREEN / AMBER / RED / BLACK with the cited rule, from data the desk already has (official copy, heirs, will, RTC flags) | 2 h | Innovation, relevance |
| 3 | **Heir checklist** (who must sign, daughters included) checked against the family tree certificate | 1 h | Relevance |
| 4 | Slide: "We work with the state's e-Pauti drive (12 of 49 lakh done)" + the demand table + the limits | 30 min | Relevance, market |
| 5 | If the network is opened: live Bhoomi RTC fetch on one survey number in the demo | 1–2 h | Prototype |

### Before the finale, 27 Dec

| Day | Work |
|---|---|
| 20–21 Dec | Live fetch layer (Service2, Service11, e-Chawadi) with "unknown" on failure; durable case store; Lyzr Manager + sub-agents |
| 21–22 Dec | Reading: Sarvam Vision + Bhashini HTR as two readers, agreement check; Real-50 collection starts |
| 22–23 Dec | Kannada voice intake + Kannada explanations; consent coordinator; eSign sandbox |
| 23–24 Dec | Filing pack (Form-1, affidavit draft), tracker, rejection recovery |
| 24–25 Dec | Value range (guidance value + EC sales + conformal) and the lender file with a QR |
| 25–26 Dec | Real-50 scored; 3 operator calls; deck, video, site; tests to 150+ |
| 26 Dec | Freeze, rehearse, offline fallback recorded |

---

## 13. The pitch in eight lines

1. "About 49 lakh plots in Karnataka are still in a dead owner's name. The state's own drive has moved about 12 lakh."
2. "The office isn't slow. The family can't get the file right before the village accountant arrives."
3. "Vamsha is the JanAI Café operator's case desk. Lyzr agents fetch, read, check, plan and chase. The operator approves; the officer decides."
4. "It tells a family the truth on day one: routine, fixable, needs an authority, or no path. No false hope, no fee for a hopeless case."
5. "It reads the papers families really have. On real Kannada pages our first reader errs on 6.8% of characters, so a second reader and a person check everything."
6. "Every paper is checked against the live official record, stamped with a time, and expires in 72 hours."
7. "Every heir, daughters included, signs their own consent. Nothing moves on one person's word."
8. "When the new RTC arrives, the family leaves with a lender-ready file and a cautious value range."

---

## 14. Appendix: per-case flows

```mermaid
flowchart LR
  subgraph C1 [C1 routine]
    a1[Death cert + tree cert + RTC] --> b1[Read + diff vs official] --> c1[All heirs eSign] --> d1[File Form-1] --> e1[Notice, no objection] --> f1[New RTC diff]
  end
```

```mermaid
flowchart LR
  subgraph C2 [C2 death not registered]
    a2[No certificate] --> b2{Registered then?}
    b2 -- yes, lost --> c2[e-Janma search, certified copy]
    b2 -- never --> d2[Delayed registration order, RBD Act s.13]
    c2 --> e2[Back to C1]
    d2 --> e2
  end
```

```mermaid
flowchart LR
  subgraph C5 [C5 stacked deaths]
    a5[RTC: grandfather] --> b5[Mutation 1: his heirs incl. father] --> c5[Mutation 2: father's share to his heirs] --> d5[One plan, two filings in order]
  end
```

```mermaid
flowchart LR
  subgraph C7 [C7 daughter pressured out]
    a7[Tree missing a daughter] --> b7[Tree cannot be completed] --> c7[Private Kannada explainer to her] --> d7{She chooses}
    d7 -- keep share --> e7[Back to C1]
    d7 -- give it up --> f7[Only by registered release deed, not a form]
  end
```

```mermaid
flowchart LR
  subgraph C8 [C8 objection or dispute]
    a8[Objection in notice] --> b8[Disputed mutation] --> c8[AC appeal, KLR s.136(2), 60 days] --> d8[DC revision] --> e8[Civil court on title]
    a8 --> f8[Vamsha: hearing file + DLSA free legal aid]
  end
```

```mermaid
flowchart LR
  subgraph C16 [C16 and C17 no path]
    a6[Owner on RTC is not the deceased, or EC shows a sale] --> b6[BLACK: explained in Kannada with the law] --> c6[Any separate route named, confirm at office] --> d6[No fee charged]
  end
```

Sources in full: competitor code review (`scratchpad/competitors.md`, by repo and file); government process (`scratchpad/govt-research.md`); reading tech and real documents (`scratchpad/kannada-docs-research.md`). Copies are in `docs/research/`.
