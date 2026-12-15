# Vamsha

> **Read first (15 Dec 2026).** This overview was written for Vamsha v1 (voice-first case worker, heir shares, lender
> file). After the mentor review, v2 dropped all three: see `docs/v2-design.md` and `README.md`. The parts of this file
> about the ledger, the 30-year chain, obsolete Kannada, the glossary, deeds (s.57) and tenure flags describe modules that
> are in v2 (`core/ledger.mjs`, `chain.mjs`, `script.mjs`, `glossary.mjs`, `deed.mjs`, `capture.mjs`, `tenure.mjs`,
> `attest.mjs`, `publicrecords.mjs`), but they are not yet wired into the desk.


**One line.** The land is the family's, but the record still names a man who died, and until the record changes they
cannot borrow on it, sell it, or claim a scheme on it.

**What it is.** A voice-first case worker in Kannada. A family sits down once, speaks to it, and leaves with a verified
heir tree, a filed-ready application, and a lender file that code has checked line by line. When the code cannot prove
the file, it refuses and says why.

**Where it sits.** Tech4Bharat 2026, Theme 1, Real Estate and Land, statement 1.2: land records are too unclear to
sell, inherit or borrow against, tagged Agentic AI. Built on Lyzr agents.

*A note on the numbers in this file. Figures with a source id come from the sources table at the end, and each was
opened and read. The measured figures come from `docs/benchmark.md`, which is produced by running `npm run bench`. If
the verifier changes, rerun the benchmark and update this file. Anything labelled an assumption is an assumption.*

---

## 1. The problem

Village officers reported that about 48 lakh of the owners named on Karnataka's land records have died, and the land
never moved to their heirs (S-DEAD-OWNERS). Karnataka has 1.91 crore RTCs holding 4.05 crore owner entries, all
computerised, and a certified copy costs Rs 25 (S-RTC). The records are digital. The names on them are out of date.

A record in a dead man's name costs the family three things. It cannot borrow against the land, because no lender will
take a title it cannot trace. It cannot sell at a fair price, because a buyer's lawyer will find the same gap and price
it in. It cannot claim a scheme that follows ownership, because the record does not show the family as the owner. Half
of all agricultural households in India carry debt (50.2%, average outstanding Rs 74,121, S-DEBT), so the borrowing
line is not abstract: it is the difference between a crop loan at the record's terms and a moneylender's terms.

Land is also where disputes go to live. In DAKSH's 2016 survey of 9,329 litigants, nearly two in three people in civil
cases said their dispute was about land or property (S-LITIGANTS). An unclear record is not only an inconvenience. It is
the raw material of the next case.

## 2. Why the problem still exists

This is the part most pitches skip, so here it is plainly. Seven mechanisms hold the problem in place, and none of them
is stupidity or corruption.

**2.1 The record is evidence, not a decision.** An entry in the record of rights is presumed true until the contrary is
proved (S-KLR133). Presumed true is not settled. A perfect RTC can still lose to a decree, and no amount of digitising
changes that. So the record can never be the last word, and the family still needs someone to prepare the case that
gets it changed.

**2.2 Registration and mutation are two different acts, and only one of them happens by itself.** A sale is registered
at the sub-registrar. Who the record names is changed by the revenue office. Karnataka now passes a J-slip electronically
from Kaveri to Bhoomi for registered transfers of agricultural land, so the mutation follows the registration (S-JSLIP).
Inheritance is not a registered transfer. Nothing is presented at a sub-registrar when a father dies, so no J-slip is
generated, so no mutation starts. Some categories already auto-mutate in five days since April 2024 (S-SAKALA), which
shows the machinery works when a case is started. The gap is the starting.

**2.3 Nothing pushes the family to start.** The law asks heirs to report an inheritance within three months, and the
late fee is two rupees, up to ten after a year (S-KLR128). A penalty of two rupees is not a deadline. A family that
grieves, farms, and waits loses nothing today by waiting, and the state loses the record.

