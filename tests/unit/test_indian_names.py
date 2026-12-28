from src.reference.indian_names import brand_key, in_our_data

REPORTS = {"ACETAMINOPHEN": 900, "PARACETAMOL": 4, "METOPROLOL": 80, "POTASSIUM": 500, "POTASSIUM CITRATE": 12, "AMLODIPINE": 70}


def test_brand_key_drops_strength_form_and_punctuation():
    assert brand_key("Dolo 650 Tablet") == brand_key("dolo") == "DOLO"
    assert brand_key("Pan-D Capsule PR") == brand_key("pan d") == "PAN D"
    assert brand_key("Glycomet-GP 2 Tablet PR") == "GLYCOMET GP"
    assert brand_key("  ") == ""


def test_ingredients_reach_the_drug_that_holds_the_reports():
    assert in_our_data("Paracetamol", REPORTS) == "ACETAMINOPHEN"
    assert in_our_data("Metoprolol Succinate", REPORTS) == "METOPROLOL"
    assert in_our_data("Potassium Citrate", REPORTS) == "POTASSIUM CITRATE"   # here the salt is the medicine
    assert in_our_data("Zinc Citrate", {"ZINC": 5}) is None
    assert in_our_data("Serratiopeptidase", REPORTS) is None
