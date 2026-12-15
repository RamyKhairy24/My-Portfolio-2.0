"""
Mayfair sound engine — original, royalty-free music + sound design for the social videos.

Everything here is synthesised from scratch (no samples), so the soundtrack is fully owned by Mayfair.
Usage:  python mayfair_audio.py <out_dir>
Writes one 48 kHz stereo WAV per video composition, with SFX cued to the exact animation frames.
"""
import json
import os
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48_000
FPS = 30
BPM = 100
BEAT = 60 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(7)


def f2s(frame: float) -> float:
    return frame / FPS


def midi(n: float) -> float:
    return 440.0 * 2 ** ((n - 69) / 12)


def env_adsr(n, a, d, s, r, sr=SR):
    a_, d_, r_ = int(a * sr), int(d * sr), int(r * sr)
    sus = max(0, n - a_ - d_ - r_)
    return np.concatenate([
        np.linspace(0, 1, max(a_, 1), endpoint=False) ** 1.6,
        np.linspace(1, s, max(d_, 1), endpoint=False),
        np.full(sus, s),
        np.linspace(s, 0, max(r_, 1)) ** 1.4,
    ])[:n]


def place(buf, x, t, gain=1.0, pan=0.0):
    """Mix mono or stereo x into stereo buf at time t."""
    i = int(t * SR)
    if i >= len(buf):
        return
    if x.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        x = np.stack([x * l * 1.414, x * r * 1.414], 1)
    if i < 0:
        x, i = x[-i:], 0
    n = min(len(x), len(buf) - i)
    buf[i:i + n] += x[:n] * gain


def lp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, min(fc, SR / 2 - 100), "low", fs=SR, output="sos"), x, axis=0)


def hp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, "high", fs=SR, output="sos"), x, axis=0)


def bp(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, hi], "band", fs=SR, output="sos"), x, axis=0)


def sweep_filter(x, f0, f1, kind="band", q=1.2, block=512):
    """Time-varying filter (cutoff glides exponentially from f0 to f1)."""
    if x.ndim == 2:
        return np.stack([sweep_filter(x[:, c], f0, f1, kind, q, block) for c in range(x.shape[1])], 1)
    out = np.zeros_like(x)
    nblk = int(np.ceil(len(x) / block))
    zi = None
    for b in range(nblk):
        t = b / max(nblk - 1, 1)
        fc = f0 * (f1 / f0) ** t
        if kind == "band":
            lo, hi = fc / (1 + 1 / q), min(fc * (1 + 1 / q), SR / 2 - 200)
            sos = signal.butter(2, [lo, hi], "band", fs=SR, output="sos")
        else:
            sos = signal.butter(2, min(fc, SR / 2 - 200), "low", fs=SR, output="sos")
        if zi is None or zi.shape[0] != sos.shape[0]:
            zi = np.zeros((sos.shape[0], 2))
        seg = x[b * block:(b + 1) * block]
        out[b * block:b * block + len(seg)], zi = signal.sosfilt(sos, seg, zi=zi)
    return out


def make_ir(seconds=2.8, damp=5200, seed=3):
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    decay = np.exp(-t * 6.9 / seconds)
    ir = r.standard_normal((n, 2)) * decay[:, None]
    ir = lp(ir, damp)
    ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))[:, None]  # pre-delay softness
    return ir / np.sqrt((ir ** 2).sum(0, keepdims=True))


IR = make_ir()
IR_BIG = make_ir(4.5, 4200, 9)


def reverb(x, ir=IR, wet=0.35):
    y = np.stack([signal.fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], 1)
    return x * (1 - wet) + y * wet * 2.2


# ───────────────────────────── instruments ─────────────────────────────

def supersaw(freq, dur, voices=7, detune=0.18):
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for v in range(voices):
        cents = (v - (voices - 1) / 2) / ((voices - 1) / 2) * detune * 100
        f = freq * 2 ** (cents / 1200)
        ph = rng.random()
        saw = 2 * ((f * t + ph) % 1.0) - 1
        pan = (v / (voices - 1)) * 2 - 1
        out[:, 0] += saw * np.cos((pan + 1) * np.pi / 4)
        out[:, 1] += saw * np.sin((pan + 1) * np.pi / 4)
    return out / voices


def pad_chord(notes, dur, bright=1.0):
    n = int(dur * SR)
    out = np.zeros((n, 2))
    for m in notes:
        out += supersaw(midi(m), dur) * 0.5
        out += supersaw(midi(m + 12), dur, voices=3) * 0.12 * bright
    t = np.arange(n) / SR
    cutoff = 900 + 900 * bright + 350 * np.sin(2 * np.pi * 0.11 * t)
    # piecewise filter for a breathing pad
    out = sweep_filter(out, cutoff[0], cutoff[-1], kind="low")
    out = lp(out, 2600 + 1400 * bright)
    return out * env_adsr(n, 1.1, 0.5, 0.85, 1.6)[:, None] / max(1, len(notes) ** 0.5)


