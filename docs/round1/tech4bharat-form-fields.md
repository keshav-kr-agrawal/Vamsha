THEME
Real Estate and Land (statement 1.2: Land records are too unclear to sell, inherit or borrow against, Agentic AI)

PROJECT TITLE
Vamsha: an AI case worker that makes a family's land record clear, inheritable and bankable

BRIEF ABOUT YOUR IDEA
Problem statement 1.2 (Agentic AI). Many farming families still have their land recorded in the name of a parent or grandparent who died years ago, so they cannot inherit it cleanly, sell it fairly or borrow against it. Vamsha is a voice-first agent in Kannada: the family speaks the survey number or photographs the record, and Vamsha reads it, finds what is blocking it, maps the legal heirs with shares checked by code, prepares the correction case and the co-heirs' consent, follows the case until it is done, and produces a lender-ready file with a cautious value range. The family approves every step, and ownership decisions stay with the revenue authorities.

DETAILED EXPLANATION OF THE IDEA
THE PROBLEM
For most farming families, land is the biggest asset they own, yet the record often still shows a parent or grandparent who died years ago because the land was never formally partitioned. The village accountant, the taluk office, the document writer and the lawyer each hold one piece of the picture, and families pay people to read their own records. Mutations stall on missing documents, co-heirs who moved away are hard to reach, and banks will not lend against land with an unclear title or no credible value. The family turns to moneylenders, and small disagreements become disputes that last for years.

WHO IT IS FOR
- The farming family: owns the land in practice but not on paper, often with limited literacy, speaking Kannada or mixed languages, on an entry-level Android phone.
- Co-heirs who left the village, who need to be informed and asked for consent without travelling back.
- Lenders (bank branches, NBFCs, cooperatives) who would lend against land if the file arrived complete and honest.

WHAT VAMSHA DOES
1. Gather: the family speaks the village and survey number, or photographs the RTC (Pahani), mutation extract, old deeds and death certificates. Where an official login, OTP or office visit is needed, a JanAI Cafe operator helps, with the family's consent.
2. Read: it reads the Kannada record field by field (owners, extent, khata, liabilities, mutation history) and cites the exact line behind every statement it makes.
3. Find the blockers: it compares names, extents and dates across all documents and explains the problems in plain speech, for example an owner on record who has died, a name spelt two ways, or two documents that disagree on the extent.
4. Build the family tree: a short voice interview maps the legal heirs. Each heir's share is computed by a rules engine and checked to add up to the whole. The AI proposes and code verifies; nothing the checks reject ever reaches the family.
5. Prepare the case: the right application (for example mutation by inheritance), the document checklist, fees, the office to visit and the expected time.
6. Reach the co-heirs: with the family's approval it sends each co-heir a voice message in their language explaining their share and asking for consent. If anyone disagrees, it stops and points the family to mediation instead of pushing on.
7. Follow the case for months: it remembers where the case stands, reminds the family before each step, reads a rejection notice if one comes back, finds what was missing and re-plans.
8. Value the land carefully: a value range with a stated confidence, built from the published government guidance value, comparable transactions and land use, leaning low for borrowing so the family is never over-lent.
9. Make it bankable: with consent, a lender-ready file with the title chain, open issues, encumbrances and the value range, shared only with the lender the family chooses.

WHY IT IS AGENTIC
It pursues one goal over months (a clean, bankable title), acts in outside systems (offices, co-heirs, lenders), keeps a memory of each case, recovers when an application bounces, and asks the family for approval before anything involving legal commitment, money or personal data.

BOUNDARIES
Ownership decisions stay with revenue authorities and courts; Vamsha prepares the case and never decides it. Every valuation is a range with a confidence. Data is used only with explicit consent and limited to the case. Government and bank systems without open interfaces are mocked in the prototype and clearly labelled.

BUILT FOR RURAL CONDITIONS
Voice-first in Kannada, then Hindi, Telugu and Tamil, including mixed speech, with every finding read aloud. Works on entry-level Android with patchy signal; cases save offline and sync later. An assisted path through JanAI Cafes for record fetching, logins and office visits.

TECHNOLOGY
- Lyzr AI agents for the case worker, document reader, co-heir outreach and lender-file steps, with human approval gates.
- A vision-language model to read Kannada land records, scored field by field on real records.
- Deterministic checks the agent cannot override: name matching across scripts and spellings, extent reconciliation, date logic and heir shares.
- Indian-language speech in and out, and a lightweight offline-capable web app.

WHAT WE WILL MEASURE
- Accuracy reading real Kannada land records, field by field.
- Blockers found by Vamsha compared with a document writer's review of the same files.
- Time to a complete, lender-ready file, today versus with Vamsha.
- Whether local bank and cooperative branch managers would accept the file.

FIELD RESEARCH
We will spend time in villages near Bengaluru with families whose land is still in a deceased person's name, and meet the village accountant, document writers and local bank and cooperative branch managers, using the brochure's questions to test our design before we build.

BUSINESS MODEL
- Lenders pay per complete, verified collateral file, because every incomplete file costs them staff time.
- Families pay little or nothing: a small assisted-service fee at a JanAI Cafe, well below what agents charge today.
- Document writers and Cafe operators become Vamsha operators and earn per case they help complete.

SCALE AND IMPACT
Land records are now largely digitised and parcels are getting unique IDs, yet families still cannot use their land. Vamsha starts with Karnataka's record formats; each new state is a new reading adapter on the same agent. Land that can be pledged gives families formal credit instead of moneylenders, document writers and Cafe operators get steady paid casework, and disputes are caught and mediated early, before they reach the courts.

ADDITIONAL SUPPORTING LINKS
https://landrecords.karnataka.gov.in/
https://eacpm.gov.in/wp-content/uploads/2026/04/Unlocking-property-rights-through-SVAMITVA-Fin-rev.pdf
