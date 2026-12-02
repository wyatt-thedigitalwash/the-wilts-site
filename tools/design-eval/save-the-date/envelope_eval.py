"""
Envelope look-and-feel harness: scores a screenshot of the closed envelope
against the reference (reference/mobile-closed.png, a red envelope) in
everything except hue, which must land on forest green instead.

  python envelope_eval.py reference              # print reference metrics
  python envelope_eval.py score <shot.png>       # score a phone screenshot
  python envelope_eval.py board <shot.png> <out> # reference (recolored) | candidate

Images are compared stretched to the same 225x400 frame, so a 390x844 phone
shot and the 9:16 reference line up flap for flap.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).parent
REF = HERE / "reference" / "mobile-closed.png"
W, H = 225, 400
# The target color is the site's Forest swatch, #1F2A22: measured once here.
_f = cv2.cvtColor(np.uint8([[[0x22, 0x2a, 0x1f]]]), cv2.COLOR_BGR2LAB).astype(np.float32)[0, 0]
FOREST_HUE = float((np.degrees(np.arctan2(_f[2] - 128, _f[1] - 128)) + 360) % 360)
FOREST_CHROMA = float(np.hypot(_f[1] - 128, _f[2] - 128))


def load(p):
    im = cv2.imread(str(p), cv2.IMREAD_COLOR)
    if im is None:
        raise SystemExit(f"cannot read {p}")
    return cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)


def lab(im):
    l = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = l[..., 0] * 100 / 255
    a = l[..., 1] - 128
    b = l[..., 2] - 128
    return L, a, b


def seal(gray):
    """Biggest circle near the middle: center and radius as fractions of width."""
    g = cv2.GaussianBlur(gray, (5, 5), 1.5)
    c = cv2.HoughCircles(g, cv2.HOUGH_GRADIENT, dp=1.2, minDist=200, param1=60, param2=22,
                         minRadius=int(W * 0.12), maxRadius=int(W * 0.35))
    if c is None:
        return None
    x, y, r = max(c[0], key=lambda k: k[2] - abs(k[0] - W / 2) - abs(k[1] - H / 2) * 0.3)
    return {"x": float(x / W), "y": float(y / H), "r": float(r / W)}


def seams(gray):
    """Angles of the long straight folds, folded into 0..90 degrees."""
    e = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 1.2), 20, 60)
    lines = cv2.HoughLinesP(e, 1, np.pi / 180, threshold=60, minLineLength=int(H * 0.25), maxLineGap=12)
    if lines is None:
        return []
    out = []
    for x1, y1, x2, y2 in lines.reshape(-1, 4):
        a = abs(np.degrees(np.arctan2(y2 - y1, x2 - x1))) % 180
        out.append(round(float(min(a, 180 - a)), 1))
    return sorted(out)


def measure(im):
    L, a, b = lab(im)
    gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    hp = gray.astype(np.float32) - cv2.GaussianBlur(gray, (0, 0), 2).astype(np.float32)
    flat = cv2.Canny(gray, 30, 90) == 0
    flat = cv2.erode(flat.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
    hue = (np.degrees(np.arctan2(b.mean(), a.mean())) + 360) % 360
    regions = {  # sample patches inside each flap, away from the seal and any printed text
        "top": L[int(H * 0.20):int(H * 0.27), int(W * 0.42):int(W * 0.58)],
        "left": L[int(H * 0.45):int(H * 0.55), int(W * 0.04):int(W * 0.16)],
        "right": L[int(H * 0.45):int(H * 0.55), int(W * 0.84):int(W * 0.96)],
        "bottom": L[int(H * 0.73):int(H * 0.80), int(W * 0.42):int(W * 0.58)],
    }
    mean = float(L.mean())
    norm = (gray.astype(np.float32) - gray.mean()) / (gray.std() + 1e-6)
    return {
        "L_mean": round(mean, 1),
        "chroma": round(float(np.hypot(a.mean(), b.mean())), 1),
        "hue": round(float(hue), 1),
        "L_spread": round(float(np.percentile(L, 95) - np.percentile(L, 5)), 1),
        "grain": round(float(hp[flat].std()), 2),
        "flap_tones": {k: round(float(v.mean()) - mean, 1) for k, v in regions.items()},
        "seal": seal(gray),
        "seams": seams(gray),
        "layout": cv2.resize(norm, (45, 80), interpolation=cv2.INTER_AREA).tolist(),
    }


def score(c, r):
    parts = {}
    # Same depth and richness as the reference, but forest green.
    parts["lightness"] = max(0, 1 - abs(c["L_mean"] - r["L_mean"]) / 10)
    parts["chroma"] = max(0, 1 - abs(c["chroma"] - FOREST_CHROMA) / 8)  # Forest is far less saturated than oxblood
    dh = abs((c["hue"] - FOREST_HUE + 180) % 360 - 180)
    parts["forest_hue"] = max(0, 1 - dh / 30)
    parts["tone_spread"] = max(0, 1 - abs(c["L_spread"] - r["L_spread"]) / 12)
    parts["paper_grain"] = max(0, 1 - abs(c["grain"] - r["grain"]) / max(1.5, r["grain"]))
    ft = np.array([c["flap_tones"][k] - r["flap_tones"][k] for k in r["flap_tones"]])
    parts["flap_tones"] = max(0, 1 - np.abs(ft).mean() / 4)
    if c["seal"] and r["seal"]:
        d = np.hypot(c["seal"]["x"] - r["seal"]["x"], c["seal"]["y"] - r["seal"]["y"])
        parts["seal_position"] = max(0, 1 - d / 0.08)
        parts["seal_size"] = max(0, 1 - abs(c["seal"]["r"] - r["seal"]["r"]) / 0.06)
    else:
        parts["seal_position"] = parts["seal_size"] = 0.0
    # Fold angles: every reference fold should have a match within 6 degrees.
    rs, cs = r["seams"], c["seams"]
    parts["fold_angles"] = (sum(any(abs(x - y) < 6 for y in cs) for x in set(rs)) / len(set(rs))) if rs else 1.0
    a, b = np.array(c["layout"]).ravel(), np.array(r["layout"]).ravel()
    parts["layout"] = max(0.0, float(np.corrcoef(a, b)[0, 1]))
    weights = {"lightness": 1, "chroma": 0.5, "forest_hue": 1.5, "tone_spread": 1, "paper_grain": 1,
               "flap_tones": 1.5, "seal_position": 1, "seal_size": 1, "fold_angles": 1, "layout": 2}
    total = sum(parts[k] * w for k, w in weights.items()) / sum(weights.values())
    return round(total * 100, 1), {k: round(float(v), 2) for k, v in parts.items()}


def recolor(im):
    """The reference turned forest green, for side by side boards only."""
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    hsv[..., 0] = 70  # OpenCV hue is 0..180
    hsv[..., 1] = (hsv[..., 1] * 0.45).astype(np.uint8)
    return cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)


def strip(m):
    return {k: v for k, v in m.items() if k != "layout"}


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    ref = measure(load(REF))
    if cmd == "reference":
        print(json.dumps(strip(ref), indent=1))
    elif cmd == "score":
        cand = measure(load(sys.argv[2]))
        total, parts = score(cand, ref)
        print(json.dumps({"score": total, "parts": parts, "candidate": strip(cand), "reference": strip(ref)}, indent=1))
    elif cmd == "board":
        a = cv2.resize(recolor(cv2.imread(str(REF))), (390, 694))
        b = cv2.imread(sys.argv[2])
        b = cv2.resize(b, (390, int(b.shape[0] * 390 / b.shape[1])))
        h = max(a.shape[0], b.shape[0])
        pad = lambda x: cv2.copyMakeBorder(x, 0, h - x.shape[0], 0, 0, cv2.BORDER_CONSTANT, value=(200, 200, 200))
        cv2.imwrite(sys.argv[3], np.hstack([pad(a), np.full((h, 16, 3), 200, np.uint8), pad(b)]))
    else:
        print(__doc__)