**2.4 The offices are not the bottleneck.** Once a case is filed, Sakala sets a limit of 32 working days for a
registered mutation and 40 for an unregistered one, with notice periods of 7 and 15 days. In 2024 the actual averages
were 9.4 and 17.5 days (S-SAKALA). Those are respectable numbers. The 48 lakh cases are not slow, they were never filed.
Reform has spent its effort on the queue, not on the first step.

**2.5 The first step costs a day, not money.** A certified RTC is Rs 25 (S-RTC). The cost is the trip to the Nadakacheri,
the queue, the missing death certificate, and the family tree certificate that nobody in the family has ever seen. That
is a day of wages and three documents, and it has to be done before anything else can start.

**2.6 The old layer is written in a language the tools cannot read.** About 4.4 crore people report Kannada as their
mother tongue (S-KANNADA). Older deeds use letters modern Kannada dropped, revenue vocabulary that appears in no
dictionary a model was trained on, Kannada numerals, and money in rupees, annas and cash from before decimalisation. The
research literature on historical Kannada recognition reports degraded documents, uneven spacing and no public annotated
dataset (S-HKHPL, S-LIPI). Many young family members cannot read the old hand either. The document is legible to the
one person in the village who is paid to read it, and that is the whole supply chain.

**2.7 Paper is the root of title, and paper can exist twice.** A sale of immovable property worth Rs 100 or more is
valid only by a registered instrument (S-TPA54). The register records a document, not a parcel. Two documents can both
exist, and a seller can hand the same paper to two buyers. Nothing digital removes that, because the register's answer
is procedural, not physical: priority of registration (S-REG23, S-REG47, S-REG48), possession under a written contract
(S-TPA53A), and the status of any pending suit (S-TPA52).

**2.8 Nobody is paid to finish the case.** A deed writer is paid to write a deed. A lawyer is paid to opine on a sale.
A bank is paid to lend against a clean title. The family's unfinished inheritance is not on anyone's revenue line. That
is the gap, and it is also the reason a product here has to find a payer other than the family.

## 3. What Vamsha does

```
voice or photo  ->  capture  ->  read  ->  attest  ->  claims and chain  ->  VERIFIER (code)  ->  case plan
                ->  co-heir consent  ->  value range  ->  lender file, once
```

1. **Capture.** The family photographs or speaks. Each page gets three frames, a quality score, and a hash.
2. **Read.** The reader returns every field with the line and span it came from, in Kannada and English, and a state:
   confirmed, attested, ambiguous or unreadable.
3. **Attest.** Anything ambiguous goes to a named person on a bilingual sheet: the deed writer, a translator giving a
   certificate, or the village accountant. Their name, role, time and the hash of what they signed go into the case log.
4. **Claims and chain.** Every claim on the parcel (sale, mortgage, inheritance, partition, attachment, possession,
   notice) is written to an append-only ledger and reconciled against the public record. A claim that is not in the
   public record stays labelled as an app-side claim.
5. **Verify.** Deterministic code, which the agents cannot override, runs its checks: citations, documents, survey
   number, extents, names, dates, heirs, shares that sum to exactly one, consent, chain gaps, claim conflicts, open
   encumbrances, possession, tenure flags, and whether a language reading was attested.
6. **Plan and consent.** The case plan names the office, the form, the papers and the days. Every living co-heir is
   asked in their own language, and one no stops the case.
7. **Value and file.** A value range with a confidence, leaning low, and one lender file, delivered once.

The verifier is the product. In the current build it refuses a file whose shares add up to 5/4, whose owner has a
different name on the death certificate, whose survey numbers disagree, or whose co-heir has said no. The measured
results are in `docs/benchmark.md` and are produced by the code, not typed by hand.

## 4. The three hard questions, answered honestly

A jury of bankers and registrars will attack these three. The build has to answer them with a mechanism, and the answer
has to say what is real and what is theatre.

### 4.1 The seller keeps the papers after he sells

**No app can prevent this.** A second sale is prevented by registration priority, by possession, and by a suit, and all
three live in public records. What an app can do is make the second claim visible before money moves, and make the
family's own document tamper-evident from the day they photograph it.

