# Vamsha: pitch video, script v2 (animated 3D story)

Replaces the 10-scene explainer (`video-script.md`, v1) with a pitch that follows the owner's order: hook, problem, reveal,
what nobody else has, the agents, the output, the build, scale and money, close. Voice follows `author-english` (flowing
spoken lines, one feeling inside each, no signposts); judging follows `hackathon-winner` (problem in 10 s, magic moment by
about 40 s, one incident that breaks and is caught, a way for a judge to try it).

**Length:** 2:48 (168 s). About 390 spoken English words at roughly 2.6 words a second, plus three short Kannada lines.
**Cast (invented, toon-shaded, the same rigs as the site):** Mahesh (farmer), Gowramma (his mother), Lakshmi (his sister in
Bengaluru), the bank officer, the JanAI Café helper, the moneylender. Ramaiah, the dead owner, is only a name on paper.
**Every record, person and file is synthetic**, tagged "Synthetic family and records" in the first frame and on every document.

## Beats

### 1. Hook · 0:00-0:10
- **Narration:** "Forty-eight lakh dead owners are still named on Karnataka's land records, so their families can't borrow on
  the land they farm, until Vamsha helps move it into their name."
- **3D shot:** Dawn over ragi. Mahesh walks a furrow; the camera rises and the field folds flat into a giant RTC sheet with
  the owner cell reading RAMAIAH and a small headstone beside it (0:00-0:04). Pull back fast: the sheet shrinks to one dot
  on a Karnataka map and the map fills dot by dot (0:04-0:08). Cut to Gowramma's hand holding a plain Android phone; the
  Vamsha mark lands on its screen (0:08-0:10).
- **Overlay:** counter rolling 0 → 48,00,000, settling as "48 lakh"; source line under it.
- **On-screen text:** "48 lakh dead owners still on Karnataka's land records" · "IIHS, 2025" · "Vamsha ವಂಶ"

### 2. The problem, human first · 0:10-0:33
**2a · 0:10-0:20**
- **Narration:** "Mahesh learned it at the bank, where the officer scrolled to his father's name, eleven years after the
  funeral, and pointed him back out the door towards the moneylender."
- **3D shot:** Bank counter, warm tube light. The officer's finger stops on RAMAIAH; a red stamp thumps NOT ELIGIBLE.
  Match-cut on the red to the moneylender's doorway; Mahesh steps through it.
- **On-screen text:** "Owner on record: Ramaiah (died 11 years ago)"

**2b · 0:20-0:33**
- **Narration:** "Nobody hurries to fix it when the late fee is two rupees, and once the papers turn out to spell Ramaiah
  two different ways, with his sister Lakshmi far off in Bengaluru, the whole thing goes into a drawer."
- **3D shot:** Kitchen table. A Rs 2 slip drops; two certificates slide in side by side, RAMAIAH / RAMAYYA lit up; a phone
  shows Lakshmi on a Bengaluru balcony. Gowramma sweeps all of it into a drawer, which clicks shut.
- **Overlay:** "Late fee: Rs 2" with a tiny law citation.
- **On-screen text:** "Late fee for reporting an inheritance: Rs 2 (KLR Act s.128-129)"

### 3. The solution reveal (climax of act one) · 0:33-0:51
**3a · 0:33-0:38 (Kannada, subtitled; lines taken from `core/fixtures.mjs`)**
- **Helper (on camera):** "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?" *(Pahaniyalli yaara hesaride? Whose name is on the pahani?)*
- **Gowramma:** "ರಾಮಯ್ಯ." *(Ramayya.)*
- **3D shot:** JanAI Café, morning. The helper sits beside Gowramma and holds the phone towards her; her voice becomes a
  waveform rising off the screen.

**3b · 0:38-0:51**
- **Narration:** "So a helper at the village JanAI Café opens Vamsha on a plain Android phone, Gowramma answers in Kannada,
  and her family tree draws itself while every fact keeps the line it came from."
- **3D shot:** The drawer opens and the papers fly out, each landing as a glowing line in the air; threads run from each
  line to a branch of a family tree growing above the table. Camera circles once. Mahesh, in the doorway, stops.
- **Overlay:** real capture `submission/img/app-heir.png` slides in on the phone; two chips tick on: "reader", "interviewer".
- **On-screen text:** "Speak in Kannada. Every fact cites its line."

### 4. What nobody else has · 0:51-1:24
**4a · 0:51-1:05 (the incident that breaks and is caught)**
- **Narration:** "The checking after that is plain code with no AI in it, so when a draft gives four heirs a quarter each in
  a family of five, Vamsha refuses, points at the line, and sends nothing."
