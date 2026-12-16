# Vamsha 2.0: demo video script (about 2:50)

**Rule for this video:** only say what the screen is showing at that moment. No claims the screen doesn't prove.

## Before you record
1. On your computer, put the Lyzr key and agent IDs in `.env` (see `.env.example`), then start the server:
   ```bash
   set -a; . ./.env; set +a; npm start
   ```
2. Open http://localhost:8080 in Chrome at 1600×900 and allow the camera.
3. Check the yellow bar on the desk says **"AGENTS: SERVER · LYZR AGENTS"**. If it says "local", don't say Lyzr in the video.
4. Before each take, choose **"Start this case again"** in the case list so the papers are read live.
5. Speak slowly. About 360 words in English.

## Script

| Time | What to show on screen | What to say (English) |
|---|---|---|
| 0:00 | Website first screen: "Nothing moves until two people sign." | When a farmer in Karnataka dies, his name can stay on the land record for years. About 48 to 52 lakh such names are still there. Until it changes, the family can't get a loan or sell the land. |
| 0:15 | Scroll to "A mentor broke our first version". | Our first version accepted a fake paper and split land equally. A mentor showed us both. So we rebuilt it: Vamsha now guesses nothing, and nothing moves until two people check it. |
| 0:30 | Open the desk. Case: "A will to a son and a neighbour". Papers are read live. | This is the desk of a JanAI Café operator. She adds the family's papers, and the official RTC she downloaded from the government portal. Vamsha reads Kannada and English right here in the browser. |
| 0:45 | Click the family RTC. Point at the owner name: "a person must read this". | Look at the owner's name. The computer was confident, but it read digits inside a name. So Vamsha keeps nothing and asks her to read it herself. |
| 1:00 | Click "Approve all suggested", type the owner name. Scroll to "What the agents said": "Lyzr agent vamsha-reader", "vamsha-skeptic". | She approves each value with her name. Lyzr agents read it a second time and list what to double-check. They can only add caution. They can never approve anything. |
| 1:15 | Open the will. Show 3 acres to the son, 1 acre to the neighbour, and the two signatures side by side. | The will gives three acres to the son and one to a neighbour. Vamsha copies it exactly. A father can leave his land to anyone, so software must never split it. |
| 1:30 | Record the identity video: head turns in random order, then the random Kannada phrase. | The applicant proves who he is the way bank video KYC works: turn the head as asked, then read a phrase he couldn't have practised. A person watches it. |
| 1:45 | Switch "You are" to Meena and try to clear a flag: the red "Maker-checker" message. Switch to Ravi: mark the will, review the video, clear with reasons. | Meena approved the values, so she can't pass the risky parts herself. Ravi, a second person, checks the will and the video, and writes a reason for each step. |
| 2:00 | Status turns "CLEARED FOR FILING", true as of the time. Click "Look at this case 73 h later": "STALE". | Cleared, but only as of this time. Three days later it says stale, because land can be sold tomorrow. |
| 2:12 | Case "Land sold after the first check": the red flag shows the owner changed to Basavaraju. | When she downloads the record again, Vamsha shows exactly what changed, and no one can clear that. |
| 2:22 | Case "A family copy made with an image generator": red flags on owner and land size, "no one can clear this". | A fake made with AI can look perfect. Vamsha doesn't judge looks. The fake fails because it doesn't match the government record. |
| 2:32 | Case "An old, degraded record": "Needs human reading". Click "Enhanced". | On an old page in older Kannada, it doesn't pretend. It hands the whole page to a person, with a clearer view. |
| 2:40 | Click "Self-test": 18 of 18. Then the numbers on the website. | On 180 test pages, not one value it suggested on its own was wrong, and it caught all 30 fakes. Vamsha checks papers. People decide. |
| 2:50 | End on the first screen. | |

## Kannada voice-over (use instead of English if you like)

Same screens, same times. Speak slowly. Keep the on-screen words in English.