| Claim someone might make | Real or theatre | Why |
|---|---|---|
| Stop a second sale | **Theatre** | The register records documents. Two can exist. Any product claiming prevention is lying. |
| Detect a competing registered transfer | **Real** | The encumbrance certificate and the deed chain show it. A chain that does not connect is a finding. |
| Detect a mortgage that never appears on an EC | **Real** | A mortgage by deposit of title deeds is never registered. CERSAI exists for exactly this (S-CERSAI). |
| Detect a pending suit | **Real** | e-Courts case status, and s.52 makes a later transfer vulnerable to the decree. |
| Prove this copy existed, unchanged, at a time | **Real** | SHA-256 plus an RFC 3161 timestamp from a licensed time stamping authority (S-TSA). Under s.63 of the evidence law an electronic record is proved with a hash and a certificate (S-BSA63). |
| Prove the document is genuine | **Not possible** | A hash proves the bytes did not change. It says nothing about whether the seal is real. |
| Prove who owns the land | **Not possible** | That is a decision for the revenue authorities and the courts. |
| An app-side registry with legal effect | **Theatre**, until a registrar or a lender adopts it | A registry nobody is required to search binds nobody. |
| An app-side claim ledger as an audit trail and a conflict detector | **Real**, with a cold start | It catches a second claim from anyone using the same ledger, and it detects tampering in its own history. |
| The statutory mutation notice window as a challenge period | **Real** | The revenue office runs a notice period of 7 days for a registered mutation and 15 for an unregistered one, and invites objections (S-SAKALA). Vamsha can prepare the notice, track the window and record objections, because the office, not the app, gives it force. |
| A countdown the app invented | **Theatre** | A timer with no authority behind it is decoration. |
| Chain of custody: who presented what, when, with what ID | **Real as an audit trail**, not as proof | It is what a fraud complaint and a lender's file both need. |

So the build does four things. It reconciles every claim against the public record and labels anything unmatched as an
app-side claim only. It keeps an append-only, hash-chained ledger per parcel so a second claim on the same share becomes
a conflict, and so any later edit to the ledger is detectable. It freezes each document with a hash and, when a licensed
TSA is configured, a timestamp, labelled truthfully when it is not. And it refuses to issue a clean-to-sell report while
a conflict, an open charge, an unverified possession or a pending suit is unresolved.

### 4.2 Old Kannada that no model and few people can read

This is a vocabulary and script problem before it is a model problem, and pretending otherwise is how these demos fail
in front of a Kannada speaker.

- **The script.** Modern Kannada dropped letters that old deeds use, notably ಱ and ೞ. The reader normalises them and keeps
  the original beside the normalised form, so the screen shows what is written and what it was read as.
- **The vocabulary.** Revenue terms that no general model knows: hissa (share of a subdivision), pot kharab
  (uncultivable area), khata, pahani, inam, sannad, palupatti (partition deed), phodi (subdivision). Vamsha carries them
  as a glossary in the repository, as data with variant spellings, archaic forms, a modern gloss, a range of meanings,
  and a flag saying whether a person must confirm. A reviewer can read the file and add a row. That is the honest answer
  to "the vocabulary is not in any model": the vocabulary is ours, it is auditable, and it does not pretend to be
  complete.
- **The numerals and the money.** Kannada digits are converted and the original kept. Amounts before decimalisation are
  parsed as rupees, annas and cash and are never silently converted into today's rupees.
- **The states.** Every field is confirmed, attested, ambiguous or unreadable. Only the first two can feed a share, an
  extent, a date or a name comparison. An ambiguous reading can never become a number. This single rule is worth more to
  a jury than any accuracy claim, because it is the difference between a tool that guesses and a tool that asks.
- **The person.** The attestation sheet is a document: bilingual, with the exact spans, the alternatives, a signature
  block, and the hash of what was signed. The attester is a named human with a role, and the app records who they were.
- **Out of scope, and said out loud:** palm-leaf manuscripts, documents before about 1900, non-Kannada scripts (some
  Karnataka districts hold Marathi and Urdu records from before reorganisation), and any automatic translation of legal
  effect. Handwriting accuracy on real paper is measured with a consented set, not asserted.

