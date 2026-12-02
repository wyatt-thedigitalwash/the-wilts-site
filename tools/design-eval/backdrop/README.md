# Backdrop harness

Measures how closely a background "feels" like the reference toile (engraved
sage botanicals on linen), builds new toile tiles from public-domain prints,
and checks that text stays readable on top of them.

The reference is a commercial wallpaper and is never shipped or traced. It
lives in `reference/` (gitignored) and is only measured. Ask for the original
file (`IMG_5303.jpg`) to run scoring on a new machine.

## Setup

```sh
python3 -m venv .venv && .venv/bin/pip install numpy opencv-python-headless pillow
npm i -D playwright   # in a scratch folder; capture.mjs needs it and Chrome
```

## Score a background

```sh
python metrics.py reference                  # lock reference.json (done once)
python metrics.py score candidate.png        # 0-100 plus each part
python metrics.py board candidate.png out.png
```

Candidates must be at the reference's scale: a phone screenshot at 3x. The
calibration from the first session:

| Image | Score |
|---|---|
| Top or bottom half of the reference | 98.7 |
| Shipped toile (`public/images/backdrop/toile.webp`) | 81.4 |
| Raw etching, untreated | 31 |
| Plain cream | 7 |

What the score is made of: ground and ink lightness, ink coverage, edge
density, linen weave strength and period, stroke widths, **blotch** (how
evenly ink is spread at motif size; the reference is an even all-over print),
speckle, a hatching-orientation histogram, and a Gabor texture signature.

Read the board, not just the number. Early rounds scored in the 80s while
looking like grunge texture; blotch and speckle were added because of that.
The harness still cannot judge whether individual flowers are recognizable.

## Check readability on the site

```sh
node capture.mjs http://localhost:3003/ 'section[aria-label="Questions"]' out/faq 390 frame
python metrics.py gate out/faq
```

The last argument previews a Backdrop variant without editing code. The gate
checks WCAG contrast of every line of text against the darkest background
behind it (4.5:1 body, 3:1 for 24px and up) and reports how much ink sits
behind text.

## Build a new toile

```sh
python toile/fetch_sources.py sources/          # public-domain prints, see toile/CREDITS.md
python toile/extract.py sources/ motifs/        # cut motifs into clean ink masks
python toile/compose.py motifs/ out/ --seed 3   # tile + linen + preview.png
GRID='[[0],[0.7],[3],[0.31],[1,2,3,4,5,6]]' PY=.venv/bin/python toile/search.sh motifs/ out/search
```

`compose.py` places the big flowers on a half-drop grid, then fits every other
motif where its whole shape overlaps the least ink (an exact search across the
wrapping tile), so the tile repeats seamlessly and spreads evenly. The shipped
tile is `--scale 0.7 --heroes 3 --coverage 0.31 --seed 3`, exported at 1.5x
(960px for a 640px tile) as WebP, about 270 KB.

To change the motif mix, edit `LIBRARY` in `compose.py`. To add sources, add
them to `toile/sources.json` and `SOURCES` in `extract.py`, with any signature
or caption boxes in `ERASE`.
