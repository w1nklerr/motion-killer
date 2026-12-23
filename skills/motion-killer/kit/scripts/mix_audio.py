#!/usr/bin/env python3
"""Sample-accurate audio mixer driven by a cue sheet.

Cue sheet (JSON):
{
  "duration": 12.0,                       # seconds, must equal the video length
  "target_lufs": -14, "true_peak": -1.0,  # optional (defaults shown)
  "music": {"file": "assets/audio/music/tech_pulse_120.flac", "gain_db": -16,
            "fade_in": 1.0, "fade_out": 2.0, "loop": true, "offset": 0.0,
            "duck_db": 4, "duck_ms": 250},  # duck music under cues marked "duck": true
  "beds": [ {"file": "assets/audio/sfx/wind_loop.wav", "start": 0, "end": 6, "gain_db": -20,
             "fade_in": 0.5, "fade_out": 0.5, "loop": true} ],
  "cues_from": "output/proj/video.cues.json",   # optional: cues exported by the timeline (render_web.mjs)
  "cues": [ {"t": 1.25, "sfx": "whoosh_short", "gain_db": -6, "pan": -0.3, "rate": 1.0, "duck": true},
            {"t": 2.00, "file": "assets/audio/stems/voice.wav", "gain_db": 0} ]
}
"sfx": "<name>" resolves to assets/audio/sfx/<name>.wav. "align": "peak" shifts a cue so its
loudest transient (not its file start) lands exactly on t, which is what impacts need;
"align": "end" makes the sound finish at t (risers into a hit). "master_fade_out" (default 0.35 s).

Output: 48 kHz stereo 24-bit WAV, loudness-normalized (EBU R128 two-pass loudnorm) with a
true-peak ceiling, plus an optional AAC .m4a. Usage:
  .venv/bin/python scripts/mix_audio.py cues.json -o output/proj/mix.wav [--aac]
"""
import argparse, json, os, re, subprocess, sys
import numpy as np

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def resolve(path):
    return path if os.path.isabs(path) else os.path.join(ROOT, path)

def load(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", resolve(path), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)

def db(g): return 10 ** (g / 20)

def pan_gain(p):
    p = max(-1.0, min(1.0, p)); return np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]) * np.sqrt(2)

def ramp(n, fi, fo):
    w = np.ones(n); a = min(int(fi * SR), n); b = min(int(fo * SR), n)
    if a: w[:a] = np.linspace(0, 1, a)
    if b: w[n - b:] *= np.linspace(1, 0, b)
    return w[:, None]

