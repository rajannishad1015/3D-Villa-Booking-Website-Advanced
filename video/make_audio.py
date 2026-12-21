"""
Synthesizes a lush, broadcast-quality 60.0s stereo soundtrack + realistic SFX
for Villa Soleil's 60-second LinkedIn architectural showcase video.
Pure NumPy + SciPy synthesis at 48 kHz — zero external copyrighted assets.
"""
import os
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 48000
DUR = 60.0
N = int(SR * DUR)
t = np.linspace(0.0, DUR, N, endpoint=False, dtype=np.float64)
rng = np.random.default_rng(2026)

def bp(sig, lo, hi, order=3):
    sos = butter(order, [lo / (SR * 0.5), hi / (SR * 0.5)], btype="band", output="sos")
    return sosfilt(sos, sig)

def lp(sig, cutoff, order=3):
    sos = butter(order, cutoff / (SR * 0.5), btype="low", output="sos")
    return sosfilt(sos, sig)

def hp(sig, cutoff, order=3):
    sos = butter(order, cutoff / (SR * 0.5), btype="high", output="sos")
    return sosfilt(sos, sig)

def pink_noise(n):
    white = rng.standard_normal(n)
    b = np.array([0.049922035, -0.095993537, 0.050612699, -0.004408786])
    a = np.array([1.0, -2.494956002, 2.017265875, -0.522189400])
    from scipy.signal import lfilter
    y = lfilter(b, a, white)
    return y / (np.std(y) + 1e-8)

def env_window(start, end, fade_in=1.2, fade_out=1.2):
    w = np.zeros(N, dtype=np.float64)
    i0 = max(0, int(start * SR))
    i1 = min(N, int(end * SR))
    if i1 <= i0:
        return w
    w[i0:i1] = 1.0
    fi = min(int(fade_in * SR), (i1 - i0) // 2)
    fo = min(int(fade_out * SR), (i1 - i0) // 2)
    if fi > 0:
        w[i0:i0 + fi] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fi))
    if fo > 0:
        w[i1 - fo:i1] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, fo))
    return w

def add_stereo_delay(sig_l, sig_r, delay_s=0.38, fb=0.36, mix=0.28):
    d = int(delay_s * SR)
    out_l = sig_l.copy()
    out_r = sig_r.copy()
    buf_l = np.zeros(N)
    buf_r = np.zeros(N)
    buf_l[d:] = sig_l[:-d] * fb
    buf_r[d:] = sig_r[:-d] * fb
    # ping-pong reflection
    out_l += buf_r * mix
    out_r += buf_l * mix
    d2 = int(delay_s * 1.9 * SR)
    if d2 < N:
        out_l[d2:] += sig_l[:-d2] * (fb * fb * mix * 0.7)
        out_r[d2:] += sig_r[:-d2] * (fb * fb * mix * 0.7)
    return out_l, out_r

# === 1. AMBIENT LUXURY CINEMATIC PAD SCORE ===
chords = [
    (0.0,  8.5,  [174.61, 220.00, 261.63, 329.63, 392.00]),  # Fmaj9
    (8.0,  16.5, [146.83, 220.00, 261.63, 329.63, 349.23]),  # Dm9
    (16.0, 24.5, [116.54, 174.61, 220.00, 293.66, 349.23]),  # Bbmaj7
    (24.0, 32.5, [130.81, 196.00, 246.94, 293.66, 329.63]),  # Cmaj9 (Golden Hour lift!)
    (32.0, 40.5, [110.00, 164.81, 220.00, 261.63, 329.63]),  # Am7
    (40.0, 49.0, [98.00,  146.83, 196.00, 233.08, 293.66]),  # Gm9 (Twilight warmth)
    (48.5, 55.2, [130.81, 174.61, 233.08, 293.66, 349.23]),  # C9sus4 swell
    (54.5, 60.0, [174.61, 220.00, 261.63, 329.63, 392.00]),  # Fmaj9 serene resolve
]

