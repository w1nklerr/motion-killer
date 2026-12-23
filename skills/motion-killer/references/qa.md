# What the checks do

`produce.sh` runs two checks and stops on a failure.

**Browser QA** (`scripts/qa_web.mjs`, 60 to 240 sampled times): fonts really loaded (no fallback), no text overlapping other text, no text over opaque canvas or 3D pixels, nothing outside the frame, no page errors, a valid `__videolab` contract. Text drawn inside a canvas is not checked: look at the stills.

**Media QA** (`scripts/verify_video.py`): H.264 yuv420p, the expected size and fps, audio and video of the same length, audible sound at -14 LUFS (±1.5), true peak, no long black, frozen or silent parts, no single-frame flashes, plus a contact sheet and a waveform.

Then look yourself: the contact sheet, a few full frames (`ffmpeg -ss <t> -i video.mp4 -frames:v 1 frame.png`), the text against the brief, the facts and numbers, the colours of meaningful objects, and the timing against the beat.
