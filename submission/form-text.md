# HackCulture form text (prototype round)

Copy each block into its field. Ishaan submits; nobody else does. Replace every [bracket] first.

## Project title
Vamsha: a voice-first case worker in Kannada that gets a dead owner's land into his heirs' names, and never sends a lender a file it can't prove

## Brief
About 48 lakh owners named on Karnataka's land records have died, and their land never moved to the families who still farm it, so those families can't borrow on it, sell it fairly or claim a scheme. Vamsha reads the RTC and the family's papers, asks the family in Kannada who is still here, works out the shares under the Hindu Succession Act, prepares the application and the co-heirs' consent, and builds a lender file with a cautious value range. Six Lyzr agents do the case work, and a code verifier they cannot override checks every line: in our 240-case benchmark, 0 of 140 flawed files reached a lender and all 100 clean ones did. Records in the prototype are synthetic.

## Detailed explanation
THE PROBLEM
The record still names a man who died years ago. The village accountant, the taluk office, the document writer and the lawyer each hold a piece, families pay to have their own records read to them, applications bounce on a mismatch found too late, and the bank turns the land away. About 48 lakh owners on Karnataka's records are in this state (IIHS, Evaluation of Quality of Land Records: Karnataka, draft, 2025).

WHAT THE PROTOTYPE DOES
The family picks or speaks the case. Vamsha reads the RTC, the mutation extract, the death certificate and the family tree certificate, keeping the line every fact comes from. It asks the family seven questions in Kannada, by voice if they like. Then the verifier checks eight things: every finding cites a real line, the papers are all there, one survey number and matching extents (1 acre = 40 guntas), the owner is the same man under every spelling, dates run in order, every heir on the certificate is in the case, and the shares follow the law and add up to exactly one. If a check fails, the file is refused and the reason is shown with its line. If it passes, Vamsha gives the plan in Kannada, asks each co-heir for consent and stops if anyone says no, gives a value range with a confidence, and delivers one lender file. A follow-up agent reads a returned application and re-plans.

WHY IT IS AGENTIC
Six Lyzr agents (reader, interviewer, case worker, co-heir, follow-up, valuer) pursue one goal per case and keep its memory under the case id. Every stage is logged, so a case resumes after a crash without repeating a step, and nothing involving consent, money or personal data happens without the family's yes.

PROOF
240 synthetic cases: 0 of 140 flawed files reached a lender, 100 of 100 clean files did, and 100 of 100 planted reading mistakes were caught. Killing the worker six times mid-run lost no case and sent no file twice. With two agents down, a labelled fallback took 80 hops and every verdict stayed right. A judge can rerun all of it: npm run bench, npm run chaos, or the "For the jury" button.

BOUNDARIES
Ownership decisions stay with the revenue authorities and courts. Every value is a range with a confidence. ID numbers are masked. The revenue office, lender and co-heir replies are simulated and labelled, and all records are synthetic.

BUSINESS MODEL AND SCALE
Lenders pay per complete file, families pay little or nothing, and document writers and JanAI Café staff earn per case as operators. Each new state adds a record-reading adapter and its rules; the agents and the verifier stay the same.

## Links
- Live prototype: [paste deployed URL]
- Code: https://github.com/Ishaan-Gpt/gavs-hackathon (make public or share before submitting)
- Demo video: [paste link]
- Deck: submission/Vamsha-Tech4Bharat-2026.pdf
