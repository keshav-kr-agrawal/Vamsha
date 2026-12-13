# Vamsha: animated story video, script v1

Written with `author-english` (flowing sentences, feeling inside the line, no signposts), the `hackathon-winner` demo template
(2:50 to 2:58, problem by 10 s, magic moment by 30 s, one incident that breaks and recovers, how a judge tries it, a warm last line)
and the `ishaan-motion` rules (one idea per shot, a verb-to-action picture for each phrase, calm launch pacing, no invented facts).

Status: **the words are ready for your review. The picture format waits for the video skill's zip**, which will set the scene
format, the engine and the render path. Until then each scene below says what is on screen and what the hero word does.

Length: 2:58. About 430 spoken words, one calm voice, at roughly 2.6 words a second. Every record, person and file shown is
synthetic and carries a small "synthetic family" tag in the corner of the first frame and of every document.

## The story in one line
A farmer stands at a bank counter holding land his family has worked for forty years, and the bank sees only a dead man's name.

## Cast (invented, labelled synthetic)
**Mahesh** farms three acres of ragi near Doddaballapura. **Gowramma** is his mother. **Ramaiah**, his father, is the name still on
the record. **Lakshmi**, his sister, lives in Bengaluru and is the co-heir who has to say yes. Ramaiah comes from `core/fixtures.mjs`.

## Scenes

| # | Time | On screen (hero word in caps) | Voice-over |
|---|---|---|---|
| 1 | 0:00 to 0:16 | Ragi at dawn, paper-cut layers drifting. The camera rises through the leaves into the RTC. One name lights up: RAMAIAH. A small headstone settles beside it. | For forty years Mahesh's family has ploughed the same three acres of ragi, yet on the government's record the land still belongs to his father, who died eleven years ago, and that one old name is about to cost them dearly. |
| 2 | 0:16 to 0:32 | Bank counter, warm light. The officer's finger runs down the screen and stops on the dead man's name. Stamp: NOT ELIGIBLE. Match-cut from the stamp's red to a moneylender's doorway. | So when Mahesh walks in to borrow for this season's seed, the officer scrolls down, finds a dead man's name where his own should be, and shakes his head, which sends him off to the moneylender instead. |
| 3 | 0:32 to 0:50 | Karnataka fills dot by dot until a counter lands on 48 LAKH. Source line beneath: IIHS, 2025. Behind each dot a small house with a name on its door. | He is far from alone, because village officers have counted about forty-eight lakh owners on Karnataka's land records who have died without the land ever passing to their families, and behind every one of them is a family that cannot borrow on that land, sell it fairly or inherit it cleanly. |
| 4 | 0:50 to 1:04 | Three things drop onto the table and stay: a Rs 2 late-fee slip, two papers spelling the name Ramaiah and Ramayya, and a phone showing Lakshmi's photo in Bengaluru. | Nobody ever starts the fix, since the late fee is only a few rupees, and the papers spell Ramaiah one way and Ramayya another, while Mahesh's sister moved to Bengaluru years ago and even asking her for a signature feels like a journey. |
| 5 | 1:04 to 1:24 | A basic Android phone. A JanAI Café helper sits beside Gowramma. Her Kannada becomes a waveform, then words, then a family tree that draws itself branch by branch. Real app: `app-heir.png`. Agent chips tick on: reader, interviewer. | Then a JanAI Café helper opens Vamsha on a plain Android phone, and Gowramma, who has never typed a word on one, simply tells it in Kannada when her husband died and who is still in the family, while Vamsha reads every paper and remembers the exact line each fact came from. |
| 6 | 1:24 to 1:48 | The documents slide into a row. Eight lights come on, one per check, each lighting its cited line. The last light opens a pie: five equal slices, 1/5 each, total ONE. Label on the pie: CODE, no AI. Real app: `app-ready.png`, stamp READY. | What happens next is the part we care about most, because plain code with no AI in it now checks every paper against every other, so the survey number has to match, the land sizes have to add up, the same man has to appear under every spelling, and the shares have to total exactly one, which here means a fifth for each of five heirs. |
| 7 | 1:48 to 2:12 | A second file. Four heirs at a quarter each; the pie overflows and the total turns red: 5/4. Stamp: REFUSED. The lender's inbox stays empty while the correct five slices slide in. Real app: `app-refused.png`. | To show what that buys, we handed it a draft that gave four heirs a quarter each when the family really has five, so the shares came to five quarters, and Vamsha refused, pointed to the exact line, and showed what the law actually gives, while the lender's inbox stayed empty. |
| 8 | 2:12 to 2:28 | Lakshmi's phone buzzes. Her thumb holds a voice note; a green tick lands beside her name. Ghost version: she says no, the flow pauses and a mediator's icon rises. | Before anything is filed, Lakshmi is asked by voice note from Bengaluru, and had she said no, Vamsha would simply have stopped and suggested a mediator, since who owns the land is for the government and the courts to decide. |
| 9 | 2:28 to 2:44 | One clean file slides into the bank's screen: title chain, heirs, checks, a value as a RANGE with a confidence bar. A calendar flips; a returned notice drops in; the plan redraws; approval. Caption: simulated office. | She says yes, so the bank receives a single clean file with a cautious value range instead of one confident number, and when the office sends it back weeks later over an unattested certificate, Vamsha reads the notice and quietly rewrites the plan. |
| 10 | 2:44 to 2:58 | Counters roll: 0 of 140 flawed files reached a lender. 100 of 100 clean files went through. 6 kills, nothing lost, nothing sent twice. Mahesh at the counter again; this time the stamp is green. End card: one-liner, then the one command a judge runs. | Across two hundred and forty test cases not one of the hundred and forty flawed files reached a lender and every clean one went through, so Mahesh can walk back to that counter with a record the bank can trust. |

