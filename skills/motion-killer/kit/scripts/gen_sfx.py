#!/usr/bin/env python3
"""Procedural, original sound library for VideoLab.

Every sound here is synthesized from oscillators, filtered noise and envelopes,
so the whole library is original work with no third-party licence attached.
Output: 48 kHz, 16-bit, stereo WAV (SFX) and FLAC (music beds), deterministic
(fixed seeds), so re-running reproduces the same files.

Usage:
  .venv/bin/python scripts/gen_sfx.py            # build everything missing
  .venv/bin/python scripts/gen_sfx.py --force    # rebuild all
  .venv/bin/python scripts/gen_sfx.py --list     # print the catalogue
"""
import argparse, json, os, subprocess, sys, wave
import numpy as np

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SFX_DIR = os.path.join(ROOT, "assets", "audio", "sfx")
MUSIC_DIR = os.path.join(ROOT, "assets", "audio", "music")

# ---------------------------------------------------------------- primitives
def t_axis(dur):
    return np.arange(int(dur * SR)) / SR

def rng(seed):
    return np.random.default_rng(seed)

def env_adsr(n, a=0.005, d=0.05, s=0.6, r=0.1):
    a_n, d_n, r_n = int(a * SR), int(d * SR), int(r * SR)
    s_n = max(n - a_n - d_n - r_n, 0)
    e = np.concatenate([np.linspace(0, 1, a_n, endpoint=False), np.linspace(1, s, d_n, endpoint=False),
                        np.full(s_n, s), np.linspace(s, 0, r_n)])
    return np.pad(e, (0, max(0, n - len(e))))[:n]

def env_exp(n, decay):
    return np.exp(-np.arange(n) / (decay * SR))

def onepole_lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc; y[i] = acc
    return y

def fft_filter(x, lo=None, hi=None):
    """Brick-ish band filter in the frequency domain with soft edges (fast for one-shots)."""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(f)
    if lo: g *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 4)
    if hi: g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, len(x))

def sweep_filter(x, f0, f1, q_width=0.35):
    """Time-varying band-pass by processing short overlapped blocks."""
    out = np.zeros_like(x); blk = 1024; hop = 512; win = np.hanning(blk)
    for s in range(0, len(x) - blk, hop):
        fc = f0 * (f1 / f0) ** (s / max(len(x) - blk, 1))
        seg = fft_filter(x[s:s + blk] * win, lo=fc * (1 - q_width), hi=fc * (1 + q_width))
        out[s:s + blk] += seg
    return out

def sine(f, t, phase=0.0):
    if np.isscalar(f): return np.sin(2 * np.pi * f * t + phase)
    return np.sin(2 * np.pi * np.cumsum(f) / SR + phase)

def noise(n, seed):
    return rng(seed).standard_normal(n)

def stereo(mono, pan=0.0, width=0.0, seed=0):
    l = mono * np.cos((pan + 1) * np.pi / 4); r = mono * np.sin((pan + 1) * np.pi / 4)
    if width > 0:  # tiny decorrelated delay for width
        d = int(0.0007 * SR * width) + 1
        r = np.concatenate([np.zeros(d), r[:-d]])
    return np.stack([l, r], 1)

def reverb(x, size=0.4, mix=0.25, seed=7):
    """Cheap original convolution reverb with a noise-decay impulse."""
    n = int(SR * (0.3 + 2.2 * size)); r = rng(seed)
    ir = r.standard_normal((n, 2)) * np.exp(-np.arange(n) / (n / 5))[:, None]
    ir[:, 0] = fft_filter(ir[:, 0], hi=6000); ir[:, 1] = fft_filter(ir[:, 1], hi=6000)
    ir /= np.abs(ir).sum(0).max() / 6
    if x.ndim == 1: x = stereo(x)
    L = len(x) + n - 1; N = 1 << (L - 1).bit_length()
    wet = np.stack([np.fft.irfft(np.fft.rfft(x[:, c], N) * np.fft.rfft(ir[:, c], N), N)[:L] for c in range(2)], 1)
    dry = np.pad(x, ((0, n - 1), (0, 0)))
    return dry * (1 - mix) + wet * mix