def fm_bell(freq, dur=2.2, ratio=3.5, index=2.4, bright=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    idx = index * bright * np.exp(-t * 5.5)
    mod = np.sin(2 * np.pi * freq * ratio * t) * idx
    car = np.sin(2 * np.pi * freq * t + mod)
    car += 0.25 * np.sin(2 * np.pi * freq * 2.001 * t) * np.exp(-t * 7)
    return car * np.exp(-t * 2.6) * np.minimum(1, t / 0.004)


def sub(freq, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * freq * t) + 0.18 * np.sin(4 * np.pi * freq * t)
    return np.tanh(1.4 * x) * env_adsr(n, 0.006, 0.12, 0.7, 0.12)


def kick(level=1.0):
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 46 + 95 * np.exp(-t * 32)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 7.5)
    click = hp(rng.standard_normal(n), 3000) * np.exp(-t * 180) * 0.25
    return np.tanh(1.6 * (body + click)) * level


def hat(open_=False):
    n = int((0.22 if open_ else 0.05) * SR)
    t = np.arange(n) / SR
    x = hp(rng.standard_normal(n), 7500, 4)
    return x * np.exp(-t * (14 if open_ else 70)) * 0.5


def clap():
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 900, 3200)
    e = np.zeros(n)
    for d in (0, 0.011, 0.022):
        i = int(d * SR)
        e[i:] += np.exp(-(t[: n - i]) * 38)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.4
    return (x * e * 0.6 + tone) * 0.55


def shaker():
    n = int(0.06 * SR)
    t = np.arange(n) / SR
    return bp(rng.standard_normal(n), 5000, 11000) * np.sin(np.pi * t / t[-1]) * 0.18


# ─────────────────────────────── SFX ───────────────────────────────

def whoosh(dur=0.7, up=True, level=1.0):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    x = rng.standard_normal(n)
    y = sweep_filter(x, 260 if up else 5200, 5200 if up else 260, "band", q=1.6)
    shape = np.sin(np.pi * t ** (0.65 if up else 1.4)) ** 2
    y = y * shape
    pan = np.linspace(-0.6, 0.6, n) if up else np.linspace(0.6, -0.6, n)
    st = np.stack([y * np.cos((pan + 1) * np.pi / 4), y * np.sin((pan + 1) * np.pi / 4)], 1) * 1.4
    return st / (np.abs(st).max() + 1e-9) * 0.55 * level


def impact(level=1.0):
    n = int(2.2 * SR)
    t = np.arange(n) / SR
    f = 38 + 70 * np.exp(-t * 9)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    thump = lp(rng.standard_normal(n), 900) * np.exp(-t * 22) * 0.6
    air = hp(rng.standard_normal(n), 4000) * np.exp(-t * 9) * 0.06
    x = np.tanh(1.3 * (boom + thump)) + air
    return x * 0.8 * level


def shimmer(level=1.0, base=74):
    """Crystalline sparkle for the gold light-sweeps."""
    n = int(2.6 * SR)
    out = np.zeros((n, 2))
    notes = [base + 12, base + 19, base + 24, base + 28, base + 31, base + 36]
    for k, m in enumerate(notes):
        d = 0.045 * k + rng.random() * 0.02
        b = fm_bell(midi(m), 2.0, ratio=2.0 + rng.random(), index=1.2) * (0.5 / (1 + k * 0.25))
        pan = rng.uniform(-0.8, 0.8)
        place(out, b, d, 1.0, pan)
    sh = hp(rng.standard_normal(n), 9000) * np.exp(-np.arange(n) / SR * 4) * 0.05
    out += sh[:, None]
    return reverb(out, IR_BIG, 0.5) * 0.5 * level


def tick(level=1.0):
    n = int(0.06 * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 120) + hp(rng.standard_normal(n), 5000) * np.exp(-t * 300) * 0.4
    return x * 0.35 * level


def pop(level=1.0):
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    f = 520 + 520 * (1 - np.exp(-t * 40))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 26)
    return x * 0.4 * level


def riser(dur=2.0, level=1.0):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    x = sweep_filter(rng.standard_normal(n), 300, 9000, "band", q=1.0) * t ** 2.2
    tone = np.sin(2 * np.pi * np.cumsum(200 + 900 * t ** 2) / SR) * t ** 3 * 0.25
    y = (x / (np.abs(x).max() + 1e-9) * 0.5 + tone)
    return np.stack([y, y], 1) * level


