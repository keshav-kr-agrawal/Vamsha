# Vamsha 2.0: full project description

Tech4Bharat 2026 · Theme 1 (Real Estate and Land) · Problem statement 1.2 · AI partner: Lyzr

> **In one line:** Vamsha is a checking desk for land papers. It reads them, says clearly what it cannot read,
> compares them with the government record, and lets nothing go forward until two people have checked it.

ಕನ್ನಡದಲ್ಲಿ ಓದಲು: [ಕೆಳಗೆ ಕನ್ನಡ ವಿಭಾಗ ನೋಡಿ](#ಕನ್ನಡದಲ್ಲಿ-ವಂಶ-20).

---

## 1. The problem

When a farmer in Karnataka dies, his name often stays on the land record (the RTC, or *pahani*) for years. Revenue
Department figures reported in the press put this at about **48 to 52 lakh dead landowners** still on the records.

Until the name is changed to the family's, the family cannot:
- take a loan against the land,
- sell it at a fair price,
- get government schemes that go to the land owner.

To change the name, the family must bring papers: the RTC, the death certificate, the family tree certificate, and
sometimes a will. These papers are often:
- **old and hard to read** (faded, torn, written in older Kannada),
- **copies of copies** (photocopies, phone photos),
- **sometimes fake**. Today, anyone can make a real-looking RTC with an AI image tool in a minute.

The first person who sees these papers is usually an operator at a **JanAI Café** (a digital service centre) or a
document writer. If they read something wrong or accept a fake paper, the mistake travels all the way to the
government office, or to a buyer or a bank.

## 2. Who uses Vamsha

**The JanAI Café operator.** Vamsha is the operator's desk. It does not replace the operator. It helps the operator
check the family's papers carefully, and it keeps a signed record of who checked what.

## 3. How we got here (version 1 → version 2)

Our first version was reviewed by a mentor, who found six serious problems:

| What went wrong in version 1 | What version 2 does instead |
|---|---|
| A fake RTC made with an AI image tool was accepted as real | A paper is never trusted by how it looks. It is compared, line by line, with the official RTC from the government portal |
| A check stayed "valid" forever, even if the land was sold the next day | Every result says "true as of" a date and time, and expires after 72 hours |
| Old Kannada papers were read wrongly but with confidence | If the computer is not sure, it says "a person must read this" and guesses nothing |
| Land was split equally between children | A will can give land to anyone, in any share. Vamsha never divides land. It copies what the will says |
| A voice answer was taken as proof | Identity is checked only by a short video, like bank video KYC, and a person watches it |
| AI agents made decisions | AI only gives advice. A person approves every value, and risky things need a second person |

The full design is in [docs/v2-design.md](docs/v2-design.md).

## 4. Eight rules Vamsha never breaks

Each rule is written in the code and checked by an automatic test.

1. **No guessing.** If a value is not read clearly, the box stays empty and goes to a person.
2. **A person approves every value.** Risky items need a second, different person (the "maker-checker" rule banks use).
3. **Flag problems, don't fix them.** Some problems can never be cleared by anyone, for example a forged copy.
4. **No share calculation.** Vamsha never decides who gets how much land.
5. **A copy is not proof.** Only the comparison with the official RTC counts.
6. **Every result has a time.** It says "true as of" and expires after 72 hours.
7. **Identity by video only.** No voice input anywhere.
8. **People check wills.** Software never approves a will.

## 5. How it works, step by step

```
 Family brings papers ──► Operator adds photos + official RTC from the portal
                                   │
                                   ▼
          1. READ       Computer reads Kannada + English (Tesseract, in the browser)
          2. DOUBT      Unsure? → "A person must read this". Nothing is guessed.
          3. APPROVE    Operator approves or types each value (her name is recorded)
          4. COMPARE    Family's RTC vs official RTC, field by field → any difference = red flag
          5. CHECK      Death certificate, family tree, will: do names, survey number, land size match?
          6. IDENTITY   15-second video: turn head as asked, read a random phrase → second person reviews
          7. SECOND PERSON   Clears risky flags with a written reason, checks the will
          8. RESULT     "CLEARED" or "NOT CLEARED", true as of <time>, expires in 72 hours
```

**Step 1. Read.** The operator adds a photo or scan of each paper. Tesseract, a free text-reading engine, reads
Kannada and English directly in the browser, so the papers stay on the operator's computer.

**Step 2. Doubt.** Vamsha suggests a value only if every word was read clearly and the value has the right shape (a
survey number looks like "112/3", a name has no digits in it). Otherwise it shows "a person must read this". If a
page is old, faded or uses older Kannada letters (ೞ, ಱ), the whole page goes to a person, with a sharper view to help
them read it.

**Step 3. Approve.** Each suggested value is shown with a box on the paper image, so the operator can see where it
came from. She approves it, types the right value, or rejects it. Her name and the time are recorded.

**Step 4. Compare with the official record.** The operator opens the official RTC on the government land records
portal and adds it. Vamsha compares the family's copy with it, field by field. If the owner, survey number or land
size is different, that is a red flag that **no one can clear**. This is how fakes are caught: a fake can look
perfect, but it cannot match the government record.

**Step 5. Check the papers against each other.** Does the death certificate name the person on the RTC? Is that
person in the family tree? Does the will name the same survey number? Do the will's gifts add up to the land? Each
problem becomes a flag.

**Step 6. Identity.** The applicant records a 15-second video: turn the head in a random order (up, down, left,
right), then read a random Kannada phrase. This is modelled on the video KYC that RBI allows banks to use. A person
compares the video with the photo ID. The computer never passes it on its own.

**Step 7. Second person.** Meena, the operator, approved the values. She cannot clear the risky flags herself. Ravi,
a second reviewer, must do that, and he must write a reason. He also marks the will checklist (signature, two
witnesses, original seen). If the paper changes later, his clearance stops counting.

**Step 8. Result.** The desk shows **CLEARED FOR FILING** or **NOT CLEARED: n open flags**, with "true as of" a time
and an expiry 72 hours later. If someone looks after that, it says **STALE: CHECK AGAIN**. When the operator fetches
the official RTC again, Vamsha shows exactly what changed, for example a new owner after a sale. The desk report
(PDF) lists every paper, every value, who approved it, and every open flag.

## 6. The Lyzr AI agents (how AI is used, and how it is kept safe)

Four Lyzr agents help the operator. **Each one can only make a case stricter. None can approve or clear anything.**

| Agent | What it does | Its limit |
|---|---|---|
| `vamsha-reader` | Reads the same text again as a second reader | If it disagrees with the first reading, that value goes to a person |
| `vamsha-skeptic` | Lists things the operator should double-check on each paper | Can only add checks |
| `vamsha-will-checker` | Lists the will's witnesses, registration and gifts exactly as written | Never marks anything and never calculates shares |
| `vamsha-explainer` | Writes a short note for the family in simple Kannada and English about what is still missing | Uses only the open flags; the operator reads it first |

**How it is connected (the backend):**
```
 Browser (desk) ──► Vamsha server (Node.js, server.mjs) ──► Lyzr Agent API (agent-prod.studio.lyzr.ai)
                    POST /api/agent/<job>                    POST /v3/inference/chat/  (x-api-key header)
                    (keeps the Lyzr key secret)              one agent per job, memory per case
```
- The browser never sees the Lyzr key. It asks our server, and the server calls Lyzr.
- The server reads two settings: `LYZR_API_KEY` (the secret key) and `LYZR_AGENT_IDS` (which Lyzr agent does which
  job). The template is in [.env.example](.env.example).
- `scripts/lyzr-provision.mjs` creates the four agents in a Lyzr account and prints their IDs. This was done on
  16 Dec 2026, and a full case was run live: the desk shows "Lyzr agent vamsha-reader" and so on.
- Every answer from Lyzr is cleaned by our code before use. If Lyzr is down or there is no key, a simple built-in
  version runs instead, and the screen says "local" so nobody is misled.

## 7. What we measured

We made 180 test page images and read them with real OCR. Then we checked every value against what was actually
printed.

- **0 wrong** out of 1,410 values Vamsha suggested on its own.
- **225** values were sent to a person instead of being guessed.
- **30 out of 30** fake family copies were caught against the official copy. **0 out of 60** genuine copies were
  wrongly flagged.
- **20 out of 20** old, faded pages were handed to a person, with nothing guessed from them.
- **35 automatic tests** and an **18-step self-test** (which you can run with one click on the website) all pass.

Details and limits: [docs/benchmark.md](docs/benchmark.md). These are printed test pages. Real phone photos and
handwriting are harder, which is why Vamsha sends doubtful values to a person.

## 8. What Vamsha does not do (on purpose)

- It does not decide if a paper is genuine by its looks.
- It does not divide land or calculate shares.
- It does not approve a will or an identity. Only a person can.
- It does not connect directly to government systems. There is no open API, so the operator fetches the official RTC.
- It does not match faces with Aadhaar, because that needs a UIDAI licence.
- It does not need special hardware. Reading papers and catching fraud run on any laptop or phone. The optional Vamsha
  Box (a Raspberry Pi) does one other job: it carries a café's cases, encrypted, to places with no internet.
- It does not decide who owns the land. That is the job of the revenue office and the courts.

## 9. Business model (simple)

- **Who pays:** JanAI Cafés and document writers pay a small fee **per case**. Vamsha protects them from accepting
  fake papers and from cases sent back for rework.
- **The family** pays little or nothing extra.
- **Why it is trusted:** a bank or revenue office can rely on the signed record and the two-person rule, not on AI.
- **How it grows:** a new state needs only its own paper layouts and rules. The checking, the flags, the two-person
  rule and the Lyzr agents stay the same.
- **Jobs:** the operator and the second reviewer are paid, skilled roles in the village.
- **Not yet tested:** the price, and use by a real café or bank. That is the next step.

## 10. What is real, what is simulated

- **Real and working:** reading (OCR), the doubt check, approvals, flags, the two-person rule, 72-hour expiry,
  re-check, will checklist, signature comparison, video capture, desk report, audit log, the Lyzr agents, tests
  and benchmark.
- **Test data only:** every paper, name and survey number is made up, and every page says SYNTHETIC.
- **Simulated:** the official RTC copy. In real use, the operator downloads it from the land records portal.

## 11. Links and how to run

- **Live site:** https://keshav-kr-agrawal.github.io/Vamsha/ (the desk is at `/app.html`). This version runs fully
  in the browser and uses the built-in agents. Live Lyzr needs the server version below.
- **Code:** https://github.com/keshav-kr-agrawal/Vamsha
- **Demo video script:** [submission/demo-script.md](submission/demo-script.md)
- **Deck:** [submission/Vamsha-Tech4Bharat-2026.pdf](submission/Vamsha-Tech4Bharat-2026.pdf)

Run it on your own computer (Node 22 or newer):
```bash
npm install
```
```bash
cp .env.example .env
```
Put the Lyzr key and agent IDs in `.env`, then:
```bash
set -a; . ./.env; set +a; npm start
```
Open http://localhost:8080 for the website and http://localhost:8080/app for the desk.

---

## ಕನ್ನಡದಲ್ಲಿ: ವಂಶ 2.0

**ಒಂದು ಸಾಲಿನಲ್ಲಿ:** ವಂಶ ಭೂ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸುವ ಡೆಸ್ಕ್. ಅದು ಕಾಗದಗಳನ್ನು ಓದುತ್ತದೆ, ಓದಲು ಆಗದಿದ್ದರೆ ಸ್ಪಷ್ಟವಾಗಿ
ಹೇಳುತ್ತದೆ, ಸರ್ಕಾರಿ ದಾಖಲೆಯ ಜೊತೆ ಹೋಲಿಸುತ್ತದೆ, ಮತ್ತು ಇಬ್ಬರು ವ್ಯಕ್ತಿಗಳು ಪರಿಶೀಲಿಸುವವರೆಗೆ ಯಾವುದೂ ಮುಂದೆ ಹೋಗುವುದಿಲ್ಲ.

### ಸಮಸ್ಯೆ
- ಕರ್ನಾಟಕದಲ್ಲಿ ರೈತರು ತೀರಿಕೊಂಡ ನಂತರವೂ ಹಲವು ವರ್ಷ ಪಹಣಿಯಲ್ಲಿ ಅವರ ಹೆಸರೇ ಇರುತ್ತದೆ. ಸುಮಾರು 48 ರಿಂದ 52 ಲಕ್ಷ ಮೃತ
  ಭೂಮಾಲೀಕರ ಹೆಸರು ಇನ್ನೂ ದಾಖಲೆಗಳಲ್ಲಿದೆ.
- ಹೆಸರು ಬದಲಾಗುವವರೆಗೆ ಕುಟುಂಬಕ್ಕೆ ಸಾಲ ಸಿಗುವುದಿಲ್ಲ, ಸರಿಯಾದ ಬೆಲೆಗೆ ಭೂಮಿ ಮಾರಲು ಆಗುವುದಿಲ್ಲ, ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಲಾಭ
  ಸಿಗುವುದಿಲ್ಲ.
- ಕುಟುಂಬ ತರುವ ಕಾಗದಗಳು ಹಳೆಯವು, ಓದಲು ಕಷ್ಟವಾದವು, ಕೆಲವೊಮ್ಮೆ ನಕಲಿ. ಇಂದು AI ಬಳಸಿ ನಿಜದಂತೆ ಕಾಣುವ ನಕಲಿ ಪಹಣಿಯನ್ನು
  ಒಂದೇ ನಿಮಿಷದಲ್ಲಿ ಮಾಡಬಹುದು.

### ಯಾರು ಬಳಸುತ್ತಾರೆ
JanAI Café ಆಪರೇಟರ್. ವಂಶ ಆಪರೇಟರ್‌ನ ಕೆಲಸವನ್ನು ಬದಲಿಸುವುದಿಲ್ಲ. ಕಾಗದಗಳನ್ನು ಎಚ್ಚರಿಕೆಯಿಂದ ಪರಿಶೀಲಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ.

### ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ
1. **ಓದುವುದು:** ಕಂಪ್ಯೂಟರ್ ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಓದುತ್ತದೆ. ಕಾಗದಗಳು ಆಪರೇಟರ್‌ನ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲೇ ಇರುತ್ತವೆ.
2. **ಅನುಮಾನ:** ಸ್ಪಷ್ಟವಾಗಿ ಓದಲು ಆಗದಿದ್ದರೆ "ಒಬ್ಬ ವ್ಯಕ್ತಿ ಇದನ್ನು ಓದಬೇಕು" ಎಂದು ಹೇಳುತ್ತದೆ. ಏನನ್ನೂ ಊಹಿಸುವುದಿಲ್ಲ.
3. **ಒಪ್ಪಿಗೆ:** ಪ್ರತಿ ಮಾಹಿತಿಯನ್ನು ಆಪರೇಟರ್ ಒಪ್ಪಬೇಕು ಅಥವಾ ಸರಿಯಾಗಿ ಬರೆಯಬೇಕು. ಅವರ ಹೆಸರು ಮತ್ತು ಸಮಯ ದಾಖಲಾಗುತ್ತದೆ.
4. **ಹೋಲಿಕೆ:** ಕುಟುಂಬದ ಪಹಣಿಯನ್ನು ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್‌ನ ಅಧಿಕೃತ ಪಹಣಿಯ ಜೊತೆ ಹೋಲಿಸುತ್ತದೆ. ವ್ಯತ್ಯಾಸ ಇದ್ದರೆ ಕೆಂಪು ಎಚ್ಚರಿಕೆ.
   ನಕಲಿ ಕಾಗದ ನೋಡಲು ನಿಜದಂತೆ ಇದ್ದರೂ, ಸರ್ಕಾರಿ ದಾಖಲೆಗೆ ಹೊಂದುವುದಿಲ್ಲ. ಹೀಗೆ ನಕಲಿ ಸಿಗುತ್ತದೆ.
5. **ಪರಸ್ಪರ ಪರಿಶೀಲನೆ:** ಮರಣ ಪ್ರಮಾಣಪತ್ರ, ವಂಶವೃಕ್ಷ, ಉಯಿಲು: ಹೆಸರು, ಸರ್ವೆ ನಂಬರ್, ಜಮೀನಿನ ಅಳತೆ ಹೊಂದುತ್ತದೆಯೇ?
6. **ಗುರುತು:** 15 ಸೆಕೆಂಡಿನ ವಿಡಿಯೋ. ಹೇಳಿದಂತೆ ತಲೆ ತಿರುಗಿಸಿ, ಒಂದು ಕನ್ನಡ ವಾಕ್ಯ ಓದಬೇಕು (ಬ್ಯಾಂಕ್ ವಿಡಿಯೋ KYC ತರಹ). ಒಬ್ಬ
   ವ್ಯಕ್ತಿ ಅದನ್ನು ನೋಡಿ ಪರಿಶೀಲಿಸುತ್ತಾರೆ. ಧ್ವನಿಯನ್ನು ಪುರಾವೆಯಾಗಿ ತೆಗೆದುಕೊಳ್ಳುವುದಿಲ್ಲ.
7. **ಎರಡನೇ ವ್ಯಕ್ತಿ:** ಅಪಾಯದ ವಿಷಯಗಳನ್ನು ಎರಡನೇ ವ್ಯಕ್ತಿ ಕಾರಣ ಬರೆದು ಪರಿಶೀಲಿಸಬೇಕು. ಉಯಿಲನ್ನೂ ಅವರೇ ಪರಿಶೀಲಿಸುತ್ತಾರೆ.
8. **ಫಲಿತಾಂಶ:** "CLEARED" ಅಥವಾ "NOT CLEARED", ಯಾವ ಸಮಯಕ್ಕೆ ನಿಜ ಎಂದು ತೋರಿಸುತ್ತದೆ. 72 ಗಂಟೆಗಳ ನಂತರ ಮತ್ತೆ ಪರಿಶೀಲಿಸಬೇಕು,
   ಏಕೆಂದರೆ ನಾಳೆ ಭೂಮಿ ಮಾರಾಟ ಆಗಬಹುದು.

### ವಂಶ ಏನು ಮಾಡುವುದಿಲ್ಲ
- ಭೂಮಿಯನ್ನು ಹಂಚುವುದಿಲ್ಲ. ಉಯಿಲಿನಲ್ಲಿ ಇದ್ದಂತೆಯೇ ಬರೆದುಕೊಳ್ಳುತ್ತದೆ. ತಂದೆ ತಮ್ಮ ಭೂಮಿಯನ್ನು ಯಾರಿಗೂ ಕೊಡಬಹುದು.
- ಉಯಿಲು ಅಥವಾ ಗುರುತನ್ನು ತಾನೇ ಒಪ್ಪುವುದಿಲ್ಲ. ಅದನ್ನು ಒಬ್ಬ ವ್ಯಕ್ತಿಯೇ ಮಾಡಬೇಕು.
- ಭೂಮಿಯ ಮಾಲೀಕರು ಯಾರು ಎಂದು ನಿರ್ಧರಿಸುವುದಿಲ್ಲ. ಅದು ಕಂದಾಯ ಇಲಾಖೆ ಮತ್ತು ನ್ಯಾಯಾಲಯದ ಕೆಲಸ.

### Lyzr AI ಏಜೆಂಟ್‌ಗಳು
ನಾಲ್ಕು Lyzr ಏಜೆಂಟ್‌ಗಳು ಸಹಾಯ ಮಾಡುತ್ತವೆ: ಎರಡನೇ ಓದುಗ, ಅನುಮಾನ ಪಡುವವ, ಉಯಿಲು ಪಟ್ಟಿ ಮಾಡುವವ, ಕುಟುಂಬಕ್ಕೆ ಕನ್ನಡದಲ್ಲಿ
ವಿವರಿಸುವವ. ಅವು ಸಲಹೆ ಮಾತ್ರ ಕೊಡುತ್ತವೆ. ಯಾವುದನ್ನೂ ಒಪ್ಪುವುದಿಲ್ಲ, ತೆರವುಗೊಳಿಸುವುದಿಲ್ಲ.

### ವ್ಯವಹಾರ ಮಾದರಿ
- JanAI Café ಮತ್ತು ದಸ್ತಾವೇಜು ಬರಹಗಾರರು ಪ್ರತಿ ಪ್ರಕರಣಕ್ಕೆ ಸಣ್ಣ ಶುಲ್ಕ ಕೊಡುತ್ತಾರೆ. ಇದು ಅವರನ್ನು ನಕಲಿ ಕಾಗದಗಳಿಂದ ಮತ್ತು
  ಮರುಕೆಲಸದಿಂದ ರಕ್ಷಿಸುತ್ತದೆ.
- ಕುಟುಂಬಕ್ಕೆ ಹೆಚ್ಚುವರಿ ಖರ್ಚು ತುಂಬಾ ಕಡಿಮೆ, ಅಥವಾ ಇಲ್ಲವೇ ಇಲ್ಲ.
- ಹೊಸ ರಾಜ್ಯಕ್ಕೆ ಅಲ್ಲಿನ ಕಾಗದಗಳ ರೂಪ ಮತ್ತು ನಿಯಮಗಳನ್ನು ಸೇರಿಸಿದರೆ ಸಾಕು.

### ಅಳತೆ ಮಾಡಿದ ಫಲಿತಾಂಶ
180 ಪರೀಕ್ಷಾ ಪುಟಗಳಲ್ಲಿ ವಂಶ ತಾನೇ ಸೂಚಿಸಿದ 1,410 ಮಾಹಿತಿಗಳಲ್ಲಿ ಒಂದೂ ತಪ್ಪಿಲ್ಲ. 30 ನಕಲಿ ಪ್ರತಿಗಳಲ್ಲಿ 30ನ್ನೂ ಹಿಡಿಯಿತು. ಎಲ್ಲಾ
ಪುಟಗಳು ಪರೀಕ್ಷೆಗಾಗಿ ತಯಾರಿಸಿದವು (SYNTHETIC). ಯಾವ ನಿಜವಾದ ವ್ಯಕ್ತಿಯ ಭೂಮಿಯೂ ಅಲ್ಲ.