- **3D shot:** Four pie slices drop into a brass dish; it overflows and the total glows red, 5/4. A REFUSED stamp in stamp
  red. A beam points to the cited line on the record. At the bank, the lender's inbox tray stays empty; dust settles.
  Then five slices of 1/5 slide in and the total reads ONE.
- **Overlay:** label on the dish "CODE, no AI"; real capture `app-refused.png`; eight check lights (names, survey no.,
  extents, dates, shares, heirs, documents, citations).
- **On-screen text:** "Shares: 5/4 → REFUSED, with the evidence" · "Sent to the lender: nothing"

**4b · 1:05-1:15**
- **Narration:** "Across two hundred and forty test families, none of the hundred and forty flawed files reached a lender,
  even with the worker killed six times mid-run."
- **3D shot:** A conveyor of 240 small file boxes runs past the bank window; red ones peel off into a bin, green ones go in.
  Twice the conveyor's power cable is yanked out (a cartoon plug, "kill -9"), the belt freezes, restarts, and no box is
  missing or doubled.
- **Overlay:** three counters: "0 of 140 flawed files sent" · "100 of 100 clean files through" · "6 × kill -9: 0 lost, 0 doubled".
- **On-screen text:** "240 synthetic cases · `npm run bench` · `npm run chaos`"

**4c · 1:15-1:24**
- **Narration:** "When the office sends a file back, Vamsha reads the notice and rewrites the plan, and the whole thing runs
  offline with one command."
- **3D shot:** A calendar flips; an envelope marked RETURNED lands; its line "death certificate not attested" lights up and
  the plan's step cards reshuffle to put "Get an attested copy" first. Pull out: the whole scene sits inside a laptop on a
  table with its Wi-Fi icon struck through.
- **On-screen text:** "Office (simulated) returns the file → plan rewritten" · "`npm run local`: no installs, no key, no internet"

### 5. Six agents, and where AI is deliberately absent · 1:24-1:41
- **Narration:** "Six agents handle everything that needs language, from reading the record to reaching the co-heirs, and
  they run locally today with Lyzr as the plug-in path once a key is set, while every share, check and file stays in
  plain code."
- **3D shot:** The café wall opens into a cutaway: six small worker figures at six desks along a moving case folder, each
  with a name card; behind a glass wall, a brass machine (the verifier) stamps the folder. Folder colour changes at each desk.
- **Overlay, left (GenAI):** reader (cited extraction), interviewer (Kannada), caseworker (explains each step aloud),
  coheir (consent notes), followup (reads office notices), valuer (explains the range).
- **Overlay, right (code, no AI):** verifier, exact heir shares (Hindu Succession Act), case plan, value range, lender PDF.
- **On-screen text:** "6 agents run locally today · Lyzr agent adapter ready, not yet run live" · "Shares, checks, file: code"

### 6. The output, end to end · 1:41-2:01
**6a · 1:41-1:44 (Kannada, the caseworker voice from the phone; line from `core/plan.mjs`)**
- **Phone:** "ಪೌತಿ ಖಾತೆಗೆ ಅರ್ಜಿ ಹಾಕಿ." *(Pouthi khaatege arji haaki. Apply for the inheritance khata.)*

**6b · 1:44-2:01**
- **Narration:** "Lakshmi says yes in a voice note, the office gets a ready application, and the bank gets one clean file
  with the heir tree, the evidence and a cautious value range, so Mahesh walks back to that counter with a record it can trust."
- **3D shot:** Bengaluru balcony: Lakshmi holds the mic button, a green tick flies across the map to her branch of the tree.
  One clean folder slides onto the officer's screen: title chain, heirs, checks, a value as a range with a confidence bar.
  Back at the counter, the same officer, the same finger, and this time the stamp is green.
- **Overlay:** real capture `app-ready.png`; stamp READY.
- **On-screen text:** "Co-heir consent by voice note" · "Value: a range with a stated confidence" · "Office and lender simulated"

### 7. How we ship it · 2:01-2:15
- **Narration:** "Next come the live agents and real Kannada speech, the reader measured on real consented records, a branch
  manager's verdict on the file, and then a pilot in one district through the service centres families already use."
- **3D shot:** A road out of the village; four milestone stones light up one by one as the camera drives past, ending at a
  café with a queue outside.
- **Overlay, the milestones:** 1. Lyzr key → six live agents, Lyzr Voice for the phone · 2. 10+ consented real RTCs to
  measure the reader · 3. a branch manager reviews the lender file · 4. district pilot via JanAI Café-type centres
  (district: ASSUMPTION, to be chosen with partners).
- **On-screen text:** "Prototype today → live agents → real records → district pilot"

