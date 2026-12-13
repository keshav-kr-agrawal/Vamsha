# Web reference: Farm Minerals → Vamsha, section by section

Method: ishaan-ui's reference-rebuild path (`references/recreate.md`, with `scroll.md`, `motion.md`, `loaders.md`), as
Ishaan clarified on 12 Dec. We take the reference's **structure, measurements, timings and devices**, and none of its
text, photos, video, frames, renders, illustrations, logo, fonts, colours or code.

## The reference
- **Farm Minerals, CropTab promo page**: https://www.farmminerals.com/promo, by ADELT Agency.
- **Award:** Awwwards **Site of the Day, 19 Feb 2026** (7.42; Developer 7.09). Award page: https://www.awwwards.com/sites/farm-minerals
- **Why:** the closest subject to ours (soil and farmland), a light editorial page on a visible hairline grid, and a motion
  layer we could measure fully: GSAP 3.15 + ScrollTrigger (51 triggers) + SplitText + Lenis (lerp 0.1), sticky scenes, a
  nested-frame loader, a staircase tile wipe, a mask zoom. Measured with Playwright at 1440×900 and 390×844 on 11 Dec 2026.
- **Rejected:** Alpine Bio (SOTD 22 Mar 2025; subject is plant protein, short page, no measurable scroll engine) and Carbon8
  (only an Honorable Mention, 2019; no scroll engine).

## Global system, measured → ours
| Device | Reference (measured) | Vamsha |
|---|---|---|
| Fluid unit | body 0.96vw (1em = 13.8px at 1440), 4vw under 480px; everything in em; no max-width | same unit system |
| Grid | 5 hairline columns of 20vw, no gutter; rows of 1/3 viewport (5×3 cells); 26px side margin (16px phone); phone shows 2 rules | same 5×3 grid. Ours *is* the record: the rules are an RTC's column rules, and each cell is a gunta-square of the plot |
| Type | one licensed grotesk, 400/500 only; H1 10em, display 7.56em, H2 ~3.5em at line-height 0.93, lead 1.5em, caps labels 1em | **Anek Kannada** (OFL, Ek Type; one family for Kannada and Latin, variable width and weight), 400/500 only, the same scale shape |
| Radii | pills fully round; cards ~4px; glass chip 2em | same; our pill detail is a small survey-stone square, not their "• LABEL •" dots |
| Text reveal | SplitText lines/words y 100%→0, 0.5s power3.out, stagger 0.01–0.02, plays once at "top 90%" | same timings, our words |
| Group fade | autoAlpha 0.45s power2.out | same |
| Rule draw | width 0→100%, 2s power4.out | same, on the RTC rule under the hero |
| Scrub | 0.8 for scenes, 1 for the frame sequence; held scenes are CSS sticky, no ScrollTrigger pin | same |
| Smooth scroll | Lenis lerp 0.1, native touch | same |
| Nav | fixed, transparent, 57px (47 phone); colour flips by section; never hides | same; colour flips paper ↔ moss |
| Menu | drawer x −100%→0 in 0.7s power3.out, links y 130%→0 staggered 0.03 | same |

## Loader (reference → ours)
| Reference | Vamsha |
|---|---|
| Flat paper screen until load | Same; paper ground |
| 4 nested coloured frames shrink concentrically to a 69px square in ~1.4s (strong out), each layer lagging | 4 nested frames in moss, ochre, violet stamp-ink and paper shrink to a 69px square: **a survey stone** (the boundary stone every plot has) |
| A small logo fades in and out (+0.4 → +1.9s) | The Kannada letter ವ (va, for vamsha) fades in on the stone and out |
| The square zooms back out to reveal the hero (+2.0 → +2.7s) | Same: through the stone into the record |
| The hero UI cascades: nav, H1 words, rule draw, captions, strap | Same order |
| Runs every visit | **Ours runs once per session** (ishaan-ui rule; reload skips it) |