def norm(x, peak_db=-1.0):
    p = np.abs(x).max()
    return x if p == 0 else x / p * 10 ** (peak_db / 20)

def fade(x, fi=0.002, fo=0.02):
    n = len(x); a = min(int(fi * SR), n); b = min(int(fo * SR), n)
    w = np.ones(n); w[:a] = np.linspace(0, 1, a); w[n - b:] = np.linspace(1, 0, b)
    return x * (w[:, None] if x.ndim == 2 else w)

# ------------------------------------------------------------------- sounds
def ui_click(seed=1):
    n = int(0.06 * SR); t = t_axis(0.06)
    x = sine(3200, t) * env_exp(n, 0.004) + 0.5 * fft_filter(noise(n, seed), lo=2000, hi=9000) * env_exp(n, 0.002)
    return stereo(x)

def ui_tap_soft(seed=2):
    n = int(0.08 * SR); t = t_axis(0.08)
    return stereo(sine(900 * np.exp(-t * 18), t) * env_exp(n, 0.012))

def ui_hover(seed=3):
    n = int(0.12 * SR); t = t_axis(0.12)
    return stereo(sine(1800 + 600 * t / 0.12, t) * env_adsr(n, 0.01, 0.03, 0.4, 0.07) * 0.5)

def ui_toggle(seed=4):
    a = ui_click(seed)[:, 0]; b = np.roll(ui_click(seed + 1)[:, 0] * 0.7, int(0.035 * SR))
    return stereo(a + b)

def ui_typing(seed=5):
    out = np.zeros(int(1.2 * SR)); r = rng(seed); pos = 0
    while pos < len(out) - 3000:
        n = 2500; k = fft_filter(noise(n, r.integers(1e6)), lo=1500, hi=7000) * env_exp(n, 0.006) * r.uniform(0.5, 1)
        out[pos:pos + n] += k; pos += int(r.uniform(0.06, 0.14) * SR)
    return stereo(out, width=0.5)

def ui_error(seed=6):
    t = t_axis(0.35); n = len(t)
    x = (np.sign(sine(220, t)) * 0.3 + sine(233, t)) * env_adsr(n, 0.005, 0.05, 0.7, 0.1)
    x[int(0.15 * SR):] *= 0.0; x[:int(0.15 * SR)] *= np.linspace(1, 0, int(0.15 * SR)) ** 0.3
    y = np.roll(x, int(0.18 * SR))
    return reverb(stereo(fft_filter(x + y, hi=3000)), 0.1, 0.12)

def success(seed=7):
    out = np.zeros(int(0.9 * SR))
    for i, f in enumerate([659.25, 830.61, 987.77, 1318.5]):
        t = t_axis(0.6); n = len(t); s = int(i * 0.08 * SR)
        tone = (sine(f, t) + 0.3 * sine(2 * f, t) + 0.1 * sine(3 * f, t)) * env_exp(n, 0.22)
        out[s:s + n] += tone[:len(out) - s]
    return reverb(stereo(out, width=1), 0.3, 0.25)

def complete_chime(seed=8):
    t = t_axis(2.2); n = len(t); x = np.zeros(n)
    for f, a in [(523.25, 1), (783.99, .7), (1046.5, .5), (1567.98, .25), (2093, .15)]:
        x += a * sine(f * (1 + 0.0007 * rng(seed).standard_normal()), t) * env_exp(n, 0.7)
    return reverb(stereo(x * env_adsr(n, 0.003, 0.1, 0.9, 0.6), width=1), 0.6, 0.35)

def notification_pop(seed=9):
    t = t_axis(0.25); n = len(t)
    return stereo(sine(600 + 900 * (1 - np.exp(-t * 40)), t) * env_exp(n, 0.06))

def whoosh(dur, f0, f1, seed):
    n = int(dur * SR); x = sweep_filter(noise(n, seed), f0, f1, 0.6)
    e = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.6
    x = x * e; st = stereo(x)
    pan = np.linspace(-0.8, 0.8, n)  # moving pan for motion
    st[:, 0] = x * np.cos((pan + 1) * np.pi / 4); st[:, 1] = x * np.sin((pan + 1) * np.pi / 4)
    return st

