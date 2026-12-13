# Vamsha: pitch film, narration script v3

Replaces v2 (`pitch-script-v2.md`, rated about 6/10: "still feels very scripted... has to feel like a real person").
What changed:
- The voice is one founder telling it. There are small asides ("very politely", "all of two rupees", "never, ever"), a point of view, and contractions.
- The architecture has a spoken spine ("first... second... and third... only then..."), and each step hands its output to the next.
- The 5/4 refusal is now the climax of act two. It comes right after the gate is explained, so the viewer knows the rule before it bites (author-english, 2026-10-28: understood before clever).
- The close echoes the hook ("Forty-eight lakh...").

Shape: the owner's order (hook, problem, reveal, how we differ, six agents and GenAI, proof and output, how we built it, scale and business, close) inside the hackathon-winner video template:
- problem in 10 s
- the magic moment before 0:50
- one incident that breaks and is caught
- the number
- how to run it (on the end card)
- a warm line to remember

The whole cap is used (2:50-2:58, pattern 32).

**Length:** 461 spoken words. At 160 words a minute, with the two held pauses and a short breath between scenes, that is about **2:57**. See the self-check for trims if the take runs long.
**Cast (from the repo, synthetic):**
- Mahesh, the farmer
- Ramaiah, his late father, the owner on record
- Gowramma, his mother
- Lakshmi, his sister in Bengaluru
- the JanAI Café helper (unnamed in the repo)
- the bank officer
- the moneylender

Village: Hosahalli (on screen only). Every record and person is synthetic and tagged so. The office, bank and lender are SIMULATED.

## (a) Timing table

Shot numbers refer to `film/js/shots.js`. **VC** marks a beat that needs a visual change from the current cut. Once the new voice is recorded, every shot is re-keyed to its words (author-english: "the shots are re-keyed after the new voice is recorded"), and `film/data/timeline.json` and the captions are regenerated.

