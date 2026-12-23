# Sound rules

- Target -14 LUFS integrated, true peak at most -1 dBTP, 48 kHz stereo. `scripts/mix_audio.py` compresses, normalizes in two passes and limits.
- Music beds (`assets/audio/music/`): `tech_pulse_120` (120 bpm, beat 0.5 s), `uplifting_corporate_100` (100 bpm, beat 0.6 s), `ambient_pad_calm` (70 bpm), `cinematic_drone` (60 bpm). Set the bed and its `gain_db` in `audio/audio.json`.
- Effects worth knowing: `ui_click`, `ui_tap_soft`, `ui_toggle`, `ui_typing`, `notification_pop`, `data_blip`, `scan_beam`, `whoosh_short`, `whoosh_long`, `transition_swish`, `riser`, `impact_heavy`, `mech_snap`, `particle_sparkle`, `complete_chime`, `success`, `glitch`. The full list is in `assets/audio/catalog.json` (`python3 scripts/gen_sfx.py --list`).
- Effects sit 8 to 20 dB under full scale (`gain_db: -8` to `-20`); the more often a sound repeats, the quieter it is.
- One sound per visual event. Silence between events is fine; a constant bed under constant clicks is not.
- New procedural sounds go into `scripts/gen_sfx.py`, then rerun it.
