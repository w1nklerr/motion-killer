# Motion rules

- Entrances: `power3.out` or `back.out(1.6)` for 0.35 to 0.6 s. Exits are faster than entrances: `power2.in`, 0.15 to 0.3 s.
- Stagger groups by 0.04 to 0.08 s; never animate ten things at once.
- Cut on the beat: `bt(n) = n * 60 / bpm`. Big changes on bar starts (every 4 beats), small ones on beats.
- Every item gets the same rhythm: in, hold, out. In a list, give each item at least 2 beats.
- Camera moves are eased and slow (3 to 8 s for a push-in); never linear unless it is a constant drift.
- Physics and loops must be pure functions of time `t`, so any frame can be rendered on its own.
- Avoid flashes: a single frame that differs a lot from its neighbours is flagged by the QA. When a loop restarts, start from the colour it ended on.
- A cursor that clicks things makes a UI feel alive: move it with `power3.inOut`, press with a 0.07 s scale yoyo and a `ui_click` cue.
