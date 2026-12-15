# Demo script v2 (about 2:50, grounded: every line shows on screen as it is said)

Record at 1600×900 in Chrome with the camera allowed. Run `npm start`, open http://localhost:8080/app, and pick "Start this case again" in the case list before each take so the papers are read live. Speak slowly, about 360 words.

| Time | On screen | Voice-over |
|---|---|---|
| 0:00 | The site hero: "Nothing moves until two people sign." Scroll to "A mentor broke our first version". | Our first Vamsha trusted a fake RTC and split a dead farmer's land equally among his children, until a mentor showed us both in an afternoon, so we rebuilt it as a desk where nothing moves until two people sign. |
| 0:15 | Open the desk, case "A will to a son and a neighbour". The papers are read live; the progress line says Tesseract is reading in the browser. | The operator at a JanAI Café adds the family's papers and the official RTC she fetched herself, and Vamsha reads each page right here in the browser, in Kannada and English. |
| 0:30 | Click the RTC. Point at the dashed red box on Khatedar: "Read as Ramaiah bin 51608003… not used". | Watch the owner's name: the OCR was confident and still wrong, so Vamsha keeps nothing and asks her to read it herself. She types it exactly as written. |
| 0:45 | Press "Approve all suggested", type the owner, open the will. Show the bequests 3-00 and 1-00 and the will checklist with two signatures side by side. | The will leaves three acres to the son and one to a neighbour, and Vamsha takes that exactly as written, because a father can leave his land to anyone and no software should split it for him. |
| 1:05 | Record the identity check: head turns in a random order, then the random phrase. | The applicant proves it's really him the way video KYC does, turning his head as asked and reading a phrase he could not have rehearsed. |
| 1:20 | Switch "You are" to Ravi. Try to clear a flag as Meena first: the red toast "Maker-checker". Then as Ravi mark the will checklist, review the clip, clear the notes with reasons. | Meena approved the fields, so she cannot pass the risky parts herself; Ravi checks the will and watches the clip, and every step is signed with a name and a time. |
| 1:45 | The status turns CLEARED FOR FILING, true as of the fetch time, expires in 72 hours. Press "Look at this case 73 h later": STALE. | Cleared, but only as of this minute, and three days later it says stale, because land can be sold tomorrow. |
| 1:58 | Case "Land sold after the first check": press Re-check. The hard flag names owner: Ramaiah → Basavaraju. | When she fetches the record again, Vamsha names exactly what changed, and nobody can clear that. |
| 2:10 | Case "A family copy made with an image generator": two hard flags, owner and extent, "no one can clear this". | A copy made with an image generator can look perfect, so Vamsha never judges it by its looks: it fails because it disagrees with the official record. |
| 2:22 | Case "An old, degraded record": the whole page gated, "Needs human reading. Vamsha suggests nothing". Toggle the enhanced view. | And on an old page in older Kannada, it doesn't pretend: it hands the whole page to a person, with a sharper view to read it by. |
| 2:35 | Press Self-test: 18 of 18 pass. Cut to the site's numbers. | On a hundred and eighty pages read by real OCR, not one value it suggested on its own was wrong, and it caught all thirty forged copies; you can run every rule yourself in one click. |
| 2:50 | End on the hero. | |

**Before recording:** if Lyzr is connected, the runtime note says "server · Lyzr agents" and the agent panel names `Lyzr agent vamsha-…`. If not, leave the local label on screen and don't say Lyzr ran.