| # | Time | Beat | On screen | Spoken line |
|---|---|---|---|---|
| 1 | 0:00-0:12 | Hook: the number | Shot 1: crane over the houses; the counter locks on "48 lakh" during the pause, with "about 48 lakh · IIHS 2025" and "Synthetic family and records". Shot 2 on "Karnataka's": the record reading RAMAIAH. Shot 3 on "families farming": the bank, the officer shakes his head. Shot 4 on "rupee": Mahesh's face falls. **VC:** shot 5 (the Vamsha mark) moves to scene 4, because the hook no longer names the product. | Forty-eight lakh… is how many dead people are still named as owners on Karnataka's land records, which means the families farming that land can't borrow a rupee against it. |
| 2 | 0:12-0:24 | Problem with a face | Shot 6 on "Mahesh": the MAHESH · FARMER card and the HOSAHALLI chip. Shot 8 whips to the bank. Shot 9 on "Ramaiah": the officer's screen, "Owner on record: Ramaiah (died)". Shot 10 on "moneylender". **VC:** shot 7 ("forty years" crane) is cut or held under "ragi field". | Mahesh ran into this at the bank, where his ragi field still belongs, on paper, to his late father Ramaiah, so the officer, very politely, sent him to the moneylender. |
| 3 | 0:24-0:33 | Why it stays stuck | Shot 11: the café bench. Shot 12 on "two rupees": "Late fee: Rs 2 (KLR Act s.128-129)". Shot 13 on "two ways": RAMAIAH / RAMAYYA. **VC:** shots 14-15 (map to Bengaluru, Lakshmi) move to scene 9. | And nobody rushes to fix it, since the late fee is all of two rupees, and the papers spell Ramaiah two ways anyway. |
| 4 | 0:33-0:51 | Reveal (climax of act one) | **VC:** the mark "Vamsha ವಂಶ" lands on "Vamsha" (it was shot 5). Shot 16: "a case worker that speaks Kannada", with the bubble ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?. Shot 17 on "JanAI": the helper opens it on a plain phone (POV). Shot 18 on "Gowramma": her tree grows beside her. | So we built Vamsha, a case worker that speaks Kannada and helps a family move their land out of a dead man's name into their own. At the JanAI Café a helper opens it on a plain phone, and as Mahesh's mother Gowramma answers, her family tree draws itself. |
| 5 | 0:51-0:59 | How we differ | **VC:** a split card on "never, ever". Left: "AI: listens, reads, explains". Right: "CODE: decides". It can reuse the AI / code split from shots 36-38. | That part is the AI doing what it's good at, but we never, ever let it decide who owns what. |
| 6 | 0:59-1:30 | The six agents and the gate (the spine) | Shot 33: six agents and one gate. "first": shots 19-20, the reader goes through each paper and every fact keeps its line. "Second": the tree from shot 18. "third... the gate": the eight-light checklist from shot 24, with all eight lights named (citations, documents, survey no., extents, names, dates, heirs, shares) and "CODE · NO AI". "Only then": strip cards 34-35 for caseworker, co-heir, follow-up and valuer. **VC:** ordinal chips 1 READER, 2 INTERVIEWER, 3 GATE; the gate comes before the other four; the strip is re-keyed. | Every case runs through six agents and one gate, and first, the reader agent goes through every paper and keeps the line each fact came from. Second, the interviewer turns Gowramma's answers into a family tree, and third, that tree hits the gate, eight checks in plain code, from the survey number to the shares. Only then do the other four step in, explaining the plan, asking each co-heir for a yes, reading office notices and keeping the value range cautious. |
| 7 | 1:30-1:50 | The incident: 5/4 REFUSED (climax of act two) | Shot 22: five ¼ cards. Shot 23 on "five quarters": = 5/4, NOT 1. Shot 24 on "refused": the REFUSED stamp (the film's one settle), "SHARES MUST TOTAL EXACTLY ONE". Shot 26 on "nothing": LENDER INBOX 0, SIMULATED LENDER. **VC:** a new beat on "one fifth each": five ⅕ cards = ONE. Shot 25 (the real app, refused check) can sit under "shows the family". | Say a draft gives five heirs a quarter each, which sounds fair until you notice that's five quarters of one field. The gate stamps it refused. It sends the lender nothing and shows the family what the law actually gives, one fifth each, so nobody ends up fighting over a fraction. |
| 8 | 1:50-1:59 | The number | Shots 27-28: the 240 tiles, "0 OF 140 FLAWED FILES", "100 CLEAN · ALL WENT THROUGH", "240 synthetic cases · npm run bench". **VC:** add the chip "100 of 100 planted misreads caught". | Across two hundred and forty synthetic cases, none of the hundred and forty flawed files reached a lender, and all hundred clean ones did. |
| 9 | 1:59-2:12 | Output: how it solves Mahesh's problem | Shot 15 or 39 on "Lakshmi": the LAKSHMI · HIS SISTER · IN BENGALURU card and her voice note, tagged SIMULATED REPLY. Shot 42 on "walks back": the whip back to the bank. Shot 43: the green stamp. Shot 43b: Mahesh's reaction, the reverse of his face falling in shot 4. Shot 41's file contents (heir tree, evidence, value range) can flash on "file". Tag: SIMULATED BANK. | Mahesh's case comes out clean, so his sister Lakshmi says yes by voice note. And this time he walks back to the same counter with a file the officer can check line by line. |
| 10 | 2:12-2:31 | How we built it (setup) | **VC:** a new three-layer card on "Underneath". Top: six agents. Middle: eight-check gate (code). Bottom: case log, "each step saved before the next". Shot 29 on "crashed": "kill -9 · 40 cases · 6 CRASHES · 0 LOST · 0 SENT TWICE". Shot 32 on "one command": `npm run local`, "no installs, no key, no internet". Shots 36-37 on "locally today" and "Lyzr": "6 agents run locally today · Lyzr adapter ready, NOT YET RUN LIVE". **VC:** "median 0.7 ms · p95 2.5 ms per case (machine time)" moves here from shot 48. | Underneath, every step is saved before the next one starts. So when we crashed the worker six times with kill dash nine, across forty cases, nothing was lost or sent twice. It runs offline with one command, and the six agents run locally today, with Lyzr as the plug-in path. |
| 11 | 2:31-2:46 | Scale and business | Shot 49 on "new state": state outlines with "rule set" slots, tagged PLANNED. Shot 50 on "Lenders": "Lender pays per verified file · Rs 300 · ASSUMPTION". **VC:** a caption that replaces the old spoken line from shot 51: "a half-done file wastes the lender's staff time". **VC:** a "café helper Rs 100 · ASSUMPTION" tag. Shot 52 on "families": the family at home, "families pay little or nothing". **VC:** roadmap shots 44-47 are cut or become a 1-second overlay: "PLANNED: live Lyzr agents → real consented records → district pilot". | A new state would only need its own record reader and rules. Lenders would pay per verified file, which on our assumption is three hundred rupees, a hundred of it for the café helper, while families pay little or nothing. |
| 12 | 2:46-2:58 | Close (echoes the hook) | Shot 53: the count returns, "48 lakh". Shot 54 on "paper": the owner line rewrites from RAMAIAH to THE HEIRS, 1/5 EACH. Shot 55 on "can't prove". **VC:** the CTA is no longer spoken. The end card (shot 58) carries `npm run local` · "For the jury: press Check every stage" · the live link. Shots 56-57 (terminal, button press) play silently under the last words. | Forty-eight lakh is a lot of families waiting on a piece of paper, and Vamsha gets them moving, in Kannada, without ever handing a bank a file it can't prove. |

## (b) ElevenLabs recording copy

Paste one scene per generation, or all of it at once with a blank line between scenes. Plain narration, nothing to strip out.

**Scene 1**
Forty-eight lakh… is how many dead people are still named as owners on Karnataka's land records, which means the families farming that land can't borrow a rupee against it.

**Scene 2**
Mahesh ran into this at the bank, where his ragi field still belongs, on paper, to his late father Ramaiah, so the officer, very politely, sent him to the moneylender.

**Scene 3**
And nobody rushes to fix it, since the late fee is all of two rupees, and the papers spell Ramaiah two ways anyway.

**Scene 4**
So we built Vamsha, a case worker that speaks Kannada and helps a family move their land out of a dead man's name into their own. At the JanAI Café a helper opens it on a plain phone, and as Mahesh's mother Gowramma answers, her family tree draws itself.

**Scene 5**
That part is the AI doing what it's good at, but we never, ever let it decide who owns what.

**Scene 6**
Every case runs through six agents and one gate, and first, the reader agent goes through every paper and keeps the line each fact came from. Second, the interviewer turns Gowramma's answers into a family tree, and third, that tree hits the gate, eight checks in plain code, from the survey number to the shares. Only then do the other four step in, explaining the plan, asking each co-heir for a yes, reading office notices and keeping the value range cautious.

**Scene 7**
Say a draft gives five heirs a quarter each, which sounds fair until you notice that's five quarters of one field. The gate stamps it refused. It sends the lender nothing and shows the family what the law actually gives, one fifth each, so nobody ends up fighting over a fraction.

**Scene 8**
Across two hundred and forty synthetic cases, none of the hundred and forty flawed files reached a lender, and all hundred clean ones did.

**Scene 9**
Mahesh's case comes out clean, so his sister Lakshmi says yes by voice note. And this time he walks back to the same counter with a file the officer can check line by line.

**Scene 10**
Underneath, every step is saved before the next one starts. So when we crashed the worker six times with kill dash nine, across forty cases, nothing was lost or sent twice. It runs offline with one command, and the six agents run locally today, with Lyzr as the plug-in path.

**Scene 11**
A new state would only need its own record reader and rules. Lenders would pay per verified file, which on our assumption is three hundred rupees, a hundred of it for the café helper, while families pay little or nothing.

**Scene 12**
Forty-eight lakh is a lot of families waiting on a piece of paper, and Vamsha gets them moving, in Kannada, without ever handing a bank a file it can't prove.

### Delivery guide
Voice: a warm, unhurried Indian-English founder telling friends something they care about. Speak it, don't announce it.

Suggested settings:
- stability about 40-50 (some variation, no drift)
- similarity about 75
- style about 20-30
- speed 1.0, or 1.03-1.05 if the full take runs past 2:58

If the model supports SSML breaks, the two held pauses can be `<break time="0.7s" />` after "lakh" and `<break time="0.9s" />` after "refused." Otherwise the ellipsis and the full stop do it.

| Scene | Pace | Breathe at | Land the stress on |
|---|---|---|---|
| 1 | slow start, then easy | **THE PAUSE: hold about 0.7 s after "lakh"**; a breath after "records" | "Forty-eight **lakh**", "**dead**", "can't borrow a **rupee**" |
| 2 | conversational, a hint of a smile | after "bank"; light commas around "on paper" and "very politely" | "his late **father**", "**very** politely" (dry, not jokey), "**money**lender" |
| 3 | relaxed, amused | after "fix it" | "all of **two** rupees" (deadpan), "two **ways**" |
| 4 | lift: this is the reveal | full stop after "own"; small breath after "phone" | "**Vamsha**", "speaks **Kannada**", "**into their own**", "draws **itself**" (wonder, not hype) |
| 5 | slower, firm, personal | after "good at" | "**never, ever**", "who **owns** what" |
| 6 | steady, clear, like drawing on a whiteboard | before each of "first", "Second", "third", "Only then" | "**first**", "**Second**", "**third**", "the **gate**", "**eight** checks in **plain code**", "**Only** then" |
| 7 | build, then stop dead | after "each"; **THE PAUSE: hold about 0.9 s after "refused."** | "**five** quarters of **one** field", "**refused**" (flat, final), "one **fifth** each", warm on "fighting over a **fraction**" |
| 8 | crisp, proud, not fast | after "cases" | "**none** of the hundred and forty", "**all** hundred clean ones" |
| 9 | warm, slower | full stop after "voice note" | "**this** time", "the **same** counter", "line by **line**" |
| 10 | confident engineer, even | full stop after "starts"; after "kill dash nine" | "**every** step is saved", "**six** times", "nothing was **lost** or sent **twice**", "locally **today**", "**plug-in** path" (plain, no hype) |
| 11 | businesslike but human | full stop after "rules"; after "rupees" | "**would** pay", "on our **assumption**" (clearly audible), "**little or nothing**" |
| 12 | slow, quiet, the last word lands | after "paper" | "**piece of paper**", "**moving**", "a file it can't **prove**" (down, final) |

### Pronunciation
If the voice gets one wrong, use the respelling in the copy for that word only.

| Word | Say | Respell if needed |
|---|---|---|
| Vamsha (ವಂಶ) | VUM-shaa (short "vum") | Vumshaa |
| lakh | laakh (rhymes with "dark", no r) | laak |
| Karnataka | kar-NAA-tuh-kuh | |
| Kannada | KUN-nuh-duh | Kunnada |
| Mahesh | muh-HAYSH | Mahaysh |
| Ramaiah | RAA-my-yuh | Raamaiyya |
| ragi | RAA-gee (hard g) | raagee |
| JanAI Café | JUN-ay-eye ka-FAY | Jan A I Café |
| Gowramma | GOW-rum-maa | Gowrumma |
| Lakshmi / Lakshmamma | LUCK-shmee / LUCK-shmum-maa | |
| Hosahalli | HO-suh-HULL-ee | |
| Bengaluru | BENG-guh-loo-roo | |
| RTC | the letters: R, T, C | |
| pahani (ಪಹಣಿ) | puh-HUH-nee | |
| mutation | myoo-TAY-shun | |
| co-heir | koh-AIR | co-air |
| Lyzr | LIE-zer | Lyzer |
| kill -9 | "kill dash nine" (already written that way) | |

Numbers are written as spoken words throughout: "Forty-eight lakh", "two rupees", "two hundred and forty", "the hundred and forty", "all hundred", "six times", "forty cases", "three hundred rupees", "a hundred", "one fifth", "five quarters". On-screen text keeps numerals (48 lakh, 5/4, 1/5, 0 of 140, 100 of 100, kill -9, Rs 300).

## (c) Self-check

**Words and time.** 461 spoken words. At 160 wpm that is 173 s of speech, plus about 1.6 s of held pauses and about 0.35 s of breath between scenes (3.9 s): **about 2:57**. At 150 wpm it would run about 3:10, so render at speed 1.03-1.05. If it is still long, trim these and keep the numbers on screen:
- Scene 11: "a hundred of it for the café helper," (-8 words, about 3 s)
- Scene 10: "across forty cases," (-3 words)

The v2 voice ran 2.53 words a second inside its lines, so time the first take before editing.

**Sentences under 6 words: one.** "The gate stamps it refused." (5 words, scene 7). It is the film's one deliberate punch, and the REFUSED stamp and the pause land on it. Nothing is stacked next to it: it sits between a 21-word and a 25-word sentence.
- Next shortest: 10 words ("Underneath, every step is saved before the next one starts.") and 12 words ("A new state would only need its own record reader and rules."). Each is followed by a longer sentence.
- Over 25 words: scenes 1, 2, 4, 6, 11, 12 have sentences of 26-30 words. Each is one story motion with comma breath points, and the guide marks where to breathe.

**Spines.** One full ordinal spine, in scene 6: "first" (reader, keeps the line) → "Second" (interviewer, family tree) → "third, that tree hits the gate" (eight checks in code) → "Only then" (the other four agents). Each step hands its output to the next, and scene 7 shows the gate firing. The setup in scene 10 is a cause chain: saved step → crash → nothing lost → offline → Lyzr path. The close echoes the hook ("Forty-eight lakh...").

**Author-english checklist.** It passes:
- no signposts ("here's", "let's", "remember")
- no "it's not X, it's Y"
- no stock similes
- no feeling named in its own sentence
- no explained joke

The feelings sit inside lines: "very politely", "all of two rupees", "never, ever", "fighting over a fraction", "this time... the same counter", "waiting on a piece of paper". The only list is the four agent jobs in scene 6, and it is a count that carries the architecture, not a rhetorical triplet. Plain words throughout, except the terms judges need ("co-heir", "verified file", "plug-in path", "kill dash nine", "synthetic"), each of which is shown on screen.

**Read aloud start to end.** Two fixes made:
- "the reader agent reads" became "goes through".
- "hit it with kill dash nine six times" made two numbers collide. It became "crashed the worker six times with kill dash nine, across forty cases".

**Facts (spoken = S, on screen = OS):**

| Fact | Status |
|---|---|
| About 48 lakh dead owners on Karnataka records | S "Forty-eight lakh"; OS "about 48 lakh · IIHS 2025"; demo family synthetic (OS) |
| Bad draft 5 × ¼ = 5/4 vs correct 1/5 each | S, scene 7; OS 5/4 and ⅕ cards |
| Eight checks are plain code, no AI | S "eight checks in plain code" plus "never, ever let it decide"; OS "CODE · NO AI" |
| 0 of 140 flawed reached a lender, 100 of 100 clean through | S, scene 8 ("240 synthetic") |
| 100 of 100 misreads caught | OS chip only (cut from the voice for length) |
| kill -9 ×6 over 40 cases, 0 lost, 0 doubled | S, scene 10; OS "kill -9 · 40 cases · 0 LOST · 0 SENT TWICE" |
| Median 0.7 ms, p95 2.5 ms | OS only, scene 10 (machine time per case) |
| Six agents run locally | S "run locally today" |
| Lyzr | S "with Lyzr as the plug-in path"; OS "NOT YET RUN LIVE". **Never claimed as run.** |
| Rupee business figures | S "on our assumption... three hundred rupees, a hundred..."; OS ASSUMPTION tags. "Would pay" and "would only need" keep them hypothetical. |
| Office, bank, lender simulated | OS SIMULATED tags on scenes 7, 9, 11 (the lines describe the design, not a real bank) |
| Future items | New states and roadmap tagged PLANNED (OS); no unbuilt feature is spoken as done |
| Late fee Rs 2 | S; OS KLR Act s.128-129 |
| Names and Kannada | Repo only: Mahesh, Ramaiah, Gowramma, Lakshmi, Hosahalli (OS), ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ? (OS, `core/fixtures.mjs`) |

No undersell: no "only a prototype" or "just four". Every claim maps to `docs/benchmark.md`, `bench/chaos.json`, `core/verifier.mjs`, `core/agents.mjs` and `docs/sources.md`.

**Note for the owner.** The brief called Mahesh "the café helper". In the repo and the film, Mahesh is the farmer and the helper has no name, so this script keeps the repo's cast. Naming the helper would mean a new name, which the brief rules out.
