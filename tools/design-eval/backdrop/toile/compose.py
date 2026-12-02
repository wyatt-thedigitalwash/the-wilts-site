"""
Compose extracted motifs into a seamless toile tile, plus a linen weave tile.

  python compose.py <motifs_dir> <out_dir> [--seed N] [--size 640]

Outputs (all at 2x, i.e. 2 image pixels per CSS pixel):
  toile-mask.png   white = ink. Used as a CSS mask over the ink color, so the
                   ink is a design token, not baked into the image.
  linen.png        near-white weave, multiplied over the surface.
  preview.png      cream + ink + linen at the reference's 3x scale, for
                   metrics.py score.

The tile wraps on all four edges (every motif is also drawn shifted by the tile
size), so it repeats with no seams.
"""

import argparse
import json
from pathlib import Path

import cv2
import numpy as np

R = 2  # image pixels per CSS pixel in the shipped tiles

# Curated motif library: file stem -> role. Heroes are the big engraved
# flowers placed first; mids fill the spaces between; sprigs knit it together.
# Insects, heavy-lined sketches and whole bouquets were left out on review.
LIBRARY = {
    "hero": ["wm-c12-00", "wm-c13-00", "523456-00", "523457-00", "523458-00",
             "133052-01", "133052-02", "133053-01", "133053-02", "wm-c02-00"],
    "mid": ["104265-02", "104265-04", "104266-02", "104266-00", "104218-02", "104218-05",
            "104218-06", "104218-07", "104218-00", "133052-04", "133052-03"],
    "sprig": ["104218-01", "104218-03", "104218-04", "104218-08", "104218-09", "104218-10",
              "104218-11", "104265-09", "104266-06", "104266-07", "wm-c02-01"],
}
# CSS px per extracted-motif px, per source plate, so every motif from one
# plate keeps the same line weight.
SOURCE_SCALE = {"5234": 0.17, "1330": 0.2, "1042": 0.2, "wm-c0": 0.12, "wm-c1": 0.065}


def source_scale(stem):
    return next(v for k, v in sorted(SOURCE_SCALE.items(), key=lambda kv: -len(kv[0])) if stem.startswith(k))

def bgr(hexstr):
    h = hexstr.lstrip("#")
    return (int(h[4:6], 16), int(h[2:4], 16), int(h[0:2], 16))


CRISP = (0.25, 0.6)  # alpha range stretched to 0..1: drops grey wash, keeps lines


# Dense wood engravings: their hatching is finer than a screen pixel at this
# size, so it is kept as soft tone (lighter overall) instead of crisp lines.
TONAL = ("wm-c1",)
TONAL_GAIN = 0.5


def load_motif(dirpath, stem):
    """Read a motif mask and clean it into smooth, continuous lines: a light
    blur closes the pitted, bitten edges of etched lines, the contrast curve
    drops paper haze, and loose specks (plate grain, stipple dust) go."""
    m = cv2.imread(str(Path(dirpath) / f"{stem}.png"), cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255.0
    tonal = stem.startswith(TONAL)
    if tonal:
        # Sharpen before softening so petal edges survive as edges.
        m = np.clip(m + 0.8 * (m - cv2.GaussianBlur(m, (0, 0), 3)), 0, 1)
    tone = np.clip(m, 0, 1) ** 1.3 * TONAL_GAIN if tonal else None
    m = cv2.GaussianBlur(m, (0, 0), 0.9)
    lo, hi = CRISP
    t = np.clip((m - lo) / (hi - lo), 0, 1)
    t = t * t * (3 - 2 * t)
    n, lab, st, _ = cv2.connectedComponentsWithStats((t > 0.3).astype(np.uint8), 8)
    keep = np.zeros(n, bool)
    keep[1:] = st[1:, 4] >= 160  # loose specks read as dust at pattern scale
    lines = t * cv2.dilate(keep[lab].astype(np.uint8), np.ones((3, 3), np.uint8))
    if tonal:
        # Soft shading for the masses, with the strongest lines kept crisp on
        # top so the engraving still reads as drawn.
        return np.maximum(tone * 0.6, lines * (lines > 0.9) * 0.7)
    return lines


def silhouette(alpha):
    """Filled outline of a motif, used to let it sit in front of the faint
    background layer the way printed toile layers overlap."""
    m = (alpha > 0.2).astype(np.uint8)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k)
    ff = m.copy()
    h, w = m.shape
    mask = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(ff, mask, (0, 0), 1)
    filled = m | (1 - ff)
    return cv2.GaussianBlur(filled.astype(np.float32), (0, 0), 3)


def transform(alpha, scale, angle, flip):
    if flip:
        alpha = alpha[:, ::-1]
    h, w = alpha.shape
    M = cv2.getRotationMatrix2D((w / 2, h / 2), angle, scale)
    cos, sin = abs(M[0, 0]), abs(M[0, 1])
    nw, nh = int(h * sin + w * cos) + 4, int(h * cos + w * sin) + 4
    M[0, 2] += nw / 2 - w / 2
    M[1, 2] += nh / 2 - h / 2
    return cv2.warpAffine(alpha, M, (nw, nh), flags=cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR)