### 8. Scale and the business · 2:15-2:31
- **Narration:** "Each check takes under a millisecond and a new state only needs its own rule set, while the lender pays
  for each verified file, since a half-done one wastes staff time, and families pay little or nothing."
- **3D shot:** The Karnataka map from the hook again; dots turn green in waves. The map slides aside to show more states as
  blank outlines, each with a slot labelled "rule set". Coins flow from the bank to the café helper and to Vamsha; a
  small coin from the family only.
- **Overlay (sourced):** "median 0.7 ms, p95 2.5 ms per case (machine time, local agents)" · "every stage saves the case
  before the next, so any worker picks it up" · "1.91 crore RTCs in Karnataka" · "certified RTC: Rs 25".
- **Overlay (labelled ASSUMPTION, see box below):** per-file fee, operator share, cost per case.
- **On-screen text:** "Lender pays per verified file · families pay little or nothing · café operators earn per case"

### 9. Close and call to action · 2:31-2:48
- **Narration (2:31-2:43):** "Behind those forty-eight lakh names are families waiting for the record to catch up, and
  Vamsha gets them there in Kannada without ever sending a bank a file it can't prove."
- **Narration (2:43-2:48):** "Try it yourself with one command, or press Check every stage."
- **3D shot:** Dusk on the same ragi field from the opening; the RTC sheet rises again and the owner cell rewrites itself
  from RAMAIAH to the heirs' names, the headstone dissolving into the soil. Mahesh and Gowramma on the bund.
- **End card:** "Vamsha gets a dead man's land into his family's name, in Kannada, and never sends a bank a file it can't
  prove." Under it: `npm run local` · live link [paste after deploy] · "For the jury: press Check every stage".

## Unit economics (on screen only, every figure labelled)
| Item | Figure | Status |
|---|---|---|
| Dead owners on Karnataka RTCs | about 48 lakh | sourced, S-DEAD-OWNERS |
| Average outstanding loan of an indebted farm household | Rs 74,121 | sourced, S-DEBT |
| Certified RTC copy | Rs 25 | sourced, S-RTC |
| Machine time per case | median 0.7 ms, p95 2.5 ms | measured, `docs/benchmark.md` |
| Lender fee per verified file | Rs 300 | **ASSUMPTION**, to price with branch managers |
| Café operator's share of that fee | Rs 100 | **ASSUMPTION** |
| Model and hosting cost per case with live Lyzr agents | under Rs 30 | **ASSUMPTION**, unmeasured until the first live run |
| Year-one pilot volume | 1% of 48 lakh = 48,000 files | **ASSUMPTION** (arithmetic on an assumed take-up) |

None of the ASSUMPTION rows is spoken. If shown, each carries a visible "ASSUMPTION" tag.

## Honesty rules for the edit
1. Lyzr: say and show "six agents run locally today; Lyzr is the plug-in path". Change the line to "six Lyzr agents" only
   after a live trace shows "Lyzr agent vamsha-…" (HANDOFF.md, item 1).
2. 0 of 140, 100 of 100, 6 kills, 0.7 ms are the outputs of `npm run bench` and `npm run chaos`; always show "240 synthetic cases".
3. The office, the bank screen and Lakshmi's reply are simulated and captioned so; no real bank or government logo appears.
4. No "months to minutes" claim anywhere; we have no measured field baseline.
5. Speech in the prototype uses the browser's kn-IN voice when the device has one; say "Kannada voice", not a vendor.
6. The three Kannada lines come from the repo's own strings; have a native speaker check the reading and the subtitles.
7. Invented story details: "eleven years", the names, the Bengaluru balcony, the calendar dates; alt hook 1 adds
   "forty years" and "three acres" (from v1).

## Why the hook works
It puts the whole pitch into ten seconds a half-watching judge can hold: a living family on a field, a dead man's name on
the paper that rules it, and one sourced number, 48 lakh, that turns one family's bad luck into a state-wide failure. The
picture does the explaining (field folds into a record, the record shrinks to a dot, the dots fill the state), so the
voice only has to name the loss, which is credit, and the fix, which is Vamsha, before the tenth second. Ending the hook
on the phone in Gowramma's hand tells the judge who the user is and what device she owns before the story even starts.

## Three alternative hook lines
1. "Mahesh has ploughed the same three acres for forty years, but the bank only sees his dead father's name, and so do
   the records for forty-eight lakh more owners across Karnataka."
2. "In Karnataka the law fines a family two rupees for not moving a dead man's land into their name, which is why about
   forty-eight lakh of those names are still on the record, and why Vamsha exists."
3. "Ask a bank for a loan on your family's land in Karnataka, the owner it finds may be a man who died
   years ago; Vamsha is how the family gets the record back in their own name, in Kannada."
