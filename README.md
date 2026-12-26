# Motion Studio

[![Checks](https://github.com/katsudc/motion-studio/actions/workflows/checks.yml/badge.svg)](https://github.com/katsudc/motion-studio/actions/workflows/checks.yml)
[![Release](https://img.shields.io/github/v/release/katsudc/motion-studio)](https://github.com/katsudc/motion-studio/releases/latest)

**One Claude Code skill for directing, editing and reviewing Remotion films.** Give it a brief, not a list of tools. Motion Studio selects the relevant profiles, keeps picture and sound on one timeline, and scopes revisions to the parts that changed.

## Showcase · Apple Music

**One prompt. Under an hour.** An unofficial Apple Music concept film made with Motion Studio and Claude Code, from the first tap to a record made of album covers.

https://github.com/user-attachments/assets/27d15556-224d-46ee-89d8-46d1290d2c3d

[Download the original MP4](https://github.com/katsudc/motion-studio/releases/download/v1.1.0/apple.mp4) · 28 seconds · 1080p · 60 fps · Turkish

Time is the creator's estimate for this project, not a benchmark. The film and soundtrack are separate from the skill and are not licensed for reuse.

## Quick start

1. [Download the release ZIP](https://github.com/katsudc/motion-studio/releases/latest). Extract the inner `motion-studio` directory into your project's `.claude/skills/` folder. The entry point should be `.claude/skills/motion-studio/SKILL.md`.
2. Open your Remotion project in Claude Code. Add your own footage, brand assets and authorized music to the project, outside the skill directory.
3. Copy a prompt below into Claude Code and adapt it to your footage.

## Prompts to try

```text
Create a 15-second app launch film. Turn a blinking cursor into a live collaboration between two writers.
```

```text
Cut my concert clips into a vertical edit. On the beat drop, transition from a close-up to the crowd.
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
