#!/usr/bin/env python3
"""Delivery QA for a finished video. Exit code 0 = PASS, 1 = FAIL.

Checks: H.264 + yuv420p video, AAC 48 kHz stereo audio present, audio/video durations match,
audio is audible (integrated loudness), true peak below the ceiling, no long black or frozen
stretches, plus a contact sheet and waveform image for visual review.

  python3 scripts/verify_video.py output/proj/final.mp4 [--lufs -14] [--tol 1.5] [--json report.json]
"""
import argparse, json, os, re, subprocess, sys

def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)

def ff_stderr(args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostats"] + args, capture_output=True, text=True).stderr

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("video"); ap.add_argument("--lufs", type=float, default=-14)
    ap.add_argument("--tol", type=float, default=1.5); ap.add_argument("--tp", type=float, default=-0.5)
    ap.add_argument("--json"); ap.add_argument("--no-sheet", action="store_true")
    ap.add_argument("--expect-size", help="WxH, e.g. 1080x1350"); ap.add_argument("--expect-fps", type=float)
    ap.add_argument("--expect-duration", type=float); a = ap.parse_args()
    info = probe(a.video); v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    au = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    checks = []; ok = lambda name, cond, detail, warn=False: checks.append({"check": name, "ok": bool(cond), "warn_only": warn, "detail": detail})

    ok("video stream", v is not None, v and f"{v['codec_name']} {v['width']}x{v['height']} {v.get('pix_fmt')} {v.get('r_frame_rate')}")
    if v:
        ok("h264/yuv420p", v["codec_name"] == "h264" and v.get("pix_fmt") == "yuv420p", f"{v['codec_name']}/{v.get('pix_fmt')}")
        ok("even dimensions", v["width"] % 2 == 0 and v["height"] % 2 == 0, f"{v['width']}x{v['height']}")
        if a.expect_size:
            ok("expected size", f"{v['width']}x{v['height']}" == a.expect_size, f"{v['width']}x{v['height']} (expected {a.expect_size})")
        if a.expect_fps:
            ok("expected fps", abs(eval(v["r_frame_rate"]) - a.expect_fps) < 0.01, f"{v['r_frame_rate']} (expected {a.expect_fps:g})")
        if a.expect_duration:
            dd = float(info["format"]["duration"])
            ok("expected duration", abs(dd - a.expect_duration) <= 0.05, f"{dd:.3f}s (expected {a.expect_duration:g}s)")
    ok("audio stream", au is not None, au and f"{au['codec_name']} {au.get('sample_rate')} Hz {au.get('channels')} ch")
    if au:
        ok("aac 48 kHz stereo", au["codec_name"] == "aac" and au.get("sample_rate") == "48000" and au.get("channels") == 2,
           f"{au['codec_name']} {au.get('sample_rate')} {au.get('channels')}ch")
    if v and au:
        dv, da = float(v.get("duration", 0)), float(au.get("duration", 0)); fps = eval(v["r_frame_rate"])
        ok("a/v duration match", abs(dv - da) <= max(2 / fps, 0.05), f"video {dv:.3f}s audio {da:.3f}s")
        e = ff_stderr(["-i", a.video, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"])
        I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1]); tp = re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", e)
        tpv = float(tp[-1]) if tp and tp[-1] != "-inf" else -99
        ok("audible", I > -40, f"integrated {I:.1f} LUFS")
        ok("loudness target", abs(I - a.lufs) <= a.tol, f"{I:.1f} LUFS (target {a.lufs}±{a.tol})", warn=True)
        ok("true peak", tpv <= a.tp, f"{tpv:.1f} dBTP (ceiling {a.tp})")
        sil = ff_stderr(["-i", a.video, "-map", "0:a:0", "-af", "silencedetect=n=-60dB:d=1.5", "-f", "null", "-"])
        gaps = re.findall(r"silence_duration: ([\d.]+)", sil)
        ok("no long silence", not gaps, f"{len(gaps)} silent stretch(es) >1.5s" if gaps else "none", warn=True)
    if v:
        bl = ff_stderr(["-i", a.video, "-vf", "blackdetect=d=0.6:pix_th=0.05", "-an", "-f", "null", "-"])
        blacks = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", bl)
        ok("no long black", not blacks, ", ".join(f"{s}-{e}s" for s, e in blacks) or "none", warn=True)
        fr = ff_stderr(["-i", a.video, "-vf", "freezedetect=n=0.002:d=2", "-an", "-f", "null", "-"])
        frz = re.findall(r"freeze_duration: ([\d.]+)", fr)
        ok("no long freeze", not frz, f"{len(frz)} frozen stretch(es) >2s" if frz else "none", warn=True)
        st = ff_stderr(["-i", a.video, "-vf", "signalstats,metadata=print:key=lavfi.signalstats.YAVG", "-an", "-f", "null", "-"])
        y = [float(x) for x in re.findall(r"YAVG=([\d.]+)", st)]
        flashes = [i for i in range(1, len(y) - 1) if abs(y[i] - y[i - 1]) > 10 and abs(y[i] - y[i + 1]) > 10 and (y[i] - y[i - 1]) * (y[i] - y[i + 1]) > 0]
        ok("no single-frame flicker", not flashes, f"{len(flashes)} flash frame(s) at {flashes[:8]}" if flashes else f"none ({len(y)} frames)", warn=True)
    base = os.path.splitext(a.video)[0]
    if not a.no_sheet and v:
        dur = float(info["format"]["duration"]); n = 12
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", a.video, "-vf",
                        # select the first frame of each slot so the label is that frame's own timestamp
                        f"select='isnan(prev_selected_t)+gte(t-prev_selected_t\\,{dur / n * 0.999:.4f})',scale=480:-2,"
                        f"drawtext=text='%{{pts\\:hms}}':x=8:y=8:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.5,tile=4x3",
                        "-fps_mode", "vfr",
                        "-frames:v", "1", base + "_sheet.png"], check=False)
        if au:
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", a.video, "-filter_complex",
                            "showwavespic=s=1920x240:split_channels=1:colors=0x5cf2c7|0x7b8cff", "-frames:v", "1", base + "_wave.png"], check=False)
    failed = [c for c in checks if not c["ok"] and not c["warn_only"]]
    for c in checks:
        mark = "PASS" if c["ok"] else ("WARN" if c["warn_only"] else "FAIL")
        print(f"[{mark}] {c['check']:20s} {c['detail']}")
    print("RESULT:", "FAIL" if failed else "PASS", f"(sheet: {base}_sheet.png)" if not a.no_sheet else "")
    if a.json: json.dump({"video": a.video, "pass": not failed, "checks": checks}, open(a.json, "w"), indent=1)
    sys.exit(1 if failed else 0)

if __name__ == "__main__":
    main()