def whoosh_short(seed=10): return whoosh(0.45, 600, 4000, seed)
def whoosh_long(seed=11): return whoosh(1.2, 300, 5000, seed)
def whoosh_reverse(seed=12): return whoosh(0.9, 5000, 400, seed)

def riser(seed=13):
    t = t_axis(3.0); n = len(t)
    tone = sum(sine(110 * k * (1 + t / 3) ** 2, t) / k for k in (1, 2, 3))
    nz = sweep_filter(noise(n, seed), 400, 9000, 0.5)
    x = (0.5 * tone + nz) * (t / 3) ** 2
    return reverb(stereo(x, width=1), 0.5, 0.3)

def cinematic_hit(seed=14):
    t = t_axis(2.5); n = len(t)
    sub = sine(55 * np.exp(-t * 3) + 30, t) * env_exp(n, 0.6)
    crack = fft_filter(noise(n, seed), lo=800) * env_exp(n, 0.03)
    body = fft_filter(noise(n, seed + 1), lo=80, hi=1200) * env_exp(n, 0.25)
    return reverb(stereo(sub + 0.6 * crack + 0.5 * body, width=1), 0.8, 0.35)

def boom_sub(seed=15):
    t = t_axis(2.0); n = len(t)
    return stereo(np.tanh(2.5 * sine(48 * np.exp(-t * 2) + 28, t) * env_exp(n, 0.5)))

def transition_swish(seed=16):
    return whoosh(0.3, 1500, 7000, seed) * 0.8

def glitch(seed=17):
    r = rng(seed); out = np.zeros(int(0.5 * SR)); pos = 0
    while pos < len(out) - 4000:
        n = int(r.uniform(0.01, 0.05) * SR); f = r.uniform(200, 4000)
        seg = np.sign(sine(f, t_axis(n / SR))) * 0.4 if r.random() < .5 else noise(n, r.integers(1e6)) * 0.5
        out[pos:pos + n] += seg[:len(out) - pos]; pos += n + int(r.uniform(0, 0.03) * SR)
    return stereo(fft_filter(out, lo=150), width=1)

def electronic_pulse(seed=18):
    t = t_axis(0.5); n = len(t)
    x = sine(180 + 40 * sine(30, t), t) * env_exp(n, 0.12) + 0.3 * sine(1440, t) * env_exp(n, 0.03)
    return reverb(stereo(x), 0.2, 0.2)

def data_blip(seed=19):
    t = t_axis(0.09); n = len(t)
    return stereo(np.sign(sine(1760, t)) * 0.25 * env_exp(n, 0.02))

def scan_beam(seed=20):
    t = t_axis(1.5); n = len(t)
    x = sine(300 + 2500 * t / 1.5, t) * 0.4 + sweep_filter(noise(n, seed), 500, 6000, 0.2)
    return stereo(x * env_adsr(n, 0.05, 0.1, 0.8, 0.3), width=1)

def _power(rev):
    t = t_axis(1.2); n = len(t); f = 120 * 2 ** (3 * t / 1.2)
    x = (sine(f, t) + 0.4 * np.sign(sine(f / 2, t))) * env_adsr(n, 0.02, 0.1, 0.8, 0.2) * 0.6
    if rev: x = x[::-1] * np.linspace(1, 0, n) ** 0.5
    return reverb(stereo(x), 0.3, 0.2)

def power_up(seed=21): return _power(False)
def power_down(seed=22): return _power(True)

def particle_sparkle(seed=23):
    r = rng(seed); out = np.zeros((int(1.4 * SR), 2))
    for _ in range(40):
        f = r.uniform(3000, 9000); s = int(r.uniform(0, 1.0) * SR); n = int(0.12 * SR)
        tone = sine(f, t_axis(n / SR)) * env_exp(n, 0.03) * r.uniform(0.2, 0.6)
        out[s:s + n] += stereo(tone, pan=r.uniform(-1, 1))[:len(out) - s]
    return reverb(out, 0.4, 0.3)