| Time | ಹೇಳಬೇಕಾದದ್ದು (ಕನ್ನಡ) |
|---|---|
| 0:00 | ಕರ್ನಾಟಕದಲ್ಲಿ ರೈತರು ತೀರಿಕೊಂಡ ನಂತರವೂ ಹಲವು ವರ್ಷ ಪಹಣಿಯಲ್ಲಿ ಅವರ ಹೆಸರೇ ಇರುತ್ತದೆ. ಸುಮಾರು 48 ರಿಂದ 52 ಲಕ್ಷ ಹೆಸರುಗಳು ಇನ್ನೂ ಇವೆ. ಹೆಸರು ಬದಲಾಗುವವರೆಗೆ ಕುಟುಂಬಕ್ಕೆ ಸಾಲ ಸಿಗುವುದಿಲ್ಲ, ಭೂಮಿ ಮಾರಲು ಆಗುವುದಿಲ್ಲ. |
| 0:15 | ನಮ್ಮ ಮೊದಲ ಆವೃತ್ತಿ ನಕಲಿ ಕಾಗದವನ್ನು ಒಪ್ಪಿತು, ಭೂಮಿಯನ್ನು ಸಮವಾಗಿ ಹಂಚಿತು. ಮಾರ್ಗದರ್ಶಕರು ಇದನ್ನು ತೋರಿಸಿದರು. ಈಗ ವಂಶ ಏನನ್ನೂ ಊಹಿಸುವುದಿಲ್ಲ. ಇಬ್ಬರು ವ್ಯಕ್ತಿಗಳು ಪರಿಶೀಲಿಸುವವರೆಗೆ ಯಾವುದೂ ಮುಂದೆ ಹೋಗುವುದಿಲ್ಲ. |
| 0:30 | ಇದು JanAI Café ಆಪರೇಟರ್‌ನ ಡೆಸ್ಕ್. ಅವರು ಕುಟುಂಬದ ಕಾಗದಗಳನ್ನು ಮತ್ತು ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್‌ನಿಂದ ತೆಗೆದ ಅಧಿಕೃತ ಪಹಣಿಯನ್ನು ಸೇರಿಸುತ್ತಾರೆ. ವಂಶ ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಅನ್ನು ಇಲ್ಲೇ ಓದುತ್ತದೆ. |
| 0:45 | ಮಾಲೀಕರ ಹೆಸರು ನೋಡಿ. ಕಂಪ್ಯೂಟರ್ ಹೆಸರಿನಲ್ಲಿ ಅಂಕೆಗಳನ್ನು ಓದಿದೆ. ಆದ್ದರಿಂದ ವಂಶ ಅದನ್ನು ಬಳಸುವುದಿಲ್ಲ. ಆಪರೇಟರ್ ತಾವೇ ಓದಿ ಬರೆಯಬೇಕು. |
| 1:00 | ಅವರು ಪ್ರತಿ ಮಾಹಿತಿಯನ್ನು ತಮ್ಮ ಹೆಸರಿನಲ್ಲಿ ಒಪ್ಪುತ್ತಾರೆ. Lyzr ಏಜೆಂಟ್‌ಗಳು ಎರಡನೇ ಬಾರಿ ಓದಿ, ಏನನ್ನು ಮತ್ತೆ ನೋಡಬೇಕು ಎಂದು ಹೇಳುತ್ತವೆ. ಅವು ಎಚ್ಚರಿಕೆ ಮಾತ್ರ ಸೇರಿಸಬಹುದು, ಏನನ್ನೂ ಒಪ್ಪುವುದಿಲ್ಲ. |
| 1:15 | ಉಯಿಲಿನಲ್ಲಿ ಮಗನಿಗೆ ಮೂರು ಎಕರೆ, ನೆರೆಯವರಿಗೆ ಒಂದು ಎಕರೆ ಇದೆ. ವಂಶ ಇದ್ದಂತೆಯೇ ಬರೆದುಕೊಳ್ಳುತ್ತದೆ. ತಂದೆ ತಮ್ಮ ಭೂಮಿಯನ್ನು ಯಾರಿಗೂ ಕೊಡಬಹುದು. ಅದನ್ನು ಸಾಫ್ಟ್‌ವೇರ್ ಹಂಚಬಾರದು. |
| 1:30 | ಅರ್ಜಿದಾರರು ಬ್ಯಾಂಕ್ ವಿಡಿಯೋ KYC ತರಹ ತಮ್ಮ ಗುರುತು ತೋರಿಸುತ್ತಾರೆ: ಹೇಳಿದಂತೆ ತಲೆ ತಿರುಗಿಸಿ, ಮೊದಲೇ ಗೊತ್ತಿರದ ಒಂದು ವಾಕ್ಯ ಓದುತ್ತಾರೆ. ಒಬ್ಬ ವ್ಯಕ್ತಿ ಅದನ್ನು ನೋಡುತ್ತಾರೆ. |
| 1:45 | ಮೀನಾ ಮಾಹಿತಿ ಒಪ್ಪಿದ್ದಾರೆ, ಆದ್ದರಿಂದ ಅಪಾಯದ ವಿಷಯಗಳನ್ನು ಅವರೇ ತೆರವುಗೊಳಿಸಲು ಆಗುವುದಿಲ್ಲ. ಎರಡನೇ ವ್ಯಕ್ತಿ ರವಿ ಉಯಿಲು ಮತ್ತು ವಿಡಿಯೋ ಪರಿಶೀಲಿಸಿ, ಪ್ರತಿ ಹಂತಕ್ಕೆ ಕಾರಣ ಬರೆಯುತ್ತಾರೆ. |
| 2:00 | ಪರಿಶೀಲನೆ ಮುಗಿಯಿತು, ಆದರೆ ಈ ಸಮಯಕ್ಕೆ ಮಾತ್ರ ನಿಜ. ಮೂರು ದಿನಗಳ ನಂತರ ಮತ್ತೆ ಪರಿಶೀಲಿಸಬೇಕು, ಏಕೆಂದರೆ ನಾಳೆ ಭೂಮಿ ಮಾರಾಟ ಆಗಬಹುದು. |
| 2:12 | ಮತ್ತೆ ದಾಖಲೆ ತೆಗೆದಾಗ, ಏನು ಬದಲಾಗಿದೆ ಎಂದು ವಂಶ ನಿಖರವಾಗಿ ತೋರಿಸುತ್ತದೆ. ಅದನ್ನು ಯಾರೂ ತೆರವುಗೊಳಿಸಲು ಆಗುವುದಿಲ್ಲ. |
| 2:22 | AI ಬಳಸಿ ಮಾಡಿದ ನಕಲಿ ಕಾಗದ ನೋಡಲು ನಿಜದಂತೆ ಇರಬಹುದು. ವಂಶ ನೋಟ ನೋಡಿ ನಿರ್ಧರಿಸುವುದಿಲ್ಲ. ಸರ್ಕಾರಿ ದಾಖಲೆಗೆ ಹೊಂದದ ಕಾರಣ ನಕಲಿ ಸಿಕ್ಕಿಬೀಳುತ್ತದೆ. |
| 2:32 | ಹಳೆಯ ಕನ್ನಡದ ಹಳೆಯ ಪುಟವನ್ನು ವಂಶ ಊಹಿಸಿ ಓದುವುದಿಲ್ಲ. ಸ್ಪಷ್ಟವಾದ ನೋಟದ ಜೊತೆ ಇಡೀ ಪುಟವನ್ನು ಒಬ್ಬ ವ್ಯಕ್ತಿಗೆ ಕೊಡುತ್ತದೆ. |
| 2:40 | 180 ಪರೀಕ್ಷಾ ಪುಟಗಳಲ್ಲಿ ವಂಶ ತಾನೇ ಸೂಚಿಸಿದ ಒಂದು ಮಾಹಿತಿಯೂ ತಪ್ಪಿಲ್ಲ. 30 ನಕಲಿಗಳನ್ನೂ ಹಿಡಿಯಿತು. ವಂಶ ಕಾಗದ ಪರಿಶೀಲಿಸುತ್ತದೆ. ನಿರ್ಧಾರ ಜನರದ್ದು. |

## After recording
Upload the video, then paste its link into `submission/form-text.md` (Links).
