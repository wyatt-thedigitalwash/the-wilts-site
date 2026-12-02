#!/bin/zsh
# Grid search: compose a tile per parameter set, score it, collect results.
# usage: search.sh <motifs_dir> <out_root>
M=$1; OUT=$2; HERE=${0:A:h}; PY=${PY:-python3}
mkdir -p $OUT
python3 -c '
import itertools, os, json
GRID = json.loads(os.environ.get("GRID", "[[0, 0.3], [0.7, 0.9, 1.1], [3, 4], [0.22, 0.27], [1, 2, 3]]"))
for f, s, h, c, r in itertools.product(*GRID):
    print(f, s, h, c, r)
' | xargs -P 6 -L 1 zsh -c '
  tag="f$0-s$1-h$2-c$3-r$4"; d='"$OUT"'/$tag
  '"$PY"' '"$HERE"'/compose.py '"$M"' $d --faint $0 --scale $1 --heroes $2 --coverage $3 --seed $4 --ink "#aaac97" >/dev/null 2>&1 &&
  '"$PY"' '"$HERE"'/../metrics.py score $d/preview.png > $d/score.json && echo "$(python3 -c "import json;print(json.load(open(\"$d/score.json\"))[\"score\"])") $tag"
' | sort -rn > $OUT/ranking.txt
head -12 $OUT/ranking.txt
