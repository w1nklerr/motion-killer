#!/usr/bin/env bash
# New video project from a template. Never reuses or overwrites a folder.
#   scripts/new_video.sh <slug> [--template blank|repo-cards|code-to-render] [--size 1080x1350] [--fps 60] [--duration 15]
# -> projects/<YYYY-MM-DD>_<slug>[_N]/  (the path is printed on the last line)
set -euo pipefail
cd "$(dirname "$0")/.."
SLUG="${1:?usage: new_video.sh <slug> [--template blank|repo-cards|code-to-render] [--size WxH] [--fps N] [--duration S]}"; shift
TPL=blank; SIZE=1080x1350; FPS=60; DUR=""
while [ $# -gt 0 ]; do case "$1" in
  --template) TPL="$2"; shift 2;; --size) SIZE="$2"; shift 2;; --fps) FPS="$2"; shift 2;; --duration) DUR="$2"; shift 2;;
  *) echo "unknown arg $1"; exit 2;; esac; done
[ -d "templates/$TPL" ] || { echo "no template $TPL (have: $(ls templates | grep -v brand | tr '\n' ' '))"; exit 2; }
[ -n "$DUR" ] || case "$TPL" in repo-cards) DUR=18;; code-to-render) DUR=27;; *) DUR=10;; esac
SLUG=$(echo "$SLUG" | tr '[:upper:] ' '[:lower:]-' | tr -cd 'a-z0-9_-')
BASE="projects/$(date +%F)_${SLUG}"; P="$BASE"; n=2
while [ -e "$P" ]; do P="${BASE}_$n"; n=$((n + 1)); done
W=${SIZE%x*}; H=${SIZE#*x}
mkdir -p "$P"/{src/brand,audio,renders,reference}
cp -r "templates/$TPL/." "$P/src/"; cp templates/brand/* "$P/src/brand/"
cat > "$P/project.json" <<J
{ "name": "$(basename "$P")", "template": "$TPL", "width": $W, "height": $H, "fps": $FPS, "duration": $DUR }
J
cat > "$P/audio/audio.json" <<J
{
  "duration": $DUR,
  "target_lufs": -14,
  "true_peak": -1.0,
  "music": {"file": "assets/audio/music/tech_pulse_120.flac", "gain_db": -12, "fade_in": 0.3, "fade_out": 1.5, "loop": true, "offset": 0, "duck_db": 3, "duck_ms": 250},
  "cues": []
}
J
cat > "$P/brief.md" <<J
# $(basename "$P")

## Prompt (verbatim)

## Direction
- Format: ${W}x${H} @ ${FPS} fps, ${DUR} s, template $TPL
- Look (palette, type, mood):
- Music bed and tempo:

## Shot list
| # | start | end | what is on screen | motion | sound |
|---|---|---|---|---|---|

## Facts on screen and their sources

## Versions
J
echo "$P"
