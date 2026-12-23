# Design rules

## Pick a look on purpose
Choose one palette, one display face and one text face per video, and say why in the brief. Bundled fonts (no system fonts, ever): Space Grotesk (headlines, body), JetBrains Mono (code, numbers, units), Gochi Hand and Permanent Marker (hand-drawn marks), Bangers (comic). Import them with `@fontsource/<name>` in `src/`.

Starting points:

| Look | Ground | Ink | Accent | Feels |
|---|---|---|---|---|
| Pink grid (default `brand.css`) | `#000000` with a pink engineering grid | `#F2F2EE` | `#FF3EA5` | tech, precise |
| Warm paper (`repo-cards`) | `#F4EFE6` with an orange grid | `#1F1E1B` | `#D97757` | calm, editorial |
| Comic red | `#0A0A0A` with red halftone | `#F4F1EA` | `#E10600` | loud, punchy |

## Rules that make it look designed
- Grids and lines sit on whole pixels; hairlines are 1 px.
- One idea per moment. A viewer reads about 3 words per second: hold text at least `words / 3 + 0.5` seconds.
- Headlines in sentence case; never write text as short fragments split by full stops ("Fast. Simple. Free."); join with a comma or "and", or use two lines.
- Keep meaningful colours: a coral mascot stays coral on any background.
- Light 3D with neutral white light and `THREE.NeutralToneMapping`; ACES shifts hues.
- Nothing important within 60 px of the edge, and nothing outside the frame.
- Avoid blur as decoration, cheap neon glow, heavy gradients, generic clip art, invented numbers and meaningless technical text.
