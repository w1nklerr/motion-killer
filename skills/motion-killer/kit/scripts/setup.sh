#!/usr/bin/env bash
# motion-killer workspace setup. Idempotent: anything that already works is skipped.
# Installs only from official sources: the OS package manager (ffmpeg), npm (package-lock.json),
# Playwright's own Chromium download and PyPI (numpy). No GPU, no account, no paid API.
set -uo pipefail
cd "$(dirname "$0")/.."
step() { echo; echo "==> $*"; }
SUDO=""; [ "$(id -u)" != 0 ] && command -v sudo >/dev/null && SUDO="sudo"

step "ffmpeg"
if command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null; then echo "present: $(ffmpeg -version | head -1 | cut -c1-40)"
elif command -v apt-get >/dev/null; then $SUDO env DEBIAN_FRONTEND=noninteractive apt-get update -qq && $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg >/dev/null
elif command -v brew >/dev/null; then brew install ffmpeg
else echo "WARN: install ffmpeg with your package manager (https://ffmpeg.org/download.html)"; fi

step "python numpy (sound generator and mixer)"
python3 -c "import numpy" 2>/dev/null && echo "present" || python3 -m pip install -q --user numpy || python3 -m pip install -q --break-system-packages numpy || echo "WARN: pip install numpy failed"

step "npm libraries"
if [ -d node_modules/gsap ] && [ -d node_modules/vite ] && [ -d node_modules/playwright ]; then echo "node_modules present"
elif [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi

step "Chromium for frame capture"
node -e "const {chromium}=require('playwright');require('fs').accessSync(chromium.executablePath())" 2>/dev/null \
  && echo "present" || npx playwright install --with-deps chromium

step "sound library (56 sfx + 4 music beds, synthesized locally)"
[ -f assets/audio/music/tech_pulse_120.flac ] && echo "present" || python3 scripts/gen_sfx.py | tail -1

mkdir -p projects
step "doctor"
bash scripts/doctor.sh
