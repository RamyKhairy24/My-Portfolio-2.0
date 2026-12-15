"""
Ramy's Universe — original soundtrack for the 30 s launch film.

Synthesised from scratch with the shared engine (engine.py: supersaw pads, FM bells, sub, drums,
whooshes, risers, impacts, reverb, mastering), so the music is fully owned and royalty-free.
120 BPM, A minor (Am · F · C · G). Every hit is cued to the film's frames (see src/Launch.tsx → T).

usage: python audio/score.py out/audio
"""
import os
import sys

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import (  # noqa: E402
    music as lounge,
    IR, IR_BIG, SR, bp, clap, env_adsr, fm_bell, hat, hp, impact, kick, lp, midi, pad_chord, place, pop,
    reverb, riser, shaker, shimmer, sub, supersaw, tick, whoosh, master, rng, sweep_filter,
)

FPS = 30
BEAT = 0.5          # 120 BPM
BAR = 4 * BEAT
DUR = 30.0
f = lambda frame: frame / FPS  # noqa: E731

# film cue points (frames) — keep in sync with T in src/Launch.tsx
BANG, WEB, QST, MORE, WALL, TUT, BRAND, FILMS, PORTAL = 60, 150, 270, 360, 450, 510, 570, 660, 750
OUTRO = PORTAL

# A minor: Am(add9) · Fmaj7 · C(add9) · G6 — one chord per bar
CHORDS = [
    (45, [57, 60, 64, 71]),
    (41, [57, 60, 64, 65]),
    (48, [55, 60, 64, 62 + 12]),
    (43, [55, 59, 62, 64]),
]


def stab(notes, dur=0.22, bright=1.0):
    n = int(dur * SR)
    out = np.zeros((n, 2))
    for m in notes:
        out += supersaw(midi(m), dur, voices=5, detune=0.14) * 0.5
    out = lp(out, 2400 + 2600 * bright)
    return out * env_adsr(n, 0.004, 0.08, 0.35, 0.08)[:, None] / len(notes) ** 0.5


def pluck(freq, dur=0.32):
    x = fm_bell(freq, dur, ratio=2.0, index=1.6, bright=1.2)
    return x * np.exp(-np.arange(len(x)) / SR * 6)


def crash(level=1.0):
    n = int(2.4 * SR)
    t = np.arange(n) / SR
    x = hp(rng.standard_normal(n), 3500) * np.exp(-t * 2.2) * 0.35
    return np.stack([x, np.roll(x, 300)], 1) * level


def reverse_swell(dur=1.6, level=1.0):
    x = crash(1.0)[: int(dur * SR)][::-1]
    return x * level