## Sections (reference → Vamsha's story)
| # | Reference section and its devices | Vamsha section (story beat) | What we change |
|---|---|---|---|
| S0 | Hero, sticky in a shared 500vh track: H1 10em top-left, hairline under it, caps captions left/right, pill CTA, a slowly turning product object, two-line statement bottom-left | **Hook:** "His land, still in his name." Captions carry the clock ("one sitting") and the trust claim ("0 of 140 flawed files reached a lender"). The object is a live RTC card (synthetic) that breathes, with line 9 (the owner) lit | Our own words and object; the "product object" is the real record UI |
| S1 | Staircase tile wipe: 15 cells grow 0→100% height, scrubbed 0.8, left-to-right row by row | Same wipe. The cells are guntas filling the plot | — |
| S2 | 400vh sticky, scrubbed: split sentence rises while a photo opens as a column-wide window; lines exit; the grid re-flows; a plant drawing draws then fills; stat headline top-left, citation bottom-right | **Tension:** the sentence "The record names a man who died / and the family can't use the land." The window opens on the real RTC line 9. The grid re-flows and the **family tree draws in as line art, then fills** (our visual hero). Stat: **48 lakh**, with the source sentence bottom-right | Tree instead of plant; RTC instead of photo |
| S3 | 384vh sticky dark scene, a 143-frame canvas sequence scrubbed; H2s top-left and bottom-right; 3 cards grow in height; side captions alternate | **Turn:** a scrubbed canvas sequence drawn in code: the record's lines → the owner's name lifts off line 9 → becomes the root → branches grow to the heirs → the plot divides by their shares. Cards: *Reads with citations · Checks in code · Prepares the file* | Code-drawn sequence, no frames from anyone |
| S4 | 50/50: media starts full-width and narrows to 50vw (2s power3.inOut); a stat list of big numbers with caps labels and hairlines | **Proof by numbers:** the verifier panel (real UI) narrows to 50vw; the list: 0 of 140 · 100 of 100 · 100 of 100 misreads · 6 kills, 0 lost · 2.5 ms p95 | Real measured numbers from `bench/` |
| S5 | Mirror of S4, photo narrows to 50vw (1.6s) | **The refusal:** the 5/4 shares case, the evidence line, the stamp in red | — |
| S6 | Sticky 384vh: display line slides in horizontally; background flips paper → dark; a logo-shaped mask grows to fill the screen; word-by-word highlight statement with glass stat chips | **Depth:** "ಪಹಣಿ → ವಂಶವೃಕ್ಷ → ಸಾಲ" (record → family tree → loan) slides in; flip to moss; **our survey-stone mask** grows, showing the plot map; the Lyzr statement highlights word by word with chips naming the agents | Our mark, our plot map |
| S7 | 2×2: heading, photo with info tabs, a map, an accordion (bottom sheet on phone), CTA tile | **Reach and honesty:** who it serves (family, co-heirs, lender, Café operator); the phone in Kannada; an accordion "What is real, what is mocked"; a CTA tile "For the jury" | — |
| S8 | Full-bleed canvas sequence with a pulsing glass chip that plays it | **Proof by doing:** the pulsing chip **runs the real self-test** in the page and prints every hop with its component | Live, not a video |
| S9 | Carousel of tinted cards that slide in (1s back.in) | **Range:** the six cases (clean, 5/4 shares, a daughter left out, a different name, two survey numbers, a co-heir says no), each opening in the app | — |
| S10 | Sticky CTA over a photo whose heading changes colour; tile wipe into the footer; footer on the grid, giant mark | **Invitation:** "Open a case." then the same wipe into the footer, sources and the honest labels; giant ವ mark | — |

Phone: 4vw unit, 16px margins, 2 rule columns, split sections stack, width tweens dropped, cards stack, accordions are bottom sheets — as measured.

## Concept (ishaan-ui: five ideas, build the fifth)
1. Farm photos, green and brown (the obvious one).
2. A government-form look with tables and seals (the second obvious).
3. An illustrated family tree (the third obvious).
4. A survey ledger: graph paper, acres and guntas.
5. **The record becomes the tree.** The page is an RTC: its column rules are the grid, each cell is a gunta, the survey stone
   is the loader, and the dead owner's name on line 9 lifts off and roots the family. Every surface comes from that:
   loader (survey stone), transitions (guntas filling), icons (drawn from the stone, the line, the branch), empty states
   (an unruled line), footer (the stone mark). **Built.**

## Palette (five-palette drill; no AI defaults)
1. Farm green + soil brown + cream (obvious; banned family).
2. Olive + beige (the reference's; not ours to take).
3. Navy + gold "government" (banned family).
4. **Revenue register (Round 1):** moss ink `#13291D`, survey paper `#F3F7F2`, ragi ochre `#B8893A`, stamp red `#C23B22` for blockers only.
5. **Register + stamp-pad violet:** 4 plus the violet of a revenue office's stamp pad (`#4E3A86`) as the accent for a *passed* check,
   so red (refused) and violet (verified) are the two stamps a clerk actually uses.

**Picked: 5.** Moss and paper are the two majors (paper tinted green, never cream), ochre fills shares and plots, violet marks
what code verified, red marks only blockers. Ramps are built in OKLCH in `web/css/tokens.css`.
