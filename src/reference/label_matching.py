"""
Finds FAERS reaction terms in the text of official drug labels.

A match is only ever used to say "this is on the leaflet", so the rules favour being right over finding everything:
only the sections about harm are read, and sentences about who should not take the drug, what else causes a problem or
what was not seen are skipped. A term that is not found may still be on the label in other words, so the absence of a
match must never be shown as "not on the label".
"""

import re
from functools import lru_cache
from typing import Any, Dict, Iterable, List, Set, Tuple

HARM_SECTIONS = ["boxed_warning", "warnings_and_cautions", "warnings", "adverse_reactions", "adverse_reactions_table"]
# MedDRA uses British spelling and labels use American
SPELLING = [("haem", "hem"), ("oed", "ed"), ("oes", "es"), ("rrhoea", "rrhea"), ("pnoea", "pnea"), ("aemi", "emi"), ("anaes", "anes"),
            ("paed", "ped"), ("tumour", "tumor"), ("foet", "fet"), ("faec", "fec"), ("caec", "cec"), ("isation", "ization"), ("ising", "izing"), ("ised", "ized")]
SMALL_WORDS = {"of", "the", "and", "to", "in", "with", "due", "a", "an", "or", "by", "for"}
# Not something the drug does to a person, or too vague for a match to mean anything
NOT_AN_EFFECT = re.compile(r"INTERACTION|\bDEATH\b|\bABUSE\b|OVERDOSE|POISON|TOXICITY|\bPAIN$|^SHOCK$|^INJURY$|^STRESS$|^INFECTION$|^SURGERY$|^PREGNANCY$|"
                           r"^DISEASE|^ILLNESS$|EXPOSURE|HOSPITALI|ADVERSE|CONDITION AGGRAVATED|^SYMPTOM|^SCREENING|^DISABILITY$|^OBESITY$|^MENOPAUSE$|^UNEVALUABLE|^SUBSTANCE USE|"
                           r"DISORDERS?$")   # labels use "... disorders" as section headings
# The same thing in other words. Only true equivalents belong here
SAME_AS = {
    "HYPERHIDROSIS": ["sweating"], "ALOPECIA": ["hair loss"], "PRURITUS": ["itching"], "MYALGIA": ["muscle pain"], "ARTHRALGIA": ["joint pain"],
    "PYREXIA": ["fever"], "SOMNOLENCE": ["drowsiness", "sleepiness"], "DYSPNOEA": ["shortness of breath"], "SYNCOPE": ["fainting"],
    "DIZZINESS": ["lightheadedness"], "EPISTAXIS": ["nosebleed"], "URTICARIA": ["hives"], "DECREASED APPETITE": ["loss of appetite", "anorexia"],
    "ACUTE KIDNEY INJURY": ["acute renal failure", "acute kidney failure"], "RENAL FAILURE": ["kidney failure"], "RENAL IMPAIRMENT": ["impaired renal function"],
    "BLOOD CREATINE PHOSPHOKINASE INCREASED": ["elevated creatine kinase", "increased creatine kinase", "elevations of creatine phosphokinase"],
    "LOSS OF LIBIDO": ["libido decreased"], "ANORGASMIA": ["orgasm abnormal"], "NIGHTMARE": ["nightmares"], "IMPAIRED GASTRIC EMPTYING": ["delayed gastric emptying", "delays gastric emptying"],
    "LIP SWELLING": ["angioedema lips", "swelling lips"], "SWOLLEN TONGUE": ["angioedema tongue", "swelling tongue"], "SWELLING FACE": ["angioedema face", "swelling face"],
    "NECROTISING MYOSITIS": ["necrotizing myopathy"], "SEIZURE": ["convulsion"], "GENERALISED TONIC-CLONIC SEIZURE": ["grand mal seizure"],
    "ELECTROCARDIOGRAM QT PROLONGED": ["qt prolongation", "prolonged qt interval"], "ANAPHYLACTIC REACTION": ["anaphylaxis"],
    "HEPATIC ENZYME INCREASED": ["elevated liver enzymes", "increased liver enzymes", "elevated transaminases"], "STOMATITIS": ["mouth sores"],
    "SUICIDAL IDEATION": ["suicidal thoughts", "suicidality"], "TYPE 2 DIABETES MELLITUS": [], "OPTIC ISCHAEMIC NEUROPATHY": ["ischemic optic neuropathy"],
    "INAPPROPRIATE ANTIDIURETIC HORMONE SECRETION": ["siadh"], "DRUG REACTION WITH EOSINOPHILIA AND SYSTEMIC SYMPTOMS": ["dress"],
    "WEIGHT DECREASED": ["weight loss"], "WEIGHT INCREASED": ["weight gain"], "BLOOD PRESSURE INCREASED": ["increased blood pressure"], "FEAR": [],
}
SKIP = re.compile(r"\b(history of|patients with|pre ?existing|contraindicat|indicated (for|in)|treatment of|to treat|no evidence|not been|not (associated|observed|reported|appear)|"
                  r"risk factors?|predispos|caused by|causes of|due to|such as those with|withdrawal of|placebo group|overdos\w*|did not|do not use|avoid|underlying|absence of|without|conditions (associated|such)|following conditions|neonat\w*|newborns?|fetal|fetus|pregnan\w*|animal\w*|rats?|mice)\b")
