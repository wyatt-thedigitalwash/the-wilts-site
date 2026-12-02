"""Download the public-domain source prints listed in sources.json.

  python fetch_sources.py <sources_dir>

Wikimedia rate-limits original-size downloads; files that fail are reported
so they can be fetched again later (or by hand from their page URL).
"""

import json
import sys
import time
import urllib.request
from pathlib import Path

UA = {"User-Agent": "Mozilla/5.0 botanical-pattern-research/0.1"}


def main(out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for s in json.loads((Path(__file__).parent / "sources.json").read_text()):
        dest = out / s["file"]
        if dest.exists() and dest.stat().st_size > 1000:
            continue
        try:
            with urllib.request.urlopen(urllib.request.Request(s["url"], headers=UA), timeout=60) as r:
                dest.write_bytes(r.read())
            print("ok", s["file"])
        except Exception as e:  # noqa: BLE001
            print("FAILED", s["file"], e, "->", s["page"])
        time.sleep(3)


if __name__ == "__main__":
    main(sys.argv[1])
