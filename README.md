# Motion Studio

[![Checks](https://github.com/katsudc/motion-studio/actions/workflows/checks.yml/badge.svg)](https://github.com/katsudc/motion-studio/actions/workflows/checks.yml)
[![Release](https://img.shields.io/github/v/release/katsudc/motion-studio)](https://github.com/katsudc/motion-studio/releases/latest)

**One Claude Code skill for directing, editing and reviewing Remotion films.** Give it a brief, not a list of tools. Motion Studio selects the relevant profiles, keeps picture and sound on one timeline, and scopes revisions to the parts that changed.

## Showcase · Apple Music

**One prompt. Under an hour.** An unofficial Apple Music concept film made with Motion Studio and Claude Code, from the first tap to a record made of album covers.

[![Apple Music concept film — album covers arranged in concentric rings](showcase/apple-music.jpg)](https://github.com/katsudc/motion-studio/releases/download/v1.1.0/apple.mp4)

[Download the original MP4](https://github.com/katsudc/motion-studio/releases/download/v1.1.0/apple.mp4) · 28 seconds · 1080p · 60 fps · Turkish

Time is the creator's estimate for this project, not a benchmark. The film and soundtrack are separate from the skill and are not licensed for reuse.

## Quick start

1. [Download the release ZIP](https://github.com/katsudc/motion-studio/releases/latest). Extract the inner `motion-studio` directory into your project's `.claude/skills/` folder. The entry point should be `.claude/skills/motion-studio/SKILL.md`.
2. Open your Remotion project in Claude Code. Add your own footage, brand assets and authorized music to the project, outside the skill directory.
3. Copy a prompt below into Claude Code and adapt it to your footage.

## Prompts to try

### App launch

```text
Create a 15-second launch film for a shared notes app. Start with one blinking cursor. Turn it into a second writer's cursor and show two people finishing the same sentence. Keep the final sentence readable.
```

### Product commercial

```text
Make a 20-second running shoe ad using my product photos and track footage. Turn a lane line into the outline of the sole on the beat drop. Show me a short preview with sound before rendering the full film.
```

### Concert edit

```text
Cut my concert clips into a 15-second vertical edit. Start on a close-up, freeze the performer for one beat like a printed poster, then let the crowd burst through the poster as the music changes.
```

### Kinetic typography

```text
Animate the phrase “Make room for sound” in eight seconds. Start with the letters packed tightly together. Let the bass push them apart, then hold the full phrase in silence.
```

### Sound revision

```text
Keep every frame and the music unchanged. Remove the repeated whooshes, keep the final impact, and send me a short before-and-after comparison at matched volume.
```

### Edit review

```text
Watch my preview and identify the weakest transition. Give me the timestamp, explain where the eye loses focus, and suggest one fix. Don't change any files yet.
```

## Inside

- [Director](SKILL.md) and [profile routing](profiles/routes.md) with Turkish and English prompt hints.
- [Remotion starter](profiles/cinematic-ui-motion/engine/README.md), reusable animation modules and a project-specific design token generator.
- [Artist editing](profiles/editorial-artist-edit/SKILL.md) for performance selects, masks and time remapping.
- [Motion SFX](https://github.com/katsudc/motion-sfx): 414 WAV effects with source credits, cue planning and sync points.
- [Tool guide](tools/USAGE.md): motion blur, directional smear, frame comparison, contact sheets and audio attack estimates.
- [Art review](profiles/review.md) for visual hierarchy, brand identity and transition checks.

## Requirements and contributions

The optional helpers use Python 3.10+, the starter uses Node.js 22.13+, and video inspection uses FFmpeg. See the [tool guide](tools/USAGE.md) for technical instructions. Automated checks cover profile routing, frame ranges, motion helpers and sound library integrity.

Issues and pull requests are welcome. Include the brief, expected route, actual result and minimal reproduction. Do not submit private project files, credentials or third-party media.

## Credits and rights

See [third-party notices](NOTICE.md) for licenses and sources. No commercial songs, private campaign footage or branded notification recordings are included. Supply assets appropriate for your intended use. This is an independent project, not affiliated with Anthropic, Remotion or any featured brand.
