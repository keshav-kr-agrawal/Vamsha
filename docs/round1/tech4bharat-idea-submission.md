# Tech4Bharat 2026 — Round 1 idea submission (draft)

**Theme 2: Jeweltech · Problem statement 2.2: Gold issued to karigars for job-work is tracked on trust, and disputes follow (Agentic AI)**

Paste the sections below into the HackCulture idea form, matching each to the form's own field names. Anything in
[brackets] must be filled in or confirmed by the team before submitting. Do not submit a number you have not checked.

---

## Project name
**Tola** — a gold ledger the jeweller and the karigar both trust.

## One-line pitch
Tola is a voice-first AI agent that tracks every gram of gold a jeweller issues to a karigar, through wastage,
delivery and payment, so both sides see the same numbers and the artisan gets paid on time.

## The problem (in the words of the people who live it)
A small-town jeweller hands 40 g of 22-carat gold to a karigar for a wedding set, writes it on a slip, and agrees
wastage by word of mouth. Three weeks later the piece comes back, the weights don't quite match, the wedding date is
close, and the month-end settlement turns into an argument nobody can prove either way. The jeweller writes off the
"missing" grams or blames the karigar; the karigar, who has less power, waits weeks to be paid and carries the blame.
Across many karigars and many open orders this runs on notebooks, phone calls and memory.

## Who it is for
- **The karigar**: works from home or a small workshop for several jewellers at once, often with limited literacy and a
  basic Android phone. Needs: his own record, in his own language, that a jeweller can't rewrite; faster payment.
- **The small jeweller**: juggles custom orders across many karigars against fixed wedding dates. Needs: no
  unexplained gold loss, no missed deliveries, settlements without disputes.

## What Tola does (the agent, step by step)
1. **Issue**: the counter staff says (or photographs the scale display) "40.12 g, 22K, to Ravi, necklace, due 12 Dec".
   Tola records it, reads it back to both parties in their language, and both confirm on their own phones. The issue
   entry is locked once both confirm.
2. **Track**: Tola keeps a case for every order: weight out, expected wastage band agreed per item type, deadline
   linked to the customer's occasion date. It plans reminders and checks in with the karigar by voice note.
3. **Act and recover**: when a delivery is at risk, it warns the jeweller early, proposes options (split the work,
   move the deadline, reassign the remaining part) and messages the karigar. Nothing changes without a person's yes.
4. **Receive**: on return, the weights in and the wastage are compared against the agreed band. Anything outside it is
   flagged with the full trail (issued, returned, scrap sent to the refiner), not just a number.
5. **Settle**: at the end of the job or the month, Tola prepares the settlement — gold balance and labour payment — and
   sends it to **both** parties for approval. Payment requests are prepared for the jeweller to approve (simulated
   UPI in the prototype, clearly labelled).
6. **Remember**: every karigar has a full, read-aloud history of his own account, and a clean record of work
   delivered that he can choose to share.

**Why it is agentic, not a chatbot:** it pursues a goal (every order delivered on time and settled without dispute)
across weeks, acts in external systems (messages, payment requests, refiner records), keeps memory per case,
recovers when a deadline slips, and asks for human approval before anything that touches gold, money or personal data.

## Conditions it is built for
- **Voice-first and vernacular**: Kannada, Hindi, Tamil, Telugu and mixed speech; every number read back aloud.
- **Entry-level Android, patchy signal**: works through WhatsApp voice notes and a light web app; entries queue
  offline and sync later.
- **Assisted path**: a JanAI Café operator can onboard a jeweller and his karigars, and help a karigar who cannot read
  check his account.
- **Fairness to the weaker side**: the karigar has full access to his own account; no entry is edited after both
  confirm (corrections are new entries, visible to both).
- **Consent and minimum data**: only what the job needs; a karigar's record is shared with anyone else only with his
  explicit consent.

## Technology (planned prototype)
- **Agent orchestration**: Lyzr AI agents (the event's AI partner) for the planning, follow-up and settlement agents,
  with human-approval gates on every money or gold action.
- **Speech**: Indian-language speech-to-text and text-to-speech [team to confirm the provider, e.g. Bhashini or
  Sarvam, after testing accuracy on shop-floor audio].
- **Reading the scale**: photo of the digital scale display → weight extracted and read back for confirmation; a
  typed or spoken fallback.
- **Ledger**: an append-only record per order and per karigar, with a hash chain so neither side can quietly change
  history; both-party confirmations stored with each entry.
- **Channels**: WhatsApp-style voice notes (sandboxed for the prototype, labelled) and a simple web dashboard for the
  jeweller.

## What we will measure in the prototype
- Time to reconcile one month of a real shop's karigar work: notebook today vs Tola [measure in the field].
- Grams of gold "unexplained" in that month, before and after reconciliation.
- Disputes per month and days from delivery to karigar payment.
- Speech accuracy on numbers and weights in each language tested (numbers are where errors cost money).

## Field research plan (before building)
We will sit with [N] jewellers and [N] karigars in [Bengaluru's Avenue Road / Chickpet area, or the team's town] and
ask the brochure's questions: how gold is issued and recorded, how wastage is agreed and disputed, what happens when a
wedding piece is late, how long karigars wait to be paid, and how many karigars and open orders a typical shop runs.
The design changes to match what we find.

## Business model
- **Jewellers pay, karigars never pay.** A monthly subscription per shop [price to test in the field, e.g. a few
  hundred rupees a month], justified by the gold loss and late deliveries it prevents.
- **Karigar work records, with consent**: a karigar's verified history of work delivered and gold returned helps him
  get working capital or a gold loan from a partner lender; Tola earns a referral fee from the lender, never from the
  karigar.
- **Refiners and associations**: scrap-recovery tracking for refiners; bulk onboarding through jewellers' associations.

## Market and scale
Every small jeweller who uses outside karigars has this problem, in every town, so the market is
[number of small jewellers and karigars, from a cited source]. The same "issue material by weight, receive finished
work, settle wastage" loop exists in other job-work trades (silver, textiles, embroidery), so Tola can widen beyond
gold without changing its core.

## Job creation and social impact
- Karigars are paid faster and keep a record that makes them trusted with more work.
- JanAI Café operators earn by onboarding shops and helping karigars, creating local assisted-service jobs.
- Honest jewellers can prove their numbers, which keeps small shops competitive with chains.

## Team
[Names, colleges and roles of each member]
