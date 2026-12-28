"""
Builds configs/reference/drug_use_and_labels.json: which reactions are on each drug's official US label (openFDA), and
whether the label lists the uses shown on the Diseases page. It covers the drugs in configs/reference/india_drug_use.json
(written by hand from Indian sources) and those most used in the US (MEPS, a government household survey). Run it after the Gold pipeline, and again when newer survey years or labels are wanted.

    python scripts/build_reference_data.py              # downloads what is missing into data/reference_raw
"""

import io
import json
import re
import sys
import time
import zipfile
from datetime import date
from pathlib import Path

import pandas as pd
import requests

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.reference.label_matching import terms_on_labels
from src.serving.gold_store import GoldStore

RAW = PROJECT_ROOT / "data/reference_raw"
OUT = PROJECT_ROOT / "configs/reference/drug_use_and_labels.json"
INDIA = PROJECT_ROOT / "configs/reference/india_drug_use.json"
MEPS_URL = "https://meps.ahrq.gov/data_files/pufs/{folder}/{name}.zip"
# Per year: prescriptions, links from prescription to condition, conditions, person weight
MEPS_FILES = {2022: ("h239a", "h239i", "h241", "PERWT22F"), 2023: ("h248a", "h248i", "h249", "PERWT23F")}
MIN_PEOPLE = 50        # below this the survey is too thin to rank a drug
MIN_SHARE, MAX_DRUGS = 3.0, 6
DRUG_CLASS = re.compile(r"AGENT|INHIBITOR|CORTICOSTEROID|COMBINATION|MODIFIER|NASAL|TOPICAL|OPHTHALMIC|^-\d")
# id, name, other names people type, ICD-10 codes as MEPS stores them, words on the label for this condition
CONDITIONS = [
    ("high-blood-pressure", "High blood pressure", ["hypertension"], ["I10"], r"hypertension|blood pressure"),
    ("type-2-diabetes", "Type 2 diabetes", ["diabetes", "high blood sugar"], ["E11"], r"type 2 diabetes|diabetes mellitus"),
    ("high-cholesterol", "High cholesterol", ["hyperlipidemia"], ["E78"], r"cholesterol|LDL|lipidemia"),
    ("asthma", "Asthma", [], ["J45"], r"asthma|bronchospasm"),
    ("depression", "Depression", [], ["F32", "F33"], r"depressi"),
    ("anxiety", "Anxiety", ["anxiety disorder"], ["F41"], r"anxiety|panic disorder"),
    ("migraine", "Migraine", [], ["G43"], r"migraine"),
    ("acid-reflux", "Acid reflux", ["heartburn", "gerd"], ["K21"], r"reflux|GERD|heartburn|erosive esophagitis"),
    ("underactive-thyroid", "Underactive thyroid", ["hypothyroidism"], ["E03"], r"hypothyroid"),
    ("rheumatoid-arthritis", "Rheumatoid arthritis", ["ra"], ["M05", "M06"], r"rheumatoid arthritis"),
]

# Words on the label for the other diseases in india_drug_use.json
INDIA_WORDS = {
    "heart-disease": r"myocardial infarction|coronary|angina", "heart-failure": r"heart failure|edema", "copd": r"COPD|chronic obstructive|bronchospasm",
    "allergies": r"allerg|rhinitis|urticaria|anaphyla", "tuberculosis": r"tuberculosis", "malaria": r"malaria", "typhoid": r"typhoid|salmonella typhi",
    "urinary-infection": r"urinary tract", "skin-fungal-infection": r"tinea|onychomycosis|dermatophyt", "epilepsy": r"seizure|epilep",
    "fever-and-pain": r"\bpain|fever", "osteoarthritis": r"osteoarthritis", "gout": r"\bgout", "anaemia": r"an[ae]?emi", "chronic-kidney-disease": r"kidney disease|nephropathy|renal",
}


def fetch(url: str, path: Path, params=None) -> bool:
    """Downloads once. Returns False when the source says there is no such record."""
    if path.exists():
        return True
    path.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(6):
        try:
            r = requests.get(url, params=params, timeout=60)
            if r.status_code == 404:
                return False
            r.raise_for_status()
            path.with_suffix(".part").write_bytes(r.content)
            path.with_suffix(".part").replace(path)
            return True
        except requests.RequestException as ex:
            print(f"  retrying {path.name}: {type(ex).__name__}")
            time.sleep(2 + 2 * attempt)
    raise RuntimeError(f"Could not download {url}")


