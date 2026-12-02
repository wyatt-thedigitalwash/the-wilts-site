"""
Crest evaluation harness.

Scores a candidate crest SVG against the reference stamp image, and builds a
visual board. The candidate is rendered into the reference's pixel space
(viewBox "0 0 1168 1134" by default, so draw candidates in reference
coordinates), then compared:

  design_corr   Correlation of blurred ink maps (sigma 4 and 10 px). Is it
                still the same stamp? Coarse sigma ignores line-level detail.
  design_iou    Overlap of the blurred ink footprint.
  w_iou         Overlap of the W alone. The letterform must not drift.
  symmetry      Mirror correlation of the frame about the frame's axis.
  specks        Tiny isolated ink fragments in the frame (fewer is cleaner).
  jitter_pct    How much longer the frame's outlines are than a smoothed
                version of themselves (wobble; lower is cleaner).
  stroke_cv     Variation of line width along the frame's lines (lower reads
                as a deliberate pen, too low reads mechanical).
  midtone_pct   Share of inked pixels that are soft mid tones (blur/emboss
                haze; lower is crisper).
  w_dE, frame_dE  Color distance (CIE76) of the W and of the frame's darkest
                lines from the reference.

Usage:
  python eval.py --ref ref.png --full cand.svg --mono cand-mono.svg --out outdir [--viewbox "0 0 1168 1134"] [--label round1]
"""
import argparse, json, os, subprocess, sys
import numpy as np, cv2

HERE = os.path.dirname(os.path.abspath(__file__))
SWALLOW_BOX = (465, 295, 650, 440)  # x0, y0, x1, y1 in reference pixels


def render(svg, out, w, h, vb, bg="#f5f3ec"):
    subprocess.run(["node", os.path.join(HERE, "render.mjs"), "svg", svg, out, str(w), str(h), bg, vb], check=True)
    return cv2.imread(out)[..., :3]


def darkness(bgr, bgv):
    g = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32)
    return np.clip((bgv - g) / 110.0, 0, 1), g


def w_mask(gray):
    op = cv2.morphologyEx((gray < 175).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(op)
    core = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 2000])
    n2, lab2, _, _ = cv2.connectedComponentsWithStats((gray < 205).astype(np.uint8))
    keep = np.unique(lab2[core]); keep = keep[keep > 0]
    return np.isin(lab2, keep)


def corr(a, b):
    a = a - a.mean(); b = b - b.mean()
    return float((a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum() + 1e-9))