### 4.3 Pages that are torn, faded or incomplete

- **Capture.** Three frames per page at different exposures, best frame per region, and per-page scores for sharpness,
  contrast, glare and ink coverage. The scores are a heuristic and are labelled as one.
- **Anatomy.** A registered deed has parts: parties and recitals, schedule of property, the executant's signature, two
  witnesses, the identifying witness, and the sub-registrar's endorsement with document number, book, date, and fee and
  stamp particulars. The seal and the endorsement are what make it a registered deed rather than a copy of one. Page
  numbering gives a missing-page test.
- **Three states, never mixed.** Readable, unreadable (torn, faded, cut), absent (never there). A torn page is not
  evidence of fraud and a faded one is not evidence of forgery. Both stop a conclusion; neither becomes a finding about
  the document's truth.
- **The verdict is "incomplete", not "clean".** It produces a gap report that names the missing part and its
  consequence, plus the application for a certified copy from the sub-registrar under s.57 of the Registration Act
  (S-REG57). That is the legal fix for a torn original: a fee and a visit, not a lawyer.
- **No filling.** If the extent line is torn, the extent is unknown. It is not the number from the RTC. The app never
  closes a gap with a plausible value.

## 5. Who else is in this market

| Who | What they do | Where they stop |
|---|---|---|
| **Landeed** | Record retrieval across many states. On its own site: 28 states, 1.8 billion records reconciled, 8 million people and institutions (S-LANDEED). | Retrieval. A faster RTC does not tell you whether the seller can convey, and it does not finish the family's mutation. |
| **Deedwise** | Title search for banks, NBFCs and developers. Its own description: nine government systems, 23 published checks, CERSAI and e-Courts, Kannada and English reconciled, a lawyer signs (S-DEEDWISE). | It answers the buyer's question, "can the seller convey", for a fee paid by the lender. It does not run the family's inheritance case or compute the shares. |
| **LegiScore** | Title reports with a letter risk grade, aimed at lenders (S-DEEDWISE). | A grade is not a case file, and the family is not the customer. |
| **TalkingLands** | Parcel mapping and geospatial layers (S-DEEDWISE). | Where the land is, not who owns it. |
| **Government rails** | Bhoomi, Kaveri, Dishaank, e-Swathu, e-Courts, CERSAI, and 99.90% of records of rights computerised nationally with 40.58 crore parcels carrying a unique parcel ID (S-DILRMP). | Free and authoritative, and still a stack of documents rather than a finished case. No open API for a third party. |
| **The incumbent nobody names** | The licensed deed writer at the sub-registrar's office, the village accountant, and the family's lawyer. | Paid per document or per opinion, not per finished case. This is the real competition, and it is also the workforce. |

**Where Vamsha sits.** Every serious player in this market sells to the buyer or the lender and answers "is this title
safe to take". Vamsha starts one step earlier and on the other side: who inherits this parcel, in what share, what is
stopping the record from saying so, and what will the office accept. The same evidence file then goes to a lender. The
overlap risk is real and should be said out loud: a funded title-search company could move into the family side. The
answer is the two things they do not have, the share arithmetic with a refusal, and a parcel ledger that gets cheaper
to run every time someone uses it on the same village.

## 6. Business case

**Who pays.** Two payers, in this order.

1. **A lender or a co-operative bank, per complete file.** Lenders already buy title diligence; the manual route is a
   panel advocate's search, which one vendor describes as two to four weeks per property (S-DEEDWISE). A file that
   arrives with evidence links, a refusal trail and a hash per document is worth paying for, because it is cheaper than
   the weeks and it is auditable afterwards.
2. **An operator, per case, at a JanAI Café or a deed writer's desk.** 94.2% of rural households have a phone and 95.7%
   of rural people aged 15 to 24 can use one (S-PHONE), so the family can speak to Vamsha themselves, but a login, an
   OTP or an office visit needs a person. The operator earns a fee per completed case, which turns an existing informal
   trade into paid, recorded work.

The family pays little or nothing. That is a design choice: the payer is the party that saves the weeks.

