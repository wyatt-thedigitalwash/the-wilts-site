"""
Cut individual motifs (flowers, sprigs, leaves, insects) out of public-domain
engraving scans and save them as clean ink masks.

  python extract.py <sources_dir> <out_dir>

Each mask is a grayscale PNG: white = ink, black = nothing. Paper tone, stains
and plate marks are flattened away. Sources are listed in SOURCES with their
museum credits; download them with fetch_sources.py.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np

# id -> how to read it. "channel": which channel carries the ink best
# (red chalk prints read best in green). "split": one motif per plate (largest
# cluster) or many (every cluster over min_area).
SOURCES = {
    # Pillement, Persian Flowers: beige laid paper with heavy fiber texture,
    # so the ink threshold sits lower and the whole plate is one motif.
    "523455": {"split": "one", "lo": 0.74}, "523456": {"split": "one", "lo": 0.74},
    "523457": {"split": "one", "lo": 0.74}, "523458": {"split": "one", "lo": 0.74},
    "523459": {"split": "one", "lo": 0.74},
    # Bracquemond, flower sheets for the Rousseau service: light sprigs.
    "104218": {"split": "many"}, "104265": {"split": "many", "dilate": 12},
    "104266": {"split": "many", "dilate": 12},
    # Crayon-manner bouquets, printed in red chalk tone: read the green channel.
    "133052": {"split": "many", "channel": 1}, "133053": {"split": "many", "channel": 1},
    # Wood engravings from 1900 nursery catalogues (Biodiversity Heritage
    # Library via Wikimedia Commons). Cropped clear of the catalogue text.
    "wm-c12": {"split": "one", "crop": (0.12, 0.0, 1.0, 0.86)},
    "wm-c13": {"split": "one", "crop": (0.0, 0.0, 0.98, 0.96)},
    # Line drawings from the 1911 Encyclopaedia Britannica.
    "wm-c01": {"split": "many"}, "wm-c02": {"split": "many"},
}

# Engraver signatures to blank out, as fractions of the plate (x0, y0, x1, y1).
ERASE = {
    "523455": [(0.38, 0.86, 0.66, 0.93)],
    "523456": [(0.14, 0.84, 0.46, 0.91)],
    "wm-c12": [(0.7, 0.92, 1.0, 1.0), (0.0, 0.0, 0.1, 0.15)],
    "wm-c13": [(0.86, 0.66, 1.0, 0.74), (0.7, 0.74, 1.0, 1.0), (0.0, 0.1, 0.06, 0.25)],
}

WORK_WIDTH = 2400  # plates are resampled to this width before cutting


def ink_alpha(img, channel=None, lo=0.93):
    g = img[..., channel] if channel is not None else cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    g = g.astype(np.float32)
    # Flat-field: divide by a heavily blurred copy so paper reads as 1.0
    # everywhere, whatever its tone, foxing or vignetting.
    paper = cv2.dilate(g, np.ones((25, 25), np.uint8))
    paper = cv2.GaussianBlur(paper, (0, 0), 30)
    norm = np.clip(g / (paper + 1e-3), 0, 1.2)
    a = np.clip((lo - norm) / 0.45, 0, 1)
    return a ** 0.85


def clusters(alpha, dilate_px, min_area, strip_lines=True):
    m = (alpha > 0.25).astype(np.uint8)
    # Drop long straight lines (plate marks, borders) before clustering.
    # (Off for dense wood engravings, whose solid shadows look like lines.)
    for k in ((np.ones((1, 160), np.uint8), np.ones((160, 1), np.uint8)) if strip_lines else ()):
        lines = cv2.morphologyEx(m, cv2.MORPH_OPEN, k)
        m[cv2.dilate(lines, np.ones((7, 7), np.uint8)) > 0] = 0
    big = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (dilate_px, dilate_px)))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(big, 8)
    out = []
    for i in range(1, n):
        x, y, w, h, area = stats[i]
        ink = int(m[lab == i].sum())
        if ink < min_area:
            continue
        aspect = max(w, h) / max(1, min(w, h))
        if aspect > 7:  # stray lines, signatures
            continue
        out.append((ink, (x, y, w, h), lab == i))
    out.sort(key=lambda t: -t[0])
    return out, m


def main(src_dir, out_dir):
    src_dir, out_dir = Path(src_dir), Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    index = []
    for sid, cfg in SOURCES.items():
        fn = src_dir / (f"{sid}.jpg" if sid.startswith("wm-") else f"cma-{sid}.jpg")
        img = cv2.imread(str(fn))
        if img is None:
            print("missing", sid)
            continue
        if "crop" in cfg:
            x0, y0, x1, y1 = cfg["crop"]
            H0, W0 = img.shape[:2]
            img = img[int(y0 * H0):int(y1 * H0), int(x0 * W0):int(x1 * W0)]
        s = WORK_WIDTH / img.shape[1]
        img = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        a = ink_alpha(img, cfg.get("channel"), cfg.get("lo", 0.93))
        # Ignore the outer edge (deckled paper, mount shadows). Pre-cropped
        # catalogue engravings run to the edge, so they keep almost all of it.
        h, w = a.shape
        border = cfg.get("border", 0.005 if sid.startswith("wm-") else 0.04)
        bx, by = max(1, int(w * border)), max(1, int(h * border))
        a[:by] = 0; a[-by:] = 0; a[:, :bx] = 0; a[:, -bx:] = 0
        for x0, y0, x1, y1 in ERASE.get(sid, []):
            a[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)] = 0
        many = cfg["split"] == "many"
        found, m = clusters(a, cfg.get("dilate", 26 if many else 70), 2500 if many else 20000,
                            strip_lines=not sid.startswith("wm-c1"))
        if not many:
            found = found[:1]
        for k, (ink, (x, y, ww, hh), region) in enumerate(found[:40]):
            pad = 12
            x0, y0 = max(0, x - pad), max(0, y - pad)
            x1, y1 = min(w, x + ww + pad), min(h, y + hh + pad)
            reg = cv2.dilate(region.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)
            crop = (a * reg)[y0:y1, x0:x1]
            name = f"{sid}-{k:02d}.png"
            cv2.imwrite(str(out_dir / name), (crop * 255).astype(np.uint8))
            index.append({"file": name, "source": sid, "w": int(x1 - x0), "h": int(y1 - y0),
                          "ink": round(float(crop.mean()), 4)})
        print(sid, len(found))
    (out_dir / "index.json").write_text(json.dumps(index, indent=1))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
