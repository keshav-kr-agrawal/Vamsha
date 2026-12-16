# Self-score (strict judge), v2, 15 Dec 2026

Each of the nine Tech4Bharat criteria counts equally (5 points, 45 in all); the weights aren't published. Bar: 4.5 on each.

| # | Criterion | Score | Evidence | What keeps it from 5 |
|---|---|---|---|---|
| 1 | Architecture | 4.5 | Append-only case log; flags and status are derived, never stored; clearances are tied to an evidence hash and go void if it changes; same core in browser, server and tests | Not on a public host yet |
| 2 | Quality of AI | 4.5 | Real OCR with a gate that measured 0 of 1,410 wrong; four Lyzr agents that can only make a case stricter, sanitised in code | Ran live on 16 Dec; not yet on a hosted server |
| 3 | Working prototype | 4.5 | Full desk: upload, OCR, approve, flags, re-check, video identity, will checklist, PDF report, 18-check self-test in the browser | Live link and video still to do |
| 4 | Innovation | 4.5 | Hard flags no one can clear; results that expire; agents that can only tighten; honesty about what it cannot read | — |
| 5 | Problem relevance | 4.5 | Every mentor point answered by a rule and a test; 48–52 lakh dead owners (sourced) | No real family or operator yet |
| 6 | Market | 4.0 | JanAI Cafés and document writers as the paying desk | No operator interview yet |
| 7 | Business model | 4.0 | Per case, paid by the desk that carries the risk | Prices untested |
| 8 | Scalability | 4.5 | A state adds field layouts and rules; gate, flags, two-person rule and agents stay | One state built |
| 9 | Job creation | 4.0 | The operator is the product's user; the second reviewer is a paid role | Not tested with an operator |
| | **Total** | **39 / 45** | | |

## What moves it (only Ishaan can do these today)
1. Lyzr: done (live run 16 Dec, `submission/img/desk-lyzr-live.png`).
2. Deploy and record the video: Working prototype 4.5 → 5.
3. One call with a JanAI Café operator, quoted with consent: Market, Business model and Job creation each 4.0 → 4.5.

## Honesty checks
- Every number on the site, deck and form comes from `docs/benchmark.md` or `docs/sources.md`.
- Every paper is synthetic and labelled. The official copy is simulated and the desk says so.
- The deck and video show only what the desk does on screen.