def frame_only(d, wm):
    m = d.copy()
    m[cv2.dilate(wm.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0] = 0
    x0, y0, x1, y1 = SWALLOW_BOX
    m[y0:y1, x0:x1] = 0
    return m


def mirror_axis(f):
    best = (0, -1)
    H, W = f.shape
    fb = cv2.GaussianBlur(f, (0, 0), 3)
    for c2 in range(1000, 1240):
        cx = c2 / 2
        m = cv2.warpAffine(fb, np.float32([[-1, 0, 2 * cx], [0, 1, 0]]), (W, H))
        r = corr(fb, m)
        if r > best[1]: best = (cx, r)
    return best


def zhang_suen(img):
    img = (img > 0).astype(np.uint8).copy()
    while True:
        changed = False
        for step in (0, 1):
            p = np.pad(img, 1)
            n = [p[:-2, 1:-1], p[:-2, 2:], p[1:-1, 2:], p[2:, 2:], p[2:, 1:-1], p[2:, :-2], p[1:-1, :-2], p[:-2, :-2]]
            B = sum(x.astype(np.int32) for x in n)
            A = sum(((n[i] == 0) & (n[(i + 1) % 8] == 1)).astype(np.int32) for i in range(8))
            if step == 0:
                c = (n[0] * n[2] * n[4] == 0) & (n[2] * n[4] * n[6] == 0)
            else:
                c = (n[0] * n[2] * n[6] == 0) & (n[0] * n[4] * n[6] == 0)
            rm = (img == 1) & (B >= 2) & (B <= 6) & (A == 1) & c
            if rm.any():
                img[rm] = 0; changed = True
        if not changed:
            return img


def cleanliness(f):
    ink = (f > 0.25).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
    specks = int(sum(1 for i in range(1, n) if st[i, 4] < 12))
    cs, _ = cv2.findContours(ink, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
    raw = sm = 0.0
    for c in cs:
        if len(c) < 20: continue
        pts = c[:, 0, :].astype(np.float32)
        k = cv2.getGaussianKernel(15, 3).ravel()
        padded = np.concatenate([pts[-7:], pts, pts[:7]])
        smooth = np.stack([np.convolve(padded[:, i], k, mode="valid") for i in range(2)], 1)
        raw += np.linalg.norm(np.diff(np.vstack([pts, pts[:1]]), axis=0), axis=1).sum()
        sm += np.linalg.norm(np.diff(np.vstack([smooth, smooth[:1]]), axis=0), axis=1).sum()
    jitter = (raw / sm - 1) * 100 if sm else 0
    sk = zhang_suen(ink)
    dt = cv2.distanceTransform(ink, cv2.DIST_L2, 3)
    wv = dt[sk > 0] * 2
    stroke_cv = float(wv.std() / wv.mean()) if wv.size else 0
    soft = (f > 0.05)
    mid = float(((f > 0.05) & (f < 0.6)).sum() / max(1, soft.sum()) * 100)
    return specks, float(jitter), stroke_cv, float(wv.mean()) if wv.size else 0, mid


def lab_of(bgr_pixels):
    px = np.uint8(bgr_pixels.reshape(-1, 1, 3))
    lab = cv2.cvtColor(px, cv2.COLOR_BGR2LAB).astype(np.float32).reshape(-1, 3)
    lab[:, 0] *= 100 / 255; lab[:, 1:] -= 128
    return np.median(lab, axis=0)


def measure(bgr, ref_wm=None):
    bgv = float(np.median(cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)[:20, :20]))
    d, g = darkness(bgr, bgv)
    wm = w_mask(g)
    f = frame_only(d, wm if ref_wm is None else (wm | ref_wm))
    return d, g, wm, f


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ref", required=True); ap.add_argument("--full", required=True); ap.add_argument("--mono", required=True)
    ap.add_argument("--out", required=True); ap.add_argument("--viewbox", default="0 0 1168 1134"); ap.add_argument("--label", default="candidate")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    ref = cv2.imread(a.ref)[..., :3]
    H, W = ref.shape[:2]
    cand = render(a.full, os.path.join(a.out, f"{a.label}-render.png"), W, H, a.viewbox)

    dr, gr, wr, fr = measure(ref)
    dc, gc, wc, fc = measure(cand, wr)
    fr = frame_only(dr, wr | wc)

    res = {"label": a.label}
    for s in (4, 10):
        res[f"design_corr_s{s}"] = round(corr(cv2.GaussianBlur(dr, (0, 0), s), cv2.GaussianBlur(dc, (0, 0), s)), 3)
    br, bc = cv2.GaussianBlur(dr, (0, 0), 4) > 0.08, cv2.GaussianBlur(dc, (0, 0), 4) > 0.08
    res["design_iou"] = round(float((br & bc).sum() / max(1, (br | bc).sum())), 3)
    res["w_iou"] = round(float((wr & wc).sum() / max(1, (wr | wc).sum())), 3)
    for name, f in (("ref", fr), ("cand", fc)):
        ax, sym = mirror_axis(f)
        sp, jit, cv_, wmean, mid = cleanliness(f)
        res[f"{name}_symmetry"] = round(sym, 3); res[f"{name}_axis"] = ax
        res[f"{name}_specks"] = sp; res[f"{name}_jitter_pct"] = round(jit, 2)
        res[f"{name}_stroke_cv"] = round(cv_, 3); res[f"{name}_stroke_px"] = round(wmean, 2); res[f"{name}_midtone_pct"] = round(mid, 1)
    res["w_dE"] = round(float(np.linalg.norm(lab_of(ref[wr]) - lab_of(cand[wc]))), 1) if wc.any() else None
    def frame_ink(img, f):
        sel = f >= np.percentile(f[f > 0.05], 85) if (f > 0.05).any() else f > 0
        return lab_of(img[sel])
    res["frame_dE"] = round(float(np.linalg.norm(frame_ink(ref, fr) - frame_ink(cand, fc))), 1)

    # Gates: design kept, W kept, cleaner than the reference.
    res["gates"] = {
        "same_design (corr_s10>=0.85)": res["design_corr_s10"] >= 0.85,
        "same_W (w_iou>=0.93)": res["w_iou"] >= 0.93,
        "symmetric (>=0.95)": res["cand_symmetry"] >= 0.95,
        "fewer_specks": res["cand_specks"] < res["ref_specks"],
        "less_jitter": res["cand_jitter_pct"] < res["ref_jitter_pct"],
        "crisper (midtone < ref)": res["cand_midtone_pct"] < res["ref_midtone_pct"],
        "colors (dE<=8)": (res["w_dE"] if res["w_dE"] is not None else 99) <= 8 and res["frame_dE"] <= 8,
    }
    res["passed"] = f"{sum(res['gates'].values())}/{len(res['gates'])}"
    json.dump(res, open(os.path.join(a.out, f"{a.label}-scores.json"), "w"), indent=1)
    subprocess.run(["node", os.path.join(HERE, "render.mjs"), "board", a.ref, a.full, a.mono,
                    os.path.join(a.out, f"{a.label}-board.png"), a.viewbox], check=True)
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()
