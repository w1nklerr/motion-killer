#!/usr/bin/env bash
# One-command production for a web composition project (GSAP / Three.js / Canvas / SVG).
#   scripts/produce.sh projects/<project> --preview   -> renders/preview_vNN.mp4 (half res, 30 fps, fast)
#   scripts/produce.sh projects/<project>             -> renders/final_vNN.mp4   (full res and fps from project.json)
#   extra flags: --start S --end S (bounded test range)
# Steps: browser QA (fonts, text overlap, bounds) -> timeline cues -> audio mix -> frame render with audio -> media QA.
# Every render gets a new version number: nothing is ever overwritten.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/env.sh
PROJ="${1:?usage: scripts/produce.sh projects/<project> [--preview] [--start S --end S]}"; shift
MODE=final; RANGE=()
while [ $# -gt 0 ]; do case "$1" in
  --preview) MODE=preview; shift;; --start|--end) RANGE+=("$1" "$2"); shift 2;; *) echo "unknown arg $1"; exit 2;; esac; done
COMP="$PROJ/src"; [ -f "$COMP/index.html" ] || COMP="$PROJ"
OUT="$PROJ/renders"; mkdir -p "$OUT"
n=1; while [ -e "$OUT/${MODE}_v$(printf %02d $n).mp4" ]; do n=$((n + 1)); done
TAG="${MODE}_v$(printf %02d $n)"
PY=.venv/bin/python; [ -x "$PY" ] || PY=python3

echo "== 1/5 browser QA"
node scripts/qa_web.mjs "$COMP" --out "$OUT/$TAG.webqa.json"

echo "== 2/5 timeline cues"
node scripts/render_web.mjs "$COMP" -o "$OUT/$TAG.mp4" --cues-only --cues-out "$OUT/$TAG.cues.json"

echo "== 3/5 audio mix"
SHEET="$PROJ/audio/audio.json"; [ -f "$SHEET" ] || SHEET="$PROJ/audio.json"
DUR=$(node -e "const c=JSON.parse(require('fs').readFileSync('$OUT/$TAG.cues.json'));console.log(c.duration)")
if [ ${#RANGE[@]} -gt 0 ]; then echo "   (bounded range ${RANGE[*]}: audio mixed for the full timeline, cut to range)"; fi
$PY scripts/mix_audio.py "$SHEET" -o "$OUT/$TAG.mix.wav" --duration "$DUR" --cues "$OUT/$TAG.cues.json" > "$OUT/$TAG.mix.log"; head -1 "$OUT/$TAG.mix.log"
AUDIO="$OUT/$TAG.mix.wav"
if [ ${#RANGE[@]} -gt 0 ]; then
  S=0; E=$DUR; for ((i=0; i<${#RANGE[@]}; i+=2)); do [ "${RANGE[i]}" = --start ] && S=${RANGE[i+1]}; [ "${RANGE[i]}" = --end ] && E=${RANGE[i+1]}; done
  ffmpeg -loglevel error -y -ss "$S" -to "$E" -i "$AUDIO" -c:a pcm_s24le "$OUT/$TAG.range.wav"; AUDIO="$OUT/$TAG.range.wav"
fi

echo "== 4/5 render ($MODE)"
if [ "$MODE" = preview ]; then
  node scripts/render_web.mjs "$COMP" -o "$OUT/$TAG.mp4" --scale 0.5 --fps 30 --crf 22 --audio "$AUDIO" --cues-out /dev/null "${RANGE[@]}"
else
  node scripts/render_web.mjs "$COMP" -o "$OUT/$TAG.mp4" --crf 14 --audio "$AUDIO" --cues-out /dev/null "${RANGE[@]}"
fi

echo "== 5/5 media QA"
EXPECT=(); if [ "$MODE" = final ] && [ -f "$PROJ/project.json" ]; then
  EXPECT=($(node -e "const p=require('./$PROJ/project.json');process.stdout.write('--expect-size '+p.width+'x'+p.height+' --expect-fps '+p.fps)"))
fi
python3 scripts/verify_video.py "$OUT/$TAG.mp4" --json "$OUT/$TAG.qa.json" "${EXPECT[@]}"
echo "DONE -> $OUT/$TAG.mp4"
