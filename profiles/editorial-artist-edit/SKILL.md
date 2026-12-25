---
name: editorial-artist-edit
description: Create scenepack-based performance edits, velocity montages and music-led artist and celebrity fan edits using editorial collage, masked photography, kinetic typography and layered magazine layouts. Use for fashion edits, magazine-style fan edits and beat-synced portrait montages, not app UI commercials or modeled 3D scenes.
---

# Artist Edit v2.1


## Studio extension
Apply the relevant section of ../routes.md. For shared effects and diagnostics see ../../tools/USAGE.md. Follow the root director for review gates and mixed-brief boundaries; only apply this profile inside its assigned shots.

## Performance route (v2.1)
For a scenepack, concert or mixed edit read references/performance.md FIRST. It supersedes the generic layout suggestions below. Start from live movement; editorial designs are interventions, not the base timeline. For still-only commissions retain the editorial route. For a mixed brief missing moving material ask for it rather than faking performance. Use supplied footage of the artist; no invented performances or synthetic likenesses.
## Define the visual argument
Read references/reference-study.md for the calibrated craft target, not a scene template. Determine subject, supplied media, chosen song/excerpt, aspect ratio and intended delivery before editing. Preserve the user's choices. If essential artist media or music is missing, ask for it; do not substitute generated celebrity likenesses, fabricated quotes or unrelated stock portraits.

Build an original editorial concept around the artist's era, styling, colors and music. Reinterpret image scale, typography and framing for each subject. Do not recolor the same magazine layout for every artist. Fan edit, fashion editorial and performance montage are different briefs.

## Assets before animation
Make an asset ledger: filename, source, usage limitations, resolution, frame rate, crop and intended shot. Use user-provided or appropriately licensed materials; public availability is not clearance. Do not bundle reference videos, commercial tracks, magazine scans or celebrity images into the reusable skill. Keep source originals unchanged.

Use real photos/video rather than one still with fake movement. Aim for multiple strong compositions and shot scales, not a quota of images. For extracted portrait mattes inspect hair, glasses, hands and clothing boundaries at delivery resolution. If segmentation is unavailable, use an intentional framed crop instead of a bad cutout. Test small text and Turkish glyph coverage.

## Music-first timing
Analyze and audition the selected excerpt when playback is available. Record musical accents, phrase changes and brief rests in one cue sheet. Distinguish measured onsets from manually chosen contacts and uncertain beat estimates. Do not lock the film to an invented BPM.

Choose duration from the musical arc unless the brief fixes it. Keep the song coherent; no arbitrary beat replacement or stretched vocals. Design intro, escalation, hero moment and exit around actual phrases. Not every beat needs a cut. Fast cuts need readable holds between them.

## Design before effects
Create and inspect three representative style frames: opening identity, dense collage and hero climax. Use an editorial grid, deliberate negative space, crisp hierarchy and a small type system. Decorative fine print is subordinate, not filler.

Use 2D artwork with controlled 2.5D depth: a background paper plane, image planes, a masked portrait and typography/marks. Design enough unique layouts to make the edit progress: a title reveal, close crop, cover spread and contact-sheet expansion are possibilities, not required scenes.

Subject recognition and coherent direction matter more than transition count. Avoid rows of identical floating cards, template slideshows, head-to-toe physical 3D models or a generic tech UI.

## Transition grammar
Tie every transition to an anchor: eye line, silhouette, text stem, crop edge, circle or page seam. Carry that anchor's scale or velocity across the cut. Invent connections from available imagery rather than applying a preset randomly.

Use a mix of:
- Masked portrait crossing behind a headline and in front of another layer.
- Page-edge wipe or torn-paper reveal, with edge texture and believable occlusion.
- Match-on-shape rotation or push through a frame into the next crop.
- Brief repeated text/portrait echoes that collapse to a crisp contact.
- A fast directional whip followed by a stable, readable composition.

Treat these as vocabulary, not a checklist. Reserve the strongest distortion for a phrase change. Keep chromatic splitting, scanlines, flash frames, bloom, shake and grain restrained; they cannot rescue weak layout or poor mattes. Do not rely on intense repetitive full-screen flashes.

## Implementation
Inspect the existing project and installed skills. Reuse appropriate working modules instead of replacing them silently. Default to Remotion/React/TypeScript for deterministic frame-based composition when no editor is specified. Composite images/video via masks, SVG/canvas and transforms; Three.js is optional and only justified by a specific effect.

Use a single shared cue sheet for cuts, camera moves, typography and sound. All randomness must be seeded. Prefer clean full-resolution assets, measured type, precomputed mattes and cached intermediates. Preserve source aspect ratios. Do not interpolate low-frame-rate footage to a higher frame rate without considering artifacts.

Document what is implemented, what is rendered and what is merely planned. If a required effect is unsupported, report the limitation rather than replacing it with an unrelated 3D scene.

## Sound
Let the chosen song lead. Use sparse paper friction, tactile ticks, short impacts, reverse pickups and a pitched hero tail where justified. Start with whooshes muted. Do not attach a sweep to every zoom. If Motion SFX is available, read its SKILL.md and select actual files by action; do not use the whole library.

Protect vocals and avoid stacking bass on strong kicks. Keep music and SFX stems separate. Do not pitch-shift every effect to a guessed key. Verify the decoded mix for clipping and preserve headroom. Never claim to have heard audio when only waveform analysis was available.

## Quality gate and delivery
Inspect every layout plus dense samples across rapid transitions: face visibility, matte edges, seams, font fallback, layer order, overshoot, blur duration and flash exposure. Render a short motion proof before the whole edit.

Before final, deliver a sound-on preview and wait for approval unless the user explicitly requests uninterrupted final delivery. Include preview dimensions/frame rate, source limitations, exact paths, editable project and cue sheet. A rendering success is not evidence of professional visual quality. Do not publish or upload the film without a separate request.
