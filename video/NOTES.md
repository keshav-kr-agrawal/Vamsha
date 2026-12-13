# Vamsha film: build notes

Route chosen with Ishaan's team on 13 Dec 2026: **coded 2D first** (Remotion + SVG, rendered on the cloud box, no GPU needed),
16:9 1920x1080 at 30 fps, a fresh palette, voice-over recorded by a person. The 3D Remotion/Three.js studio from the Finn skill
is a possible second pass to render on a local machine (its README says software WebGL is far too slow in the cloud).

Skill source: the "finn skills" Google Doc (single-file skill). Not committed here (third-party, 900 KB); its Google Docs export
rewrote file names inside the code to "§ K39"-style labels, so the 3D studio has to be rebuilt from its section list.
Method used from it: agree on a picture first, build to the picture, prove with one frame, then render.

## Palette drill (ishaan-motion palette.md)
1. Obvious: farm green + earth brown + sky blue. Rejected (default).
2. Polished obvious: sage + wheat gold. Rejected.
3. The site's own: moss `13291D`, paper `F3F7F2`, ochre `B8893A`, stamp red `C23B22`. Kept only inside the real app screenshots.
4. **Picked. From a place and a material:** ragi-leaf green-yellow (dominant, hue 128, sunlit), the violet of an Indian office stamp pad
   (support, hue 308), kumkum vermilion (accent, hue 32, only for refusals and the one hero word). Neutrals tinted green, never grey.
5. From the product itself: moss + ochre. Rejected as the film's world (a copy of the site), used to grade the app screens.
Ramps: `scripts/ramps.py` writes `src/tokens.ts` (OKLCH, hue fixed, chroma eased at both ends). Every colour in the film is a token.

## Status
- Reference frames for scene 1 and scene 7 are in `refs/`. Look-test only (about 6 to 7 out of 10): figures are placeholders, scene 1 sky is empty.
- Nothing is rendered as video yet. The voice-over is recorded by a person, so timing is keyed to the recording (word stamps), not to the script's estimates.

## Commands
`npm install` then `npx remotion still src/index.ts Ref1 out/ref1.png --frame=105` (config sets the machine's Chromium).
