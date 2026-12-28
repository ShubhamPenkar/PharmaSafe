"""Indian names for medicines: ingredient names that differ from the US ones in FAERS, and brand names on the pack."""

import re
from typing import Optional

# The everyday Indian (international) name of an ingredient -> its name in our data
INGREDIENT_NAMES = {
    "PARACETAMOL": "ACETAMINOPHEN", "SALBUTAMOL": "ALBUTEROL", "LEVOSALBUTAMOL": "LEVALBUTEROL", "THYROXINE": "LEVOTHYROXINE",
    "AMOXYCILLIN": "AMOXICILLIN", "RIFAMPICIN": "RIFAMPIN", "GLIBENCLAMIDE": "GLYBURIDE", "FRUSEMIDE": "FUROSEMIDE", "TORASEMIDE": "TORSEMIDE",
    "CICLOSPORIN": "CYCLOSPORINE", "MESALAZINE": "MESALAMINE", "NORETHISTERONE": "NORETHINDRONE", "PHENOBARBITONE": "PHENOBARBITAL",
    "CEFALEXIN": "CEPHALEXIN", "BECLOMETASONE": "BECLOMETHASONE", "URSODEOXYCHOLIC ACID": "URSODIOL", "NICOTINAMIDE": "NIACINAMIDE",
    "ADRENALINE": "EPINEPHRINE", "NORADRENALINE": "NOREPINEPHRINE", "PETHIDINE": "MEPERIDINE", "LIGNOCAINE": "LIDOCAINE", "GLYCERYL TRINITRATE": "NITROGLYCERIN",
    "ACICLOVIR": "ACYCLOVIR", "SODIUM VALPROATE": "VALPROATE", "ISPAGHULA": "PSYLLIUM HUSK", "METHYLERGOMETRINE": "METHYLERGONOVINE", "HYOSCINE": "SCOPOLAMINE",
}
# Spelling and salt variants in the brand list that dropping the salt does not resolve
_SPELLING = {
    "HYOSCINE BUTYLBROMIDE": "BUTYLSCOPOLAMINE", "FLUPENTHIXOL": "FLUPENTIXOL", "VITAMIN B6 (PYRIDOXINE)": "PYRIDOXINE", "THIAMINE(VITAMIN B1)": "THIAMINE",
    "PROGESTERONE (NATURAL MICRONIZED)": "PROGESTERONE",
    "TAZOBACTUM": "TAZOBACTAM", "CLAVULANIC ACID": "CLAVULANATE", "POTASSIUM CLAVULANATE": "CLAVULANATE", "VITAMIN B6": "PYRIDOXINE", "VITAMIN D3": "CHOLECALCIFEROL",
    "PARACETAMOL/ACETAMINOPHEN": "ACETAMINOPHEN", "ALUMINIUM HYDROXIDE": "ALUMINUM HYDROXIDE", "S-AMLODIPINE": "LEVAMLODIPINE", "COENZYME Q10": "UBIDECARENONE",
    "HUMAN INSULIN/SOLUBLE INSULIN": "INSULIN HUMAN", "RECOMBINANT HUMAN ERYTHROPOIETIN ALFA": "EPOETIN ALFA", "LEVO-CARNITINE": "LEVOCARNITINE", "POVIDONE IODINE": "POVIDONE-IODINE",
}
_SALTS = re.compile(r" (MALEATE|SUCCINATE|TARTRATE|OXALATE|MEDOXOMIL|HYDROBROMIDE|HYDROCHLORIDE|SODIUM|PROPIONATE|MESYLATE|ACETATE|GLUCONATE|ETABONATE|"
                    r"DECANOATE|DISOPROXIL FUMARATE|FUMARATE|SULPHATE|SULFATE|PHOSPHATE|BESILATE|BESYLATE|CITRATE|CALCIUM|POTASSIUM|TOSILATE|FUROATE|VALERATE|AXETIL|PROXETIL)$")
# Here the salt is the medicine: potassium citrate is not potassium
_SALT_IS_THE_DRUG = re.compile(r"^(DI|TRI)?(POTASSIUM|SODIUM|CALCIUM|MAGNESIUM|ZINC|COPPER|FERRIC|FERROUS|DIMETHYL|LITHIUM|ALUMINI?UM|BARIUM|SILVER)\b")
_FORMS = re.compile(r"\b(TABLETS?|CAPSULES?|SYRUPS?|SUSPENSION|INJECTION|CREAM|GEL|OINTMENT|LOTION|DROPS?|EYE|EAR|NASAL|ORAL|SPRAY|POWDER|SACHET|SOLUTION|INFUSION|INHALER|"
                    r"ROTACAPS?|RESPULES?|TRANSCAPS?|LIQUID|LINCTUS|EXPECTORANT|SOAP|SHAMPOO|PATCH|KIT|DT|SR|XR|ER|CR|PR|MD|SF|DRY|FOR|SOFT|GELATIN|VAGINAL|DUSTING|REDIUSE|PENFILL|CARTRIDGE)\b.*$")


def in_our_data(ingredient: str, reports: dict) -> Optional[str]:
    """The drug in our data for an ingredient as written on an Indian pack, or None. `reports` maps drug to report count."""
    name = re.sub(r"\s+", " ", ingredient.upper()).strip()
    tries = [INGREDIENT_NAMES.get(name), _SPELLING.get(name)]
    base = name if _SALT_IS_THE_DRUG.match(name) else _SALTS.sub("", name)
    tries += [INGREDIENT_NAMES.get(base), base, name]
    found = [t for t in tries if t and t in reports]
    known = next((t for t in tries[:3] if t and t in reports), None)
    return known or (max(found, key=reports.get) if found else None)


def brand_key(name: str) -> str:
    """'Dolo 650 Tablet' -> 'DOLO': the brand without strength, form or punctuation, so any way of typing it matches."""
    words = re.sub(r"[^A-Z0-9]+", " ", name.upper()).split()
    if not words:
        return ""
    rest = " ".join(words[1:])
    rest = _FORMS.sub("", re.sub(r"(^| )\d.*$", "", rest)).strip()
    return f"{words[0]} {rest}".strip()
