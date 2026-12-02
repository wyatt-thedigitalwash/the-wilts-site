"""
Builds the clean crest (v2) from the reference stamp image.

  W         smoothed at 4x and traced with potrace into clean curves.
  Frame     the emboss is reduced to its drawn line work (a ridge filter),
            made exactly symmetric by mirroring one half, thinned to a
            skeleton, pruned of specks and spurs, smoothed, then re-inked as
            tapered pen strokes at high resolution and traced with potrace.
  Swallows  re-inked the same way, with finer strokes.

Everything is drawn in reference pixel coordinates, so the harness can lay it
over the reference directly. Tunables live in PARAMS; rounds pass overrides.

  python build_crest.py ref.png outdir [json-overrides]
"""
import json, os, subprocess, sys, tempfile
import numpy as np, cv2

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eval import w_mask, zhang_suen  # noqa: E402

PARAMS = dict(
    axis=553.5, mirror_half="right",            # frame symmetry
    S=3, sigmas=[1.5, 2.5, 3.5], t_hi=22.0, t_lo=9.0, min_area=60,   # line extraction at S x
    spur=18, wsmooth=6.0, wmin=1.3, wmax=3.0, wscale=0.9, taper_len=10, taper_min=0.35, round=0.6,  # strokes (ref px)
    sw_S=8, sw_wmin=0.55, sw_wmax=1.3, sw_wscale=0.9, sw_t_hi=10.0, sw_t_lo=4.0, sw_spur=10, sw_taper_len=4, sw_round=0.25,
    w_S=4, w_sigma=1.2, alphamax=1.1, opttol=0.3,
    color_w="#898079", color_frame="#a29a90", color_swallow="#8f877f",
    viewbox="119 145 872 876", center_band=0, ridge_blur=0.0,
    sw_mode="skeleton", sw_sigma=0.5, sw_level=0.3, frame_mode="skeleton", mask_level=0.5,
    out_scale=6, sw_out_scale=8, fill_layer=False, fill_t=5.0, fill_blur=1.0, fill_close=3, fill_min_area=40, fill_round=1.2, color_fill="#ebe6de",
)
# Round 8, the chosen design (see README for the round history).
FINAL = {
    "frame_mode": "mask",
    "sigmas": [
        1.2,
        2.0
    ],
    "ridge_blur": 0.5,
    "center_band": 40,
    "min_area": 80,
    "sw_mode": "threshold",
    "sw_sigma": 0.6,
    "sw_level": 0.2,
    "t_lo": 8,
    "t_hi": 20,
    "alphamax": 1.15,
    "opttol": 1.0,
    "round": 1.0,
    "mask_level": 0.55,
    "fill_layer": True,
    "fill_t": 7,
    "fill_close": 2,
    "fill_round": 1.4,
    "color_fill": "#eee9e1",
    "out_scale": 2,
    "sw_out_scale": 4
}
PARAMS.update(FINAL)
SWALLOW_BOX = (465, 295, 650, 440)


def ridge(img, sigmas):
    out = np.zeros_like(img)
    for s in sigmas:
        g = cv2.GaussianBlur(img, (0, 0), s)
        dxx = cv2.Sobel(g, cv2.CV_32F, 2, 0, ksize=3); dyy = cv2.Sobel(g, cv2.CV_32F, 0, 2, ksize=3); dxy = cv2.Sobel(g, cv2.CV_32F, 1, 1, ksize=3)
        l1 = (dxx + dyy + np.sqrt((dxx - dyy) ** 2 + 4 * dxy ** 2)) / 2
        out = np.maximum(out, np.clip(l1, 0, None) * s * s)
    return out


def hysteresis(r, lo, hi):
    weak = (r > lo).astype(np.uint8)
    n, lab = cv2.connectedComponents(weak, connectivity=8)
    strong = np.unique(lab[r > hi]); strong = strong[strong > 0]
    return np.isin(lab, strong).astype(np.uint8)


def drop_small(b, area):
    n, lab, st, _ = cv2.connectedComponentsWithStats(b, connectivity=8)
    return np.isin(lab, [i for i in range(1, n) if st[i, 4] >= area]).astype(np.uint8)


NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def neighbors(sk, y, x):
    H, W = sk.shape
    return [(y + dy, x + dx) for dy, dx in NB if 0 <= y + dy < H and 0 <= x + dx < W and sk[y + dy, x + dx]]


def degree_map(sk):
    k = np.ones((3, 3), np.float32); k[1, 1] = 0
    return cv2.filter2D(sk.astype(np.float32), -1, k, borderType=cv2.BORDER_CONSTANT) * sk


def prune(sk, length):
    sk = sk.copy()
    for _ in range(2):
        deg = degree_map(sk)
        ends = list(zip(*np.where((deg == 1))))
        for y, x in ends:
            path = [(y, x)]; prev = None; cur = (y, x)
            while True:
                nb = [p for p in neighbors(sk, *cur) if p != prev and p not in path[-3:]]
                if len(nb) != 1: break
                prev, cur = cur, nb[0]
                if degree_map_at(sk, cur) > 2: break
                path.append(cur)
                if len(path) > length: break
            if len(path) <= length and degree_map_at(sk, cur) > 2:
                for p in path: sk[p] = 0
    return sk


def degree_map_at(sk, p):
    return len(neighbors(sk, *p))


def trace_paths(sk):
    """Split a skeleton into polylines between endpoints and junctions."""
    sk = sk.copy().astype(np.uint8)
    visited = np.zeros_like(sk)
    deg = degree_map(sk)
    nodes = set(zip(*np.where((deg == 1) | (deg > 2))))
    paths = []
    def walk(start, nxt):
        path = [start, nxt]; visited[nxt] = 1
        prev, cur = start, nxt
        while cur not in nodes:
            nb = [p for p in neighbors(sk, *cur) if p != prev and not (visited[p] and p not in nodes)]
            if not nb: break
            # prefer straight-ish continuation
            prev, cur = cur, nb[0]
            path.append(cur); visited[cur] = 1
        return path
    for n in nodes:
        visited[n] = 1
        for nb in neighbors(sk, *n):
            if not visited[nb] or nb in nodes:
                if nb in nodes and (nb, n) in [(p[0], p[-1]) for p in paths[-8:]]: continue
                paths.append(walk(n, nb))
    # closed loops with no nodes
    rest = (sk > 0) & (visited == 0)
    while rest.any():
        y, x = map(int, np.argwhere(rest)[0])
        path = [(y, x)]; visited[y, x] = 1; cur = (y, x); prev = None
        while True:
            nb = [p for p in neighbors(sk, *cur) if not visited[p]]
            if not nb: break
            prev, cur = cur, nb[0]; path.append(cur); visited[cur] = 1
        path.append(path[0]); paths.append(path)
        rest = (sk > 0) & (visited == 0)
    return [np.array(p, np.float32)[:, ::-1] for p in paths if len(p) >= 3]  # (x, y)


def gsmooth(a, sigma, closed=False):
    if sigma <= 0 or len(a) < 5: return a
    r = int(3 * sigma); k = cv2.getGaussianKernel(2 * r + 1, sigma).ravel()
    if closed:
        p = np.concatenate([a[-r:], a, a[:r]])
    else:
        p = np.concatenate([np.repeat(a[:1], r, 0), a, np.repeat(a[-1:], r, 0)])
    out = np.stack([np.convolve(p[:, i], k, mode="valid") for i in range(a.shape[1])], 1) if a.ndim == 2 else np.convolve(p, k, mode="valid")
    return out


def endpoint_distance(sk, limit):
    """Geodesic distance (in skeleton steps) from the nearest free endpoint, capped at limit."""
    deg = degree_map(sk)
    dist = np.full(sk.shape, limit, np.float32)
    frontier = list(zip(*np.where(deg == 1)))
    for p in frontier: dist[p] = 0
    d = 0
    while frontier and d < limit:
        d += 1; nxt = []
        for p in frontier:
            for q in neighbors(sk, *p):
                if dist[q] > d:
                    dist[q] = d; nxt.append(q)
        frontier = nxt
    return dist


