"""Pakuje pliki PNG z folderu img/ do obrazy.js (Data-URI), żeby tekstury WebGL działały też po otwarciu index.html prosto z dysku (file://)."""
import base64
import json
from pathlib import Path

here = Path(__file__).resolve().parent
img_dir = here / "img"
data = {}
for p in sorted(img_dir.glob("*.png")):
    b64 = base64.b64encode(p.read_bytes()).decode("ascii")
    data[p.name] = f"data:image/png;base64,{b64}"

out = "// Auto-generowane przez pakuj_img.py z folderu img/\nwindow.SZLAM_IMG = " + json.dumps(data, indent=2) + ";\n"
(here / "obrazy.js").write_text(out, encoding="utf-8")
print(f"Zapakowano {len(data)} grafik do obrazy.js ({len(out)//1024} KB)")
