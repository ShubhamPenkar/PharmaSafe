"""The hand-written India data must name a source for everything and never show a percentage without saying of what."""

import csv
import gzip
import json
from pathlib import Path

REFERENCE = Path(__file__).resolve().parents[2] / "configs/reference"
CONDITIONS = json.loads((REFERENCE / "india_drug_use.json").read_text(encoding="utf-8"))["conditions"]


def test_every_claim_has_a_source_and_a_meaning():
    assert len({c["id"] for c in CONDITIONS}) == len(CONDITIONS) == 25
    for c in CONDITIONS:
        assert c["group"] and all(s["url"].startswith("https://") and s["text"] for s in c["studies"])
        assert bool(c["studies"]) == any(d["basis"] != "listed" for d in c["drugs"])   # a page without studies claims none
        for d in c["drugs"]:
            assert (d["share"] is None) == (d["share_of"] is None) and not (d["share"] and d["finding"])
            assert d["share"] is None or 0 < d["share"] <= 100
            assert d["parts"] == sorted(d["parts"])
            assert (d["basis"] == "listed") == (not d["share"] and not d["finding"])
            assert d["basis"] != "listed" or d["essential"]           # nothing is listed without a reason
            assert d["basis"] != "guideline" or d["share"] is None    # a guideline says what to use, not how many do
        shares = [d["share"] for d in c["drugs"] if d["share"]]
        assert shares == sorted(shares, reverse=True)


def test_brand_examples_contain_the_drug():
    with gzip.open(REFERENCE / "india_brands.csv.gz", "rt", encoding="utf-8") as f:
        brands = {}
        for row in csv.DictReader(f):
            brands.setdefault(row["brand"], set()).update(row["drug_keys"].split("|"))
    same = {"VALPROIC ACID": "VALPROATE"}
    for d in (d for c in CONDITIONS for d in c["drugs"] if d["brand"]):
        brand = d["brand"].upper().removesuffix(" 650")
        assert {same.get(p, p) for p in d["parts"]} <= brands[brand], d["brand"]