**Unit economics, as assumptions to test, not as facts.** Cost per case is operator minutes plus office fees (Rs 25 for
a certified RTC, S-RTC, plus the mutation fee) plus a platform fee. Revenue per case is a lender fee for a complete
file plus a small family fee. The two numbers that decide the business are the operator minutes per case and the lender
fee per file. Neither is known yet, and both are settled by one conversation with one branch manager and one café, not
by a spreadsheet. If a lender will not pay per file, the model fails, and it is better to learn that in week one.

**What compounds.** Every reconciled claim makes the next case on the same parcel cheaper, because the chain, the
tenure flags and the conflicting claims are already there. A village with forty unfinished inheritances is forty cases
that share one record base. That is the only part of this that gets better with volume, and it is why the first
customer should be a lender or a co-operative that sees many files in the same taluks.

## 7. Challenges

1. **No open API.** Kaveri, Bhoomi, CERSAI and e-Courts are portals with logins and captchas, not services. So retrieval
   is operator-assisted, which is honest, slower, and also the business model.
2. **The ledger's cold start.** A claim ledger is useful when the other side writes to it. Until then it is a private
   audit trail plus a conflict detector for anyone using Vamsha. Saying that plainly is better than pretending it is a
   registry.
3. **Liability.** Vamsha must never conclude ownership. Every screen says it prepares the case, and the lender's own
   counsel signs the opinion. The refusal is what keeps this defensible.
4. **Forgery.** A hash cannot tell a real seal from a good fake. The answer is not better hashing; it is the public
   record, the attester's name, and the notice window.
5. **Reading real paper.** The benchmark proves the checks, not the reading. Real scanned Kannada deeds, collected with
   consent, are the next measurement, and until then any accuracy figure would be invented.
6. **The long tail.** A family case runs for weeks: notice period, office steps, a co-heir who is in another district. A
   demo is minutes. The product has to be a case that resumes, which is why every stage is logged and replayable.
7. **Connectivity and devices.** A basic Android phone and a shared café machine, not a laptop.
8. **Consent and personal data.** Death certificates, family trees and ID numbers. IDs are masked in the transcript, and
   every case opens with the family's consent to process.

## 8. Benefits

- **The family.** One sitting instead of repeated visits, a plan in their own language, and no paying a stranger to read
  their own record back to them.
- **The lender.** A file with evidence links, a hash per document, and a record of what was refused and why. Cheaper
  than a four-week search, and auditable after sanction.
- **The record.** Each completed case removes one of the 48 lakh dead names. That is the public good, and it is
  measurable: cases completed, names changed, days from first contact to a filed application.
- **The operator.** Paid, recorded work for people already doing this trade informally.
- **The next buyer.** A parcel with a clean, reconciled history is cheaper to buy, and that is the compounding effect
  the ledger is for.

## 9. Feasibility

**Built and measured today.** The pipeline end to end, a deterministic verifier the agents cannot override, six Lyzr
agents with a labelled local fallback, synthetic Karnataka-style fixtures with planted faults, a 240-case benchmark, a
chaos test that kills the worker mid-case, a live self-test, a local mode that runs a whole case in one command, and a
site and app. Figures are in `docs/benchmark.md` and are reproduced by `npm run bench`.

**Needs a key or a partner, not a rewrite.** A Lyzr API key for the six agents to run live. A licensed time stamping
account for real timestamps. An operator-assisted path to the encumbrance certificate, CERSAI and e-Courts. One lender
or co-operative bank to price a file. One lawyer to sign off the rule set and the wording of every legal claim.

**One week of field work would settle the rest.** Ten real RTCs and deeds with consent, to measure the reader on real
paper; one branch manager, to price a complete file; one deed writer, to time the attestation step.

## 10. Viability

**The wedge** is the family-side inheritance case with a refusal, and a parcel ledger that a lender can rely on. It is
narrow on purpose: the funded players sell title diligence to buyers, and the government rails sell records. Nobody is
paid to finish the family's case, which is exactly why 48 lakh of them are unfinished.