_ENDINGS = ("iness", "ness", "ations", "ation", "ions", "ion", "ities", "ity", "ing", "ies", "ically", "ical", "ic", "ed", "es", "s", "y", "al")


def _plain(text: str) -> str:
    text = text.lower()
    for british, american in SPELLING:
        text = text.replace(british, american)
    return re.sub(r"[^a-z0-9 ]+", " ", text)


def _stem(word: str) -> str:
    for ending in _ENDINGS:
        if word.endswith(ending) and len(word) - len(ending) >= 4:
            return word[:-len(ending)]
    return word


@lru_cache(maxsize=200_000)
def _words(text: str) -> Tuple[str, ...]:
    return tuple(_stem(w) for w in _plain(text).split() if w not in SMALL_WORDS)


def phrases(label: Dict[str, Any]) -> Set[Tuple[str, ...]]:
    """The stemmed words of every short phrase in the harm sections of one openFDA label."""
    out: Set[Tuple[str, ...]] = set()
    for section in HARM_SECTIONS:
        for sentence in re.split(r"[.•]\s", re.sub(r"<[^>]+>", " . ", " . ".join(label.get(section, [])))):
            if not SKIP.search(sentence.lower()):
                out.update(_words(p) for p in re.split(r"[;:,()\n]", sentence) if p.strip())
    return out


def _together(wanted: frozenset, phrase: Tuple[str, ...]) -> bool:
    """All words close to each other: a table arrives as one long phrase, where distant words belong to different rows."""
    span = 1 if len(wanted) == 1 else len(wanted) + 1
    return any(wanted.issubset(phrase[i:i + span]) for i in range(max(1, len(phrase) - span + 1)))


def mentioned(term: str, label_phrases: Iterable[Tuple[str, ...]]) -> bool:
    if NOT_AN_EFFECT.search(term):
        return False
    wanted = [frozenset(w) for w in (_words(t) for t in [term, *SAME_AS.get(term, [])]) if w]
    return any(_together(w, p) for w in wanted for p in label_phrases if w.issubset(p))


def terms_on_labels(terms: Iterable[str], labels: List[Dict[str, Any]]) -> List[str]:
    """Terms found on at least half of a drug's labels, so one unusual label cannot decide."""
    found = []
    for label in labels:
        by_word: Dict[str, List[Tuple[str, ...]]] = {}
        for phrase in phrases(label):
            for word in set(phrase):
                by_word.setdefault(word, []).append(phrase)
        found.append(by_word)

    def on(term: str, by_word: Dict[str, List[Tuple[str, ...]]]) -> bool:
        # Only phrases sharing a word with the term can match
        candidates = {p for t in [term, *SAME_AS.get(term, [])] for w in _words(t)[:1] for p in by_word.get(w, [])}
        return mentioned(term, candidates)
    return sorted(t for t in terms if 2 * sum(on(t, b) for b in found) >= max(2, len(found)))
