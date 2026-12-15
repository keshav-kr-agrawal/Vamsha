# Vamsha: positioning (re-checked against the proven playbook, 12 Dec 2026)

> **v2 note (15 Dec 2026).** After the mentor review, the product is now the JanAI Café operator's desk, not a
> family-facing agent. The problem line below still holds. The answer has changed: Vamsha no longer computes shares,
> builds a lender file or takes voice answers. It reads honestly, diffs against the official copy, time-stamps every
> result and needs two people. See `docs/v2-design.md`. Lines below that promise shares, a lender file or "one sitting"
> are v1 and must not be reused.


## The one-line problem
Candidates we wrote and weighed:
1. "Land records are too unclear to sell, inherit or borrow against." (the statement's own words; a judge has read it 200 times)
2. "A farming family that inherits land can't borrow against it, sell it or claim a scheme on it until the record is in their name."
3. "About 48 lakh people named on Karnataka's land records have died, and their land never moved to their families."
4. **"The land is the family's, but the record still names a man who died, and until it changes they can't borrow on it, sell it or claim a scheme."**

**Picked: 4, opened with the number from 3.** It is a picture a judge can hold (a dead man's name on a living family's land),
it says what is lost in plain words, and the number behind it is sourced: village officers reported about 48 lakh dead owners
on Karnataka's RTCs whose land was never mutated (S-DEAD-OWNERS in `docs/sources.md`). The law asks heirs to report within
three months, but the late fee is a few rupees (S-KLR128), so families simply don't start.

**Pitch, one sentence:** A family whose land is still in a dead grandfather's name sits down once at a JanAI Café, speaks to
Vamsha in Kannada, and leaves with a verified heir tree, a filed-ready case and a lender-ready file, because code checks
every share, name, survey number and date before anything reaches a lender.

## The clock (pattern 47)
**Name of the clock: "one sitting".** The measured numbers behind it:
- **Machine time from record to verdict and lender PDF: median 0.7 ms, p95 2.5 ms** over 240 cases (`docs/benchmark.md`;
  local agents; with Lyzr each model hop adds its real network time, shown per hop in the trace).
- **The sitting itself is timed live in the app:** a stopwatch starts when the case opens and stops when the lender file is
  made, so the number on screen is the real elapsed time of that session, interview included. Nothing counts down.
- **Today, for comparison (sourced):** the law gives heirs three months to report (S-KLR128), and once a mutation is filed the
  office's own steps take weeks (2024 averages 9.4 and 17.5 days by path, S-SAKALA). The gap is before filing: about 48 lakh
  owners on the records are dead with no mutation (S-DEAD-OWNERS). Vamsha's clock is the time to a *filed-ready* case.

We do not claim a "weeks to minutes" number: we have no measured field baseline for how long families take today.

## The trust claim (pattern 48)
**"0 of 140 flawed or disputed files reached a lender; 100 of 100 clean ones did."** Measured by `npm run bench` over 240
synthetic cases with planted faults (shares that sum to 5/4, a daughter left out, a different name on the death certificate,
two survey numbers, extents that don't add up, impossible dates, a missing certificate, a co-heir who says no). The citation
check also caught **100 of 100** injected model misreads (a wrong value with a real-looking citation). Next to it, the chaos
result: **killed with `kill -9` six times mid-run, 40 of 40 cases finished, none lost, none doubled** (`npm run chaos`).

## The sponsor is the product (pattern 45)
Six Lyzr agents do the jobs that need language: read the Kannada record with citations (`vamsha-reader`), interview the family
(`vamsha-interviewer`), explain each blocker and step aloud (`vamsha-caseworker`), write and classify co-heir consent notes
(`vamsha-coheir`), read office notices and re-plan (`vamsha-followup`) and explain the value range (`vamsha-valuer`).
Session memory keyed by case id carries a case across weeks; Responsible AI guardrails redact PII; Structured Output returns
the JSON the verifier checks; Lyzr Voice Agents are the phone channel. Take Lyzr out and nobody can read a photographed RTC,
hold a Kannada conversation or reach a co-heir; what is left is a rule checker with nothing to check.
**Honest status:** no Lyzr key exists in this environment, so the agents are provisioned by `scripts/lyzr-provision.mjs` the
moment a key is set, and until then a labelled local fallback (which only understands the synthetic format) runs in their place.
Every trace hop names which one ran.

## The device everyone owns (pattern 46)
A basic Android phone with Kannada voice, the way families already send voice notes (94.2% of rural households have a phone,
S-PHONE), and for anything needing a login, OTP or an office visit, a JanAI Café operator with the family's consent.

## Item-by-item score (honest, /10, with the fix for anything under 8)
| Playbook item | Score | Why, and the fix |
|---|---|---|
| Empty slot, sponsor is the product | 8 | Land-record agents exist, but none verifies shares in code and produces a lender file. Lyzr is load-bearing in design; **fix:** live Lyzr run the moment a key is set (HANDOFF.md), screenshots of the trace with Lyzr names. |
| Person with something at stake, device they own | 9 | A farming family and its absent co-heirs; phone + Café. Needs one real family's consented story for the finale. |
| Clock as the hero | 8 | "One sitting", measured live; machine time measured over 240 cases. **Fix applied:** no decorative countdown, no invented baseline. |
| Verifier first | 10 | 0 of 140, plus 100/100 misreads caught, plus evidence on every check. |
| Three proofs + local mode | 10 | `npm run bench`, `npm run chaos`, live self-test button and `/api/selftest`, `npm run local`. |
| Order: spine → proof → deploy → spectacle | 9 | Followed; site built last on the frozen API. |
| Jury path | 9 | README first table, "For the jury" on the site and in the app, no login. Live link needs Ishaan's deploy (HANDOFF.md). |

## Where the name and number are repeated
Site hero ("one sitting", 0 of 140), app header clock, README first table, deck slides 1, 6 and 9, form brief, demo script.
