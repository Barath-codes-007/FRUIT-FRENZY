"""
FRUIT FRENZY — Original Procedural Audio Synthesizer
Generates royalty-free, crisp mobile-ready WAV SFX and 6 seamless world music loops
directly into FruitFrenzyUnity/Assets/Audio/ using pure numpy + stdlib wave.
"""

import os
import wave
import math
import numpy as np

SFX_DIR = r"D:\Documents\projects\fuits\FruitFrenzyUnity\Assets\Audio\SFX"
MUSIC_DIR = r"D:\Documents\projects\fuits\FruitFrenzyUnity\Assets\Audio\Music"
os.makedirs(SFX_DIR, exist_ok=True)
os.makedirs(MUSIC_DIR, exist_ok=True)

SR = 22050


def write_wav(path, samples):
    samples = np.asarray(samples, dtype=np.float32)
    peak = np.max(np.abs(samples))
    if peak > 0.98:
        samples = samples / peak * 0.92
    pcm = np.clip(samples * 32767.0, -32767, 32767).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def t_arr(dur):
    return np.linspace(0.0, dur, int(SR * dur), endpoint=False, dtype=np.float32)


def exp_env(t, attack=0.004, decay=6.0):
    att = np.clip(t / max(attack, 1e-4), 0.0, 1.0)
    return att * np.exp(-decay * t)


def lowpass(x, alpha=0.25):
    out = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = acc + alpha * (x[i] - acc)
        out[i] = acc
    return out


def synth_whoosh(pitch_mul=1.0, seed=1):
    rng = np.random.default_rng(seed)
    t = t_arr(0.22)
    noise = rng.normal(0.0, 1.0, len(t)).astype(np.float32)
    env = np.sin(np.pi * (t / 0.22)) ** 1.4
    # Sweep lowpass cutoff by simple modulation
    out = np.zeros_like(noise)
    acc = 0.0
    for i in range(len(t)):
        u = i / len(t)
        a = np.clip((0.06 + 0.35 * math.sin(u * math.pi)) * pitch_mul, 0.02, 0.85)
        acc += a * (noise[i] - acc)
        out[i] = acc
    swirl = 0.15 * np.sin(2 * np.pi * (320 * pitch_mul + 900 * t) * t)
    return (out * 1.4 + swirl) * env * 0.85


def synth_splat(freq_base=240, wet=0.6, crisp=0.35, dur=0.20, seed=10):
    rng = np.random.default_rng(seed)
    t = t_arr(dur)
    # Pitch drop body pop
    f = freq_base * (1.0 + 1.8 * np.exp(-26.0 * t))
    phase = 2 * np.pi * np.cumsum(f) / SR
    pop = np.sin(phase) * exp_env(t, 0.002, 18.0)
    # Wet noise burst
    burst = lowpass(rng.normal(0, 1, len(t)).astype(np.float32), 0.32 if crisp > 0.3 else 0.18) * exp_env(t, 0.003, 14.0) * wet
    # Crispy transient
    snap = np.sin(2 * np.pi * (1400 + 600 * crisp) * t) * exp_env(t, 0.001, 65.0) * crisp * 0.5
    return (pop * 0.75 + burst * 0.85 + snap) * 0.9


def synth_chime(freqs, dur=0.45, decay=7.5):
    t = t_arr(dur)
    sig = np.zeros_like(t)
    for i, f in enumerate(freqs):
        sig += (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)) * exp_env(t, 0.004 + i * 0.012, decay)
    return sig / max(len(freqs), 1) * 0.85


