"""GoldStore and the FastAPI app over the synthetic Gold layer (isolated temp directory)."""

import re

import pyarrow as pa
import pyarrow.parquet as pq
import pytest
from fastapi.testclient import TestClient

from api.main import app
from src.analytics.gold_pipeline import GoldPipeline
from src.analytics.interaction_analytics import InteractionAnalytics
from src.analytics.temporal_analytics import TemporalAnalytics
from src.ingestion.bronze_pipeline import BronzePipeline
from src.ingestion.faers_sample_builder import build_synthetic_faers_quarter, build_synthetic_faers_quarter_2
from src.preprocessing.silver_pipeline import SilverPipeline
from src.serving import gold_store
from src.serving.gold_store import PRODUCT_ISSUE, GoldStore
from src.utils.config_loader import load_analysis_config, load_data_sources_config


@pytest.fixture()
def store(synthetic_gold):
    return GoldStore(synthetic_gold / "gold", silver_dir=synthetic_gold / "silver")


@pytest.fixture()
def client(store):
    app.state.store = store
    yield TestClient(app)
    app.state.store = None


def test_store_overview_and_distinct_counts(store):
    o = store.overview()
    assert o["unique_cases"] == 66 and o["total_report_records_processed"] == 70
    assert o["reporting_quarters"] == 2 and o["potential_signals"] >= 1


def test_search_by_ingredient_and_reported_name(store):
    assert any(r["drug_key"] == "SYNTH_DRUG_ALPHA" for r in store.search_drugs("alpha"))
    assert store.search_drugs("zzzz-no-such-drug") == []


def test_signal_filters_and_sorting(store):
    res = store.signals(drug="SYNTH_DRUG_ALPHA", status=None, exact=True, sort_by="observed_cases")
    assert res["total"] >= 1 and res["items"][0]["observed_cases"] == max(i["observed_cases"] for i in res["items"])
    flagged = store.signals(status="POTENTIAL_SIGNAL")
    assert all(i["screening_status"] == "POTENTIAL_SIGNAL" for i in flagged["items"])
    with pytest.raises(ValueError):
        store.signals(sort_by="not_a_column")


def test_api_endpoints(client):
    assert client.get("/health").json() == {"status": "ok", "gold_available": True}
    ov = client.get("/overview").json()
    assert ov["unique_cases"] == 66 and ov["limitations"]
    assert client.get("/drugs", params={"q": "alpha"}).json()["items"]
    d = client.get("/drugs/SYNTH_DRUG_ALPHA").json()
    assert d["reactions"] and d["outcomes"] is not None and d["reporting_period"] == ["2024Q1", "2024Q2"]
    sig = client.get("/signals/SYNTH_DRUG_ALPHA/SYNTH_EVENT_TACHY").json()
    assert (sig["signal"]["a"], sig["signal"]["b"], sig["signal"]["c"], sig["signal"]["d"]) == (33, 5, 2, 26)
    assert "cannot_establish" in sig["explanation"] and sig["explanation"]["headline"].startswith("Potential safety signal")
    assert client.get("/trends", params={"drug": "SYNTH_DRUG_ALPHA"}).json()["quarterly_trends"]
    assert "note" in client.get("/combinations").json()
    assert client.get("/data-quality").status_code == 200


def test_api_errors(client):
    assert client.get("/drugs/NOPE").status_code == 404
    assert client.get("/signals/NOPE/NOPE").status_code == 404
    assert client.get("/signals", params={"sort_by": "bogus"}).status_code == 422
    assert client.get("/signals", params={"role_policy": "bad"}).status_code == 422
    assert client.get("/drugs", params={"q": "a"}).status_code == 422


def test_api_degrades_without_gold(tmp_path, monkeypatch):
    monkeypatch.setenv("PHARMASAFE_GOLD_DIR", str(tmp_path))
    app.state.store = None
    c = TestClient(app)
    assert c.get("/health").json()["status"] == "degraded"
    assert c.get("/overview").status_code == 503


def test_min_background_hides_unstable_ratios(store):
    everything = store.signals(status=None, limit=1000)["items"]
    floor = max(r["background_cases"] for r in everything)
    kept = store.signals(status=None, limit=1000, min_background=floor)["items"]
    assert kept and all(r["background_cases"] >= floor for r in kept)
    assert len(kept) == sum(r["background_cases"] >= floor for r in everything)


def test_exact_reaction_ignores_longer_names(client):
    every = {"status": "NOT_FLAGGED"}, {"status": "POTENTIAL_SIGNAL"}
    term = next(i["reaction_term"] for q in every for i in client.get("/signals", params=q).json()["items"])
    part = term[:-1]
    totals = {exact: sum(client.get("/signals", params={**q, "reaction": part, "exact_reaction": exact}).json()["total"] for q in every)
              for exact in (False, True)}
    assert totals[False] > 0 and totals[True] == 0
    assert any(client.get("/signals", params={**q, "reaction": term, "exact_reaction": True}).json()["total"] for q in every)


def test_product_issues_are_separated_from_side_effects():
    def issue(term):
        return bool(re.search(PRODUCT_ISSUE, term))
    assert all(map(issue, ["PRODUCT DOSE OMISSION ISSUE", "OFF LABEL USE", "DEVICE LEAKAGE", "DRUG INEFFECTIVE"]))
    assert not any(map(issue, ["PRODUCTIVE COUGH", "FOREIGN BODY IN REPRODUCTIVE TRACT", "NAUSEA", "DRUG HYPERSENSITIVITY"]))


