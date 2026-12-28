"""
Builds configs/reference/india_brands.csv.gz: Indian brand names and the drugs in our data they contain, from the
Indian Medicine Dataset (MIT licence, unofficial). It names at most two ingredients per product, so a brand shown
with two may contain more.

    python scripts/build_india_brands.py                # downloads the list once into data/reference_raw/india
"""

import csv
import gzip
import io
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

import requests

from src.reference.indian_names import brand_key, in_our_data
from src.serving.gold_store import GoldStore

URL = "https://raw.githubusercontent.com/junioralive/Indian-Medicine-Dataset/main/DATA/indian_medicine_data.csv"
RAW = PROJECT_ROOT / "data/reference_raw/india/indian_medicine_data.csv"
OUT = PROJECT_ROOT / "configs/reference/india_brands.csv.gz"


def main() -> None:
    if not RAW.exists():
        RAW.parent.mkdir(parents=True, exist_ok=True)
        response = requests.get(URL, timeout=300)
        response.raise_for_status()
        RAW.with_suffix(".part").write_bytes(response.content)
        RAW.with_suffix(".part").replace(RAW)
    table = GoldStore(PROJECT_ROOT / "data/gold").table("drug_summary", columns=["drug_key", "cases_any_role"])
    reports = dict(zip(table["drug_key"].to_pylist(), table["cases_any_role"].to_pylist()))
    cache, unmatched, brands, products = {}, Counter(), defaultdict(Counter), 0
    with open(RAW, encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            names = [re.sub(r"\s*\([^()]*(\([^()]*\))?[^()]*\)\s*$", "", row[c] or "").strip() for c in ("short_composition1", "short_composition2")]
            names = [n for n in names if n and n.upper() != "NA"]
            for n in names:
                if n not in cache:
                    cache[n] = in_our_data(n, reports)
                if cache[n] is None:
                    unmatched[n] += 1
            products += 1
            key = brand_key(row["name"])
            if len(key) >= 2 and any(cache[n] for n in names):
                brands[key][tuple(sorted({(n, cache[n] or "") for n in names}))] += 1
    text = io.StringIO()
    out = csv.writer(text, lineterminator="\n")
    out.writerow(["brand", "products", "ingredients", "drug_keys"])
    rows = 0
    for key in sorted(brands):
        for parts, n in brands[key].most_common():
            out.writerow([key, n, "|".join(p[0] for p in parts), "|".join(p[1] for p in parts)])
            rows += 1
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT, "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", mtime=0) as f:   # no timestamp, so a rebuild with no changes is identical
        f.write(text.getvalue().encode("utf-8"))
    print(f"{products} products -> {len(brands)} brands, {rows} rows, {OUT.stat().st_size // 1024} KB")
    print("not in our data:", unmatched.most_common(40))


if __name__ == "__main__":
    main()
