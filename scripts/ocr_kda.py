"""OCR the MLBB K/D/A counters from 1-fps crops (x925..1075, y18..48 of a 1200x1080 recording)."""
import sys, json, subprocess
from pathlib import Path
from PIL import Image, ImageOps
import numpy as np

d = Path(sys.argv[1]); out = sys.argv[2]
FIELDS = {"k": (0, 36), "d": (54, 86), "a": (106, 145)}   # x ranges inside the crop

def ocr(img):
    c = np.asarray(img.convert("RGB")).astype(np.int16)
    mn, mx = c.min(2), c.max(2)
    m = ((mn > 175) & (mx - mn < 45)).astype(np.uint8) * 255   # near-white, unsaturated = HUD digits
    im = ImageOps.invert(Image.fromarray(m)).resize((m.shape[1] * 4, m.shape[0] * 4), Image.NEAREST)
    im = ImageOps.expand(im, 20, fill=255)
    r = subprocess.run(["tesseract", "stdin", "stdout", "--psm", "8", "-c", "tessedit_char_whitelist=0123456789"],
                       input=_png(im), capture_output=True)
    s = r.stdout.decode().strip()
    return int(s) if s.isdigit() and len(s) <= 2 else None

def _png(im):
    import io; b = io.BytesIO(); im.save(b, "PNG"); return b.getvalue()

rows = []
for p in sorted(d.glob("*.png")):
    img = Image.open(p)
    rows.append({"t": int(p.stem), **{k: ocr(img.crop((x0, 0, x1, img.height))) for k, (x0, x1) in FIELDS.items()}})
json.dump(rows, open(out, "w"))
print("done", len(rows))