def test_product_issues_can_be_left_out(store, monkeypatch):
    items = store.signals(status=None, limit=1000)["items"]
    term = items[0]["reaction_term"]
    monkeypatch.setattr(gold_store, "PRODUCT_ISSUE", f"^{re.escape(term)}$")
    kept = store.signals(status=None, limit=1000, exclude_product_issues=True)["items"]
    assert len(kept) == sum(r["reaction_term"] != term for r in items)


def test_only_the_local_app_may_call_the_api_from_a_browser(client):
    allowed = client.get("/health", headers={"Origin": "http://127.0.0.1:5173"})
    assert allowed.headers["access-control-allow-origin"] == "http://127.0.0.1:5173"
    assert "access-control-allow-origin" not in client.get("/health", headers={"Origin": "https://example.com"}).headers


def test_combinations_rank_reliable_pairs_only_by_default(tmp_path):
    def row(drug, lower, background, short, observed=10):
        return {"drug_1": drug, "drug_2": "Z", "reaction_term": "R", "ROR_CI_lower": lower, "background_cases": background,
                "short_report_cases": short, "observed_cases": observed, "screening_status": "POTENTIAL_SIGNAL"}
    out = tmp_path / "latest/combinations/combination_signals"
    out.mkdir(parents=True)
    (tmp_path / "latest/gold_metrics.json").write_text("{}")
    pq.write_table(pa.Table.from_pylist([
        row("LONG_LISTS", 900.0, 50, 4), row("NO_BACKGROUND", 800.0, 9, 10), row("FEW_SHORT", 700.0, 50, 2, observed=3),
        row("TIE_B", 5.0, 50, 5), row("TIE_A", 5.0, 50, 5), row("BEST", 6.0, 10, 10), row("WEAK", 2.9, 50, 10)]), out / "part-0.parquet")
    s = GoldStore(tmp_path)
    assert [r["drug_1"] for r in s.combinations(limit=2)] == ["BEST", "TIE_A"]
    assert [r["drug_1"] for r in s.combinations()] == ["BEST", "TIE_A", "TIE_B"]
    assert [r["drug_1"] for r in s.combinations(limit=2, include_unreliable=True)] == ["LONG_LISTS", "NO_BACKGROUND"]
    assert [r["drug_1"] for r in s.combinations(drug="tie_b")] == ["TIE_B"] and s.combinations(drug="NOPE") == []


def test_reasons_for_use_are_built_by_the_pipeline(store, synthetic_gold):
    rows = store.table("drug_indications").to_pylist()
    assert set(store.table("drug_indications").schema.names) == {"drug_key", "indication", "cases", "cases_with_reason"}
    assert all(5 <= r["cases"] <= r["cases_with_reason"] for r in rows)
    assert not any("UNKNOWN INDICATION" in r["indication"] for r in rows)


@pytest.fixture()
def small_store(tmp_path):
    def pair(reaction, observed, lower, background=50, status="POTENTIAL_SIGNAL"):
        return {"drug_name": "D", "reaction_term": reaction, "observed_cases": observed, "ROR_CI_lower": lower,
                "background_cases": background, "screening_status": status}
    base = tmp_path / "latest"
    for folder in ("safety_signals/role_policy=primary", "drug_indications"):
        (base / folder).mkdir(parents=True)
    (base / "gold_metrics.json").write_text("{}")
    pq.write_table(pa.Table.from_pylist([
        pair("CLEAR", 10, 3.0), pair("LOW_RATIO", 500, 2.9), pair("FEW_CASES", 9, 40.0), pair("NO_BACKGROUND", 50, 40.0, 9),
        pair("NOT_SCREENED", 50, 40.0, status="NOT_FLAGGED"), pair("ECZEMA", 100, 9.0), pair("RARE_REASON", 100, 9.0),
        pair("DYSKINESIA", 1000, 9.0), pair("DRUG ABUSE", 100, 9.0)]), base / "safety_signals/role_policy=primary/p.parquet")
    pq.write_table(pa.Table.from_pylist([
        {"drug_key": "D", "indication": i, "cases": n, "cases_with_reason": 2000}
        for i, n in (("ECZEMA", 900), ("RARE_REASON", 30), ("DYSKINESIA", 100), ("DRUG ABUSE", 900))]), base / "drug_indications/p.parquet")
    return GoldStore(tmp_path)


def test_stands_out_needs_cases_strength_and_background(small_store):
    every = small_store.signals(status=None)["items"]
    strong = {r["reaction_term"] for r in every if r["stands_out"]}
    assert "CLEAR" in strong and not strong & {"LOW_RATIO", "FEW_CASES", "NO_BACKGROUND", "NOT_SCREENED"}
    assert {r["reaction_term"] for r in small_store.signals(status=None, stands_out=True)["items"]} == strong


def test_treated_illness_is_not_confused_with_real_side_effects(small_store):
    marked = {r["reaction_term"] for r in small_store.signals(status=None)["items"] if r["treated_illness"]}
    assert marked == {"ECZEMA"}   # not a rare reason, a side effect sometimes entered as the reason, or misuse


def test_older_gold_without_reasons_still_works(small_store, tmp_path):
    (tmp_path / "latest/drug_indications/p.parquet").unlink()
    (tmp_path / "latest/drug_indications").rmdir()
    assert not any(r["treated_illness"] for r in small_store.signals(status=None)["items"])
