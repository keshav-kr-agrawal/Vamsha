# Demo script (2:50 to 2:58)

Record at 1600×900 in Chrome, sound on. Open the deployed link, or `npm start` then http://localhost:8080. Read the voice-over slowly; it runs about 380 words. Every number on screen comes from `bench/results.json` or `bench/chaos.json`.

| Time | On screen | Voice-over |
|---|---|---|
| 0:00 | The site's opening: "His land, still in his name." Scroll slowly through the record turning into a tree. | In Karnataka, about forty-eight lakh people named on the land records have died, and the land never moved to the families who still farm it. Until the record changes, they can't borrow on that land, sell it fairly, or claim a scheme that needs it in their name. |
| 0:20 | Scroll to "0 of 140". | Vamsha is a case worker for that family, in Kannada, and the one promise it makes is that a file it can't prove never reaches a lender. |
| 0:30 | Open the case desk with the clean case. Click through the RTC tabs. | Here is a family's record, synthetic, as every record in this demo is. Vamsha reads the RTC, the mutation extract, the death certificate and the family tree certificate, and keeps the line every fact comes from. |
| 0:45 | Press "Hear it" on the first question, then "Use the family's answer" through all seven. | Then it asks the family, in Kannada, who is on the record, when he died, and who is still here. The family can answer by voice. |
| 1:00 | Press "Check the case". The stamp lands on READY. Click one check so its cited line lights up in the record. | Now the code checks every document against every other: one survey number, extents that add up, the same man under every spelling, dates in order, every heir on the certificate, and shares that add up to exactly one. Click any check and the line it rests on lights up. |
| 1:20 | Scroll the verdict: heir tree and plot, then the plan in Kannada. | The law gives the widow, the children and the mother one share each, so here it's one fifth apiece, and the plan tells the family which form to file, which papers to carry and which office to go to. |
| 1:35 | Co-heir consent: switch one co-heir to "No". The case stops. Switch back. | Nothing is filed until every co-heir agrees. If one says no, Vamsha stops and suggests a talk with a mediator instead of pushing on. |
| 1:48 | Open the lender file PDF. | When everyone agrees, the lender gets one file: the title chain, the checks, the heirs, and a cautious value range rather than a single number. |
| 2:00 | Switch to "Shares that add up to more than the land". Answer, check: REFUSED. | Now the failure that matters. A draft gives four heirs a quarter each when there are five, so the shares add up to five quarters. The verifier refuses, says why, and shows what the law gives instead. The lender never sees it. |
| 2:20 | Show the journey: returned notice, re-plan, approval. | Weeks later the office returns the application because a certificate wasn't attested. The follow-up agent reads the notice, changes the plan and the case goes back in. |
| 2:32 | Press "For the jury". The self-test passes. Cut to a terminal: `npm run chaos` ending in CHAOS PASS. | You can check all of this in one click. And when we killed the worker six times in the middle of forty cases, none was lost and no file was sent twice. |
| 2:45 | Back to the site's last section. | Across two hundred and forty cases, not one of a hundred and forty flawed files reached a lender, and every clean one went through. Vamsha, so the land finally works for the family that farms it. |
| 2:55 | End. | |

**Before recording:** if Lyzr is connected, make sure the trace says "Lyzr agent vamsha-…". If it isn't, leave the "local agents" label on screen and don't say Lyzr ran.
