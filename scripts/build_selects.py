"""Cut source windows from the long recording into one 120fps selects file; write offsets json."""
import json, subprocess, sys
src, out, meta = sys.argv[1], sys.argv[2], sys.argv[3]
windows = json.loads(sys.argv[4])          # [[start,end],...] in source seconds
parts, offs, t = [], [], 0.0
for i, (a, b) in enumerate(windows):
    p = f"{out}.part{i}.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(a), "-i", src, "-t", str(b - a),
                    "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-g", "30", "-pix_fmt", "yuv420p",
                    "-r", "120", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", p], check=True)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p],
                               capture_output=True, text=True).stdout)
    offs.append({"src_start": a, "src_end": b, "sel_start": round(t, 4)}); t += dur; parts.append(p)
lst = out + ".txt"; open(lst, "w").write("".join(f"file '{p.split('/')[-1]}'\n" for p in parts))
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", out], check=True)
json.dump(offs, open(meta, "w"), indent=1); print(offs)
