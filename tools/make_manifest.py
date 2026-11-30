#!/usr/bin/env python3
"""掃描 photos/ 資料夾，重新產生 photos.json（並在有安裝 Pillow 時補縮圖到 photos/t/）。
檔名規則：3 位數編號 + ok/bad（或 合格/扣分），例如 042ok_1.jpg、042bad.jpg、042合格2.jpg
用法：在專案根目錄執行  python3 tools/make_manifest.py
"""
import json, os, re, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
pdir = os.path.join(root, "photos")
pat = re.compile(r"^\s*(\d{1,3})\s*[-_ ]?\s*(ok|bad|合格|扣分)", re.I)
exts = (".jpg", ".jpeg", ".png", ".webp")
try:
    from PIL import Image
except ImportError:
    Image = None
out = []
for n in sorted(os.listdir(pdir)):
    p = os.path.join(pdir, n)
    if not os.path.isfile(p) or not n.lower().endswith(exts):
        continue
    m = pat.match(n)
    if not m:
        print("略過（檔名不符規則）：", n)
        continue
    t = "ok" if m.group(2).lower() in ("ok", "合格") else "bad"
    out.append({"n": n, "k": ("00" + m.group(1))[-3:], "t": t})
    tp = os.path.join(pdir, "t", n)
    if Image and not os.path.exists(tp):
        os.makedirs(os.path.dirname(tp), exist_ok=True)
        im = Image.open(p).convert("RGB")
        im.thumbnail((360, 360))
        im.save(tp, "JPEG", quality=70)
with open(os.path.join(root, "photos.json"), "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False)
print("photos.json：%d 張照片" % len(out), "" if Image else "（未安裝 Pillow，沒有產生縮圖，網頁會直接用原圖）")
