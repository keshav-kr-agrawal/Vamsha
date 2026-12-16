# HackCulture form text (prototype round, v2)

Copy each block into its field. Ishaan submits; nobody else does. Replace every [bracket] first.

## Project title
Vamsha: the operator's desk that reads inheritance land papers honestly, checks every one against the official record, and lets nothing move until two people sign

## Brief
When a farmer in Karnataka dies, his name can stay on the RTC for years (press figures from the Revenue Department put it at 48 to 52 lakh dead landowners), and the family that brings their papers to a JanAI Café often carries some that are old, unreadable or fake. Vamsha is the operator's desk for that moment. It reads Kannada and English in the browser and suggests a value only when every word is confident and well-formed, sends everything else to a person, compares the family's RTC field by field with the official copy, stamps every result "true as of" a time that expires in 72 hours, and needs a second person for anything risky. Four Lyzr agents read, doubt, list and explain, and none of them can approve anything. On 180 rendered pages with real OCR, none of the 1,410 values it suggested was wrong, and it caught 30 of 30 forged copies.

## Detailed explanation
THE PROBLEM
Inheritance is where land records go wrong. The papers a family brings are copies of copies, some written in older Kannada, some printed at a shop, some now easy to fake with an image generator. A desk that reads them has to be honest about what it cannot read, cannot assume who inherits, and cannot trust a check made last week.

WHAT A MENTOR FOUND, AND WHAT WE CHANGED
Our first version trusted an image-generated RTC, never let a check expire, misread Hale Kannada with confidence, split land equally when a will can leave it to anyone, took voice as proof and let agents decide. Version 2 is rebuilt on eight rules, each enforced in code and tests. It makes no assumption. A person approves every field. It flags instead of fixing. It computes no shares. A copy is never proof. Every check is true only as of a time. Identity comes only from a video check like RBI's video KYC. People, not software, check wills.

WHAT THE PROTOTYPE DOES
The operator opens a case and adds the family's papers and the official RTC they fetched from the land records portal. Tesseract reads each page in the browser; a page with a weak line, garbled letters or older Kannada letters is gated whole for human reading, with an enhanced view to read it by. Each suggested field is boxed on the image for the operator to approve, retype or reject. The desk then raises flags. A family copy that differs from the official record, a will that names a different survey number, bequests that do not add up to the land, a will with one witness and a later official copy showing a sale can never be cleared. Lesser flags are cleared only by a second person with a written reason. The applicant records a 15-second video check (random head turns, then a random phrase), which a second person reviews against their photo ID. The desk report states who checked what and "true as of" with its expiry, and says NOT CLEARED while anything is open.

WHY IT IS AGENTIC, AND SAFE
Four Lyzr agents pursue one goal per case with memory under the case id. The reader cross-checks the OCR, and any disagreement sends a field to a person. The skeptic raises checks for the operator. The will checker lists witnesses and bequests exactly as written. The explainer drafts a Kannada note for the family from the open flags only. Each one can make a case stricter, and none can make it looser.

PROOF
Real OCR on 180 synthetic pages: 0 of 1,410 machine suggestions wrong; 225 fields sent to a person instead of guessed; 30 of 30 forged copies flagged; 0 of 60 genuine copies falsely flagged; 20 of 20 old pages gated with nothing suggested. 35 tests and an 18-check self-test run in one click on the site and the desk.

BOUNDARIES
Vamsha does not judge a paper by its looks, divide land, match faces against Aadhaar or call a government API. The operator fetches the official record, and every page in the prototype is synthetic and says so.

BUSINESS MODEL AND SCALE
JanAI Cafés and document writers pay per case for a desk that protects them from fraud and rework. The audit trail and the two-person rule are what a bank or revenue office can rely on. Each new state adds field layouts and rules; the gate, flags and agents stay the same.

## Links
- Live prototype: https://keshav-kr-agrawal.github.io/Vamsha/ (desk: https://keshav-kr-agrawal.github.io/Vamsha/app.html)
- Code: https://github.com/keshav-kr-agrawal/Vamsha
- Demo video: [paste link]
- Deck: https://github.com/keshav-kr-agrawal/Vamsha/blob/main/submission/Vamsha-Tech4Bharat-2026.pdf
- Full description: https://github.com/keshav-kr-agrawal/Vamsha/blob/main/PROJECT-DESCRIPTION.md
