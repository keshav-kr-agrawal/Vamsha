# Tech4Bharat 2026 — Round 1 idea submission (draft)

**Theme 1: Real Estate & Land · Problem statement 1.2: Land records are too unclear to sell, inherit or borrow against (Agentic AI)**

Paste each section into the matching field of the HackCulture idea form. Fill or confirm everything in [brackets]
before submitting. Don't submit a number nobody on the team has checked.

---

## Project name
**Vamsha**: an AI case worker that untangles a family's land record and turns it into land they can inherit, sell
or borrow against.

## One-line pitch
A farmer speaks the survey number or photographs the old record. Vamsha reads the record, finds what is blocking
it (an owner who died years ago, a name that doesn't match, an extent that disagrees), builds the family tree of
heirs, prepares the correction case for the revenue office, and produces a lender-ready file with a cautious value
range. The family approves every step.

## The problem
Across Karnataka and most of India, a farming family's biggest asset is land, often still recorded in a grandparent's
name because it was never formally partitioned. The village accountant, the taluk office, the document writer and the
lawyer each hold one piece of the picture. Families pay people to read their own records. Mutations stall on missing
documents, co-heirs who left the village are hard to reach, and banks won't lend against land with an unclear title or
no credible value. So the family goes to a moneylender, and a disagreement can turn into a dispute that runs for years.
Land and property disputes are commonly reported to be about two-thirds of India's civil cases [verify against the
primary source before citing].

## Who it is for
- **The farming family**: owns the land in practice but not on paper. Often has limited literacy, speaks Kannada or
  mixes languages, and uses an entry-level Android phone.
- **Co-heirs who left the village**: they need to be found, informed and asked for consent without travelling back.
- **The lender** (bank branch, NBFC, cooperative): would lend against land if the file arrived complete and honest.

## What Vamsha does (the agent, step by step)
1. **Gather**: the family speaks the village and survey number, or photographs the RTC (Pahani), the mutation
   register extract, old deeds and death certificates. Where an official login, OTP or visit is needed, a JanAI Café
   operator fetches the record with the family's consent.
2. **Read**: Vamsha reads the Kannada record field by field (owners, extent, khata, liabilities, mutation history) and
   cites the exact line behind every statement it makes.
3. **Find what is blocking the land**: it compares names, extents and dates across every document and flags the
   problems in plain speech. For example: "the owner on record died in 2009", "your father's name is spelt two ways",
   or "the RTC and the sketch disagree on the extent by 4 guntas".
4. **Build the family tree**: through a short voice interview it maps who the legal heirs are. The share each heir
   holds is computed by a rules engine under the applicable succession law, and every share is checked to add up to
   the whole. The model proposes and code verifies, and nothing unverified reaches the family.
5. **Prepare the case**: it assembles the right application (for example, mutation by inheritance), the document
   checklist, fees, the office to visit and the expected time. It also drafts the consent request for each co-heir.
6. **Reach the co-heirs**: with the family's approval, it sends each co-heir a voice message in their language
   explaining their share and asking for consent. It tracks their replies, and if any heir disagrees it stops and
   points the family to a mediator or a lawyer instead of pushing on.
7. **Follow the case for months**: it remembers where the case stands, reminds the family before each step, reads a
   rejection notice when one comes back, works out what was missing and re-plans.
8. **Value the land carefully**: it gives a value range with a stated confidence, built from the published government
   guidance value, recent comparable transactions and land use. It leans low for borrowing so the family is never
   over-lent.
9. **Make it bankable**: with the family's consent, it produces a lender-ready collateral file with the title chain,
   open issues, encumbrances and the value range, and shares it only with the lender the family chooses.

**Why it is agentic:** it pursues one goal over months (a clean, bankable title), acts in outside systems (offices,
co-heirs, lenders), keeps a memory of each case, recovers when an application bounces, and asks the family before
anything involving legal commitment, money or personal data.

## Boundaries we respect
- Ownership decisions stay with the revenue authorities and the courts. Vamsha prepares the case; it never decides it.
- Every valuation carries a range and a confidence, never a single number.
- Data is used with explicit consent and kept to what the case needs. Government and bank integrations without open
  interfaces are mocked in the prototype and clearly labelled.

## Conditions it is built for
- Voice-first in Kannada first, then Hindi, Telugu and Tamil, including mixed speech; every finding is read aloud.
- Works on entry-level Android with patchy signal; cases are saved offline and sync later.
- An assisted path through a JanAI Café for record fetching, OTP logins and office visits.

## Technology (planned prototype)
- **Agents**: Lyzr AI (the event's AI partner) for the case-worker, document-reading, co-heir outreach and
  lender-file agents, with human approval gates. [Confirm which Lyzr features we use after reading its docs.]
- **Document reading**: a vision-language model for Kannada RTC and mutation extracts, scored field by field on a
  labelled set of real records.
- **Verification in code**: a rules engine for heirs and shares, name matching across scripts and spellings, and
  extent reconciliation. These are deterministic checks the agent cannot override.
- **Valuation**: a range model built on published guidance values and comparables, with a stated confidence.
- **Speech**: Indian-language speech in and out [provider to confirm after testing].

## What we will measure
- Field accuracy reading real Kannada RTCs (owner names, extent, survey number, liabilities).
- How many blocking issues Vamsha finds on real case files, compared with a document writer's review.
- Time to a complete, lender-ready file: today (weeks of visits and agents) vs with Vamsha.
- Whether lenders say they would accept the file: [N] branch managers asked in the field.

## Field research plan
We will spend time in [villages near Bengaluru, e.g. in Ramanagara / Doddaballapura taluk] with [N] families whose
land is still in a deceased person's name. We will also meet the village accountant, a document writer and [N] local
bank or cooperative branch managers. We will ask the brochure's questions: where records disagree most, what the
branch asks for before accepting land as collateral, how the village values a plot, and what a family spends in money
and days to sort out a land issue.

## Business model
- **Lenders pay per complete file.** Every incomplete file costs a bank or NBFC staff time; a ready, verified
  collateral file is worth paying for. [Price to test with branch managers.]
- **Families pay little or nothing.** A small assisted-service fee at the JanAI Café, well below what agents charge today.
- **Document writers and Café operators become Vamsha operators**, earning per case they help complete.

## Market and scale
Most rural families hold land whose records are out of date. India has assigned unique land parcel IDs (ULPIN /
Bhu-Aadhaar) to [tens of crores of] parcels and has computerised most Records of Rights [verify the current official
figure], so the records exist digitally while families still can't use them. Government studies of the SVAMITVA
scheme report that clearer rural property records lead to loans being sanctioned [cite the figure]. We start with
Karnataka's records, and the same agent extends state by state as each record format is added.

## Job creation and impact
- Land that can be pledged gives families formal credit instead of moneylenders, which funds farms and small businesses.
- Document writers and JanAI Café operators get steady, paid casework.
- Disputes are caught and mediated early, before they reach the courts.

## Team
[Names, colleges and roles of each member]