pad_l = np.zeros(N)
pad_r = np.zeros(N)

for start, end, freqs in chords:
    w = env_window(start, end, fade_in=1.8, fade_out=2.2)
    idx = np.where(w > 0)[0]
    tt = t[idx]
    cl = np.zeros(len(idx))
    cr = np.zeros(len(idx))
    for k, f in enumerate(freqs):
        # Warm analog chorus detune + gentle vibrato
        det = 0.0028 * (k - 2)
        lfo = 1.0 + 0.0016 * np.sin(2 * np.pi * (0.28 + 0.05 * k) * tt + k)
        s_l = np.sin(2 * np.pi * f * (1 - det) * tt * lfo) + 0.25 * np.sin(4 * np.pi * f * tt)
        s_r = np.sin(2 * np.pi * f * (1 + det) * tt * lfo) + 0.25 * np.sin(4 * np.pi * f * tt + 0.4)
        gain = 0.28 if k == 0 else 0.14
        pan = 0.35 + 0.30 * (k / max(1, len(freqs) - 1))
        cl += s_l * gain * (1.0 - pan * 0.5)
        cr += s_r * gain * (0.5 + pan * 0.5)
    pad_l[idx] += cl * w[idx]
    pad_r[idx] += cr * w[idx]

# Smooth breathing low-pass filter on pads
pad_l = lp(pad_l, 1150, 3)
pad_r = lp(pad_r, 1150, 3)

# Warm cinematic sub-bass swell (builds into Night Pullback around 49–55s)
sub_freq = np.where(t < 40, 58.27, np.where(t < 49, 49.00, 43.65))
sub_phase = 2 * np.pi * np.cumsum(sub_freq) / SR
sub = np.sin(sub_phase) * 0.11
sub *= env_window(2.0, 58.5, 4.0, 3.5)
sub *= 0.65 + 0.55 * env_window(47.0, 55.5, 2.5, 2.2)

# === 2. DELICATE FELT-PIANO ARPEGGIOS & MELODY ===
def felt_piano_note(freq, dur=3.2, amp=0.16):
    ns = int(dur * SR)
    tt = np.linspace(0, dur, ns, endpoint=False)
    env = np.exp(-tt * 1.45) * (1.0 - np.exp(-tt * 55.0))
    tone = (
        np.sin(2 * np.pi * freq * tt)
        + 0.36 * np.sin(4 * np.pi * freq * tt) * np.exp(-tt * 1.2)
        + 0.14 * np.sin(6 * np.pi * freq * tt) * np.exp(-tt * 2.5)
        + 0.04 * np.sin(8 * np.pi * freq * tt) * np.exp(-tt * 4.0)
    )
    return tone * env * amp

piano_l = np.zeros(N)
piano_r = np.zeros(N)