def synth_sfx():
    # Whooshes
    for i, pm in enumerate([0.92, 1.0, 1.14], 1):
        write_wav(os.path.join(SFX_DIR, f"sfx_slice_whoosh_{i}.wav"), synth_whoosh(pm, 10 + i))

    # Fruit splat families
    write_wav(os.path.join(SFX_DIR, "sfx_splat_juicy.wav"), synth_splat(210, 0.9, 0.22, 0.24, 21))
    write_wav(os.path.join(SFX_DIR, "sfx_splat_crisp.wav"), synth_splat(360, 0.45, 0.65, 0.18, 22))
    write_wav(os.path.join(SFX_DIR, "sfx_splat_citrus.wav"), synth_splat(280, 0.75, 0.42, 0.21, 23))
    write_wav(os.path.join(SFX_DIR, "sfx_splat_dense.wav"), synth_splat(145, 0.35, 0.55, 0.22, 24))

    # Critical slice
    write_wav(os.path.join(SFX_DIR, "sfx_critical_slice.wav"), synth_chime([880, 1318.5, 1760], 0.42, 8.5))

    # Combo pentatonic ascending notes (C5 .. E6)
    penta = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51]
    for i, f in enumerate(penta, 1):
        write_wav(os.path.join(SFX_DIR, f"sfx_combo_{i}.wav"), synth_chime([f, f * 1.5], 0.34, 9.5))

    # Launcher & Combat
    t = t_arr(0.18)
    f = 180 * np.exp(-10 * t) + 65
    thwack = np.sin(2 * np.pi * np.cumsum(f) / SR) * exp_env(t, 0.002, 16.0)
    rng = np.random.default_rng(31)
    air = lowpass(rng.normal(0, 1, len(t)).astype(np.float32), 0.38) * exp_env(t, 0.004, 24.0) * 0.45
    write_wav(os.path.join(SFX_DIR, "sfx_launch_thwack.wav"), (thwack + air) * 0.9)

    t = t_arr(0.24)
    fb = 240 + 260 * np.sin(2 * np.pi * 12 * t) * np.exp(-8 * t)
    write_wav(os.path.join(SFX_DIR, "sfx_proj_bounce.wav"), np.sin(2 * np.pi * np.cumsum(fb) / SR) * exp_env(t, 0.002, 11.0) * 0.85)

    # Shield clang
    t = t_arr(0.32)
    clang = (np.sin(2 * np.pi * 920 * t) + 0.7 * np.sin(2 * np.pi * 1412 * t) + 0.5 * np.sin(2 * np.pi * 2280 * t)) * exp_env(t, 0.001, 12.0)
    write_wav(os.path.join(SFX_DIR, "sfx_shield_clang.wav"), clang * 0.5)

    # Armor crack
    t = t_arr(0.26)
    crack = rng.normal(0, 1, len(t)).astype(np.float32) * exp_env(t, 0.001, 22.0) * 0.7 + np.sin(2 * np.pi * 180 * t) * exp_env(t, 0.002, 15.0) * 0.6
    write_wav(os.path.join(SFX_DIR, "sfx_armor_crack.wav"), crack)

    # Juice explosion
    t = t_arr(0.55)
    f = 150 * np.exp(-6.5 * t) + 38
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * exp_env(t, 0.003, 5.5)
    hiss = lowpass(rng.normal(0, 1, len(t)).astype(np.float32), 0.22) * exp_env(t, 0.008, 6.2) * 0.7
    write_wav(os.path.join(SFX_DIR, "sfx_explosion_juice.wav"), (boom + hiss) * 0.85)

    # Special fruits
    write_wav(os.path.join(SFX_DIR, "sfx_special_golden.wav"), synth_chime([783.99, 987.77, 1174.66, 1567.98], 0.58, 5.5))
    t = t_arr(0.50)
    shimmer = (np.sin(2 * np.pi * 1975 * t) + np.sin(2 * np.pi * 2637 * t) * np.sin(2 * np.pi * 9 * t)) * exp_env(t, 0.015, 5.2)
    write_wav(os.path.join(SFX_DIR, "sfx_special_freeze.wav"), shimmer * 0.55)
    write_wav(os.path.join(SFX_DIR, "sfx_special_rainbow.wav"), synth_chime([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.62, 5.0))
    write_wav(os.path.join(SFX_DIR, "sfx_special_mystery.wav"), synth_chime([440, 554.37, 659.25, 880], 0.48, 6.0))

    # Physics & Boss
    t = t_arr(0.85)
    rumble = lowpass(rng.normal(0, 1, len(t)).astype(np.float32), 0.04) * 3.5 * np.sin(np.pi * t / 0.85)
    write_wav(os.path.join(SFX_DIR, "sfx_earthquake.wav"), np.clip(rumble, -0.9, 0.9))

    t = t_arr(0.75)
    rf = 120 - 45 * (t / 0.75) + 12 * np.sin(2 * np.pi * 18 * t)
    roar = np.tanh(np.sin(2 * np.pi * np.cumsum(rf) / SR) * 2.2) * np.sin(np.pi * t / 0.75) * 0.7
    write_wav(os.path.join(SFX_DIR, "sfx_boss_roar.wav"), roar)
    write_wav(os.path.join(SFX_DIR, "sfx_boss_hit.wav"), synth_splat(115, 0.7, 0.45, 0.28, 41))
    write_wav(os.path.join(SFX_DIR, "sfx_boss_victory.wav"), synth_chime([523.25, 659.25, 783.99, 1046.5, 1567.98], 0.95, 3.0))

    # UI & Results
    write_wav(os.path.join(SFX_DIR, "sfx_ui_click.wav"), synth_chime([680], 0.075, 42.0))
    write_wav(os.path.join(SFX_DIR, "sfx_ui_pop.wav"), synth_chime([520, 780], 0.12, 24.0))
    write_wav(os.path.join(SFX_DIR, "sfx_ui_unlock.wav"), synth_chime([659.25, 880, 1318.5], 0.48, 6.5))
    write_wav(os.path.join(SFX_DIR, "sfx_star_stamp.wav"), synth_chime([1046.5, 1567.98], 0.34, 8.0))

    # Level Complete arpeggio
    lc = np.zeros(int(SR * 0.92), dtype=np.float32)
    for idx, f in enumerate([523.25, 659.25, 783.99, 1046.5]):
        st = int(idx * 0.11 * SR)
        seg = synth_chime([f, f * 1.5], 0.42, 6.0)
        en = min(len(lc), st + len(seg))
        lc[st:en] += seg[: en - st]
    write_wav(os.path.join(SFX_DIR, "sfx_level_complete.wav"), lc)

    # Level Fail soft descending
    lf = np.zeros(int(SR * 0.85), dtype=np.float32)
    for idx, f in enumerate([392.0, 349.23, 293.66]):
        st = int(idx * 0.16 * SR)
        seg = synth_chime([f], 0.38, 6.5)
        en = min(len(lf), st + len(seg))
        lf[st:en] += seg[: en - st]
    write_wav(os.path.join(SFX_DIR, "sfx_level_fail.wav"), lf)


def synth_loop(filename, bpm, root_hz, scale_ratios, bass_pattern, mel_pattern, bright=0.45):
    beat = 60.0 / bpm
    steps = 16
    step_dur = beat * 0.5
    total = int(steps * step_dur * SR)
    buf = np.zeros(total, dtype=np.float32)

    for i in range(steps):
        st = int(i * step_dur * SR)
        # Bass
        bd = bass_pattern[i % len(bass_pattern)]
        if bd is not None:
            f = root_hz * 0.5 * scale_ratios[bd % len(scale_ratios)]
            t = t_arr(step_dur * 1.6)
            note = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * exp_env(t, 0.01, 5.5) * 0.32
            en = min(total, st + len(note))
            buf[st:en] += note[: en - st]
            if st + len(note) > total:
                rem = st + len(note) - total
                buf[:rem] += note[len(note) - rem :]

        # Melody / Arpeggio
        md = mel_pattern[i % len(mel_pattern)]
        if md is not None:
            f = root_hz * scale_ratios[md % len(scale_ratios)] * (2.0 if md >= len(scale_ratios) else 1.0)
            t = t_arr(step_dur * 1.35)
            note = (np.sin(2 * np.pi * f * t) + bright * np.sin(4 * np.pi * f * t) * 0.4) * exp_env(t, 0.005, 8.5) * 0.22
            en = min(total, st + len(note))
            buf[st:en] += note[: en - st]
            if st + len(note) > total:
                rem = st + len(note) - total
                buf[:rem] += note[len(note) - rem :]

        # Light percussive pulse
        if i % 2 == 0:
            t = t_arr(0.065)
            kick = np.sin(2 * np.pi * (110 * np.exp(-22 * t) + 42) * t) * exp_env(t, 0.002, 26.0) * (0.26 if i % 4 == 0 else 0.12)
            en = min(total, st + len(kick))
            buf[st:en] += kick[: en - st]

    write_wav(os.path.join(MUSIC_DIR, filename), buf * 0.85)


def synth_music():
    major = [1.0, 9/8, 5/4, 4/3, 3/2, 5/3, 15/8]
    minor = [1.0, 9/8, 6/5, 4/3, 3/2, 8/5, 9/5]
    dorian = [1.0, 9/8, 6/5, 4/3, 3/2, 5/3, 9/5]

    synth_loop("music_orchard.wav", 112, 261.63, major,
               [0, None, None, None, 4, None, None, None, 5, None, None, None, 3, None, None, None],
               [0, None, 2, 4, None, 4, 2, None, 5, None, 4, 2, 3, None, 2, 1], 0.35)
    synth_loop("music_jungle.wav", 122, 293.66, dorian,
               [0, None, 0, None, 3, None, None, 2, 4, None, 4, None, 2, None, 1, None],
               [0, 2, None, 4, 5, None, 4, 2, 3, None, 4, 6, 4, 2, None, 1], 0.55)
    synth_loop("music_bounce.wav", 126, 392.0, major,
               [0, None, 4, None, 0, None, 5, None, 3, None, 0, None, 4, None, 4, None],
               [4, 2, 4, 7, None, 5, 4, 2, 3, 5, 4, 2, 4, None, 2, 0], 0.45)
    synth_loop("music_galaxy.wav", 104, 220.0, minor,
               [0, None, None, None, 5, None, None, None, 3, None, None, None, 4, None, None, None],
               [0, 2, 4, 7, 4, 2, 5, 4, 3, 5, 7, 4, 4, 2, 1, 2], 0.25)
    synth_loop("music_factory.wav", 132, 329.63, minor,
               [0, 0, None, 0, 3, None, 2, None, 0, 0, None, 4, 2, None, 1, None],
               [0, None, 2, 0, 4, None, 3, 2, 0, None, 5, 4, 3, 2, 1, None], 0.65)
    synth_loop("music_boss.wav", 142, 293.66, minor,
               [0, 0, 0, None, 5, 5, None, 4, 3, 3, 0, None, 4, 4, 2, None],
               [0, 4, 6, 4, 7, 5, 4, 2, 3, 5, 7, 5, 4, 6, 7, 4], 0.78)


def main():
    synth_sfx()
    synth_music()
    sfx_cnt = len([f for f in os.listdir(SFX_DIR) if f.endswith(".wav")])
    mus_cnt = len([f for f in os.listdir(MUSIC_DIR) if f.endswith(".wav")])
    print(f"Synthesized {sfx_cnt} SFX files and {mus_cnt} looping world music tracks.")


if __name__ == "__main__":
    main()