End card, on screen only: **"Vamsha gets a dead man's land into his family's name, in Kannada, and never sends a bank a file it can't prove."**
Under it: `npm run local` · live link (to add after deploy) · "For the jury: press Check every stage".

## Where this follows the hackathon template
Problem and the person by 0:16, the magic moment (the family tree drawing itself) by 1:04 and the verdict by 1:48, the incident that
breaks and is caught at 1:48 (the 5/4 refusal), recovery over weeks at 2:28, the proof numbers and the way to try it at the end.
The product screens in scenes 5 to 7 are real captures from `submission/img/`; the animation carries the story around them.

## Honest-labelling rules for the edit
1. First frame and every record: "Synthetic family and records". No real person, office or bank logo appears.
2. 0 of 140, 100 of 100 and 6 kills are the exact outputs of `npm run bench` and `npm run chaos`; show "240 synthetic cases".
3. **Lyzr line, two variants.** If the live trace says "Lyzr agent vamsha-…", add to scene 5: "Six Lyzr agents do the reading, asking, planning and following up" and show the trace. Until then say nothing about Lyzr in the voice and caption scenes 5, 8 and 9 "local agents".
4. No "months to minutes" claim. The only time we may show is the measured machine time (median 0.7 ms) in scene 6.
5. The office and the lender's screen are simulated and captioned so.

## Author's English check (done on every line)
No sentence under 6 words; no two short sentences in a row; no feeling named in its own sentence; no signposts, no "not X, it's Y",
no stock similes. Narration runs 40 to 60 words a scene, each one sentence. Read aloud, scene 6 is the longest and the one to
listen to for a breath; if it trips, split it at "so the survey number has to match".

## What I invented, for you to keep or change
"Forty years", "eleven years", "three acres", and the names Mahesh, Gowramma and Lakshmi. The Kannada Gowramma speaks on screen in
scene 5 still has to be written and checked by a native speaker; I have not put any in this draft.

## Open questions before the picture work
1. **The video skill zip.** It decides the scene format and engine.
2. **Voice:** AI voice-over (calm, one voice) or someone recording it? Launch-style pacing here is slow and soft, so I'd record it once the words are locked.
3. **Palette:** the site's moss `13291D`, paper `F3F7F2` and ochre `B8893A`, with stamp red `C23B22` reserved for refusals, or a fresh run of `palette.md`?
