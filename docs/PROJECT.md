# Vamsha — Project Overview

**The land is the family's, but the record still names a man who died, and until it changes they can't borrow on it, sell it or claim a scheme.**

Vamsha is a zero-dependency Node 22 + browser voice-first Kannada case worker that reads land records with line citations, interviews the family in Kannada, runs a deterministic verifier in code, and refuses to send any file to a lender until every check passes and every living co-heir consents. Ownership decisions stay with the revenue authorities and the courts.

## Answering the three hard questions

1. **The seller keeps the papers after he sells (double sale / paper root of title)**
   No app can prevent a second paper sale deed from existing. What decides priority is the public record (Transfer of Property Act s.54, s.52, s.53A; Registration Act s.47, s.23).
   - `core/ledger.mjs`: tamper-evident SHA-256 hash-chained claim ledger per parcel (`parcelKey`, `appendEntry`, `verifyLedger`, `reconcile`, `conflicts`). App-side claims are never promoted to `VERIFIED IN PUBLIC RECORD` without an exact match on document number, registration date, and transferor.
   - `core/chain.mjs`: 30-year chain-of-title verification in acres-guntas (1 acre = 40 guntas), reporting the exact window searched.
   - `core/publicrecords.mjs`: one adapter interface with `manual` (operator-entered EC, CERSAI, e-Courts, notice period) and `stub` (labelled demo fixture).
   - `core/tenure.mjs`: detects PTCL, Inam, Gomala, B-Kharab, Pending Phodi, and non-alienation flags.
   - `core/attest.mjs`: SHA-256 per-page and document hashing, plus RFC 3161 timestamp requests when `TSA_URL` is configured (otherwise labelled `hash: yes, licensed timestamp: no`).

2. **Old Kannada that no model and few people can read**
   - `core/script.mjs`: normalises obsolete letters (`ಱ` → `ರ`, `ೞ` → `ಳ`) and Kannada digits while keeping the original span, and parses pre-decimal currency (`ರೂ`, `ಆಣೆ`, `ಕಾಸು`) without silent conversion.
   - `core/glossary.mjs`: auditable revenue lexicon as data (`ಹಿಸ್ಸಾ`, `ಪೋಟ್ ಖರಾಬ್`, `ಖಾತೆ`, `ಪಹಣಿ`, `ಇನಾಮ್`, `ಸನ್ನಡ್`, `ಪಾಲುಪಟ್ಟಿ`, `ಫೋಡಿ`, etc.). Terms with multiple plausible meanings carry `needs_human: true`.
   - `core/reader.mjs`: every field carries `{ value, doc, line, span, raw, normalised, confidence, state, alternatives }` with states `CONFIRMED | ATTESTED | AMBIGUOUS | UNREADABLE`. Ambiguous readings never become numbers and block the file via `LANGUAGE_UNATTESTED` until a bilingual attestation sheet is signed by a licensed deed writer, certified translator, or village accountant.

3. **Torn, faded, and incomplete pages**
   - `core/capture.mjs`: 3-exposure frame selection and heuristic quality scores (Laplacian sharpness, contrast, glare, ink coverage), strictly separating `READABLE`, `UNREADABLE`, and `ABSENT`. Torn or faded pages stop a conclusion and are never treated as evidence of fraud or forgery.
   - `core/deed.mjs` & `core/pipeline.mjs`: checks registered deed anatomy (parties/recitals, property schedule, executant signature, two witnesses, identifying witness, sub-registrar endorsement and seal) and page sequence. Missing/torn parts produce the `incomplete` verdict, a gap report, and a bilingual **Registration Act s.57 certified-copy application** — never a lender file.

## Measured proof (reproducible)

- **Benchmark (`npm run bench` → `docs/benchmark.md`):**
  - **0 of 140** flawed or disputed files sent to a lender.
  - **100 of 100** clean files reached the lender (false refusals: 0).
  - **240 of 240** exact verdict and fault-set matches across all 16 verifier fault codes.
  - **100 of 100** injected model misreads caught by the citation check.
  - **0 of 9** app-side claims promoted to `public-record` without a matching public record.
  - Machine clock: **median 0.7 ms, p95 1.6 ms** over 240 cases (ready median 0.9 ms).
- **Chaos (`npm run chaos`):** 6 × `kill -9` mid-case over 40 cases: 0 lost, 0 doubled; agents down → labelled local fallback.
- **Unit tests (`npm test`):** 29 of 29 passing across `ledger`, `chain`, `glossary`, `deed`, `attest`, and `verifier`.
- **Self-test (`npm run selftest` / `GET /api/selftest`):** clean case reaches `ready`; double-sale case is refused with `CLAIM_CONFLICT` showing both document hashes and the EC line.