**The risk** is that a funded record aggregator adds a family-side product, or that lenders keep buying a four-week
search because it comes with a lawyer's signature. The answer to the first is depth in one state and the ledger. The
answer to the second is to sell the file as an input to that signature, not a replacement for it.

**Kill criteria, written down before the pitch.** If no lender or co-operative will pay per complete file after ten
conversations, the model is wrong. If real-document reading accuracy is so low that every field needs attestation, the
operator cost per case is too high and the product is a service, not software. Both are worth knowing in a month.

## 11. Impact

For a family: the difference between land that can carry a crop loan and land cannot. After SVAMITVA, districts
with clear rural property cards saw sanctioned loan amounts rise about 23% (S-SVAMITVA), which is the closest measured
evidence that a clear record unlocks credit. That study covers village homestead land, not farmland, so it is evidence
of direction, not of size, and this file does not claim it for RTCs.

For the record: every completed case is one fewer dead name. For disputes: a chain that connects, a possession that is
recorded and a notice window that was used are the three things that keep a sale out of court, and the survey says
nearly two in three civil disputes are about land (S-LITIGANTS).

The honest limit: none of this is measured at scale yet. What is measured today is that the checks hold on synthetic
records, and that the pipeline refuses what it should refuse.

## 12. What Vamsha will not claim

- It does not prevent a second sale, and no app can.
- It does not prove a document is genuine, and a hash does not make it so.
- It does not decide title, ownership or shares in a dispute. It prepares the case; the revenue authorities and the
  courts decide.
- It does not read palm-leaf or pre-1900 manuscripts, or Marathi and Urdu records.
- It does not convert old rupees into today's rupees without saying so.
- It does not claim accuracy on real scanned paper until it has been measured on a consented set.
- Every record in the demo is synthetic and says so on line one. The office, the lender and the co-heirs are simulated
  and labelled.

## 13. Sources