def build():
    n = int((DUR + 3) * SR)
    pads, bells, bass, drums, synth = (np.zeros((n, 2)) for _ in range(5))

    # ── pads: one chord per bar; dark for the hook, bright once the web apps begin
    t = 0.0
    ci = 0
    while t < f(PORTAL):
        root, notes = CHORDS[ci % 4]
        bright = 0.15 if t < f(BANG) else 0.6 if t < f(WEB) else 0.4 if f(PORTAL) - 2 < t else 1.0
        place(pads, pad_chord(notes, BAR + 1.2, bright), t, 0.34 if t >= f(BANG) else 0.22)
        t += BAR
        ci += 1

    # intro heartbeat + title arpeggio
    for k in range(4):
        place(bass, sub(midi(33), 0.35), k * BEAT, 0.35 + k * 0.05)
    arp = [69, 72, 76, 79, 81, 79, 76, 72]
    tt, k = f(BANG) + 0.25, 0
    while tt < f(WEB) - 0.1:
        place(bells, fm_bell(midi(arp[k % 8]), 1.6, bright=0.8), tt, 0.16, ((k % 4) - 1.5) / 2.5)
        tt += BEAT / 2
        k += 1

    def groove(start, end, energy=1.0):
        b, tt = 0, start
        while tt < end - 1e-6:
            root, notes = CHORDS[int(round(tt / BAR)) % 4]
            place(drums, kick(), tt, 0.7)
            if b % 2 == 1:
                place(drums, clap(), tt, 0.42, -0.05)
            place(drums, hat(open_=b % 2 == 1), tt + BEAT / 2, 0.3, 0.3)
            for s16 in range(4):
                if energy > 1.05 or s16 % 2:
                    place(drums, shaker(), tt + s16 * BEAT / 4 + 0.003, 0.55, -0.35)
            place(bass, sub(midi(root - 12), BEAT * 0.55), tt, 0.5)
            place(bass, sub(midi(root), BEAT * 0.25), tt + BEAT * 0.5, 0.22)
            place(synth, stab(notes, 0.2, energy), tt + BEAT / 2, 0.32 * energy)
            for s16 in range(4):
                m = notes[(b * 4 + s16) % len(notes)] + 12
                place(synth, pluck(midi(m)), tt + s16 * BEAT / 4, 0.09 * energy, ((s16 % 2) - 0.5) * 0.8)
            tt += BEAT
            b += 1

    groove(f(WEB), f(WALL), 1.0)            # the web apps
    groove(f(WALL), f(FILMS) + 60 / FPS, 1.15)  # lift from the product wall through brand
    sections = [(f(WEB), f(FILMS) + 2.0)]

    sc = np.ones(n)
    kk = np.arange(int(BEAT * SR)) / SR
    duck = 1 - 0.6 * np.exp(-kk * 10)
    for a_, b_ in sections:
        tt = a_
        while tt < b_:
            i = int(tt * SR)
            m = min(len(duck), n - i)
            sc[i:i + m] = np.minimum(sc[i:i + m], duck[:m])
            tt += BEAT
    pads = pads - 0.5 * bp(pads, 260, 700)
    pads *= sc[:, None]
    synth *= sc[:, None] ** 0.6
    bass *= sc[:, None] ** 0.4

    # outro: resolving Am(add9) swell + slow bells
    place(pads, pad_chord([57, 60, 64, 71, 76], 5.5, 1.0), f(OUTRO), 0.5)
    place(bass, sub(midi(33), 3.0), f(OUTRO), 0.55)
    for k2, m in enumerate([81, 84, 88, 93, 88, 84, 88]):
        place(bells, fm_bell(midi(m), 2.2, bright=0.9), f(OUTRO) + 0.5 + k2 * 0.3, 0.14, ((k2 % 3) - 1) * 0.5)

    music = reverb(pads, IR_BIG, 0.45) + reverb(bells, IR_BIG, 0.5) + bass + reverb(drums, IR, 0.1) + reverb(synth, IR, 0.28)

    fx = np.zeros((n, 2))
    place(fx, riser(f(BANG) - 0.4, 0.75), 0.4)
    place(fx, impact(1.0), f(BANG))
    place(fx, crash(0.8), f(BANG))
    place(fx, whoosh(0.9, True, 0.7), f(BANG) + 0.05)
    place(fx, shimmer(0.9), f(BANG) + 0.5)
    place(fx, reverse_swell(1.2, 0.6), f(WEB) - 1.2)
    place(fx, impact(0.75), f(WEB))                                  # the beat drops on the web apps
    for i in range(len("mayfairstrap.com")):                         # typing the address
        place(fx, tick(0.45), f(WEB + 4 + i * 1.1), 1.0, ((i % 3) - 1) * 0.3)
    place(fx, whoosh(0.6, True, 0.8), f(WEB + 26))                   # dive into the laptop
    for i, fr in enumerate((62, 70, 78)):
        place(fx, pop(0.6), f(WEB + fr), 1.0, (i - 1) * 0.5)
    place(fx, whoosh(0.5, True, 0.8), f(QST) - 0.2)
    place(fx, whoosh(0.5, False, 0.7), f(QST + 40))                  # EN ⇄ AR flip
    place(fx, shimmer(0.5, 79), f(QST + 52))
    for i, fr in enumerate((20, 28, 44)):
        place(fx, tick(0.7), f(QST + fr), 1.0, (i - 1) * 0.5)
    place(fx, whoosh(0.6, True, 0.8), f(MORE) - 0.15)                # diagonal wipe
    place(fx, impact(0.6), f(WALL))                                  # the wall of live products
    place(fx, crash(0.5), f(WALL))
    for i in range(4):
        place(fx, pop(0.5), f(WALL + 4 + i * 4), 1.0, ((i % 2) - 0.5))
    place(fx, whoosh(0.5, True, 0.7), f(TUT) - 0.15)
    for fr in (14, 22):
        place(fx, tick(0.7), f(TUT + fr))
    place(fx, whoosh(0.5, False, 0.7), f(BRAND) - 0.15)
    place(fx, shimmer(0.6, 79), f(BRAND + 26))                       # logo shine
    for i, fr in enumerate((40, 48, 56)):
        place(fx, whoosh(0.35, i % 2 == 0, 0.45), f(BRAND + fr), 1.0, (i - 1) * 0.6)
    place(fx, whoosh(0.5, True, 0.8), f(FILMS) - 0.15)
    place(fx, shimmer(0.7, 84), f(FILMS + 26))                       # Vice City Vibes title
    place(fx, riser(2.0, 0.9), f(PORTAL) - 2.0)                      # pulled into the portal
    place(fx, whoosh(0.9, False, 0.8), f(PORTAL) - 0.9)
    place(fx, impact(1.0), f(PORTAL))
    place(fx, crash(0.7), f(PORTAL))
    place(fx, shimmer(1.0, 81), f(PORTAL) + 0.2)
    place(fx, pop(0.8), f(PORTAL + 50))                              # CTA
    place(fx, shimmer(0.5, 86), f(PORTAL + 56))

    return master(music * 0.6 + reverb(fx, IR, 0.15), DUR)