def particle_burst(seed=24):
    t = t_axis(0.8); n = len(t)
    x = fft_filter(noise(n, seed), lo=1500) * env_exp(n, 0.12) + 0.6 * sine(90 * np.exp(-t * 8) + 40, t) * env_exp(n, 0.15)
    return reverb(stereo(x, width=1), 0.4, 0.25)

def mech_clank(seed=25):
    t = t_axis(0.7); n = len(t); x = np.zeros(n)
    for f, d in [(412, .18), (1037, .09), (1675, .07), (2389, .05), (3121, .04)]:
        x += sine(f, t) * env_exp(n, d) / (f / 412) ** 0.4
    x += fft_filter(noise(n, seed), lo=1000) * env_exp(n, 0.006)
    return reverb(stereo(x), 0.2, 0.15)

def mech_snap(seed=26):
    n = int(0.15 * SR)
    return stereo(fft_filter(noise(n, seed), lo=1200, hi=8000) * env_exp(n, 0.008) + sine(2600, t_axis(0.15)) * env_exp(n, 0.01) * 0.5)

def mech_ratchet(seed=27):
    out = np.zeros(int(0.8 * SR))
    for i in range(10):
        s = int(i * 0.07 * SR); c = mech_snap(seed + i)[:, 0] * 0.7
        out[s:s + len(c)] += c[:len(out) - s]
    return stereo(out)

def servo_motor(seed=28):
    t = t_axis(1.2); n = len(t)
    f = 220 + 140 * np.sin(np.pi * t / 1.2)
    x = (np.sign(sine(f, t)) * 0.2 + sine(2 * f, t) * 0.3) * env_adsr(n, 0.05, 0.05, 0.9, 0.15)
    return stereo(fft_filter(x, hi=4000) + 0.05 * noise(n, seed) * env_adsr(n, .05, .05, .9, .15))

def metal_slide(seed=29):
    n = int(0.9 * SR); x = sweep_filter(noise(n, seed), 2500, 1800, 0.15) * env_adsr(n, 0.03, 0.1, 0.7, 0.3)
    return stereo(x)

def assembly_lock(seed=30):
    a = mech_snap(seed)[:, 0]; b = mech_clank(seed + 1)[:, 0] * 0.8
    out = np.zeros(int(0.8 * SR)); out[:len(a)] += a; s = int(0.05 * SR); out[s:s + len(b)] += b[:len(out) - s]
    return stereo(out)

def footstep(seed, surface="hard"):
    n = int(0.22 * SR); t = t_axis(0.22)
    thump = sine(80 * np.exp(-t * 20) + 50, t) * env_exp(n, 0.04)
    hi = (2500, 9000) if surface == "hard" else (300, 2500)
    scuff = fft_filter(noise(n, seed), lo=hi[0], hi=hi[1]) * env_exp(n, 0.02 if surface == "hard" else 0.05)
    return thump + 0.5 * scuff

def footsteps_walk(seed=31):
    out = np.zeros((int(2.4 * SR), 2)); r = rng(seed)
    for i in range(4):
        s = int(i * 0.55 * SR); f = footstep(seed + i) * r.uniform(0.8, 1)
        out[s:s + len(f)] += stereo(f, pan=-0.15 if i % 2 else 0.15)
    return out

def footsteps_run(seed=32):
    out = np.zeros((int(1.8 * SR), 2)); r = rng(seed)
    for i in range(6):
        s = int(i * 0.28 * SR); f = footstep(seed + i) * r.uniform(0.8, 1)
        out[s:s + len(f)] += stereo(f, pan=-0.2 if i % 2 else 0.2)
    return out

def footstep_single(seed=33): return stereo(footstep(seed))
def footstep_soft(seed=34): return stereo(footstep(seed, "soft"))

def jump(seed=35):
    t = t_axis(0.35); n = len(t)
    x = fft_filter(noise(n, seed), lo=600, hi=5000) * env_adsr(n, 0.01, 0.05, 0.4, 0.2) * 0.6
    f = footstep(seed); x[:len(f)] += f[:n] * 0.6
    return stereo(x)

