# Crest evaluation harness

Scores a redrawn crest against the couple's original stamp, so "cleaner but
still the same stamp" is measured, not guessed. It also builds a visual board
for the final call by eye.

- `reference/stamp-reference.png`: the original stamp (1168x1134).
- `build_crest.py`: builds the clean v2 crest from the reference. `PARAMS` holds
  every tunable; `FINAL` is the chosen round.
- `eval.py`: renders a candidate in the reference's pixel space, scores it, and
  writes `<label>-scores.json`, `<label>-render.png` and `<label>-board.png`.
- `render.mjs`: headless Chrome rendering and the board.

## Setup

Python 3 with `numpy`, `opencv-python-headless` and `pillow`. Node, with
Playwright installed somewhere on `NODE_PATH`, and Google Chrome. You also need
`potrace` (`brew install potrace`).

## Run

```sh
# Build (writes cand-full.svg and cand-mono.svg)
python build_crest.py reference/stamp-reference.png out/
# Try a variation without editing the file
python build_crest.py reference/stamp-reference.png out/ '{"mask_level":0.6,"fill_layer":false}'

# Score it and make the board
NODE_PATH=/path/to/node_modules python eval.py \
  --ref reference/stamp-reference.png --full out/cand-full.svg --mono out/cand-mono.svg \
  --out out/eval --label try1
```

Candidates are drawn in reference pixel coordinates; `eval.py` overrides the
viewBox to `0 0 1168 1134` to lay the candidate over the reference. The
published files keep a cropped viewBox.

## What it checks

| Metric | Meaning | Gate |
|---|---|---|
| design_corr_s4 / s10 | Blurred ink maps correlate: same design | s10 >= 0.85 |
| design_iou | Ink footprint overlap | (info) |
| w_iou | The W alone overlaps | >= 0.93 |
| symmetry | Frame mirror correlation | >= 0.95 |
| specks | Tiny isolated fragments in the frame | fewer than reference |
| jitter_pct | Outline wobble vs. a smoothed outline | less than reference |
| midtone_pct | Soft haze share of inked pixels | less than reference |
| w_dE, frame_dE | Color distance from the reference | <= 8 |

The board shows the reference and the candidate at 800px, 2x detail crops, and
the one-color file in use: the footer (200px, cream on dark) and the header
(64px on cream, white on a photo, and 44px).

## Round history (2026-12-01)

| Round | Change | corr s10 | symmetry | specks | jitter | Gates | By eye |
|---|---|---|---|---|---|---|---|
| ref | the original stamp | 1 | 0.84 | 11 | 20.8 | | blurry emboss, lopsided |
| r1 | skeleton traced into polylines | | | | | | dashed, broken strokes |
| r2 | skeleton re-inked as disks, right half mirrored | 0.967 | 0.998 | 3 | 18.8 | 7/7* | crisp but heavy; boxy leaves; bottom flower mirrored into a "bug" |
| r3 | thinner strokes, center motifs left unmirrored, swallows traced directly | 0.956 | 0.975 | 3 | 17.7 | 7/7 | lighter, but angular, twiggy leaves |
| r4a | trace the cleaned line mask instead of a skeleton | 0.973 | 0.983 | 6 | 22.4 | 6/7 | leaf strokes closer to the drawing, a bit fragmentary |
| r5d | + pale raised-fill layer (the emboss as one crisp shape) | 0.979 | 0.987 | 1 | 21.3 | 6/7 | reads as the same stamp, crisp; lines slightly heavy |
| r6g | smoother, rounder lines, paler fill | 0.982 | 0.985 | 5 | 20.7 | 7/7 | best balance so far |
| r7 | same at lower trace resolution (smaller file) | 0.982 | 0.985 | 2 | 20.3 | 7/7 | identical by eye |
| r8 | swallow feathers reconnected | 0.980 | 0.985 | 2 | 20.3 | 7/7 | **chosen** |

\* r2's color gate was a harness bug (a perfect 0.0 color match read as false), since fixed.

Published as `public/images/wilts-crest-v2.svg` (full color: frame lines
`#a29a90` over a pale relief `#eee9e1`, swallows `#8f877f`, W `#898079`) and
`public/images/wilts-crest-v2-mono.svg` (one fill, for CSS masks).
