# Vamsha: animated story video, script v0 (draft)

Status: **draft 0.** Written without the `author-english` skill and without the video-skill zip, because neither is in this
cloud container (`.claude/` is gitignored). It follows the facts in `docs/benchmark.md`, `docs/sources.md` and the existing
`demo-script.md`. When the zip and `author-english` arrive: pass this through `author-english`, then map each scene to the
skill's scene format. Nothing below needs a rewrite of facts, only of voice and format.

Length target: 2:50. About 370 spoken words. Voice-over in English with the family speaking Kannada (subtitled).
Every record, person and number on screen that is not from the benchmark is **synthetic** and says so in the corner.

## The story in one line
A son stands in a bank, holding land his father farmed for forty years, and the bank sees only a dead man's name.

## Characters (invented, labelled "synthetic family" in the first frame)
- **Mahesh**, 38, farms ragi on three acres near Doddaballapura.
- **Gowramma**, his mother, widow of **Ramaiah** (the name still on the record).
- **Lakshmi**, his sister, lives in Bengaluru. She is the co-heir who must say yes.
- **The Vamsha voice**: calm, plain Kannada, never in a hurry.

## Scenes

| # | Time | Picture (animated) | Voice-over / on-screen words |
|---|---|---|---|
| 1 | 0:00–0:14 | Ragi field at dawn, flat paper-cut style. A tractor-free hand ploughs. Camera pulls up into a document: the RTC. One name glows: **RAMAIAH**. A small tombstone icon fades in beside it. | "This land has been ploughed by one family for forty years. The record says it still belongs to Ramaiah. Ramaiah died eleven years ago." *(corner tag: Synthetic family)* |
| 2 | 0:14–0:30 | Mahesh at a bank counter. The officer's finger runs down a screen, stops, shakes its head. Stamp: **NOT ELIGIBLE**. Cut to a moneylender's door, light warm and wrong. | "The bank can't lend against a dead man's name. So Mahesh goes to the moneylender." |
| 3 | 0:30–0:46 | Map of Karnataka fills dot by dot. Counter ticks to **48 lakh**. Source line under it. | "He isn't alone. Village officers counted about forty-eight lakh owners on Karnataka's land records who have died, with the land never moved to their heirs." *(on screen: IIHS 2025, link in docs/sources.md)* |
| 4 | 0:46–1:00 | Why nobody fixes it: four small icons drop in and stack: ₹2 late fee, a tangle of papers, a sister in the city, two spellings of one name (Ramaiah / Ramayya). | "The late fee is a few rupees, so nothing pushes. The papers don't match. One sister lives far away. Nobody starts." |
| 5 | 1:00–1:20 | Mahesh's phone, a basic Android. Gowramma speaks into it. Kannada waveform becomes text, then a family tree draws itself, branch by branch. | Gowramma (Kannada, subtitled): "ನಮ್ಮ ಯಜಮಾನರು ತೀರಿಕೊಂಡು ಹನ್ನೊಂದು ವರ್ಷ ಆಯ್ತು." *("My husband passed eleven years ago.")*<br>VO: "Meet Vamsha. It reads the papers, remembers which line every fact came from, and asks the family in Kannada." |
| 6 | 1:20–1:42 | The core. Eight check-lights switch on one by one over the documents: survey number, land size, same man on every paper, dates, heirs, shares. Last light: shares as a pie, five equal slices, **1/5 each = 1**. Label: **code, not AI**. | "Then plain code checks everything against everything else. Same survey number. Same man, however it's spelt. And the shares have to add up to exactly one. Here, one fifth for each of the five heirs." |
| 7 | 1:42–2:00 | A second case. Four heirs, each ¼. The pie overflows, red **5/4**. Stamp: **REFUSED**. The lender's inbox stays empty. Then the correct five slices slide in. | "Now watch it fail. This draft gave four heirs a quarter each when there are five. That adds up to five quarters. Vamsha refuses, shows the line, and shows what the law gives. The bank never sees it." |
| 8 | 2:00–2:18 | Lakshmi's phone buzzes in Bengaluru. She holds her thumb on a voice note, then it plays. A green tick beside her name. A second version: she says no, the whole flow pauses, a mediator's icon appears. | "Every co-heir is asked, in their own words. If Lakshmi says no, Vamsha stops and suggests a talk with a mediator. It never pushes, and it never decides who owns the land. The government and the courts do." |
| 9 | 2:18–2:38 | One clean file slides into the bank's screen: title chain, heirs, checks, value as a **range** with a confidence bar. Weeks pass on a calendar; a returned notice drops in; the plan redraws; approval. | "The bank gets one file, with a cautious value range, never one number. If the office returns it weeks later, Vamsha reads the notice and changes the plan." |
| 10 | 2:38–2:55 | Proof counters roll: **0 of 140** flawed files reached a lender. **100 of 100** clean files went through. **6 kills, 0 lost, 0 sent twice.** Then Mahesh at the counter again, a green tick, a handshake. End card with the one-liner. | "Across two hundred and forty test cases, not one of a hundred and forty flawed files reached a lender, and every clean one went through. Vamsha gets a dead man's land into his family's name, and never sends a bank a file it can't prove." |

## Honest-labelling rules for the edit
1. First frame and every record: "Synthetic family and records". No real person, office or bank logo appears.
2. The 0 of 140 / 100 of 100 / 6 kills numbers are the exact outputs of `npm run bench` and `npm run chaos`. Show "240 synthetic cases".
3. Do **not** say "Lyzr agents ran" unless the trace shows "Lyzr agent vamsha-…". Until the key is in, caption scene 5 and 9 with "local agents".
4. No "months to minutes" claim. The only clock shown is the real machine time from the benchmark (median 0.7 ms) if we use one.
5. The office returning the application (scene 9) and the lender's screen are simulated; caption them "simulated".

## Things I made up for the story that you should confirm or change
- "Eleven years ago" and "forty years" (story colour, not statistics; change freely).
- Names Mahesh, Gowramma, Lakshmi. Ramaiah comes from the existing fixtures.
- The Kannada line in scene 5: please have a native speaker check it. All Kannada in the final should be reviewed.

## What I need from you to move on
1. The video skill's **zip** (upload it into the repo folder or paste its link). I could not find it in this container.
2. Ishaan's **author-english** skill, or its rules, so I can run this script through it properly.
3. Voice: AI Kannada + English voice-over, or will someone record it?
