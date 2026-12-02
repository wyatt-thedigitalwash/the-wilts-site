"""
Backdrop evaluation harness: measures how much a rendered background "feels"
like the reference toile, and whether text stays readable on it.

Everything is measured at the reference's scale. The reference is a phone
screenshot at 3x, so candidates must be captured at deviceScaleFactor 3
(capture.mjs does this).

Usage:
  python metrics.py reference                 # (re)lock reference.json
  python metrics.py score <candidate.png>     # print a scorecard as JSON
  python metrics.py board <candidate.png> <out.png>
  python metrics.py gate <capture-prefix>     # readability of text on a section

The gate reads the two screenshots capture.mjs writes. For every line of text
it finds the darkest background behind it (5th percentile) and checks WCAG
contrast against the text color: 4.5:1 for body text, 3:1 for 24px and up. It
also reports how busy the background is right behind text (ink share), which
contrast alone does not catch.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).parent
REF_IMG = HERE / "reference" / "toile-reference.jpg"
REF_JSON = HERE / "reference.json"

# The reference screenshot has a rounded white border and an app button in the
# bottom right corner. This crop keeps only the wallpaper.
REF_CROP = (40, -260, 30, -30)  # top, bottom, left, right


def load(path, crop=None):
    im = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if im is None:
        raise SystemExit(f"cannot read {path}")
    if crop:
        t, b, l, r = crop
        im = im[t:b, l:r]
    return im


def hexcolor(bgr):
    b, g, r = (int(round(v)) for v in bgr)
    return f"#{r:02x}{g:02x}{b:02x}"


def ink_mask(gray, thresh=15):
    """Pixels clearly darker than the local ground."""
    ground = cv2.GaussianBlur(gray, (0, 0), 25).astype(np.float32)
    return (ground - gray.astype(np.float32)) > thresh


def orientation_hist(gray, bins=12):
    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    mag = np.hypot(gx, gy)
    ang = (np.arctan2(gy, gx) % np.pi) / np.pi * bins
    h = np.bincount(np.minimum(ang.astype(int), bins - 1).ravel(), weights=mag.ravel(), minlength=bins)
    return (h / (h.sum() + 1e-9)).tolist()


def gabor_profile(gray):
    """Energy across 4 scales x 6 orientations, normalized. A compact texture
    signature: fine hatching, mid detail and broad shapes each land in their
    own band."""
    g = gray.astype(np.float32) / 255.0
    g = g - cv2.GaussianBlur(g, (0, 0), 30)
    feats = []
    for lam in (4, 8, 16, 32):
        for k in range(6):
            kern = cv2.getGaborKernel((0, 0), sigma=lam * 0.56, theta=np.pi * k / 6, lambd=lam, gamma=0.6, psi=0)
            kern -= kern.mean()
            feats.append(float(np.abs(cv2.filter2D(g, cv2.CV_32F, kern)).mean()))
    v = np.array(feats)
    return (v / (np.linalg.norm(v) + 1e-9)).tolist()


def weave(gray, ink):
    """Fine fabric texture on bare ground: strength and dominant period."""
    g = gray.astype(np.float32)
    hp = g - cv2.GaussianBlur(g, (0, 0), 3)
    bare = ~cv2.dilate(ink.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)
    strength = float(hp[bare].std()) if bare.mean() > 0.02 else 0.0
    # Period from the FFT of the high-passed image (ink included, it barely
    # moves the peak at these frequencies).
    h, w = hp.shape
    s = min(512, h, w)
    patch = hp[(h - s) // 2:(h + s) // 2, (w - s) // 2:(w + s) // 2]
    F = np.abs(np.fft.fftshift(np.fft.fft2(patch - patch.mean())))
    c = s // 2
    yy, xx = np.mgrid[:s, :s]
    rr = np.hypot(yy - c, xx - c)
    F[rr < s / 12] = 0  # ignore anything coarser than 12px
    fy, fx = np.unravel_index(np.argmax(F), F.shape)
    period = float(s / max(np.hypot(fy - c, fx - c), 1e-6))
    return strength, period


def stroke_width(ink):
    if ink.mean() < 0.005:
        return 0.0, 0.0
    dt = cv2.distanceTransform(ink.astype(np.uint8), cv2.DIST_L2, 3)
    skel = (dt > 0) & (dt >= cv2.dilate(dt, np.ones((3, 3), np.uint8)) - 1e-6)
    w = dt[skel] * 2
    return float(np.median(w)), float(np.percentile(w, 90))


def evenness(ink):
    """Blotchiness: how unevenly ink is spread at about the size of one motif.
    The reference is an even all-over print; clumps and bare patches read as
    a different, messier pattern even when the averages match."""
    cov = cv2.blur(ink.astype(np.float32), (90, 90))
    return float(cov.std() / (cov.mean() + 1e-6))


def speckle(ink):
    """Share of ink in tiny loose specks (grain rather than lines)."""
    n, _, st, _ = cv2.connectedComponentsWithStats(ink.astype(np.uint8), 8)
    areas = st[1:, 4]
    return float(areas[areas < 40].sum() / max(1, areas.sum()))


def measure(im):
    gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[..., 0] * 100 / 255
    ground = gray >= np.percentile(gray, 60)
    dark8 = gray <= np.percentile(gray, 8)
    dark2 = gray <= np.percentile(gray, 2)
    ink = ink_mask(gray)
    strength, period = weave(gray, ink)
    sw_med, sw_p90 = stroke_width(ink)
    return {
        "ground": hexcolor(im[ground].mean(0)),
        "ink": hexcolor(im[dark8].mean(0)),
        "ink_darkest": hexcolor(im[dark2].mean(0)),
        "L_ground": float(L[ground].mean()),
        "L_ink": float(L[dark8].mean()),
        "L_gap": float(L[ground].mean() - L[dark8].mean()),
        "coverage": float(ink.mean()),
        "edge_density": float((cv2.Canny(gray, 40, 110) > 0).mean()),
        "weave_strength": strength,
        "weave_period": period,
        "blotch": evenness(ink),
        "speckle": speckle(ink),
        "stroke_median": sw_med,
        "stroke_p90": sw_p90,
        "orientation": orientation_hist(gray),
        "gabor": gabor_profile(gray),
    }


# Allowed distance from the reference before a metric scores zero.
TOLERANCE = {
    "L_ground": 3.0,
    "L_gap": 8.0,
    "coverage": 0.08,
    "edge_density": 0.12,
    "weave_strength": 4.0,
    "weave_period": 2.0,
    "stroke_median": 2.5,
    "stroke_p90": 5.0,
    "blotch": 0.25,
    "speckle": 0.12,
}
WEIGHTS = {
    "L_ground": 1.0,
    "L_gap": 2.0,
    "coverage": 2.0,
    "edge_density": 2.0,
    "weave_strength": 1.0,
    "weave_period": 0.5,
    "stroke_median": 1.0,
    "stroke_p90": 0.5,
    "blotch": 3.0,
    "speckle": 1.0,
    "orientation": 1.0,
    "gabor": 3.0,
}


def score(cand, ref):
    parts = {}
    for k, tol in TOLERANCE.items():
        parts[k] = max(0.0, 1 - abs(cand[k] - ref[k]) / tol)
    a, b = np.array(cand["orientation"]), np.array(ref["orientation"])
    chi2 = 0.5 * np.sum((a - b) ** 2 / (a + b + 1e-9))
    parts["orientation"] = float(max(0.0, 1 - chi2 * 10))
    # Gabor signatures are unit vectors; cosine 0.9 is already quite
    # different, so stretch 0.9..1.0 to 0..1.
    cos = float(np.dot(cand["gabor"], ref["gabor"]))
    parts["gabor"] = float(np.clip((cos - 0.9) / 0.1, 0, 1))
    total = sum(parts[k] * WEIGHTS[k] for k in parts) / sum(WEIGHTS.values())
    return round(total * 100, 1), {k: round(v, 3) for k, v in parts.items()}


def contrast_ratio(hex_a, hex_b):
    def lum(h):
        rgb = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        rgb = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
        return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
    la, lb = sorted((lum(hex_a), lum(hex_b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def css_to_hex(c):
    import re
    v = [int(float(x)) for x in re.findall(r"[\d.]+", c)[:3]]
    return "#%02x%02x%02x" % tuple(v)


def gate(prefix):
    bg = load(f"{prefix}-bg.png")
    gray = cv2.cvtColor(bg, cv2.COLOR_BGR2GRAY)
    ink = ink_mask(gray)
    boxes = json.loads(Path(f"{prefix}-text.json").read_text())
    worst, busy, fails = 99.0, [], []
    skipped = sum(1 for b in boxes if b.get("onImage"))
    for b in boxes:
        if b.get("onImage"):
            continue
        x0, y0 = max(0, int(b["x"])), max(0, int(b["y"]))
        x1, y1 = min(bg.shape[1], int(b["x"] + b["w"])), min(bg.shape[0], int(b["y"] + b["h"]))
        if x1 - x0 < 2 or y1 - y0 < 2:
            continue
        region = bg[y0:y1, x0:x1].reshape(-1, 3)
        lum = region.mean(1)
        dark = region[lum <= np.percentile(lum, 5)].mean(0)
        cr = contrast_ratio(css_to_hex(b["color"]), hexcolor(dark))
        need = 3.0 if b["size"] >= 24 else 4.5
        worst = min(worst, cr / need)
        busy.append(float(ink[y0:y1, x0:x1].mean()))
        if cr < need:
            fails.append({"size": b["size"], "contrast": round(cr, 2), "need": need})
    return {
        "pass": not fails,
        "worst_margin": round(worst, 2),
        "ink_behind_text_max": round(max(busy or [0]), 3),
        "ink_behind_text_mean": round(float(np.mean(busy or [0])), 3),
        "fails": fails[:10],
        "skipped_on_photos": skipped,
    }


def board(cand_path, out_path, size=900):
    ref = load(REF_IMG, REF_CROP)
    cand = load(cand_path)
    h = min(size, ref.shape[0], cand.shape[0])
    w = min(size, ref.shape[1], cand.shape[1])
    a = ref[:h, :w]
    b = cand[:h, :w]
    gap = np.full((h, 24, 3), 200, np.uint8)
    cv2.imwrite(str(out_path), np.hstack([a, gap, b]))


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "reference":
        m = measure(load(REF_IMG, REF_CROP))
        REF_JSON.write_text(json.dumps(m, indent=1))
        print(json.dumps({k: v for k, v in m.items() if not isinstance(v, list)}, indent=1))
    elif cmd == "score":
        ref = json.loads(REF_JSON.read_text())
        m = measure(load(sys.argv[2]))
        total, parts = score(m, ref)
        flat = {k: (round(v, 3) if isinstance(v, float) else v) for k, v in m.items() if not isinstance(v, list)}
        print(json.dumps({"score": total, "parts": parts, "measured": flat}, indent=1))
    elif cmd == "gate":
        print(json.dumps(gate(sys.argv[2]), indent=1))
    elif cmd == "board":
        board(sys.argv[2], sys.argv[3])
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
