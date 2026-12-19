"""Word-level transcription with faster-whisper -> JSON [{text,start,end}].
Usage: python3 -I scripts/transcribe.py <audio.wav> <out.json> [model] [lang]
"""
import json, sys, wave
import numpy as np
from faster_whisper import WhisperModel

audio, out = sys.argv[1], sys.argv[2]
model_name = sys.argv[3] if len(sys.argv) > 3 else "large-v3-turbo"
lang = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] != "auto" else None

model = WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=4)
with wave.open(audio) as w:  # 16k mono wav; avoids PyAV version issues
    pcm = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
segments, info = model.transcribe(
    pcm, language=lang, word_timestamps=True, vad_filter=True,
    vad_parameters={"min_silence_duration_ms": 400}, beam_size=5,
)
print(f"language={info.language} p={info.language_probability:.2f} dur={info.duration:.1f}s", flush=True)
segs, words = [], []
for s in segments:
    segs.append({"start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip()})
    print(f"[{s.start:7.2f} -> {s.end:7.2f}] {s.text.strip()}", flush=True)
    for w in s.words or []:
        words.append({"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3), "p": round(w.probability, 3)})
json.dump({"language": info.language, "duration": info.duration, "segments": segs, "words": words},
          open(out, "w"), ensure_ascii=False, indent=1)
print(f"wrote {len(words)} words -> {out}")