def stamp(canvas, img, cx, cy, op):
    """Draw img centered at (cx, cy) on a wrapping canvas."""
    H, W = canvas.shape
    h, w = img.shape
    x0, y0 = int(cx - w / 2), int(cy - h / 2)
    for dy in (-H, 0, H):
        for dx in (-W, 0, W):
            xa, ya = x0 + dx, y0 + dy
            ix0, iy0 = max(0, -xa), max(0, -ya)
            cx0, cy0 = max(0, xa), max(0, ya)
            cx1, cy1 = min(W, xa + w), min(H, ya + h)
            if cx1 <= cx0 or cy1 <= cy0:
                continue
            region = canvas[cy0:cy1, cx0:cx1]
            piece = img[iy0:iy0 + (cy1 - cy0), ix0:ix0 + (cx1 - cx0)]
            op(region, piece)


def occupancy(canvas, sigma, step=8):
    """Blur that wraps, so the empty-space search sees across tile edges.
    Worked out on a map 1/step the size, then sampled back at full scale."""
    small = cv2.resize(canvas, (canvas.shape[1] // step, canvas.shape[0] // step), interpolation=cv2.INTER_AREA)
    s = max(1.0, sigma / step)
    pad = min(int(s * 3), min(small.shape) - 1)
    big = np.pad(small, pad, mode="wrap")
    blurred = cv2.GaussianBlur(big, (0, 0), s)[pad:-pad or None, pad:-pad or None]
    return cv2.resize(blurred, (canvas.shape[1], canvas.shape[0]), interpolation=cv2.INTER_LINEAR)


def compose(motifs_dir, size, seed, coverage_target, faint=0.5, scale_mul=1.0, heroes_n=3):
    rng = np.random.default_rng(seed)
    S = size * R
    front = np.zeros((S, S), np.float32)
    back = np.zeros((S, S), np.float32)
    knock = np.zeros((S, S), np.float32)

    def place(stem, layer, cx=None, cy=None):
        scale = source_scale(stem) * R * scale_mul * rng.uniform(0.85, 1.15)
        a = transform(load_motif(motifs_dir, stem), scale, rng.uniform(-35, 35), rng.random() < 0.5)
        if cx is None:
            cy, cx = best_fit(front + back * faint, a, rng)
        target = front if layer == "front" else back
        stamp(target, a, cx, cy, lambda r, p: np.maximum(r, p, out=r))
        if layer == "front":
            stamp(knock, silhouette(a), cx, cy, lambda r, p: np.maximum(r, p, out=r))

    # Heroes on a jittered grid so the big flowers spread evenly.
    heroes = list(rng.permutation(LIBRARY["hero"]))
    n = heroes_n
    for i in range(n):
        for j in range(n):
            if not heroes:
                heroes = list(rng.permutation(LIBRARY["hero"]))
            off = (S / n) / 2 * (i % 2)  # half-drop between columns
            place(heroes.pop(), "front", (i + 0.5) * S / n + rng.uniform(-0.1, 0.1) * S / n,
                  ((j + 0.5) * S / n + off + rng.uniform(-0.1, 0.1) * S / n) % S)
    # Faint layer behind, then mids and sprigs until coverage is reached.
    for stem in rng.permutation(LIBRARY["mid"] + LIBRARY["hero"])[: n * n]:
        place(stem, "back")
    pool = LIBRARY["mid"] + LIBRARY["sprig"] * 2
    for _ in range(260):
        ink = np.maximum(front, back * faint * (1 - knock))
        if (ink > 0.25).mean() >= coverage_target:
            break
        place(pool[rng.integers(len(pool))], "front")
    return np.clip(np.maximum(front, back * faint * (1 - knock)), 0, 1)


def best_fit(canvas, motif, rng, step=8):
    """Where on the wrapping tile this motif's footprint overlaps the least
    existing ink. Exact for every position at once: a circular
    cross-correlation of the (blurred) ink map with the motif's footprint,
    done in Fourier space on a map 1/step the size."""
    H, W = canvas.shape
    h, w = H // step, W // step
    occ = cv2.resize(canvas, (w, h), interpolation=cv2.INTER_AREA)
    occ = cv2.GaussianBlur(np.pad(occ, 6, mode="wrap"), (0, 0), 2)[6:-6, 6:-6]
    fp = cv2.resize(motif, (max(1, motif.shape[1] // step), max(1, motif.shape[0] // step)), interpolation=cv2.INTER_AREA)
    fp = cv2.dilate(fp, np.ones((3, 3), np.uint8))
    k = np.zeros((h, w), np.float32)
    fh, fw = min(fp.shape[0], h), min(fp.shape[1], w)
    k[:fh, :fw] = fp[:fh, :fw]
    k = np.roll(k, (-(fh // 2), -(fw // 2)), axis=(0, 1))  # centre the footprint
    cost = np.real(np.fft.ifft2(np.fft.fft2(occ) * np.conj(np.fft.fft2(k))))
    cost += rng.random(cost.shape) * cost.std() * 0.15  # a little variety
    y, x = np.unravel_index(np.argmin(cost), cost.shape)
    return int(y * step + step / 2), int(x * step + step / 2)


def periodic_noise(shape, sigma, rng):
    """Smooth random field that tiles seamlessly (filtered in Fourier space)."""
    h, w = shape
    f = np.fft.fft2(rng.standard_normal(shape))
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.fftfreq(w)[None, :]
    f *= np.exp(-(fx ** 2 + fy ** 2) * (2 * np.pi * sigma) ** 2 / 2)
    n = np.real(np.fft.ifft2(f))
    return (n - n.mean()) / (n.std() + 1e-9)


def linen(size_css, seed, period_css=1.3, strength=0.028):
    """Plain-weave linen: warp and weft threads with slubs (thick, uneven
    stretches) and a little grain. Returns a multiply texture around 0.98."""
    rng = np.random.default_rng(seed + 99)
    S = size_css * R
    p = period_css * R
    # Snap the period so a whole number of threads fits the tile (seamless).
    k = max(1, round(S / p))
    p = S / k
    y, x = np.mgrid[:S, :S].astype(np.float32)
    # Thread brightness varies along each thread (slubs) and between threads.
    warp_var = periodic_noise((1, S), 2, rng)[0] * 0.6 + periodic_noise((S, S), 6, rng) * 0.5
    weft_var = periodic_noise((S, 1), 2, rng)[:, 0][:, None] * 0.6 + periodic_noise((S, S), 6, rng) * 0.5
    warp = np.cos(2 * np.pi * x / p) * (1 + 0.5 * warp_var)
    weft = np.cos(2 * np.pi * y / p) * (1 + 0.5 * weft_var)
    over = (np.floor(x / p) + np.floor(y / p)) % 2  # plain weave over/under
    t = np.where(over > 0, warp, weft) * 0.6 + (warp + weft) * 0.2
    t += periodic_noise((S, S), 0.7, rng) * 0.35 + periodic_noise((S, S), 18, rng) * 0.06
    t = t / (t.std() + 1e-9)
    return np.clip(1 - strength * 0.7 + strength * t, 0.85, 1.0)


def render(mask, lin, ground, ink, scale_from_2x=1.5, out_shape=None):
    """Cream + ink through the mask + linen multiplied on top, resampled to the
    3x reference scale and tiled to out_shape (h, w)."""
    m = cv2.resize(mask, None, fx=scale_from_2x, fy=scale_from_2x, interpolation=cv2.INTER_LINEAR)
    lt = cv2.resize(lin, (m.shape[1], m.shape[0]), interpolation=cv2.INTER_LINEAR)
    h, w = out_shape or m.shape
    reps = (int(np.ceil(h / m.shape[0])), int(np.ceil(w / m.shape[1])))
    m = np.tile(m, reps)[:h, :w]
    lt = np.tile(lt, reps)[:h, :w]
    g = np.array(bgr(ground), np.float32)
    k = np.array(bgr(ink), np.float32)
    img = g * (1 - m[..., None]) + k * m[..., None]
    img *= lt[..., None]
    return np.clip(img, 0, 255).astype(np.uint8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("motifs")
    ap.add_argument("out")
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--size", type=int, default=640, help="tile size in CSS px")
    ap.add_argument("--coverage", type=float, default=0.2)
    ap.add_argument("--faint", type=float, default=0.5)
    ap.add_argument("--scale", type=float, default=1.0, help="motif size multiplier")
    ap.add_argument("--heroes", type=int, default=3, help="hero grid is N x N")
    ap.add_argument("--ink", default="#8f927b")
    ap.add_argument("--ground", default="#fbf8f3", help="surface before linen darkens it")
    ap.add_argument("--linen", type=float, default=0.05, help="weave strength")
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    mask = compose(a.motifs, a.size, a.seed, a.coverage, a.faint, a.scale, a.heroes)
    lin = linen(256, a.seed, strength=a.linen)
    cv2.imwrite(str(out / "toile-mask.png"), (mask * 255).astype(np.uint8))
    cv2.imwrite(str(out / "linen.png"), (lin * 255).astype(np.uint8))
    lin_full = np.tile(lin, (a.size // 256 + 1, a.size // 256 + 1))[: a.size * R, : a.size * R]
    cv2.imwrite(str(out / "preview.png"), render(mask, lin_full, a.ground, a.ink, out_shape=(1894, 1145)))
    (out / "params.json").write_text(json.dumps(vars(a), indent=1))


if __name__ == "__main__":
    main()
