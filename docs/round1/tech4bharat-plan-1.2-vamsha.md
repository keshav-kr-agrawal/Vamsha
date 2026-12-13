# Plan: Vamsha for Tech4Bharat 2026 (statement 1.2, Agentic AI)

Built with the hackathon-winner skill: event intake → judge taste → sponsor inventory → spine → gated plan → proof →
package → judge gate.

## 0. The event in one screen
| | |
|---|---|
| Round 1: idea | **closes today, 20 Nov, 11:59 PM IST** (HackCulture). Submit by **10:30 PM**. |
| Shortlist | 23 Nov |
| Round 2: prototype (online) | 23 Nov 10 PM → **15 Dec 11:59 PM IST**. Submit by 15 Dec 10:30 PM. |
| Grand Finale (offline pitch, working prototype) | **27 Dec, 9 AM-6 PM, Bangalore Palace** |
| Prize | ₹1L 1st / ₹50k 2nd in Theme 1 · ₹3L overall · incubation, credits, mentorship |
| Team | Enrolled students only, 1-4 on HackCulture (the event site says 4), college ID each, cross-college OK |
| Judging | Technical: architecture, quality of AI, working prototype, innovation. Entrepreneurial: problem relevance, market, business model, scalability, job creation. Weights not yet published, so we assume 9 equal criteria. |
| Rules that shape the build | Agentic = plans, acts in outside systems, case memory, recovers, human approval before money, legal or personal-data actions. Voice-first, vernacular, entry-level Android, patchy signal, JanAI Café assisted path, consent, labelled mocks. Field research expected. |
| Statement 1.2 limits | Ownership decisions stay with revenue authorities and courts. Every valuation carries a range and a confidence. |
| AI partner | Lyzr AI (credits) |
| Judges' taste | KAVMS business leaders (real estate is one of the summit's investor sectors), industry experts, RVCE. The playbook: a person with something at stake, a visual hero, a credible business, plus a verifier for the technical judges. |

## 1. Pitch (one sentence)
A farming family whose land is still in a dead grandfather's name speaks the survey number; Vamsha reads the record,
finds what blocks it, maps the heirs, prepares the case and the co-heir consents, and hands them a lender-ready file
with a cautious value, so the land finally works for them.

**Origin line with a face (first 15 s of every pitch):** a real family met in the field, named with consent:
"[Name]'s family has farmed these 3 acres for 40 years. On paper the land still belongs to his grandfather, who died
in [year]. The bank said no."

## 2. The visual hero (a judge gets it in 3 s with the sound off)
**The record turning into a family tree.** The faded Kannada RTC sits on the left; the dead owner's name lifts off the
page and becomes the root of a tree. Branches grow to each heir, with their share filling in as a fraction of the plot
map on the right. Red knots mark blockers (a misspelt name, a missing death certificate, an extent mismatch) and turn
green as the case moves. The last frame is the lender file stamped "ready", with the value shown as a range bar, not
one number.

The interface is the family's phone in Kannada, voice first, with that tree on screen.

## 3. The spine (thinnest end-to-end path that scores on all 9 criteria)
Photo of a real RTC → field extraction with line citations → blockers found → voice interview → heir tree with
verified shares → case plan (form, documents, office, days) → value range → lender file PDF. One language (Kannada),
one record type (agricultural RTC plus mutation extract), one succession rule set. It must be demoable by **29 Nov**.

## 4. Architecture (what each part decides)
| Part | Job | Model or code |
|---|---|---|
| Intake agent | voice or photo in, consent captured, case opened | Lyzr agent + speech |
| Record reader | RTC / mutation extract / deed / death certificate → structured fields, each with its source line | vision-language model, scored |
| **Verifier (code, not model)** | name matching across Kannada and English spellings; extent reconciliation; date logic (an owner died before a later transfer); heir shares under the succession rules, checked to sum to 1 | deterministic code; the agent cannot override it |
| Case-worker agent | plans the path, picks the application, document checklist, office, timeline; tracks the case for months | Lyzr multi-agent + case memory |
| Co-heir agent | drafts consent voice notes, tracks replies, stops on disagreement and routes to a person | Lyzr agent, approval-gated |
| Recovery | reads a rejection notice, finds the gap, re-plans | Lyzr agent + reader |
| Valuation | range plus confidence from guidance value, comparables and land use; the lender view uses the lower band | model + rules, calibrated |
| Lender-file builder | title chain, blockers, encumbrance, value range → PDF, shared only to the lender the family picks | code + template |
| Channels | Kannada voice web app (PWA, works offline), WhatsApp-style voice notes (sandboxed, labelled), JanAI Café operator mode | |

**The rule that makes it trustworthy:** the model proposes and code proves. Every statement on screen cites its source
line, and no share, date or extent the verifier rejects ever reaches the family.

## 5. Sponsor depth: Lyzr (verify each feature in the Lyzr docs on day 1; drop any that don't exist)
| User need | Lyzr feature (to confirm) | Where it shows in the demo |
|---|---|---|
| Several jobs in one case | multi-agent orchestration (a manager over worker agents) | the agent-handoff timeline in the case view |
| The case lasts months | agent memory | reopening the case a week later; Vamsha remembers |
| Cite the actual rules | knowledge base / RAG over succession rules, mutation procedure and guidance-value notes | each step's "why" chip opens the rule text |
| Act in the world | tools / API actions (sandboxed offices, lender inbox, messages) | co-heir notes sent, lender file delivered |
| Protect personal data | guardrails / PII handling | Aadhaar numbers masked in every output |
| Family approves | human-in-the-loop step | the "Approve and send" voice confirmation |
| Prove quality | evaluation / tracing | the eval score panel in the README |

