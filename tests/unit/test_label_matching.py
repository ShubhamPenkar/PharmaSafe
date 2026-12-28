from src.reference.label_matching import mentioned, phrases, terms_on_labels


def on_label(term, text, section="adverse_reactions"):
    return mentioned(term, phrases({section: [text]}))


def test_finds_british_terms_word_order_and_true_equivalents():
    text = "Gastrointestinal: diarrhea, nausea. Skin: increased sweating, hair loss."
    assert all(on_label(t, text) for t in ("DIARRHOEA", "NAUSEA", "HYPERHIDROSIS", "ALOPECIA"))
    assert on_label("OEDEMA PERIPHERAL", "Reported: peripheral edema, rash.")
    assert not on_label("VOMITING", text)


def test_words_must_belong_together():
    table = "Table 1 Libido decreased 3 1 Weight gain 2 2 Appetite increased 4 1"
    assert on_label("INCREASED APPETITE", table) and not on_label("LIBIDO INCREASED", table)


def test_ignores_text_that_is_not_about_the_drugs_effects():
    assert not on_label("RENAL FAILURE", "Use caution in patients with renal failure.")
    assert not on_label("SEIZURE", "It has not been associated with seizure.")
    assert not on_label("NAUSEA", "Nausea", section="indications_and_usage")
    assert not on_label("SKIN DISORDER", "Skin and Subcutaneous Tissue Disorders: rash.")


def test_one_unusual_label_cannot_decide():
    labels = [{"adverse_reactions": [t]} for t in ("Rash, cough.", "Rash.", "Rash.", "Rash.", "Rash.")]
    assert terms_on_labels(["RASH", "COUGH"], labels) == ["RASH"]