def land(seed=36):
    t = t_axis(0.5); n = len(t)
    x = sine(60 * np.exp(-t * 10) + 35, t) * env_exp(n, 0.09) * 1.2 + fft_filter(noise(n, seed), lo=300, hi=4000) * env_exp(n, 0.05)
    return stereo(x, width=0.5)

def wind_loop(seed=37, dur=8.0):
    n = int(dur * SR); r = rng(seed)
    gust = np.interp(np.arange(n), np.linspace(0, n, 12), r.uniform(0.3, 1, 12))
    l = sweep_filter(noise(n, seed), 300, 900, 0.8) * gust
    rr = sweep_filter(noise(n, seed + 1), 900, 300, 0.8) * gust[::-1]
    return np.stack([l, rr], 1)

def aircraft_ambience(seed=38, dur=8.0):
    t = t_axis(dur); n = len(t)
    drone = sum(sine(f, t) * a for f, a in [(72, 1), (144, .5), (216, .3), (288, .15)])
    drone *= 1 + 0.08 * sine(0.7, t)
    rumble = fft_filter(noise(n, seed), lo=40, hi=600)
    return stereo(0.4 * drone + rumble, width=1)

def parachute_open(seed=39):
    t = t_axis(1.0); n = len(t)
    snap = fft_filter(noise(n, seed), lo=150, hi=3000) * env_exp(n, 0.05) * 1.5
    flap = fft_filter(noise(n, seed + 1), lo=100, hi=1200) * (0.5 + 0.5 * np.sign(sine(18, t))) * env_exp(n, 0.35) * 0.6
    return reverb(stereo(snap + flap, width=1), 0.3, 0.2)

def parachute_flutter(seed=40, dur=4.0):
    t = t_axis(dur); n = len(t)
    x = fft_filter(noise(n, seed), lo=80, hi=900) * (0.6 + 0.4 * np.abs(sine(7 + 2 * sine(0.5, t), t)))
    return stereo(x * env_adsr(n, 0.3, 0.1, 0.9, 0.5), width=1)

def domino_tick(seed=41):
    n = int(0.12 * SR); t = t_axis(0.12)
    x = sine(1900, t) * env_exp(n, 0.012) + 0.6 * sine(3700, t) * env_exp(n, 0.006) + 0.4 * fft_filter(noise(n, seed), lo=2000) * env_exp(n, 0.003)
    return stereo(x)

def domino_clack(seed=42):
    n = int(0.18 * SR); t = t_axis(0.18)
    x = sine(1100, t) * env_exp(n, 0.02) + 0.7 * sine(2300, t) * env_exp(n, 0.012) + fft_filter(noise(n, seed), lo=800, hi=6000) * env_exp(n, 0.004)
    return reverb(stereo(x), 0.1, 0.12)

def impact_heavy(seed=43):
    t = t_axis(1.0); n = len(t)
    x = sine(70 * np.exp(-t * 8) + 40, t) * env_exp(n, 0.2) + fft_filter(noise(n, seed), lo=100, hi=3000) * env_exp(n, 0.04)
    return reverb(stereo(np.tanh(1.5 * x), width=0.5), 0.3, 0.2)

def camera_shutter(seed=44):
    a = mech_snap(seed)[:, 0]; out = np.zeros(int(0.25 * SR)); out[:len(a)] += a
    s = int(0.07 * SR); out[s:s + len(a)] += 0.7 * a[:len(out) - s]
    return stereo(out)

def heartbeat(seed=45):
    out = np.zeros(int(1.0 * SR))
    for s, a in [(0, 1), (0.22, 0.7)]:
        t = t_axis(0.25); b = sine(55, t) * env_exp(len(t), 0.05) * a; i = int(s * SR); out[i:i + len(b)] += b
    return stereo(out)

def tick_clock(seed=46):
    n = int(0.05 * SR)
    return stereo(fft_filter(noise(n, seed), lo=3000, hi=10000) * env_exp(n, 0.003) + sine(4200, t_axis(0.05)) * env_exp(n, 0.004) * 0.4)

