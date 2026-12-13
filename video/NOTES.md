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

## Route change, 13 Dec 2026 (later the same day)
Ishaan's team chose the **Ricks Clips 3D studio, converted to 16:9**, over the coded 2D look. The 2D frames in `refs/` stay as a fallback
and as the source of the palette ramps. The studio is third-party (Finn's skill doc), so it is rebuilt in `studio/`, which is gitignored.
- Rebuilt from the doc's K sections with `scratchpad/extract.py` (restores file names the export rewrote to `§ Kxx`). The Drive "read" tool truncates the doc at K28; use the download tool.
- Checks (`npm run gates`) pass with 0 hard failures. Software WebGL works here: one 3D still about 21 s including the bundle; 30 frames at 960x540 about 25 s.
- Conversion done: `ASPECT = 16/9`; framing rectangles scaled by frame height; captions keyed to height; compositions 1920x1080 and 960x540.
- Render estimate for 2:58 (5,340 frames): 960x540 about 70 min; 1920x1080 about 4 to 5 h. Run in the background.
- To do: new sets in the kit's style (ragi field, bank counter, moneylender door, kitchen, Bengaluru flat, phone screens with the real app captures),
  cast from the 20-character library (Mahesh, Gowramma, Lakshmi, officer, narrator-less), shot list per `submission/video-script.md`, retune the framing warnings for landscape,
  timeline from the recorded voice with `timeline.py`, then the Lite/Full light comparison and the whole-film contact-sheet review.

## 3D route status (Ricks Clips studio, local only in `studio/`, gitignored)
- Engine converted to 16:9. Karnataka costumes done (saree + pallu + bindi + jasmine, panche + check towel, head-cloth, Gandhi cap, ID lanyards).
- Karnataka village street built and rendering (tiled roofs, verandahs, Kannada shop signs, palms, ragi field, painted sky). Fix learned: a gate that returns null until fonts load makes the still capture an empty set; render children always and remount on font load.
- Still to build: bank interior, moneylender doorway, kitchen, JanAI Cafe, phone/screen inserts; tilak and dupatta fixes; real shot list from submission/video-script.md.