def ink_skeleton(sk, thick, scale_in, scale_out, canvas_hw, P, wmin, wmax, wscale, smooth_px):
    """Union of disks along the skeleton, width from the original line thickness
    (smoothed along the line), tapered toward free ends, then rounded off."""
    ys, xs = np.where(sk > 0)
    skf = sk.astype(np.float32)
    k = P["wsmooth"] * scale_in
    num = cv2.GaussianBlur(thick * skf, (0, 0), k); den = cv2.GaussianBlur(skf, (0, 0), k) + 1e-6
    wfield = np.clip(num / den / scale_in * wscale, wmin, wmax)
    tlen = P["taper_len"] * scale_in
    ed = endpoint_distance(sk, int(tlen))
    ramp = P["taper_min"] + (1 - P["taper_min"]) * np.clip(ed / tlen, 0, 1)
    H, W = canvas_hw
    canvas = np.zeros((H, W), np.uint8)
    f = scale_out / scale_in
    for y, x in zip(ys, xs):
        rad = wfield[y, x] * ramp[y, x] * scale_out / 2
        cv2.circle(canvas, (int(round((x + 0.5) * f)), int(round((y + 0.5) * f))), max(1, int(round(rad))), 255, -1, lineType=cv2.LINE_8)
    if smooth_px > 0:
        b = cv2.GaussianBlur(canvas.astype(np.float32), (0, 0), smooth_px * scale_out)
        canvas = ((b > 127) * 255).astype(np.uint8)
    return canvas


def potrace_paths(binary, scale, P, turd=4):
    """binary (uint8 255=ink) at `scale` x ref -> list of SVG path d strings in ref px."""
    with tempfile.TemporaryDirectory() as td:
        pbm = os.path.join(td, "in.pbm"); out = os.path.join(td, "out.svg")
        h, w = binary.shape
        bits = np.packbits((binary > 127).astype(np.uint8), axis=1)
        with open(pbm, "wb") as fh:
            fh.write(f"P4\n{w} {h}\n".encode()); fh.write(bits.tobytes())
        subprocess.run(["potrace", pbm, "-s", "-o", out, "-u", "1", "-t", str(turd), "-a", str(P["alphamax"]), "-O", str(P["opttol"]), "--flat"], check=True)
        s = open(out).read()
    import re
    tr = re.search(r'<g transform="([^"]+)"', s).group(1)
    ds = re.findall(r' d="([^"]+)"', s)
    return tr, ds


def group(tr, ds, scale, fill):
    return f'<g transform="scale({1 / scale:.6f}) {tr}" fill="{fill}">' + "".join(f'<path d="{d}"/>' for d in ds) + "</g>"


