# Direction: the Ricks Clips pass (v2)

Sources: finn-ricks skill (camera grammar measured, story formula, house rules) and ishaan-motion (motion-feel, camera, bans).

Pacing
- 58 shots over 170 s, average 2.9 s (1.2 s to 6.8 s). Cuts land on story beats of the voice, never on every word.
- One idea per shot; at most one focal graphic plus small labels. The hook (0-11.5 s) has six readable events:
  the 48 lakh count over the houses, the dead owner's name on the record, the bank, Mahesh's face, the mark.

Camera
- Every shot has ONE eased move (push-in by default, 3-8 %; slow pan, crane or orbit where the story travels).
  Curve: E.cam = 0.72 smoothstep + 0.28 linear, so a shot cuts in already moving and never stops dead.
- Travelling takes instead of cuts where the voice lists things (the six agents, the file contents, the roadmap):
  the camera lands on each card on its word (0.8 s eased move), then creeps.
- Slow handheld breath on the camera body (3 px, 0.3 Hz). No shake except one small damped settle when REFUSED lands.
- Transitions: hard cut by default; 0.22 s cross-dissolve at a change of place or time (9); whip only to carry a scene
  change (3: field to bank, into the numbers, back to the bank). No flashes, strobes, speed lines, sunbursts or confetti.

Graphics
- Arrivals: fade + 26 px rise + 0.96 to 1 scale over 0.5 s (ease-out, overshoot under 3 %), then HOLD.
- Stamps come down from 1.3x over 0.24 s and settle with one small give; the card under a big stamp is veiled so
  both stay readable. The 48 lakh counter and the 5/4 REFUSED are the two big graphic moments.

Captions
- Phrase lines (caption groups joined up to punctuation, max 7 words / 40 chars) on a paper pill in the lower third
  (centre y 976 of 1080, Archivo Black 42 px). Spoken words go from 40 % to full ink; one key word per line gets a
  marigold underline. Focal graphics live above y 900. Off only where the frame already says the line.

Characters
- Elbows and tapered limbs; slow, readable acting (walk 1 step/s, gestures ~0.4 Hz): turn and wave, slide the paper,
  head shake, face falls, sit and talk, call, voice note, stamp, nod, cheer. Coverage: OTS, medium, close, POV.

Sound cues: sparse, one meaningful sound per beat at most (paper slide, soft stamp, counter ticks, a chime for the mark).
Light theme only; the end card is light ragi green (#CFE4BF). Honesty tags unchanged (SIMULATED, PLANNED, ASSUMPTION).

## Polish pass (v3): cinema, maps, robustness
- Film look (js/look.js): per-shot grade (warm field, soft village, cool bank), faint light shafts + dust in exteriors,
  paper vignette, light grain. 2D shots sit on blurred depth plates. Reduced motion: no shake/handheld, whips become
  dissolves, static grain.
- Maps (js/map.js): one hand-drawn STYLISED Karnataka outline (tagged "STYLISED MAP · NOT TO SCALE", never precise),
  paper texture, pin drops, routes that draw on. Used for the hook state (houses sampled inside it), Hosahalli to
  Bengaluru, Hosahalli to the taluk office, the six-agent hand-off loop and the roadmap road.
- Camera: push-ins on face falls, 5/4, REFUSED and approval; a reaction cutaway after VERIFIED; stamp to logo match on
  the end card. Elements already moving on the first frame of a cut (no empty frames).
- Player: loading state on the play button, audio served as a blob so seeking works without Range support, captions
  scaled on small screens and moved under the frame in portrait.

## v3 narration pass (Dec 2026)
- Voice: our own synthetic narrator (Kokoro v0.19, bm_george, base speed 1.03, per-phrase 0.92-1.0), generated phrase by
  phrase at the script's breath points, with a 0.7 s hold after "lakh", 0.9 s after "refused" and ~0.72 s between scenes.
  Respellings (Vumshaa, laak, Mah-haysh, Raamaiah, Gowrumma, Lyzer) are only in the TTS input; the timeline and captions
  carry the correct spellings. Total 2:57.8. Word times are phoneme-weighted inside each phrase (espeak IPA).
- Every shot and sound cue is keyed to a word of the narration (T("word", after)); a new take only needs a new timeline.json.
- Structure (pitch-script-v3.md): the logo lands on "Vamsha" in the reveal; a split card (AI listens/reads/explains,
  plain code decides); the spine "first / second / third" with a 1-2-3 strip (READER, INTERVIEWER, THE GATE) lit on the
  words; the 5/4 refusal after the gate, then the 1/5 answer; a three-layer card on "Underneath" (agents, gate, queue and
  what each one stops); the CTA (npm run local · Check every stage · live link in the README) only on the end card.
- Proof the voice no longer says is on screen: 100 of 100 planted misreads caught; median 0.7 ms / p95 2.5 ms per case.
- Fixed: the case grid opens with tiles already arriving (no "0 cases" frame); the 5/4 cards stay at full ink; the
  Karnataka route map opens at 1.3x, not 2.1x. Caption lines are split at natural phrase breaks.
- Render: renderwork/render.cjs in the scratchpad drives ?t= static mode (no controls) at 1280x720, frame n at t = n/30.