def place_loop(buf, x, start, end, loop):
    s, e = int(start * SR), int(end * SR); n = e - s
    if loop and len(x) < n: x = np.tile(x, (n // len(x) + 1, 1))
    x = x[:n]; buf[s:s + len(x)] += x; return s, s + len(x)

def mix(sheet):
    dur = float(sheet["duration"]); N = int(round(dur * SR)); bus_fx = np.zeros((N, 2)); bus_music = np.zeros((N, 2))
    report = []
    m = sheet.get("music")
    if m:
        x = load(m["file"])[int(m.get("offset", 0) * SR):] * db(m.get("gain_db", -16))
        tmp = np.zeros((N, 2)); s, e = place_loop(tmp, x, m.get("start", 0), m.get("end", dur), m.get("loop", True))
        tmp[s:e] *= ramp(e - s, m.get("fade_in", 1.0), m.get("fade_out", 2.0)); bus_music += tmp
    for b in sheet.get("beds", []):
        x = load(b["file"]) * db(b.get("gain_db", -18)); tmp = np.zeros((N, 2))
        s, e = place_loop(tmp, x, b.get("start", 0), b.get("end", dur), b.get("loop", True))
        tmp[s:e] *= ramp(e - s, b.get("fade_in", 0.5), b.get("fade_out", 0.5)); bus_fx += tmp
    duck_env = np.ones(N); cues = list(sheet.get("cues", []))
    for f in ([sheet["cues_from"]] if isinstance(sheet.get("cues_from"), str) else sheet.get("cues_from", [])):
        cues += json.load(open(resolve(f) if not os.path.exists(f) else f))["cues"]  # e.g. video.cues.json from render_web
    for c in sorted(cues, key=lambda c: c["t"]):
        path = c.get("file") or f"assets/audio/sfx/{c['sfx']}.wav"; x = load(path)
        rate = c.get("rate", 1.0)
        if rate != 1.0:
            idx = np.arange(0, len(x) - 1, rate); x = np.stack([np.interp(idx, np.arange(len(x)), x[:, k]) for k in range(2)], 1)
        x = x * db(c.get("gain_db", -6)) * pan_gain(c.get("pan", 0.0))
        if c.get("fade_out"): x *= ramp(len(x), 0, c["fade_out"])
        al = c.get("align", "start")
        shift = int(np.argmax(np.abs(x).sum(1))) if al == "peak" else (len(x) if al == "end" else 0)
        s = int(round(c["t"] * SR)) - shift; a = max(0, -s); s = max(0, s)
        seg = x[a:a + max(0, N - s)]; bus_fx[s:s + len(seg)] += seg
        report.append((c["t"], os.path.basename(path), c.get("gain_db", -6)))
        if c.get("duck") and m:
            d = db(-m.get("duck_db", 4)); L = int(m.get("duck_ms", 250) / 1000 * SR); r = int(0.15 * SR)
            env = np.concatenate([np.linspace(1, d, int(0.02 * SR)), np.full(L, d), np.linspace(d, 1, r)])
            seg_e = env[: max(0, N - s)]; duck_env[s:s + len(seg_e)] = np.minimum(duck_env[s:s + len(seg_e)], seg_e)
    out = bus_fx + bus_music * duck_env[:, None]
    out *= ramp(N, 0.004, sheet.get("master_fade_out", 0.35))  # no clicks at the edges, soft tail at the cut
    return out, report

def loudnorm(src, dst, lufs, tp, aac):
    comp = "acompressor=threshold=-20dB:ratio=3:attack=4:release=140:makeup=2,"  # tame transients so loudnorm can reach target
    f1 = f"{comp}loudnorm=I={lufs}:TP={tp}:LRA=11:print_format=json"
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", f1, "-f", "null", "-"], capture_output=True, text=True).stderr
    meas = json.loads(re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", err, re.S)[-1])
    f2 = (f"{comp}loudnorm=I={lufs}:TP={tp}:LRA=11:measured_I={meas['input_i']}:measured_TP={meas['input_tp']}:"
          f"measured_LRA={meas['input_lra']}:measured_thresh={meas['input_thresh']}:offset={meas['target_offset']}:linear=true,"
          f"alimiter=limit={db(tp - 0.3):.4f}:level=false,aresample={SR}")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-af", f2, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s24le", dst], check=True)
    if aac:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", dst, "-c:a", "aac", "-b:a", "256k", "-ar", str(SR), dst[:-4] + ".m4a"], check=True)
    return meas

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("sheet"); ap.add_argument("-o", "--out", required=True)
    ap.add_argument("--aac", action="store_true"); ap.add_argument("--cues", nargs="*", default=[], help="extra cue files to merge")
    ap.add_argument("--duration", type=float); a = ap.parse_args()
    sheet = json.load(open(a.sheet))
    if a.cues:
        cf = sheet.get("cues_from", []); sheet["cues_from"] = ([cf] if isinstance(cf, str) else cf) + a.cues
    if a.duration: sheet["duration"] = a.duration
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    out, report = mix(sheet)
    peak = np.abs(out).max()
    if peak > 0.98: out *= 0.98 / peak  # pre-gain so nothing clips before loudnorm/limiter
    raw = a.out[:-4] + ".premaster.wav"
    pcm = (np.clip(out, -1, 1) * 32767).astype("<i2")
    import wave
    with wave.open(raw, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    meas = loudnorm(raw, a.out, sheet.get("target_lufs", -14), sheet.get("true_peak", -1.0), a.aac); os.remove(raw)
    print(f"mixed {len(report)} cues, {sheet['duration']}s -> {a.out}  (pre-master {meas['input_i']} LUFS -> target {sheet.get('target_lufs', -14)})")
    for t, f, g in report: print(f"  {t:8.3f}s  {f:28s} {g:+.1f} dB")

if __name__ == "__main__":
    main()