# ─────────────────────────────── music ───────────────────────────────

# D minor lounge: Dm9 · Bbmaj9 · Gm9 · A7sus4 (two bars each)
CHORDS = [
    (50, [62, 65, 69, 72, 76]),
    (46, [58, 62, 65, 69, 72]),
    (43, [55, 58, 62, 65, 69]),
    (45, [57, 62, 64, 67, 71]),
]


def music(duration, groove_in, groove_out, seed=0, bell_in=0.8):
    """Full arrangement. groove_in/out = seconds where drums+bass enter/leave."""
    r = np.random.default_rng(seed)
    n = int((duration + 3.0) * SR)
    pads, bells, bass, drums = (np.zeros((n, 2)) for _ in range(4))
    chord_len = 2 * BAR
    t = 0.0
    ci = seed % len(CHORDS)
    while t < duration + 1:
        root, notes = CHORDS[ci % len(CHORDS)]
        bright = 0.55 + 0.45 * min(1, max(0, (t - groove_in + 2) / 4))
        place(pads, pad_chord(notes[:4], chord_len + 1.4, bright), t, 0.36)
        # arpeggiated bells (sparse, humanised)
        pattern = r.permutation([0, 2, 3, 5, 6, 8, 10, 11, 13, 14])[:7]
        for step in sorted(pattern):
            bt = t + step * BEAT / 2
            if bt < bell_in or bt > duration - 0.3:
                continue
            m = notes[r.integers(0, len(notes))] + (12 if r.random() < 0.35 else 0)
            place(bells, fm_bell(midi(m), 2.2, bright=0.7 + 0.3 * r.random()), bt + r.normal(0, 0.006), 0.2 + 0.08 * r.random(), r.uniform(-0.6, 0.6))
        # bass + drums
        for beat in range(8):
            bt = t + beat * BEAT
            if groove_in <= bt < groove_out:
                if beat % 2 == 0:
                    place(bass, sub(midi(root - 12 + (12 if beat == 6 else 0)), BEAT * 0.9), bt, 0.5)
                place(bass, sub(midi(root - 12), BEAT * 0.35), bt + BEAT * 0.75, 0.28)
                place(drums, kick(), bt, 0.62)
                place(drums, hat(open_=beat % 2 == 1), bt + BEAT / 2, 0.28, 0.25)
                if beat % 2 == 1:
                    place(drums, clap(), bt, 0.32, -0.1)
                for s16 in range(4):
                    place(drums, shaker(), bt + s16 * BEAT / 4 + 0.004, 0.5 + 0.3 * (s16 % 2), -0.35)
        t += chord_len
        ci += 1

    # sidechain pump from the kick grid
    sc = np.ones(n)
    k = np.arange(int(BEAT * SR)) / SR
    duck = 1 - 0.55 * np.exp(-k * 9)
    b = groove_in
    while b < groove_out:
        i = int(b * SR)
        m = min(len(duck), n - i)
        if m > 0:
            sc[i:i + m] = np.minimum(sc[i:i + m], duck[:m])
        b += BEAT
    # carve the low-mids so pads sit behind the bells instead of muddying the mix
    pads = pads - 0.55 * bp(pads, 280, 720) - 0.3 * bp(pads, 120, 280)
    pads *= sc[:, None]
    bass *= sc[:, None] ** 0.5

    mix = reverb(pads, IR_BIG, 0.45) + reverb(bells, IR, 0.5) + bass + reverb(drums, IR, 0.12)
    return mix


# ───────────────────────────── per-video cues ─────────────────────────────

def master(x, duration):
    n = int(duration * SR)
    x = x[:n]
    x = hp(x, 28)
    x = x + 0.3 * hp(x, 6500)  # air / sparkle shelf for phone speakers
    # fade out the last 1.2s
    f = int(1.2 * SR)
    x[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    x[: int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))[:, None]
    peak = np.abs(x).max() + 1e-9
    x = x / peak * 0.95
    x = np.tanh(x * 1.25) / np.tanh(1.25)  # gentle glue / limiting
    rms = np.sqrt((x ** 2).mean())
    target = 10 ** (-17.5 / 20)  # ≈ -14 LUFS integrated: matches Instagram/TikTok normalisation
    x *= min(target / (rms + 1e-9), 0.98 / (np.abs(x).max() + 1e-9))
    return np.clip(x, -0.99, 0.99)