def build_tutorial(frames=822, intro=60, per=84, steps=8):
    """Calm background score for the tutorial, with a soft click on every step."""
    dur = frames / FPS
    mus = lounge(dur, groove_in=intro / FPS, groove_out=(intro + steps * per) / FPS, seed=4, bell_in=0.3)
    fx = np.zeros_like(mus)
    place(fx, shimmer(0.5), 0.3)
    for k in range(steps):
        place(fx, tick(0.55), (intro + k * per + 44) / FPS)          # the cursor click
        place(fx, whoosh(0.35, True, 0.25), (intro + k * per) / FPS)  # screen change
    place(fx, shimmer(0.7, 81), (intro + steps * per + 6) / FPS)
    return master(mus * 0.5 + reverb(fx, IR, 0.15), dur)


def braam(level=1.0, dur=3.2):
    """Cinematic low brass hit: detuned saws on A, opening filter, saturated, long tail."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros((n, 2))
    for m in (33, 40, 45, 52):
        x += supersaw(midi(m), dur, voices=7, detune=0.22) * (1.0 if m < 46 else 0.5)
    x = sweep_filter(x, 180, 2400, kind="low")
    x = np.tanh(x * 2.2) * np.exp(-t * 0.9)[:, None] * np.minimum(1, t / 0.03)[:, None]
    return reverb(x, IR_BIG, 0.35) * 0.55 * level


def air(dur=4.0, level=1.0):
    """Wind rushing past — the fall through the atmosphere."""
    n = int(dur * SR)
    tt = np.linspace(0, 1, n)
    x = sweep_filter(rng.standard_normal((n, 2)), 300, 2200, "band", q=0.7)
    return x / (np.abs(x).max() + 1e-9) * (np.sin(np.pi * tt) ** 1.5)[:, None] * 0.6 * level


def build_earth():
    """Score for the 'From Alexandria' Earth-zoom ad (cues in frames, see src/EarthAd.tsx → E)."""
    RISE, DIVE, CITY, REACH, WARP, OUT = 90, 270, 420, 540, 720, 790
    n = int((DUR + 3) * SR)
    pads, bells, bass, drums, synth, fx = (np.zeros((n, 2)) for _ in range(6))
    # dark drone + heartbeat under the cold open
    place(pads, pad_chord([33, 45, 52, 57], f(RISE) + 1.5, 0.05), 0, 0.5)
    for k in range(3):
        place(bass, sub(midi(33), 0.4), 0.2 + k * 1.0, 0.45)
        place(bass, sub(midi(33), 0.3), 0.45 + k * 1.0, 0.3)
    place(fx, riser(f(RISE) - 0.6, 0.55), 0.6)
    # sunrise: the braam + light
    place(fx, braam(1.0), f(RISE))
    place(fx, impact(0.8), f(RISE))
    place(fx, shimmer(0.7, 76), f(RISE) + 0.3)
    # orbit: evolving pads (Am · F · C · G at half speed) with sparse bells
    t, ci = f(RISE), 0
    while t < f(REACH):
        root, notes = CHORDS[ci % 4]
        place(pads, pad_chord(notes, 2 * BAR + 1.0, 0.55 if t < f(DIVE) else 0.8), t, 0.34)
        place(bass, sub(midi(root - 12), 2 * BAR * 0.9), t, 0.22)
        t += 2 * BAR
        ci += 1
    for k in range(10):
        place(bells, fm_bell(midi([81, 76, 84, 79, 88][k % 5]), 2.4, bright=0.7), f(RISE) + 1.2 + k * 0.55, 0.1, ((k % 3) - 1) * 0.6)
    # coordinates ticking while the target locks
    for k in range(int((f(DIVE + 90) - f(RISE + 40)) / 0.25)):
        place(fx, tick(0.35 if k % 4 else 0.6), f(RISE + 40) + k * 0.25, 1.0, 0.4 if k % 2 else -0.4)
    # the dive: wind, cloud rush, level whooshes
    place(fx, reverse_swell(1.2, 0.5), f(DIVE) - 1.2)
    place(fx, whoosh(1.0, False, 0.8), f(DIVE))
    place(fx, air(f(CITY) - f(DIVE) + 0.6, 0.9), f(DIVE))
    place(fx, whoosh(1.2, True, 0.9), f(DIVE + 38))
    for fr in (DIVE + 90, DIVE + 120, CITY - 12):
        place(fx, whoosh(0.6, True, 0.5), f(fr))
    # Alexandria: the pin lands
    place(fx, impact(1.0), f(CITY + 34))
    place(fx, crash(0.5), f(CITY + 34))
    place(fx, shimmer(0.9, 81), f(CITY + 40))
    place(fx, pop(0.8), f(CITY + 58))
    place(pads, pad_chord([57, 60, 64, 71, 76], 4.5, 1.0), f(CITY + 34), 0.32)
    # the reach: pull back + pulse
    place(fx, whoosh(1.0, True, 0.9), f(REACH + 20))
    place(fx, air(1.6, 0.6), f(REACH + 30))
    tt, b = f(REACH + 40), 0
    while tt < f(WARP):
        root, notes = CHORDS[int(round(tt / BAR)) % 4]
        place(drums, kick(0.9), tt, 0.6)
        if b % 2 == 1:
            place(drums, clap(), tt, 0.3)
        place(drums, hat(), tt + BEAT / 2, 0.22, 0.3)
        place(bass, sub(midi(root - 12), BEAT * 0.6), tt, 0.42)
        for s16 in range(4):
            place(synth, pluck(midi(notes[(b * 4 + s16) % 4] + 12)), tt + s16 * BEAT / 4, 0.07, ((s16 % 2) - 0.5) * 0.8)
        tt += BEAT
        b += 1
    for d in (70, 84, 96):  # arcs and cards
        place(fx, whoosh(0.5, True, 0.5), f(REACH + d))
        place(fx, pop(0.6), f(REACH + d + 26))
    # warp out to the universe
    place(fx, riser(1.4, 0.8), f(WARP) - 1.0)
    place(fx, whoosh(1.4, True, 1.0), f(WARP))
    place(fx, reverse_swell(1.0, 0.6), f(OUT) - 1.0)
    # finale
    place(fx, braam(0.8, 3.6), f(OUT))
    place(fx, impact(0.9), f(OUT))
    place(fx, shimmer(1.0, 81), f(OUT) + 0.2)
    place(fx, pop(0.8), f(OUT + 50))
    place(pads, pad_chord([57, 60, 64, 71, 76], 4.0, 1.0), f(OUT), 0.5)
    place(bass, sub(midi(33), 3.0), f(OUT), 0.5)
    for k2, m in enumerate([81, 84, 88, 93, 88]):
        place(bells, fm_bell(midi(m), 2.2, bright=0.9), f(OUT) + 0.6 + k2 * 0.3, 0.13, ((k2 % 3) - 1) * 0.5)
    pads = pads - 0.45 * bp(pads, 260, 700)
    mix = reverb(pads, IR_BIG, 0.5) + reverb(bells, IR_BIG, 0.55) + bass + reverb(drums, IR, 0.12) + reverb(synth, IR, 0.3)
    return master(mix * 0.6 + reverb(fx, IR, 0.12), DUR)


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "out/audio"
    os.makedirs(out, exist_ok=True)
    only = sys.argv[2] if len(sys.argv) > 2 else "launch,tutorial,earth"
    for name, fn in (("launch", build), ("tutorial", build_tutorial), ("earth", build_earth)):
        if name not in only.split(","):
            continue
        x = fn()
        wavfile.write(os.path.join(out, f"{name}.wav"), SR, (x * 32767).astype(np.int16))
        print("audio", name, f"{len(x) / SR:.1f}s")
