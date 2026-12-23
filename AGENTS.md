# motion-killer

This repository is one Agent Skill: `skills/motion-killer/`. When someone asks for a video, read `skills/motion-killer/SKILL.md` and follow it; it sets up its own workspace from `skills/motion-killer/kit/` on first use.

Working on the skill itself: keep the kit scripts runnable on a CPU-only Linux or macOS machine, keep every template seekable (`window.__videolab.seek(t)`), and run `bash scripts/produce.sh <project> --preview` in a test workspace before committing a change to a script or template.