def counter_roll(seed=47):
    out = np.zeros(int(1.25 * SR))
    for i in range(16):
        s = int(i * 0.06 * SR); c = data_blip(seed)[:, 0] * (0.4 + 0.6 * i / 15)
        out[s:s + len(c)] += c[:len(out) - s]
    return stereo(out)

def water_drop(seed=48):
    t = t_axis(0.3); n = len(t)
    return reverb(stereo(sine(900 + 1500 * (1 - np.exp(-t * 60)), t) * env_exp(n, 0.04)), 0.3, 0.3)

def logo_sting(seed=49):
    hit = cinematic_hit(seed); chime = complete_chime(seed)
    n = max(len(hit), len(chime)); out = np.zeros((n, 2)); out[:len(hit)] += hit * 0.8; out[:len(chime)] += chime * 0.7
    return out

# ---- transit / comedy (added for the metro project; all synthesized, original)
def _flutter_tone(dur, f0, f1, flut, seed, bright=900):
    """Buzzy low tone with lip-like amplitude flutter: a cartoon 'gas release', no recording involved."""
    t = t_axis(dur); n = len(t); r = rng(seed)
    f = f0 * (f1 / f0) ** (t / dur) * (1 + 0.04 * np.sin(2 * np.pi * 3.1 * t + r.uniform(0, 6)))
    ph = np.cumsum(f) / SR
    saw = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 14))          # band-limited saw
    fl = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * np.cumsum(flut * (1 + 0.25 * r.standard_normal(n).cumsum() / np.sqrt(n * 40))) / SR))
    fl = onepole_lp(fl, 180)
    breath = fft_filter(noise(n, seed), lo=150, hi=1400) * 0.25
    x = (saw * 0.6 + breath) * fl
    x = fft_filter(x, lo=40, hi=bright) * env_adsr(n, 0.02, 0.08, 0.8, min(0.25, dur * 0.4))
    return np.tanh(1.8 * x)

def gas_release(seed=50):
    return reverb(stereo(_flutter_tone(0.75, 118, 86, 34, seed), width=0.3), 0.12, 0.1)

def gas_release_long(seed=51):
    t1 = _flutter_tone(1.5, 132, 70, 28, seed, bright=1100)
    return reverb(stereo(t1, width=0.3), 0.14, 0.1)

def gas_squeak(seed=52):
    return stereo(_flutter_tone(0.42, 260, 340, 46, seed, bright=2200) * 0.8)

def metro_rumble(seed=53, dur=8.0):
    """Loopable carriage ambience: low rumble, motor whine and paired rail-joint clacks."""
    t = t_axis(dur); n = len(t); r = rng(seed)
    rumble = fft_filter(noise(n, seed), lo=25, hi=180) * 1.0 + fft_filter(noise(n, seed + 1), lo=180, hi=900) * 0.18
    whine = (sine(620 + 8 * np.sin(2 * np.pi * 0.25 * t), t) * 0.03 + sine(1240, t) * 0.012)
    clacks = np.zeros(n)
    for k in range(4):
        for off in (0.0, 0.11):
            s0 = int((0.35 + k * 2.0 + off) * SR); m = int(0.12 * SR)
            if s0 + m < n:
                tt = t_axis(0.12); clacks[s0:s0 + m] += (sine(180, tt) * env_exp(m, 0.03) + fft_filter(noise(m, seed + k), lo=300, hi=3000) * env_exp(m, 0.008)) * 0.5
    x = rumble + whine + clacks
    a = int(0.05 * SR); x[:a] *= np.linspace(0, 1, a) ** 0.5; x[-a:] *= np.linspace(1, 0, a) ** 0.5   # loop seam
    return np.stack([x, np.roll(x, int(0.013 * SR))], 1)

def door_chime(seed=54):
    t = t_axis(1.1); n = len(t); x = np.zeros(n)
    for i, f in enumerate([987.8, 784.0]):              # two-tone descending chime
        s0 = int(i * 0.32 * SR); m = n - s0; tt = t_axis(m / SR)
        x[s0:] += (sine(f, tt) + 0.3 * sine(2 * f, tt) + 0.12 * sine(3.01 * f, tt)) * env_exp(m, 0.28) * env_adsr(m, 0.004, 0.02, 1, 0.05)
    return reverb(stereo(x), 0.3, 0.22)