| Id | Fact used | Source |
|---|---|---|
| S-DEAD-OWNERS | About 48 lakh owners named on Karnataka RTCs have died with no mutation to heirs; 1.91 crore RTCs, 4.05 crore owner entries, Rs 25 certified copy | IIHS, Evaluation of Quality of Land Records: Karnataka (draft, 2025), on gov.in: https://cdnbbsr.s3waas.gov.in/s3d69116f8b0140cdeb1f99a4d5096ffe4/uploads/2025/07/20250730596089689.pdf |
| S-SAKALA | Mutation limits of 32 and 40 working days, notice periods of 7 and 15 days, 2024 averages of 9.44 and 17.53 days, 5-day auto-mutation for some cases since April 2024 | same report, section 4 and table 2 (from sakala.kar.nic.in) |
| S-KLR128 | Heirs must report an inheritance within three months; late fee Rs 2, up to Rs 10 after a year | Karnataka Land Revenue Act 1964, ss.128-129: https://prsindia.org/files/bills_acts/acts_states/karnataka/1964/1964KR12.pdf |
| S-KLR133 | An entry in the record of rights is presumed true until the contrary is proved | Karnataka Land Revenue Act 1964, s.133: https://indiankanoon.org/doc/37664294/ |
| S-JSLIP | J-slips for registered transfers of agricultural land are transmitted electronically from Kaveri to Bhoomi | District Tumkur, Stamps and Registration: https://tumkur.nic.in/en/stamps-and-registration/ |
| S-HSA | Class I heir shares, Hindu Succession Act 1956 ss.8 and 10 | https://www.indiacode.nic.in/bitstream/123456789/1713/1/AAA1956suc___30.pdf |
| S-GUNTA | 1 acre = 40 guntas | CAG Report No. 5 of 2018 (Karnataka), ch. 1 |
| S-DILRMP | 99.90% of records of rights computerised; 40.58 crore parcels with a unique parcel ID | PIB, Ministry of Rural Development, 27 Aug 2026: https://pib.gov.in/PressReleasePage.aspx?PRID=2303882 |
| S-SVAMITVA | Sanctioned loan amounts rose about 23% in districts after SVAMITVA property cards (homestead land, not farmland) | EAC-PM Working Paper WP/46/2026: https://eacpm.gov.in/wp-content/uploads/2026/04/Unlocking-property-rights-through-SVAMITVA-Fin-rev.pdf |
| S-DEBT | 50.2% of agricultural households in debt, average outstanding Rs 74,121 | NSO SAS 2019 via PIB, 10 Sep 2021: https://pib.gov.in/PressReleasePage.aspx?PRID=1753856 |
| S-LITIGANTS | Nearly 66% of respondents in civil cases said the dispute was about land or property | DAKSH Access to Justice Survey 2016: https://www.dakshindia.org/access-to-justice-survey-findings-india |
| S-PHONE | 94.2% of rural households have a phone; 95.7% of rural people aged 15-24 can use one | NSO CAMS 2022-23 via PIB, 9 Oct 2024: https://www.pib.gov.in/PressReleasePage.aspx?PRID=2063571 |
| S-KANNADA | 4,37,06,512 people reported Kannada as mother tongue | Census 2011, Paper 1 of 2018 (C-16): https://censusindia.gov.in/nada/index.php/catalog/42458 |
| S-TPA54 | A sale of immovable property worth Rs 100 or more needs a registered instrument | Transfer of Property Act 1882, s.54: https://www.indiacode.nic.in/bitstream/123456789/14648/1/tpa.pdf |
| S-TPA52 | A transfer during a pending suit is vulnerable to the decree (lis pendens) | TPA 1882, s.52: same PDF |
| S-TPA53A | Part performance: possession under a signed written contract gives a defence | TPA 1882, s.53A: https://research.lawsathi.in/acts/transfer-of-property-act-1882/section-53a/ |
| S-REG23 | A document must be presented within four months of execution | Registration Act 1908, s.23: https://www.indiacode.nic.in/bitstream/123456789/15937/1/the_registration_act%2C1908.pdf |
| S-REG47 | A registered document operates from its execution date, not its registration date | Registration Act 1908, s.47: https://indiankanoon.org/doc/456575/ |
| S-REG48 | Priority among registered documents relating to the same property | Registration Act 1908, s.48: same PDF as S-REG23 |
| S-REG57 | Registering officers give certified copies of entries in the books | Registration Act 1908, s.57: https://indiankanoon.org/doc/9115/ |
| S-CERSAI | CERSAI is the statutory central registry of security interests, including immovable property other than equitable mortgage | SARFAESI Act 2002: https://www.indiacode.nic.in/bitstream/123456789/2006/1/A2002-54.pdf ; RBI/2018-19/96: https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=11439&Mode=0&fn=2 |
| S-TSA | Certifying Authorities provide time stamping service under the IT Act regulations; time stamping legally establishes time | Controller of Certifying Authorities: https://cca.gov.in/timestamping.html and https://cca.gov.in/sites/files/pdf/guidelines/CCA-TSG.pdf |
| S-BSA63 | An electronic record is proved with a hash value and a certificate | Bharatiya Sakshya Adhiniyam 2023, s.63: https://www.indiacode.nic.in/bitstream/123456789/20063/1/a2023-47.pdf |
| S-HKHPL | A historical Kannada palm-leaf dataset exists as a segmentation benchmark | https://doi.org/10.7759/s44389-025-04511-6 |
| S-LIPI | Historical Kannada recognition research reports degraded documents, uneven spacing and no publicly available annotated dataset | AttentionLipi, Trans. on ML and AI: https://doi.org/10.14738/tmlai.14001.19862 |
| S-LANDEED | Landeed's own published figures: 28 states, 1.8B+ records, 8M+ users | https://www.landeed.com/ |
| S-DEEDWISE | A competitor's published comparison of Deedwise, Landeed, LegiScore and TalkingLands, quoting each vendor's own product description | https://www.deedwise.ai/title-search-services-india (a vendor's own page, used for what each vendor says about itself) |
| S-LYZR | Lyzr agent API, session memory, structured output, voice agents | https://docs.lyzr.ai/ |
| S-BENCH | Vamsha's own measured numbers | `docs/benchmark.md`, `bench/results.json`, `bench/chaos.json`; reproduce with `npm run bench`, `npm run chaos`, `npm run selftest` |
