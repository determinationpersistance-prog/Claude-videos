"""Build src/gaming/gaming.json: beat-synced MLBB montage (kills land exactly on song beats)."""
import json
B = [0.14, 0.7, 1.3, 1.9, 2.51, 3.11, 3.69, 4.3, 4.9, 5.5, 6.11, 6.71, 7.29, 7.89, 8.5, 9.1, 9.73, 10.31, 10.91, 11.49, 12.1, 12.7, 13.31, 13.91, 14.51, 15.12, 15.7, 16.3, 16.9, 17.51, 18.11, 18.72, 19.3, 19.9, 20.5, 21.11, 21.71, 22.29, 22.89, 23.5, 24.1, 24.71, 25.31, 25.91, 26.52, 27.17, 27.82, 28.49, 29.09, 29.7, 30.3, 30.91, 31.51, 32.11, 32.83]
B[0] = 0.0
sel = json.load(open("raw/game/sel.json"))
def to_sel(src):
    for w in sel:
        if w["src_start"] - 1e-6 <= src <= w["src_end"] + 1e-6:
            return round(w["sel_start"] + src - w["src_start"], 4)
    raise ValueError(src)

segs = []
def seg(t0, t1, src0, rate=1.0, layout="crop", volume=None):
    s0 = to_sel(src0); s1 = to_sel(src0 + (t1 - t0) * rate)   # validates window
    segs.append({"start": s0, "end": round(s0 + (t1 - t0) * rate, 4), "rate": rate, "layout": layout, **({"volume": volume} if volume is not None else {})})

def kill(t0, t1, kb, ksrc, slow_after=None):
    """Segment t0..t1 whose kill (source time ksrc) lands on beat kb. Optional slow-mo after kb."""
    if slow_after:
        seg(t0, kb, ksrc - (kb - t0)); seg(kb, t1, ksrc, rate=0.5)
    else:
        seg(t0, t1, ksrc - (kb - t0))

GV = 0.3
# ---- HOOK (0 - 9.73s) ----
kill(0.0, B[4], B[2], 964.2, slow_after=True)          # final-fight kill, slow-mo
kill(B[4], B[8], B[6], 566.7)                           # DOUBLE KILL
kill(B[8], B[12], B[10], 241.9)                         # MEGA KILL
seg(B[12], B[16], 0.2)                                  # rewind to game start
# ---- STORY (9.73 - 31.51s) ----
K = [(16, 18, 20, 54.2), (20, 22, 24, 99.2), (24, 26, 28, 145.3), (28, 30, 32, 241.9), (32, 34, 36, 338.7), (36, 38, 40, 556.0)]
for a, k, b, src in K: kill(B[a], B[b], B[k], src)
kill(B[40], B[44], B[42], 566.7, slow_after=True)       # DOUBLE KILL (7)
kill(B[44], B[48], B[46], 943.1)                        # 8
kill(B[48], B[52], B[50], 964.2, slow_after=True)       # 9
# ---- FINISH ----
seg(B[52], B[54], 991.3, volume=0.6)                    # base destroyed cinematic
END = 36.4
seg(B[54], END, 994.7, layout="fit", volume=0.8)        # VICTORY
for s in segs[:-2]: s.setdefault("volume", GV)

kb = [B[2], B[6], B[10]] + [B[k] for _, k, _, _ in K] + [B[42], B[46], B[50]]
cuts = [B[i] for i in (4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 54)]
T = lambda text, sub, t0, t1, **kw: {"text": text, **({"sub": sub} if sub else {}), "start": round(t0, 3), "end": round(t1, 3), **kw}
MID = 640
texts = [
    T("KO", None, B[2], B[4], top=MID, size=220),
    T("DOUBLE KILL", None, B[6], B[8], top=MID, color="#FFD60A"),
    T("MEGA KILL", None, B[10], B[12], top=MID, color="#FF4D8D"),
    T("REWIND", "DARI AWAL GAME...", B[12] + 0.1, B[16], top=MID, size=150, color="#00E5FF"),
    T("FIRST BLOOD", "KO x1", B[18], B[20], top=MID, color="#FF3B3B"),
    T("KO", "x2", B[22], B[24], top=MID, size=220),
    T("KO", "x3", B[26], B[28], top=MID, size=220),
    T("MEGA KILL", "KO x4", B[30], B[32], top=MID, color="#FF4D8D"),
    T("UNSTOPPABLE", "KO x5", B[34], B[36], top=MID, color="#B06CFF"),
    T("KO", "x6", B[38], B[40], top=MID, size=220),
    T("DOUBLE KILL", "KO x7", B[42], B[44], top=MID, color="#FFD60A"),
    T("KO", "x8", B[46], B[48], top=MID, size=220),
    T("KO", "x9", B[50], B[52], top=MID, size=220),
    T("GG", "10 KILL", B[52], B[54], top=MID, size=230, color="#FFD60A"),
    T("10/2/5", "JUNGLE DOMINATOR", B[54] + 0.4, END, top=240, size=150, color="#FFD60A"),
    T("FOLLOW", "UNTUK MONTAGE LAGI", B[54] + 1.4, END, top=1160, size=150),
]
edit = {
    "src": "game_sel.mp4", "fps": 60,
    "segments": segs,
    "hook": {"text": "10 KILL 2 DEATH", "start": 0.0, "end": B[12]},
    "hookSub": "TENGOK SAMPAI HABIS",
    "texts": texts,
    "flashes": [0.0] + kb + cuts,
    "shakes": [{"start": k, "end": k + 0.35, "intensity": 22} for k in kb] + [{"start": B[52], "end": B[52] + 0.8, "intensity": 28}],
    "glitches": [{"start": c - 0.05, "end": c + 0.08} for c in cuts] + [{"start": B[12], "end": B[12] + 0.35}, {"start": B[16] - 0.3, "end": B[16]}],
    "zooms": [{"start": k - 0.04, "end": k + 0.55, "scale": 1.18} for k in kb],
    "sfx": [{"name": "boom", "at": k, "volume": 0.5} for k in kb]
          + [{"name": "glitch", "at": B[12], "volume": 0.5}, {"name": "riser", "at": B[16] - 1.2, "volume": 0.35}, {"name": "glitch", "at": B[16] - 0.3, "volume": 0.4},
             {"name": "impact", "at": B[52], "volume": 0.6}],
    "grade": {"contrast": 1.12, "saturate": 1.3, "brightness": 1.03},
    "gameVolume": GV,
    "music": {"src": "music_song.wav", "volume": 0.9, "start": 0, "fadeOut": 35.6},
}
json.dump(edit, open("src/gaming/gaming.json", "w"), indent=1)
tot = sum((s["end"] - s["start"]) / s["rate"] for s in segs)
print("segments", len(segs), "duration", round(tot, 3))