melody_events = [
    # Act 1: Opening reveal
    (1.2, 349.23, 3.4, 0.12, 0.42), (2.6, 440.00, 3.0, 0.13, 0.58),
    (4.0, 523.25, 3.4, 0.14, 0.48), (5.8, 659.25, 3.6, 0.13, 0.64),
    # Act 2: Pool glide
    (8.6, 587.33, 3.2, 0.13, 0.38), (10.2, 523.25, 2.8, 0.11, 0.60),
    (11.8, 440.00, 3.0, 0.12, 0.45), (13.4, 523.25, 3.2, 0.13, 0.55),
    # Act 3: Loggia & sliding doors
    (16.5, 466.16, 3.0, 0.13, 0.36), (18.1, 523.25, 2.8, 0.12, 0.62),
    (19.6, 587.33, 3.2, 0.14, 0.50), (21.5, 698.46, 3.4, 0.13, 0.44),
    # Act 4: Rooftop Hydro-Spa (Golden Hour lift!)
    (24.6, 659.25, 3.5, 0.15, 0.52), (26.2, 783.99, 3.4, 0.14, 0.40),
    (28.0, 659.25, 3.2, 0.12, 0.60), (29.8, 587.33, 3.4, 0.13, 0.48),
    # Act 5: Coastal road & Spyder
    (32.8, 523.25, 3.0, 0.14, 0.38), (34.4, 659.25, 3.2, 0.14, 0.62),
    (36.0, 587.33, 3.0, 0.12, 0.45), (37.8, 523.25, 3.2, 0.12, 0.55),
    # Act 6: Fire-pit lounge (Twilight intimate chords)
    (40.8, 392.00, 3.8, 0.15, 0.46), (42.6, 466.16, 3.6, 0.13, 0.58),
    (44.5, 587.33, 3.6, 0.14, 0.42), (46.8, 523.25, 3.5, 0.12, 0.56),
    # Act 7: Night pullback crescendo
    (49.2, 523.25, 3.6, 0.15, 0.40), (50.6, 587.33, 3.6, 0.15, 0.60),
    (52.0, 698.46, 3.8, 0.16, 0.48), (53.4, 783.99, 4.0, 0.16, 0.55),
    # Act 8: End card resolve chime
    (55.0, 698.46, 4.8, 0.16, 0.50), (55.15, 523.25, 4.8, 0.14, 0.42),
    (55.30, 880.00, 4.5, 0.12, 0.58), (55.45, 1046.50, 4.4, 0.10, 0.52),
]

for start_s, freq, dur, amp, pan in melody_events:
    i0 = int(start_s * SR)
    note = felt_piano_note(freq, dur, amp)
    end = min(N, i0 + len(note))
    seg = note[:end - i0]
    piano_l[i0:end] += seg * (1.0 - pan * 0.55)
    piano_r[i0:end] += seg * (0.45 + pan * 0.55)

piano_l, piano_r = add_stereo_delay(piano_l, piano_r, delay_s=0.42, fb=0.42, mix=0.34)

# === 3. REALISTIC LAYERED FOLEY & AMBIENT SFX ===
# A. Mediterranean hillside breeze (continuous subtle bed)
breeze_raw = bp(pink_noise(N), 180, 920, 2)
breeze_mod = 0.55 + 0.45 * np.sin(2 * np.pi * 0.09 * t + 0.5)
breeze_pan = 0.5 + 0.25 * np.sin(2 * np.pi * 0.06 * t)
sfx_l = breeze_raw * breeze_mod * (1.0 - breeze_pan * 0.4) * 0.075
sfx_r = breeze_raw * breeze_mod * (0.6 + breeze_pan * 0.4) * 0.075

# B. Delicate distant morning seabirds / songbirds (1–26 s)
for bt in [2.4, 4.1, 6.8, 10.6, 14.3, 18.0, 22.4]:
    i0 = int(bt * SR)
    dur = 0.36
    tt = np.linspace(0, dur, int(dur * SR), endpoint=False)
    chirp_f = 2400 + 680 * np.sin(tt * 19.0) - 520 * tt
    chirp = np.sin(2 * np.pi * np.cumsum(chirp_f) / SR) * np.sin(np.pi * tt / dur) ** 2 * 0.018
    pan = 0.2 + 0.6 * rng.random()
    sfx_l[i0:i0 + len(chirp)] += chirp * (1.0 - pan * 0.6)
    sfx_r[i0:i0 + len(chirp)] += chirp * (0.4 + pan * 0.6)

# C. Infinity pool water lapping & shimmer (7.5–17.5 s)
pool_env = env_window(7.5, 17.5, 1.4, 1.6)
pool_tex = bp(pink_noise(N), 420, 2800, 2)
pool_lap = 0.5 + 0.5 * np.sin(2 * np.pi * 0.62 * t)
sfx_l += pool_tex * pool_lap * pool_env * 0.085
sfx_r += pool_tex * (1.0 - pool_lap * 0.5) * pool_env * 0.085