## 6. Measured moment and proof under failure
- **Measured moment:** "On [N] real Kannada RTCs, Vamsha read the owner, extent and survey fields with [X]% accuracy
  and found [Y] of [Z] blockers that a document writer found, in [M] minutes instead of [W] weeks of visits." Build a
  labelled set of 30+ real records (consented, anonymised) plus public sample RTCs.
- **The verifier on camera:** feed the agent a family story where the model miscounts the heirs; the verifier refuses
  ("shares sum to 7/6") and the agent re-asks. A wrong share never reaches the family.
- **Recovery on camera:** the mutation application comes back rejected (mocked notice); Vamsha reads the reason
  ("death certificate not attached"), re-plans and tells the family the one thing to bring.
- **Disagreement on camera:** a co-heir replies "I don't agree". Vamsha stops and offers mediation. It never pushes.

## 7. Week-by-week plan with gates
| When (IST) | Build / do | Gate (must work) | Fallback |
|---|---|---|---|
| **Today, by 10:30 PM** | Register the team on HackCulture; paste and submit the idea draft (`tech4bharat-idea-1.2-vamsha.md`); fill the bracketed fields | Submission confirmation on HackCulture | If the team isn't complete, register with who is eligible (1-4 allowed) and submit |
| 21-23 Nov (before shortlist) | Field days: 2 villages near Bengaluru, 5+ families, village accountant, document writer, 2+ bank/cooperative branches. Collect 30+ consented RTC photos. Read the Lyzr docs; claim credits. | 30 labelled records; 3 named families with consent; Lyzr hello-world | Public sample RTCs plus synthetic records, labelled as such |
| W1: 23-29 Nov | Spine: record reader + verifier + voice interview + heir tree + case plan + lender PDF, Kannada only | **End to end on 3 real records, demoable on a phone** | Typed input instead of voice; fix the reader before adding agents |
| W2: 30 Nov-6 Dec | Agent depth: case memory, co-heir outreach, rejection recovery, valuation range, Lyzr multi-agent, eval harness on 30+ records | All 3 failure demos pass; accuracy measured | Cut the valuation model to guidance value ± a fixed band, honestly labelled |
| W3: 7-13 Dec | Visual hero polish (record-to-tree animation, plot map), Hindi and English, JanAI Café operator mode, offline PWA, README, demo video | A stranger runs it from the live link in under 5 min | Drop extra languages, keep Kannada perfect |
| 14 Dec | Feature freeze. Package: video (2:50-2:58), deck, README rubric mirror, live link | Judge-score gate ≥ 8/9 criteria at 4.5+ | One fix round on the weakest criterion |
| **15 Dec, by 10:30 PM** | Submit the prototype | Confirmation | Submit the best current state at T-2 h no matter what |
| 16-26 Dec | Pitch deck, rehearsal × 5, offline demo laptop + phone, a printed RTC prop, field family's consented clip | 4-minute pitch in time, demo runs with Wi-Fi off | Recorded demo as backup |
| **27 Dec** | Finale: pitch + live demo | | |

Deadline alarms (pattern 26): T-24 h, T-6 h and T-2 h before 15 Dec 11:59 PM.

## 8. Team of four (suggested roles)
1. **Agent and verifier lead**: Lyzr orchestration, rules engine, eval harness.
2. **Record-reading and voice lead**: Kannada RTC extraction, speech in and out, accuracy numbers.
3. **Product and visual lead**: the phone app, the record-to-tree hero, the lender PDF, demo video (Ishaan).
4. **Field and business lead**: villages, families, branch managers, pricing tests, the deck and the pitch.

## 9. Submission package (prototype round)
- README as a rubric mirror: one heading per judging criterion, in the event's own words, each with proof (a file, a
  screenshot, a number).
- Demo video 2:50-2:58: the family's problem in 10 s → the record becomes the tree by 30 s → blockers → co-heir
  consent → rejection recovered → lender file → the measured number → how to run it.
- A live link with a sample case that needs no login, plus a 3-command local run.
- Field evidence: photos and notes (with consent), branch-manager quotes on what they would accept.
- Honest limits: mocked government and bank integrations labelled; the valuation is a range, not an appraisal.

## 10. Self-score target (out of 5 per criterion) and the proof behind it
| Criterion | Target | Proof |
|---|---|---|
| Architecture | 5 | the agent map, the verifier the model can't override, case memory |
| Quality of AI | 4.5 | field accuracy on 30+ real Kannada records; verifier-caught errors |
| Working prototype | 5 | live link + phone demo + offline mode |
| Innovation | 4.5 | record → heir tree with verified shares; consent from co-heirs by voice |
| Problem relevance | 5 | a named family; field numbers; the brochure's own questions answered |
| Market | 4.5 | ULPIN / SVAMITVA scale (cited); lender interest from the field |
| Business model | 4.5 | lender pays per file; price tested with branch managers |
| Scalability | 4.5 | one state's record format = one adapter; same agent nationwide |
| Job creation | 4.5 | document writers and Café operators as paid Vamsha operators |
| **Target** | **≥ 42/45** | |

## 11. Risks and how we retire them
| Risk | Retire it by |
|---|---|
| Real records hold personal data | consent forms, masked IDs, anonymised demo data |
| The official portal needs OTP login | assisted fetch through a JanAI Café operator; never scrape; photos are the default input |
| Kannada OCR accuracy | measure in week 1; fall back to typed corrections read aloud for confirmation |
| Succession rules vary (religion, state amendments) | start with one rule set, label it clearly, show the rule citation |
| Over-claiming the law | Vamsha prepares, never decides; review the wording with a lawyer or document writer in the field |
| Team eligibility | confirm every member's student status tonight before registering |