def door_pneumatic(seed=55):
    t = t_axis(1.1); n = len(t)
    hiss = sweep_filter(noise(n, seed), 3500, 1800, 0.6) * env_adsr(n, 0.03, 0.1, 0.7, 0.35)
    m = int(0.16 * SR); s0 = int(0.82 * SR); thunk = np.zeros(n); tt = t_axis(m / SR)
    thunk[s0:s0 + m] = sine(95 * np.exp(-tt * 12) + 60, tt) * env_exp(m, 0.05) + fft_filter(noise(m, seed), lo=200, hi=2500) * env_exp(m, 0.01) * 0.6
    return reverb(stereo(hiss * 0.5 + thunk, width=0.4), 0.2, 0.15)

def sensor_ping(seed=56):
    t = t_axis(0.35); n = len(t)
    x = sine(1568 + 300 * np.exp(-t * 40), t) * env_exp(n, 0.07) + 0.35 * sine(3136, t) * env_exp(n, 0.03)
    return reverb(stereo(x), 0.15, 0.15)

SFX = {
    # interface
    "ui_click": ui_click, "ui_tap_soft": ui_tap_soft, "ui_hover": ui_hover, "ui_toggle": ui_toggle,
    "ui_typing": ui_typing, "ui_error": ui_error, "notification_pop": notification_pop,
    "success": success, "complete_chime": complete_chime, "data_blip": data_blip, "counter_roll": counter_roll,
    # transitions / cinematic
    "whoosh_short": whoosh_short, "whoosh_long": whoosh_long, "whoosh_reverse": whoosh_reverse,
    "transition_swish": transition_swish, "riser": riser, "cinematic_hit": cinematic_hit, "boom_sub": boom_sub,
    "glitch": glitch, "logo_sting": logo_sting, "camera_shutter": camera_shutter,
    # electronic / particles
    "electronic_pulse": electronic_pulse, "scan_beam": scan_beam, "power_up": power_up, "power_down": power_down,
    "particle_sparkle": particle_sparkle, "particle_burst": particle_burst, "heartbeat": heartbeat, "tick_clock": tick_clock,
    # mechanical
    "mech_clank": mech_clank, "mech_snap": mech_snap, "mech_ratchet": mech_ratchet, "servo_motor": servo_motor,
    "metal_slide": metal_slide, "assembly_lock": assembly_lock,
    # character
    "footstep_single": footstep_single, "footstep_soft": footstep_soft, "footsteps_walk": footsteps_walk,
    "footsteps_run": footsteps_run, "jump": jump, "land": land,
    # environment
    "wind_loop": wind_loop, "aircraft_ambience": aircraft_ambience, "parachute_open": parachute_open,
    "parachute_flutter": parachute_flutter, "water_drop": water_drop,
    # physics
    "domino_tick": domino_tick, "domino_clack": domino_clack, "impact_heavy": impact_heavy,
    # transit / comedy
    "gas_release": gas_release, "gas_release_long": gas_release_long, "gas_squeak": gas_squeak,
    "metro_rumble": metro_rumble, "door_chime": door_chime, "door_pneumatic": door_pneumatic, "sensor_ping": sensor_ping,
}

# -------------------------------------------------------------------- music
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)

def pad_voice(f, t, seed):
    r = rng(seed); x = np.zeros_like(t)
    for d in (-0.08, 0.0, 0.07):  # detuned saw-ish via additive partials
        ff = f * 2 ** (d / 12)
        for k in range(1, 7):
            x += sine(ff * k, t, r.uniform(0, 6.28)) / k
    return x

