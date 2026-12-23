---
name: motion-killer
description: Turn one prompt into a finished motion design video (MP4 with synchronized original sound, up to 1080p at 60 fps), with no After Effects, GPU or paid API. Use when someone asks for a motion video, a promo, an explainer, kinetic type, an animated list of repos or products, a UI animation or any short video made from a description. Works in Claude Code (Opus 5.6) and in ChatGPT Codex (Astra 6.3).
license: MIT
metadata:
  version: "1.0.0"
---

# motion-killer

The person writes one prompt. You deliver a finished, verified MP4. In between you do every step yourself: brief, design, animation, sound, render and checks. Never ask them to run a command, and talk to them in their own language.

## 0. Workspace (first use only)

The workspace is a copy of `kit/` from this skill's folder. If `scripts/produce.sh` is not in the current folder:

1. Copy everything in `<this skill>/kit/` (hidden files included) into the current folder, never over existing files.
2. Run `bash scripts/setup.sh`. It installs FFmpeg, numpy, the npm packages from `package-lock.json` and Playwright Chromium from official sources, synthesizes the sound library, then runs the doctor. It is idempotent.
3. Only call a tool working if `bash scripts/doctor.sh` marks it `[ok]`.

## 1. Read the prompt, then decide without asking

Pull out: subject, audience, format, length, mood, on-screen text, facts and numbers, colours that carry meaning (a brand or a mascot keeps its colour). Fill every gap with a sensible default and say which defaults you picked in one line. Ask only when the answer changes the whole video (for example, which product it is about).

Defaults: 1080x1350 at 60 fps (1080x1920 for Reels, TikTok and Shorts; 1920x1080 for YouTube), 12 to 20 s, English text.

## 2. Brief

`scripts/new_video.sh <slug> --template <t> --size WxH --fps N --duration S` creates `projects/<date>_<slug>/` with `brief.md`, `project.json`, `audio/audio.json` and `src/`. A folder is never reused. Pick the template:

| Template | Use it for |
|---|---|
| `repo-cards` | Lists: repos, tools, products, tips. A card deck with art per item, a tab bar, a counter and a final grid. |
| `code-to-render` | "Watch it get built": code types over a ghost of the result, a scan line reveals the render, a lens shows the code under it. Ten Canvas scenes included. |
| `blank` | Anything else: a GSAP timeline with a Three.js scene, counters and an SVG chart to start from. |

Write the brief: the prompt verbatim, the look (palette, type, mood), the shot list with start and end times, every fact on screen with its source, and the music bed with its tempo. Read `references/design.md` and `references/motion.md` before designing.

## 3. Build

- Everything lives in `src/` and is driven by **one paused GSAP timeline**. The page must expose `window.__videolab = { width, height, fps, duration, cues, ready, seek(t) }` and `seek(t)` must draw the exact frame for time `t`. Never use `Date.now()`, `requestAnimationFrame` loops or CSS animations: they break frame capture.
- Time cuts to the music: `BEAT = 60 / bpm` of the bed in `audio/audio.json`, and put entrances on beats.
- Replace every placeholder in the template: texts, handles, items, colours and art. Facts and numbers come from the prompt or from a source you checked; never invent them.
- Original art only: draw it in SVG, Canvas or Three.js. Never use other companies' logos, other creators' footage or characters, or copyrighted music.

## 4. Sound

Put cues on the same timeline: `cue(t, 'sfx_name', { gain_db, pan, rate, align, duck })`. `align: 'peak'` lands an impact on `t`, `align: 'end'` makes a whoosh finish on `t`, and `duck: true` dips the music. Vary repeated hits with `rate` and `pan`. The 56 effects and 4 music beds are listed in `assets/audio/catalog.json` and are synthesized locally, so they are free to publish. See `references/sound.md`. If the person sends licensed music, put it in `assets/audio/stems/`, measure its tempo and offset, and credit it on screen and in the brief.

## 5. Look before you render

`node scripts/stills.mjs projects/<p>/src <outDir> 1.5 6 12 --scale 0.5` writes stills. Open them and fix what looks wrong before any video render: overlaps, cropped text, empty frames, weak contrast, art that reads as clip art.

## 6. Preview, then final

1. `bash scripts/produce.sh projects/<p> --preview`: browser QA, cue export, mix to -14 LUFS, a half-resolution 30 fps render with sound, media QA and a contact sheet (`renders/preview_vNN_sheet.png`).
2. Look at the contact sheet yourself. If your model can watch video, watch the preview too. Then send the MP4 and the sheet.
3. Every round of changes is a new preview version. Nothing is overwritten.
4. After the person approves: `bash scripts/produce.sh projects/<p>` renders the final (H.264 CRF 14, AAC 48 kHz). Run it in the background if your agent stops long commands: about 1 min per 10 s of 1080x1350 at 60 fps on 4 CPU cores.
5. Deliver the final MP4 and note the version in `brief.md`.

## 7. Done means verified

Report success only when `produce.sh` ends with `RESULT: PASS` in this session. Report every `WARN` honestly. See `references/qa.md`.

## Never

- Claim a render worked without the QA output.
- Silently lower final quality (resolution, fps, CRF).
- Upload the person's files to any external service, or use paid APIs, paid assets or copyrighted music without a yes.
- Commit video or audio renders: `.gitignore` in the kit keeps them out.