# D. Sleek sliding glass door airy whoosh (18.2–20.6 s)
door_env = env_window(18.2, 20.6, 0.55, 0.95)
door_whoosh = bp(pink_noise(N), 240, 1450, 2) * door_env * 0.14
sfx_l += door_whoosh * 0.9
sfx_r += door_whoosh * 1.1

# E. Rooftop jacuzzi soft bubbling hydro-jets (24.0–32.5 s)
jac_env = env_window(23.8, 32.5, 1.2, 1.4)
jac_bub = bp(pink_noise(N), 320, 2100, 3) * (0.55 + 0.45 * np.sin(2 * np.pi * 3.8 * t))
sfx_l += jac_bub * jac_env * 0.075
sfx_r += jac_bub * jac_env * 0.078

# F. Warm transition swells (Golden Hour @ 24s, Twilight @ 40s)
for st in [24.0, 40.0]:
    sw = env_window(st - 1.6, st + 1.4, 1.4, 1.1)
    sw_n = bp(pink_noise(N), 140, 1800, 2) * sw * 0.13
    sfx_l += sw_n
    sfx_r += sw_n

# G. Subtle Grand Tourer coastal road pass-by (stereo L -> R Doppler sweep, 33.2–39.2 s)
car_env = env_window(32.8, 39.4, 1.8, 2.2)
doppler = 1.0 + 0.22 * np.tanh(-(t - 36.1) * 0.9)
eng_phase = 2 * np.pi * np.cumsum(72.0 * doppler) / SR
eng = lp(np.sin(eng_phase) + 0.42 * np.sin(2 * eng_phase) + 0.18 * np.sin(3 * eng_phase), 340, 2)
tire = bp(pink_noise(N), 350, 1850, 2)
car_pan = np.clip((t - 33.2) / 5.6, 0.0, 1.0)
car_sig = (eng * 0.095 + tire * 0.065) * car_env
sfx_l += car_sig * (1.0 - car_pan * 0.85)
sfx_r += car_sig * (0.15 + car_pan * 0.85)

# H. Authentic crackling fire-pit fireplace (39.8–52.5 s)
fire_env = env_window(39.8, 52.5, 1.1, 2.0)
fire_rumble = bp(pink_noise(N), 65, 290, 2) * 0.09 * fire_env
sfx_l += fire_rumble
sfx_r += fire_rumble
# Crisp organic ember micro-crackles
for _ in range(135):
    ct = 40.0 + rng.random() * 11.8
    i0 = int(ct * SR)
    plen = int((0.004 + rng.random() * 0.012) * SR)
    if i0 + plen >= N:
        continue
    pop = hp(rng.standard_normal(plen), 1400, 2) * np.exp(-np.linspace(0, 7, plen))
    amp = 0.06 + rng.random() * 0.16
    pan = 0.25 + 0.5 * rng.random()
    sfx_l[i0:i0 + plen] += pop * amp * (1.0 - pan * 0.5)
    sfx_r[i0:i0 + plen] += pop * amp * (0.5 + pan * 0.5)

# === 4. MASTER MIX & SOFT LIMITER ===
mix_l = (pad_l + piano_l + sub + sfx_l) * env_window(0.0, 60.0, 0.8, 2.4)
mix_r = (pad_r + piano_r + sub + sfx_r) * env_window(0.0, 60.0, 0.8, 2.4)

# Gentle saturation + peak normalize cleanly
stereo = np.stack([mix_l, mix_r], axis=1)
stereo = np.tanh(stereo * 1.15) * 0.86
peak = np.max(np.abs(stereo)) + 1e-8
stereo = (stereo / peak) * 0.88

out_dir = r"C:\Users\rajan\.gemini\antigravity\scratch\sculta-villa\video"
os.makedirs(out_dir, exist_ok=True)
out_wav = os.path.join(out_dir, "villa_audio.wav")
wavfile.write(out_wav, SR, np.int16(stereo * 32767))
print(f"OK wrote {out_wav} ({DUR:.1f}s @ {SR}Hz stereo, peak={np.max(np.abs(stereo)):.3f})")
