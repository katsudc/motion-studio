# Motion Studio

[![Checks](https://github.com/katsudc/motion-studio/actions/workflows/checks.yml/badge.svg)](https://github.com/katsudc/motion-studio/actions/workflows/checks.yml)
[![Release](https://img.shields.io/github/v/release/katsudc/motion-studio)](https://github.com/katsudc/motion-studio/releases/latest)

**One Claude Code skill for directing, editing and reviewing Remotion films.** Give it a brief, not a list of tools. Motion Studio selects the relevant profiles, keeps picture and sound on one timeline, and scopes revisions to the parts that changed.

## Quick start

1. [Download the release ZIP](https://github.com/katsudc/motion-studio/releases/latest). Extract the inner `motion-studio` directory into your project's `.claude/skills/` folder. The entry point should be `.claude/skills/motion-studio/SKILL.md`.
2. Open your Remotion project in Claude Code. Add your own footage, brand assets and authorized music to the project, outside the skill directory.
3. Start with a short brief:

```text
/motion-studio Create a 20-second running shoe spot. Let a lane line
become the headline. Show me a sound-on proof before the full render.
```

Alternatively, from your project root:

```sh
git clone https://github.com/katsudc/motion-studio.git .claude/skills/motion-studio
```

Use a fresh destination. Keep your existing project and approved exports separate from the skill.

## Pick the result, not the tool

| Brief | Direction |
| --- | --- |
| Show a teammate accepting a live invitation | UI interaction and proof of the resulting state |
| Cut concert footage into a vertical edit | Artist + social framing |
| Introduce a running shoe | Sport + product continuity |
| Build a title around a single phrase | Kinetic typography |
| Lower the whooshes without changing picture | Sound only |
| Review the pacing and explain the weakest cut | Critique only |

Profiles can change between shots without changing the visual identity. Explicit instructions take priority over keyword hints. The agent does the creative work; this is not a standalone video generator.

## Inside

- [Director](SKILL.md) and [profile routing](profiles/routes.md) with Turkish and English prompt hints.
- [Remotion starter](profiles/cinematic-ui-motion/engine/README.md), reusable animation modules and a project-specific design token generator.
- [Artist editing](profiles/editorial-artist-edit/SKILL.md) for performance selects, masks and time remapping.
- [Motion SFX](https://github.com/katsudc/motion-sfx): 414 WAV effects with source credits, cue planning and sync points.
- [Tool guide](tools/USAGE.md): motion blur, directional smear, frame comparison, contact sheets and audio attack estimates.
- [Art review](profiles/review.md) for visual hierarchy, brand identity and transition checks.

## Try the tools

Run these from the skill directory with Python 3.10+. The planner reports inclusive frame ranges; it does not start a render.

```sh
python tools/studio.py route "Nike Run Club onboarding"
python tools/plan.py "running shoe ad" 1200 180:225 222:250 --handles 6
python profiles/motion-sfx/scripts/sfx.py search click --picks --max-ms 500
```

The two changes merge into frames **174–256** (83 frames). Global changes may require a full render. Use Node.js 22.13+ for the starter and FFmpeg for video inspection. The starter has its own dependencies; see its README before installing. Claude Code, rendering services and project assets are not included.

## Integrity and contributions

Run `python tools/studio.py verify` against a clean installation. CI also exercises routing, range planning, motion helpers and SFX integrity. These checks do not certify artistic quality. For intentional package changes, regenerate manifests with `python tools/manifest.py` after reviewing staged files.

Issues and pull requests are welcome. Include the brief, expected route, actual result and minimal reproduction. Do not submit private project files, credentials or third-party media.

## Credits and rights

See [third-party notices](NOTICE.md) for licenses and sources. No commercial songs, private campaign footage or branded notification recordings are included. Supply assets appropriate for your intended use. This is an independent project, not affiliated with Anthropic, Remotion or the brands mentioned.