def build(ref_path, outdir, overrides=None):
    P = dict(PARAMS); P.update(overrides or {})
    os.makedirs(outdir, exist_ok=True)
    bgr = cv2.imread(ref_path)[..., :3]
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32)
    H, W = gray.shape
    bgv = float(np.median(gray[:20, :20]))
    wm = w_mask(gray)

    # ---- W
    S = P["w_S"]
    d = np.clip((bgv - gray) / (bgv - 137.0), 0, 1)
    region = cv2.dilate(wm.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    dw = np.where(region, d, 0).astype(np.float32)
    up = cv2.resize(dw, (W * S, H * S), interpolation=cv2.INTER_CUBIC)
    up = cv2.GaussianBlur(up, (0, 0), P["w_sigma"] * S / 2)
    wbin = ((up > 0.5) * 255).astype(np.uint8)
    tr_w, ds_w = potrace_paths(wbin, S, P, turd=40)

    # ---- frame
    S = P["S"]
    gu = cv2.resize(gray, (W * S, H * S), interpolation=cv2.INTER_CUBIC)
    r = ridge(gu, P["sigmas"])
    excl = cv2.resize(cv2.dilate(wm.astype(np.uint8), np.ones((11, 11), np.uint8)), (W * S, H * S), interpolation=cv2.INTER_NEAREST) > 0
    x0, y0, x1, y1 = SWALLOW_BOX
    excl[y0 * S:y1 * S, x0 * S:x1 * S] = True
    r[excl] = 0
    ax = P["axis"] * S + (S - 1) / 2
    M = np.float32([[-1, 0, 2 * ax], [0, 1, 0]])
    rm = cv2.warpAffine(r, M, (W * S, H * S))
    xs = np.arange(W * S)[None, :]
    r_orig = r
    if P["mirror_half"] == "right":
        r = np.where(xs >= ax, r, rm)
    elif P["mirror_half"] == "left":
        r = np.where(xs <= ax, r, rm)
    elif P["mirror_half"] == "mean":
        r = (r + rm) / 2
    elif P["mirror_half"] == "max":
        r = np.maximum(r, rm)
    if P["center_band"] > 0:
        # Motifs that straddle the axis (top and bottom center) are drawn
        # asymmetrically; mirroring half of one makes a lopsided butterfly.
        band = np.abs(xs - ax) < P["center_band"] * S
        r = np.where(band, r_orig, r)
    if P["ridge_blur"] > 0:
        r = cv2.GaussianBlur(r, (0, 0), P["ridge_blur"] * S)
    lines = hysteresis(r, P["t_lo"], P["t_hi"])
    lines = cv2.morphologyEx(lines, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    lines = drop_small(lines, P["min_area"] * S)
    thick = cv2.distanceTransform(lines, cv2.DIST_L2, 3) * 2
    sk = zhang_suen(lines)
    sk = prune(sk, int(P["spur"] * S))
    # make exactly symmetric again after pruning: keep the chosen half and mirror the skeleton
    if P["mirror_half"] in ("right", "left"):
        keep = (xs >= ax) if P["mirror_half"] == "right" else (xs <= ax)
        band = np.abs(xs - ax) < P["center_band"] * S
        half = (sk > 0) & keep & ~band
        skm = cv2.warpAffine(half.astype(np.uint8), M, (W * S, H * S), flags=cv2.INTER_NEAREST)
        sk = (half | (skm > 0) | ((sk > 0) & band)).astype(np.uint8)
        sk = zhang_suen(cv2.dilate(sk, np.ones((3, 3), np.uint8)))
    OUT = P["out_scale"]
    if P["frame_mode"] == "mask":
        # Trace the cleaned line mask itself: keeps the drawn weight and the
        # roundness of leaves, and avoids skeleton junction artifacts.
        m = lines.copy()
        if P["mirror_half"] in ("right", "left"):
            band = np.abs(xs - ax) < P["center_band"] * S
            keep = ((xs >= ax) if P["mirror_half"] == "right" else (xs <= ax)) & ~band
            half = (m > 0) & keep
            mm = cv2.warpAffine(half.astype(np.uint8), M, (W * S, H * S), flags=cv2.INTER_NEAREST)
            m = (half | (mm > 0) | ((m > 0) & band)).astype(np.uint8)
        up = cv2.resize(m.astype(np.float32), (W * OUT, H * OUT), interpolation=cv2.INTER_LINEAR)
        up = cv2.GaussianBlur(up, (0, 0), P["round"] * OUT)
        fcanvas = ((up > P["mask_level"]) * 255).astype(np.uint8)
    else:
        fcanvas = ink_skeleton(sk, thick, S, OUT, (H * OUT, W * OUT), P, P["wmin"], P["wmax"], P["wscale"], P["round"])
    nfr = int(sk.sum())
    tr_f, ds_f = potrace_paths(fcanvas, OUT, P, turd=20)

    # ---- raised fill (the emboss's paper relief), as one crisp pale shape
    fill_svg = ""
    if P["fill_layer"]:
        dev = cv2.GaussianBlur(np.abs(gu - bgv), (0, 0), P["fill_blur"] * S)
        fm = (dev > P["fill_t"]).astype(np.uint8)
        fm[excl] = 0
        fm = cv2.morphologyEx(fm, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (P["fill_close"] * S | 1, P["fill_close"] * S | 1)))
        fm = drop_small(fm, P["fill_min_area"] * S * S)
        if P["mirror_half"] in ("right", "left"):
            band = np.abs(xs - ax) < P["center_band"] * S
            keep = ((xs >= ax) if P["mirror_half"] == "right" else (xs <= ax)) & ~band
            half = (fm > 0) & keep
            mm = cv2.warpAffine(half.astype(np.uint8), M, (W * S, H * S), flags=cv2.INTER_NEAREST)
            fm = (half | (mm > 0) | ((fm > 0) & band)).astype(np.uint8)
        upf = cv2.GaussianBlur(cv2.resize(fm.astype(np.float32), (W * 2, H * 2), interpolation=cv2.INTER_AREA), (0, 0), P["fill_round"] * 2)
        tr_fl, ds_fl = potrace_paths(((upf > 0.5) * 255).astype(np.uint8), 2, P, turd=30)
        fill_svg = group(tr_fl, ds_fl, 2, P["color_fill"])

    # ---- swallows
    S2 = P["sw_S"]
    crop = gray[y0:y1, x0:x1]
    cu = cv2.resize(crop, ((x1 - x0) * S2, (y1 - y0) * S2), interpolation=cv2.INTER_CUBIC)
    if P["sw_mode"] == "threshold":
        # The swallows are already clean line drawings: trace them as they are.
        dsw = np.clip((bgv - cu) / (bgv - 150.0), 0, 1)
        dsw = cv2.GaussianBlur(dsw, (0, 0), P["sw_sigma"] * S2 / 3)
        scanvas = ((dsw > P["sw_level"]) * 255).astype(np.uint8)
        scanvas = drop_small(scanvas // 255, 12 * S2).astype(np.uint8) * 255
        OUT2 = P["sw_out_scale"]
        if OUT2 != S2:
            small = cv2.resize(scanvas.astype(np.float32), ((x1 - x0) * OUT2, (y1 - y0) * OUT2), interpolation=cv2.INTER_AREA)
            scanvas = ((small > 127) * 255).astype(np.uint8)
        tr_s, ds_s = potrace_paths(scanvas, OUT2, P, turd=6)
    rs = ridge(cu, [s * S2 / 3 for s in (0.8, 1.2)])
    sl = hysteresis(rs, P["sw_t_lo"], P["sw_t_hi"])
    sl = drop_small(sl, 30 * S2)
    sthick = cv2.distanceTransform(sl, cv2.DIST_L2, 3) * 2
    ssk = prune(zhang_suen(sl), int(P["sw_spur"] * S2 / 3))
    if P["sw_mode"] != "threshold":
        OUT2 = 12
        Psw = dict(P); Psw["wsmooth"] = 1.5; Psw["taper_len"] = P["sw_taper_len"]
        scanvas = ink_skeleton(ssk, sthick, S2, OUT2, ((y1 - y0) * OUT2, (x1 - x0) * OUT2), Psw, P["sw_wmin"], P["sw_wmax"], P["sw_wscale"], P["sw_round"])
        tr_s, ds_s = potrace_paths(scanvas, OUT2, P, turd=10)
    sw_group = lambda fill: f'<g transform="translate({x0} {y0})">' + group(tr_s, ds_s, OUT2, fill) + "</g>"

    head = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{P["viewbox"]}" role="img" aria-labelledby="wilts-crest-title"><title id="wilts-crest-title">The Wilts monogram, a script W inside a floral frame with two swallows</title>'
    full = head + fill_svg + group(tr_f, ds_f, OUT, P["color_frame"]) + sw_group(P["color_swallow"]) + group(tr_w, ds_w, P["w_S"], P["color_w"]) + "</svg>\n"
    mono = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{P["viewbox"]}"><!-- One-color crest for CSS masks. Full color: wilts-crest-v2.svg -->'
            + group(tr_f, ds_f, OUT, "#000") + sw_group("#000") + group(tr_w, ds_w, P["w_S"], "#000") + "</svg>\n")
    open(os.path.join(outdir, "cand-full.svg"), "w").write(full)
    open(os.path.join(outdir, "cand-mono.svg"), "w").write(mono)
    cv2.imwrite(os.path.join(outdir, "debug-lines.png"), cv2.resize(255 - lines * 255, (W, H), interpolation=cv2.INTER_AREA))
    print("bytes: frame", sum(map(len, ds_f)), "swallows", sum(map(len, ds_s)), "W", sum(map(len, ds_w)), "fill", len(fill_svg), "| full", len(full), "mono", len(mono))


if __name__ == "__main__":
    build(sys.argv[1], sys.argv[2], json.loads(sys.argv[3]) if len(sys.argv) > 3 else None)