def survey_use() -> pd.DataFrame:
    """One row per prescription and condition it was for, over all survey years."""
    def read(name, columns):
        path = RAW / f"{name}dta.zip"
        fetch(MEPS_URL.format(folder=name, name=f"{name}dta"), path)
        with zipfile.ZipFile(path) as z:
            member = next(n for n in z.namelist() if n.lower().endswith(".dta"))
            return pd.read_stata(io.BytesIO(z.read(member)), convert_categoricals=False, columns=columns)
    years = []
    for year, (rx, links, conditions, weight) in MEPS_FILES.items():
        drugs = read(rx, ["DUPERSID", "LINKIDX", "RXDRGNAM", "DIABEQUIP", weight]).rename(columns={weight: "weight"})
        drugs = drugs[drugs.DIABEQUIP != 1].drop_duplicates(["LINKIDX", "RXDRGNAM"])
        joined = (drugs.merge(read(links, ["CONDIDX", "EVNTIDX"]).drop_duplicates(), left_on="LINKIDX", right_on="EVNTIDX")
                  .merge(read(conditions, ["CONDIDX", "ICD10CDX"]), on="CONDIDX"))
        years.append(joined.assign(year=year))
    return pd.concat(years)


def rank_drugs(use: pd.DataFrame, codes) -> dict:
    """Share of people with a prescription for the condition who had each drug, weighted to the US population."""
    x = use[use.ICD10CDX.isin(codes) & ~use.RXDRGNAM.str.match(r"^-\d")]
    people = x.drop_duplicates(["DUPERSID", "year"])
    by_drug = (x.drop_duplicates(["DUPERSID", "year", "RXDRGNAM"]).groupby("RXDRGNAM")
               .agg(weight=("weight", "sum"), people=("DUPERSID", "nunique")).sort_values("weight", ascending=False))
    drugs = []
    for name, row in by_drug.iterrows():
        share = 100 * row.weight / people.weight.sum()
        if share >= MIN_SHARE and row.people >= MIN_PEOPLE and not DRUG_CLASS.search(name) and len(drugs) < MAX_DRUGS:
            drugs.append({"parts": sorted(re.split(r"[-/]", name)), "share": round(float(share), 1), "people": int(row.people)})
    return {"people_surveyed": int(x.DUPERSID.nunique()), "drugs": drugs}


def labels_for(parts) -> list:
    """Prescription labels for exactly these ingredients."""
    path = RAW / "labels" / ("_".join(parts).replace(" ", "_") + ".json")
    query = " AND ".join([f'openfda.generic_name:"{p}"' for p in parts] + ['openfda.product_type:"HUMAN PRESCRIPTION DRUG"'])
    if not fetch("https://api.fda.gov/drug/label.json", path, {"search": query, "limit": 6 if len(parts) == 1 else 3}):
        path.write_text('{"results": []}', encoding="utf-8")   # remembered, so later runs do not ask again
    found = json.loads(path.read_text(encoding="utf-8")).get("results", [])
    return [r for r in found if len(re.split(r"\bAND\b|-(?![A-Z]{4}\b)|,(?! *\w* *COATED)", (r["openfda"].get("generic_name") or [""])[0].upper())) == len(parts)]


def leaflet(parts, words, labels) -> dict:
    """Links the leaflet that lists this use: one ingredient can have several (Ozempic and Wegovy, for example)."""
    found = labels_for(parts)
    # Blood pressure labels share a sentence about what other drugs are approved for; it says nothing about this one
    uses = [re.sub(r"[^.]*additional approved indications[^)]*\)", "", " ".join(r.get("indications_and_usage", []))) for r in found]
    listing = [r for r, text in zip(found, uses) if re.search(words, text, re.I)]
    if found and len(parts) == 1:
        labels[parts[0]] = found
    return {"on_label": bool(listing) if found else None, "label_id": (listing or found)[0]["set_id"] if found else None}


def main() -> None:
    store = GoldStore(PROJECT_ROOT / "data/gold")
    use, conditions, labels = survey_use(), [], {}
    for cid, name, also, codes, words in CONDITIONS:
        ranked = rank_drugs(use, codes)
        for drug in ranked["drugs"]:
            drug.update(leaflet(drug["parts"], words, labels))
        conditions.append({"id": cid, "name": name, "also": also, **ranked})
        print(name, [("+".join(d["parts"]), d["share"], d["on_label"]) for d in ranked["drugs"]])
    words_for = INDIA_WORDS | {cid: words for cid, _, _, _, words in CONDITIONS}
    india = {c["id"]: {"+".join(d["parts"]): leaflet(sorted(d["parts"]), words_for[c["id"]], labels) for d in c["drugs"]}
             for c in json.loads(INDIA.read_text(encoding="utf-8"))["conditions"]}
    effects = {}
    for key, found in sorted(labels.items()):
        items = store.signals(drug=key, status=None, exact=True, limit=5000)["items"]
        terms = [i["reaction_term"] for i in items if not i["product_issue"] and not i["treated_illness"]]
        if terms:
            effects[key] = {"label_id": found[0]["set_id"], "terms": terms_on_labels(terms, found)}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        "built": date.today().isoformat(), "survey": "Medical Expenditure Panel Survey (AHRQ)", "survey_years": sorted(MEPS_FILES),
        "us_conditions": conditions, "india_leaflets": india, "label_effects": effects}, indent=1), encoding="utf-8")
    print(f"{OUT.name}: {len(conditions)} conditions, {len(effects)} labels, {sum(len(e['terms']) for e in effects.values())} label matches")


if __name__ == "__main__":
    main()