def render_product(duration_f=390, seed=0):
    dur = f2s(duration_f)
    mus = music(dur, groove_in=f2s(40), groove_out=f2s(322), seed=seed)
    fx = np.zeros_like(mus)
    place(fx, impact(0.55), f2s(2))
    place(fx, whoosh(0.9, True, 0.8), f2s(4))
    place(fx, shimmer(0.9), f2s(60))
    place(fx, whoosh(0.8, True, 0.65), f2s(122))
    place(fx, whoosh(0.8, False, 0.55), f2s(222))
    place(fx, pop(0.7), f2s(264))
    place(fx, shimmer(0.7, 79), f2s(274))
    place(fx, riser(f2s(32), 0.55), f2s(298))
    place(fx, impact(1.0), f2s(330))
    place(fx, shimmer(0.8, 81), f2s(338))
    return master(mus * 0.62 + reverb(fx, IR, 0.18), dur)


def render_launch():
    dur = f2s(852)
    mus = music(dur, groove_in=f2s(214), groove_out=f2s(756), seed=11, bell_in=0.4)
    fx = np.zeros_like(mus)
    place(fx, impact(0.9), f2s(2))
    place(fx, shimmer(0.6), f2s(22))
    place(fx, whoosh(0.8, True, 0.9), f2s(58))
    place(fx, shimmer(0.8), f2s(126))
    place(fx, pop(0.5), f2s(104))
    place(fx, shimmer(0.6, 79), f2s(186))
    place(fx, whoosh(0.8, True, 0.9), f2s(208))
    for i in range(1, 10):
        place(fx, tick(0.9), f2s(214 + 56 + i * 18))
    place(fx, whoosh(0.8, True, 0.9), f2s(452))
    for k, fr in enumerate((472, 481, 490)):
        place(fx, whoosh(0.45, k % 2 == 0, 0.5), f2s(fr), 1.0, (-0.5, 0.5, -0.5)[k])
    place(fx, whoosh(0.8, True, 0.9), f2s(588))
    place(fx, whoosh(1.1, True, 0.6), f2s(598))
    for fr, pan in ((654, -0.5), (672, 0.5), (690, -0.5)):
        place(fx, pop(0.9), f2s(fr), 1.0, pan)
    place(fx, riser(f2s(60), 0.7), f2s(702))
    place(fx, impact(1.0), f2s(762))
    place(fx, shimmer(0.9, 81), f2s(770))
    return master(mus * 0.62 + reverb(fx, IR, 0.18), dur)


def render_collection(n, per, seed):
    intro, grid, outro = 66, 96, 72
    total = intro + n * per + grid + outro
    dur = f2s(total)
    grid_start = intro + n * per
    outro_start = grid_start + grid
    mus = music(dur, groove_in=f2s(intro - 6), groove_out=f2s(outro_start - 8), seed=seed)
    fx = np.zeros_like(mus)
    place(fx, impact(0.6), f2s(2))
    place(fx, whoosh(0.8, True, 0.7), f2s(12))
    for i in range(n):
        place(fx, tick(0.8), f2s(intro + i * per))
        place(fx, shimmer(0.35, 74 + (i % 3) * 5), f2s(intro + i * per + round(per * 0.4)))
    place(fx, whoosh(0.9, True, 0.8), f2s(grid_start - 10))
    for i in range(n):
        place(fx, pop(0.25), f2s(grid_start + 4 + i * 2.2), 1.0, ((i % 4) - 1.5) / 2)
    place(fx, riser(f2s(40), 0.6), f2s(outro_start - 40))
    place(fx, impact(1.0), f2s(outro_start))
    place(fx, shimmer(0.8, 81), f2s(outro_start + 8))
    return master(mus * 0.62 + reverb(fx, IR, 0.18), dur)


if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    products = json.load(open(os.path.join(os.path.dirname(__file__), "..", "src", "products.json"), encoding="utf8"))
    jobs = {"launch": render_launch}
    superknit = [p for p in products if p["collection"] == "superknit"]
    sport = [p for p in products if p["collection"] == "sport"]
    jobs["collection-superknit"] = lambda: render_collection(len(superknit), 22, 3)
    jobs["collection-sport"] = lambda: render_collection(len(sport), 34, 5)
    for i, p in enumerate(products):
        jobs[f"product-{p['slug']}"] = (lambda s=i: render_product(390, seed=s))
    only = set(sys.argv[2].split(",")) if len(sys.argv) > 2 else None
    for name, fn in jobs.items():
        if only and name not in only:
            continue
        x = fn()
        wavfile.write(os.path.join(out, f"{name}.wav"), SR, (x * 32767).astype(np.int16))
        print("audio", name, f"{len(x) / SR:.1f}s", flush=True)