def music_bed(name, bpm, chords, bars_per_chord, seed, pulse=False, drone=False, bars=16):
    beat = 60 / bpm; bar = 4 * beat; dur = bars * bar; n = int(dur * SR); t = t_axis(dur)
    out = np.zeros((n, 2)); ci = 0
    for b in range(0, bars, bars_per_chord):
        s = int(b * bar * SR); L = int(bars_per_chord * bar * SR); tt = t_axis(L / SR)
        chord = chords[ci % len(chords)]; ci += 1
        seg = sum(pad_voice(NOTE(m), tt, seed + m) for m in chord) / len(chord)
        e = env_adsr(L, 0.8, 0.5, 0.85, 0.9); seg = fft_filter(seg * e, hi=2200 if not drone else 900)
        out[s:s + L] += stereo(seg, width=1)[: n - s]
        if drone:
            out[s:s + L] += stereo(0.6 * sine(NOTE(chord[0] - 12), tt) * e)[: n - s]
        if pulse:
            step = beat / 2
            for k in range(int(bars_per_chord * 8)):
                ps = s + int(k * step * SR); pn = int(0.18 * SR)
                m = chord[k % len(chord)] + 12
                tone = np.sign(sine(NOTE(m), t_axis(pn / SR))) * env_exp(pn, 0.05) * 0.12
                if ps + pn <= n: out[ps:ps + pn] += stereo(fft_filter(tone, hi=3500), pan=0.3 if k % 2 else -0.3)
            for k in range(int(bars_per_chord * 4)):  # soft kick on each beat
                ps = s + int(k * beat * SR); kn = int(0.25 * SR); kt = t_axis(0.25)
                kick = sine(50 * np.exp(-kt * 25) + 45, kt) * env_exp(kn, 0.08) * 0.5
                if ps + kn <= n: out[ps:ps + kn] += stereo(kick)
    out = reverb(out, 0.7, 0.3, seed)[:n]
    # seamless loop: crossfade tail into head
    xf = int(1.0 * SR); out[:xf] = out[:xf] * np.linspace(0, 1, xf)[:, None] + out[-xf:] * np.linspace(1, 0, xf)[:, None]
    return out[: n - xf]

MUSIC = {
    "ambient_pad_calm": dict(bpm=70, chords=[[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]], bars_per_chord=2, seed=101),
    "tech_pulse_120": dict(bpm=120, chords=[[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], bars_per_chord=2, seed=202, pulse=True),
    "cinematic_drone": dict(bpm=60, chords=[[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]], bars_per_chord=2, seed=303, drone=True, bars=8),
    "uplifting_corporate_100": dict(bpm=100, chords=[[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], bars_per_chord=1, seed=404, pulse=True),
}

# ---------------------------------------------------------------------- io
def write_wav(path, x):
    x = np.clip(x, -1, 1); pcm = (x * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--force", action="store_true"); ap.add_argument("--list", action="store_true")
    ap.add_argument("--only", nargs="*"); a = ap.parse_args()
    if a.list:
        print("SFX:", ", ".join(SFX)); print("MUSIC:", ", ".join(MUSIC)); return
    os.makedirs(SFX_DIR, exist_ok=True); os.makedirs(MUSIC_DIR, exist_ok=True); catalog = {"sample_rate": SR, "sfx": {}, "music": {}}
    for name, fn in SFX.items():
        p = os.path.join(SFX_DIR, name + ".wav")
        if (a.force or not os.path.exists(p)) and (not a.only or name in a.only):
            write_wav(p, fade(norm(fn(), -1.0))); print("sfx  ", name)
        catalog["sfx"][name] = {"file": os.path.relpath(p, ROOT), "seconds": round(os.path.getsize(p) / (SR * 4), 3)}
    for name, kw in MUSIC.items():
        p = os.path.join(MUSIC_DIR, name + ".flac")
        if (a.force or not os.path.exists(p)) and (not a.only or name in a.only):
            tmp = p[:-5] + ".tmp.wav"; write_wav(tmp, norm(music_bed(name, **kw), -3.0))
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-c:a", "flac", p], check=True); os.remove(tmp)
            print("music", name)
        catalog["music"][name] = {"file": os.path.relpath(p, ROOT), "bpm": kw["bpm"], "loopable": True}
    with open(os.path.join(ROOT, "assets", "audio", "catalog.json"), "w") as f:
        json.dump(catalog, f, indent=1)
    print(f"library: {len(catalog['sfx'])} sfx, {len(catalog['music'])} music beds -> assets/audio/catalog.json")

if __name__ == "__main__":
    main()
