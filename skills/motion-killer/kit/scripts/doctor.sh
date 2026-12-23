#!/usr/bin/env bash
# What is installed and working. Safe to run any time; exits non-zero if something required is missing.
cd "$(dirname "$0")/.."
ok() { printf "  [ok]   %-20s %s\n" "$1" "$2"; }; bad() { printf "  [MISS] %-20s %s\n" "$1" "$2"; FAIL=1; }
FAIL=0
echo "== tools"
for c in node npm python3 ffmpeg ffprobe; do command -v $c >/dev/null && ok $c "$($c --version 2>&1 | head -1 | cut -c1-50)" || bad $c "run scripts/setup.sh"; done
python3 -c "import numpy" 2>/dev/null && ok numpy "$(python3 -c 'import numpy;print(numpy.__version__)')" || bad numpy "run scripts/setup.sh"
echo "== npm"
for p in gsap three vite playwright @fontsource/space-grotesk @fontsource/jetbrains-mono @fontsource/bangers; do
  v=$(node -p "require('./node_modules/$p/package.json').version" 2>/dev/null) && ok "$p" "$v" || bad "$p" "run scripts/setup.sh"; done
echo "== browser"
node -e "import('playwright').then(async ({chromium})=>{const b=await chromium.launch();const p=await b.newPage();
const r=await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2');return g?'WebGL2 ok':'no WebGL2 (2D/SVG still fine)'});console.log('  [ok]   chromium             '+r);await b.close()})
.catch(e=>{console.log('  [MISS] chromium             run scripts/setup.sh');process.exit(1)})" || FAIL=1
echo "== sound"
[ -f assets/audio/music/tech_pulse_120.flac ] && ok "sound library" "$(ls assets/audio/sfx 2>/dev/null | wc -l) sfx, $(ls assets/audio/music | wc -l) music beds" || bad "sound library" "python3 scripts/gen_sfx.py"
[ $FAIL = 0 ] && echo "DOCTOR: ready" || echo "DOCTOR: something is missing, run scripts/setup.sh"
exit $FAIL
