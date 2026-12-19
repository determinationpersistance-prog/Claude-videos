"""Synthesize royalty-free sound effects into public/sfx (48kHz 16-bit WAV)."""
import sys, wave
import numpy as np
from pathlib import Path

SR = 48000
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "public/sfx")
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)

def t(d): return np.arange(int(SR * d)) / SR

def env(n, a=0.005, r=None, curve=4.0):
    x = np.linspace(0, 1, n)
    e = np.minimum(1, x / max(a / (n / SR), 1e-6))
    if r is None:
        e *= (1 - x) ** curve
    return e

def onepole_lp(x, cutoff):
    """Time-varying one-pole low-pass; cutoff may be array (Hz)."""
    cutoff = np.broadcast_to(cutoff, x.shape)
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x); s = 0.0
    for i in range(len(x)):
        s = (1 - a[i]) * x[i] + a[i] * s
        y[i] = s
    return y

def save(name, x, gain=0.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * gain
    stereo = np.stack([x, x], 1)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((stereo * 32767).astype(np.int16).tobytes())
    print("wrote", name)

# whoosh: noise band sweeping up then down, swelling envelope
d = 0.6; n = int(SR * d); x = np.linspace(0, 1, n)
noise = rng.standard_normal(n)
cut = 300 + 4500 * np.sin(np.pi * x) ** 2
w = onepole_lp(noise, cut) - onepole_lp(noise, cut * 0.25)
save("whoosh", w * np.sin(np.pi * x) ** 1.5, 0.7)

# pop: short pitched blip with fast decay
tt = t(0.12); f = 900 * np.exp(-tt * 35) + 250
ph = 2 * np.pi * np.cumsum(f) / SR
save("pop", np.sin(ph) * np.exp(-tt * 40), 0.8)

# ding: bell-ish partials
tt = t(1.2)
ding = sum(a * np.sin(2 * np.pi * fr * tt) * np.exp(-tt * dk)
           for fr, a, dk in [(1318, 1, 3), (2637, .5, 5), (3951, .25, 8), (1975, .3, 4)])
save("ding", ding * env(len(tt), 0.002, curve=0), 0.6)

# click / tick for word pops
tt = t(0.04)
save("click", rng.standard_normal(len(tt)) * np.exp(-tt * 180), 0.5)

# impact: sub thump + noise burst
tt = t(0.9); f = 120 * np.exp(-tt * 6) + 40
thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 5)
burst = onepole_lp(rng.standard_normal(len(tt)), 1800) * np.exp(-tt * 18)
save("impact", thump + 0.6 * burst, 0.85)

# riser: noise + rising tone into a hit
d = 1.2; tt = t(d); x = tt / d
f = 200 + 1600 * x ** 2
tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4
nz = onepole_lp(rng.standard_normal(len(tt)), 500 + 6000 * x ** 2)
save("riser", (tone + nz) * x ** 2, 0.6)

# glitch: stuttered bit-crushed noise/tone bursts
tt = t(0.35); sig = np.zeros(len(tt))
for k in range(6):
    s = int(len(tt) * k / 6); e = s + int(len(tt) / 6 * rng.uniform(0.4, 0.9))
    f = rng.uniform(200, 1800)
    sig[s:e] = np.sign(np.sin(2 * np.pi * f * tt[s:e])) * 0.5 + rng.standard_normal(e - s) * 0.5
sig = np.round(sig * 4) / 4
save("glitch", sig * np.exp(-tt * 3), 0.55)

# boom: deep sub drop (808-style) for kills
tt = t(1.4); f = 180 * np.exp(-tt * 9) + 42
boom = np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-tt * 2.2)
save("boom", boom, 0.9)

# flash: bright short noise swell for white-flash transitions
tt = t(0.3); x = tt / 0.3
save("flash", (rng.standard_normal(len(tt)) - onepole_lp(rng.standard_normal(len(tt)), 3000)) * np.sin(np.pi * x) ** 2, 0.5)
