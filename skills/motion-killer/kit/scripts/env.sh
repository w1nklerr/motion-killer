# Sourced by VideoLab scripts. Privacy-first defaults and the fast deterministic browser.
export HYPERFRAMES_NO_TELEMETRY=1 HYPERFRAMES_NO_UPDATE_CHECK=1 DO_NOT_TRACK=1 DISABLE_TELEMETRY=true
_HS=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | sort | tail -1)
if [ -z "$_HS" ]; then _HS=$(ls -d "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | sort | tail -1); fi
if [ -n "$_HS" ]; then
  export HYPERFRAMES_BROWSER_PATH="$_HS"      # HyperFrames: BeginFrame (frame-exact) capture
  export VIDEOLAB_HEADLESS_SHELL="$_HS"       # Remotion: pass --browser-executable="$VIDEOLAB_HEADLESS_SHELL"
fi
unset _HS
