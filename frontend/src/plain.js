// Plain-language names for the medical terms and drugs people meet most often. Anything not listed keeps its
// original name. These explain a word only; they are not medical advice.
import { term } from './lib';

const EFFECTS = `
FATIGUE=Tiredness|NAUSEA=Feeling sick|DIARRHOEA=Diarrhea|PRURITUS=Itching|DYSPNOEA=Shortness of breath|ARTHRALGIA=Joint pain
CONDITION AGGRAVATED=Existing condition got worse|MALAISE=Feeling generally unwell|ASTHENIA=Weakness|PNEUMONIA=Lung infection|PYREXIA=Fever
WEIGHT DECREASED=Weight loss|WEIGHT INCREASED=Weight gain|DECREASED APPETITE=Loss of appetite|PAIN IN EXTREMITY=Arm or leg pain|ABDOMINAL PAIN=Stomach or belly pain
DERMATITIS ATOPIC=Eczema (atopic dermatitis)|NASOPHARYNGITIS=Common cold|INSOMNIA=Trouble sleeping|ABDOMINAL PAIN UPPER=Upper stomach pain|HYPERTENSION=High blood pressure
HOSPITALISATION=Hospital stay|URTICARIA=Hives|ERYTHEMA=Skin redness|URINARY TRACT INFECTION=Bladder or urinary infection|TOXICITY TO VARIOUS AGENTS=Poisoning or harmful drug level
SOMNOLENCE=Sleepiness|PERIPHERAL SWELLING=Swollen arms or legs|HYPOTENSION=Low blood pressure|ABDOMINAL DISCOMFORT=Stomach discomfort|ACUTE KIDNEY INJURY=Sudden kidney damage
NEURODEVELOPMENTAL DISORDER=Problems with brain development|INFANTILE BACK ARCHING=Back arching in a baby|DECEREBRATE POSTURE=Rigid posture from brain injury|BLOODY PERITONEAL EFFLUENT=Blood in dialysis fluid|ANAESTHETIC COMPLICATION NEUROLOGICAL=Nerve or brain problem after anesthesia|TONIC POSTURING=Sudden body stiffness|POSTNATAL GROWTH RESTRICTION=Slow growth after birth|OVARIAN HYPERSTIMULATION SYNDROME=Swollen ovaries from fertility treatment|TOOTH EROSION=Worn tooth enamel|SPONTANEOUS SPLENIC RUPTURE=Burst spleen without injury|POOR SUCKING REFLEX=Baby has trouble sucking|HYPERSENSITIVITY=Allergic reaction|DRUG HYPERSENSITIVITY=Allergic reaction to a drug|ALOPECIA=Hair loss|ANAEMIA=Low red blood cells (anemia)|GAIT DISTURBANCE=Trouble walking|INFLUENZA=Flu
GENERAL PHYSICAL HEALTH DETERIORATION=General decline in health|MYALGIA=Muscle pain|NEUTROPENIA=Low infection-fighting white blood cells|FEBRILE NEUTROPENIA=Fever with low white blood cells
BLOOD PRESSURE INCREASED=Raised blood pressure|BLOOD PRESSURE DECREASED=Lowered blood pressure|VISUAL IMPAIRMENT=Poor eyesight|GASTROINTESTINAL DISORDER=Stomach or bowel problem|VISION BLURRED=Blurred vision
CONFUSIONAL STATE=Confusion|TREMOR=Shaking|BLOOD GLUCOSE INCREASED=High blood sugar|BLOOD GLUCOSE DECREASED=Low blood sugar|HYPERGLYCAEMIA=High blood sugar (hyperglycemia)|HYPOGLYCAEMIA=Low blood sugar (hypoglycemia)
HYPOAESTHESIA=Numbness|PARAESTHESIA=Tingling or pins and needles|DISEASE PROGRESSION=Illness got worse|MALIGNANT NEOPLASM PROGRESSION=Cancer got worse|NEOPLASM MALIGNANT=Cancer|MEMORY IMPAIRMENT=Memory problems
MYELOSUPPRESSION=Bone marrow making too few blood cells|NEUROPATHY PERIPHERAL=Nerve damage in hands or feet|ADVERSE DRUG REACTION=Unspecified drug reaction|ADVERSE EVENT=Unspecified problem|ABDOMINAL DISTENSION=Bloating
HAEMORRHAGE=Bleeding|THROMBOCYTOPENIA=Low platelets, which help blood clot|PLATELET COUNT DECREASED=Low platelet count|PALPITATIONS=Noticeable or racing heartbeat|CEREBROVASCULAR ACCIDENT=Stroke
DRUG INTOLERANCE=Could not tolerate the drug|SINUSITIS=Sinus infection or swelling|LOSS OF CONSCIOUSNESS=Passing out|SYNCOPE=Fainting|HOT FLUSH=Hot flash|MUSCULAR WEAKNESS=Muscle weakness|HEART RATE INCREASED=Fast heart rate
HEART RATE DECREASED=Slow heart rate|TACHYCARDIA=Fast heartbeat|BRADYCARDIA=Slow heartbeat|ARRHYTHMIA=Irregular heartbeat|ATRIAL FIBRILLATION=Irregular heartbeat (atrial fibrillation)|WHITE BLOOD CELL COUNT DECREASED=Low white blood cell count
WHITE BLOOD CELL COUNT INCREASED=High white blood cell count|LEUKOPENIA=Low white blood cells|PANCYTOPENIA=Low levels of all blood cells|DYSPEPSIA=Indigestion|SEPSIS=Life-threatening response to infection|SEPTIC SHOCK=Dangerously low blood pressure from infection
SKIN EXFOLIATION=Peeling skin|HYPERHIDROSIS=Heavy sweating|CONTUSION=Bruise|OROPHARYNGEAL PAIN=Sore throat|DYSPHAGIA=Trouble swallowing|RENAL IMPAIRMENT=Reduced kidney function|RENAL FAILURE=Kidney failure|RENAL DISORDER=Kidney problem
CHRONIC KIDNEY DISEASE=Long-term kidney disease|HALLUCINATION=Seeing or hearing things that are not there|HALLUCINATION, VISUAL=Seeing things that are not there|DELUSION=Fixed false beliefs|COLITIS ULCERATIVE=Ulcerative colitis|COLITIS=Inflamed bowel
MENINGIOMA=Tumor in the lining of the brain|HAEMOGLOBIN DECREASED=Low hemoglobin|GASTROOESOPHAGEAL REFLUX DISEASE=Acid reflux|MUSCULOSKELETAL STIFFNESS=Stiff muscles or joints|OEDEMA PERIPHERAL=Swelling in arms or legs from fluid|OEDEMA=Swelling from fluid
FLUID RETENTION=Body holding on to fluid|HEPATIC ENZYME INCREASED=Raised liver enzymes|ALANINE AMINOTRANSFERASE INCREASED=Raised liver enzyme (ALT)|ASPARTATE AMINOTRANSFERASE INCREASED=Raised liver enzyme (AST)|HEPATIC FUNCTION ABNORMAL=Abnormal liver function
HEPATIC CYTOLYSIS=Liver cell damage|LIVER DISORDER=Liver problem|DRUG-INDUCED LIVER INJURY=Liver damage linked to a drug|ACUTE HEPATIC FAILURE=Sudden liver failure|HEPATITIS FULMINANT=Sudden, severe liver inflammation|RHINORRHOEA=Runny nose|NASAL CONGESTION=Blocked nose
SUICIDAL IDEATION=Suicidal thoughts|COMPLETED SUICIDE=Death by suicide|MYOCARDIAL INFARCTION=Heart attack|ACUTE MYOCARDIAL INFARCTION=Sudden heart attack|RASH ERYTHEMATOUS=Red rash|RASH PRURITIC=Itchy rash|RASH MACULAR=Flat rash|OXYGEN SATURATION DECREASED=Low blood oxygen
HYPOXIA=Too little oxygen in the body|BALANCE DISORDER=Balance problems|CARDIAC FAILURE=Heart failure|CARDIAC FAILURE CONGESTIVE=Heart failure with fluid build-up|CATARACT=Clouded eye lens (cataract)|ANAPHYLACTIC REACTION=Severe allergic reaction|ANAPHYLACTIC SHOCK=Life-threatening allergic reaction
LOWER RESPIRATORY TRACT INFECTION=Chest infection|UPPER RESPIRATORY TRACT INFECTION=Nose or throat infection|RESPIRATORY TRACT INFECTION=Airway infection|HAEMATOCHEZIA=Blood in stool|RECTAL HAEMORRHAGE=Rectal bleeding|GASTROINTESTINAL HAEMORRHAGE=Bleeding in the stomach or bowel
CARDIAC DISORDER=Heart problem|FLUSHING=Sudden redness of the skin|PSORIATIC ARTHROPATHY=Psoriatic arthritis|OCULAR HYPERAEMIA=Red eyes|EPISTAXIS=Nosebleed|THROMBOSIS=Blood clot|DEEP VEIN THROMBOSIS=Blood clot in a deep vein, often the leg|PULMONARY EMBOLISM=Blood clot in the lung
RESPIRATORY FAILURE=Lungs unable to supply enough oxygen|BRONCHITIS=Inflamed airways|STOMATITIS=Sore, inflamed mouth|CARDIAC ARREST=Heart stopped beating|SYSTEMIC LUPUS ERYTHEMATOSUS=Lupus|FLATULENCE=Gas|INFLUENZA LIKE ILLNESS=Flu-like illness|DYSPHONIA=Hoarse or weak voice
SWELLING FACE=Swollen face|LIP SWELLING=Swollen lips|CYTOKINE RELEASE SYNDROME=Overactive immune reaction to treatment|DIABETES MELLITUS=Diabetes|TYPE 2 DIABETES MELLITUS=Type 2 diabetes|GAIT INABILITY=Unable to walk|EYE PRURITUS=Itchy eyes|EAR PRURITUS=Itchy ears
NEPHROLITHIASIS=Kidney stones|CHOLELITHIASIS=Gallstones|LUNG DISORDER=Lung problem|ARTHROPATHY=Joint disease|INTERSTITIAL LUNG DISEASE=Scarring or swelling of the lungs|PNEUMONITIS=Inflamed lungs|HERPES ZOSTER=Shingles|VERTIGO=Spinning sensation
BLOOD CREATININE INCREASED=Blood test pointing to kidney strain|PLEURAL EFFUSION=Fluid around the lungs|PULMONARY OEDEMA=Fluid in the lungs|INTESTINAL OBSTRUCTION=Blocked bowel|ILEUS=Bowel stopped moving normally|BLOOD CHOLESTEROL INCREASED=High cholesterol
CHRONIC OBSTRUCTIVE PULMONARY DISEASE=Long-term lung disease (COPD)|OBSTRUCTIVE AIRWAYS DISORDER=Narrowed airways|HYPOACUSIS=Hearing loss|MULTIPLE ORGAN DYSFUNCTION SYNDROME=Several organs failing|HYPOKALAEMIA=Low potassium|HYPERKALAEMIA=High potassium|HYPONATRAEMIA=Low sodium|HYPOMAGNESAEMIA=Low magnesium
AMNESIA=Memory loss|LETHARGY=Very low energy|COGNITIVE DISORDER=Problems with thinking|DYSPNOEA EXERTIONAL=Short of breath with activity|DYSPNOEA AT REST=Short of breath at rest|OSTEOARTHRITIS=Wear-and-tear arthritis|DRUG DEPENDENCE=Dependence on a drug|PANCREATITIS=Inflamed pancreas
DYSGEUSIA=Changed sense of taste|TASTE DISORDER=Taste problems|C-REACTIVE PROTEIN INCREASED=Blood test showing inflammation|TINNITUS=Ringing in the ears|IMPAIRED GASTRIC EMPTYING=Stomach emptying too slowly|SPEECH DISORDER=Speech problems|DYSARTHRIA=Slurred speech|SKIN DISCOLOURATION=Change in skin color
CELLULITIS=Deep skin infection|ANGIOEDEMA=Deep swelling under the skin|ROAD TRAFFIC ACCIDENT=Traffic accident|LACTIC ACIDOSIS=Acid build-up in the blood (lactic acid)|METABOLIC ACIDOSIS=Too much acid in the blood|KETOACIDOSIS=Dangerous acid build-up (ketones)|DIABETIC KETOACIDOSIS=Dangerous acid build-up in diabetes
EUGLYCAEMIC DIABETIC KETOACIDOSIS=Dangerous acid build-up with near-normal blood sugar|POLLAKIURIA=Urinating often|DYSURIA=Painful urination|URINARY RETENTION=Unable to empty the bladder|NOCTURIA=Waking at night to urinate|LACRIMATION INCREASED=Watery eyes|SKIN FISSURES=Cracked skin
DELIRIUM=Sudden severe confusion|DISTURBANCE IN ATTENTION=Trouble concentrating|ELECTROCARDIOGRAM QT PROLONGED=Heart rhythm change on a heart tracing|RHABDOMYOLYSIS=Severe muscle breakdown|IMPAIRED HEALING=Slow healing|HYPOTHYROIDISM=Underactive thyroid|OSTEOPOROSIS=Weak, brittle bones
PLASMA CELL MYELOMA=Multiple myeloma, a blood cancer|PLASMA CELL MYELOMA RECURRENT=Multiple myeloma came back|DYSKINESIA=Uncontrolled movements|HYPERKINESIA=Excessive movement|SEDATION=Unusually drowsy|LYMPHADENOPATHY=Swollen lymph nodes|LIVER FUNCTION TEST INCREASED=Raised liver test results
DEPRESSED LEVEL OF CONSCIOUSNESS=Reduced alertness|DRUG REACTION WITH EOSINOPHILIA AND SYSTEMIC SYMPTOMS=Severe drug allergy affecting skin and organs (DRESS)|STEVENS-JOHNSON SYNDROME=Severe blistering skin reaction|ERUCTATION=Burping|FIBROMYALGIA=Widespread body pain (fibromyalgia)|DERMATITIS=Inflamed skin
KNEE ARTHROPLASTY=Knee replacement|HIP ARTHROPLASTY=Hip replacement|SHOULDER ARTHROPLASTY=Shoulder replacement|PERICARDITIS=Inflamed lining around the heart|MYOCARDITIS=Inflamed heart muscle|ABORTION SPONTANEOUS=Miscarriage|DIVERTICULITIS=Inflamed pouches in the bowel|GLOSSODYNIA=Sore or burning tongue
CEREBRAL HAEMORRHAGE=Bleeding in the brain|SUBARACHNOID HAEMORRHAGE=Bleeding around the brain|SUBDURAL HAEMATOMA=Blood collected on the brain surface|DEAFNESS=Hearing loss (deafness)|HYPERSOMNIA=Sleeping too much|NEURALGIA=Nerve pain|DISEASE RECURRENCE=Illness came back
MYOPATHY=Muscle disease|MYOSITIS=Inflamed muscles|POLYMYOSITIS=Inflamed muscles in several places|NECROTISING MYOSITIS=Muscle inflammation with muscle damage|AUTOIMMUNE MYOSITIS=Immune system attacking muscles|DEMYELINATION=Damage to the coating of nerves|MIXED LIVER INJURY=Liver injury
ANGINA PECTORIS=Chest pain from the heart|SEASONAL ALLERGY=Hay fever|ANKYLOSING SPONDYLITIS=Arthritis of the spine|HIDRADENITIS=Painful lumps under the skin|SYNOVITIS=Inflamed joint lining|NASAL POLYPS=Growths inside the nose|CANDIDA INFECTION=Yeast infection|ORAL CANDIDIASIS=Mouth thrush|OESOPHAGEAL CANDIDIASIS=Yeast infection in the food pipe
ALLODYNIA=Pain from light touch|LIPASE INCREASED=Blood test pointing to pancreas strain|OPTIC ISCHAEMIC NEUROPATHY=Eye nerve damage from poor blood flow|CYCLIC VOMITING SYNDROME=Repeated bouts of vomiting|GASTROINTESTINAL HYPOMOTILITY=Slow-moving stomach or bowel|ABNORMAL LOSS OF WEIGHT=Unusual weight loss|WEIGHT LOSS POOR=Less weight loss than hoped
GLYCOSYLATED HAEMOGLOBIN INCREASED=Higher long-term blood sugar (A1c)|GLYCOSYLATED HAEMOGLOBIN DECREASED=Lower long-term blood sugar (A1c)|LOW DENSITY LIPOPROTEIN INCREASED=High "bad" cholesterol (LDL)|LOW DENSITY LIPOPROTEIN DECREASED=Lower "bad" cholesterol (LDL)|INCREASED TENDENCY TO BRUISE=Bruising easily
VAGINAL HAEMORRHAGE=Vaginal bleeding|GENITAL HAEMORRHAGE=Genital bleeding|ABNORMAL UTERINE BLEEDING=Unusual bleeding from the womb|LIBIDO DECREASED=Low sex drive|MOUTH ULCERATION=Mouth sores|MUCOSAL INFLAMMATION=Sore, inflamed mouth or gut lining|BONE MARROW FAILURE=Bone marrow stopped making enough blood cells|NEUROTOXICITY=Damage to the brain or nerves
BLOOD LOSS ANAEMIA=Anemia from blood loss|MUSCLE ATROPHY=Muscle wasting|FURUNCLE=Boil|HYPOVENTILATION=Breathing too slowly or shallowly|EUPHORIC MOOD=Feeling unusually high|DISSOCIATION=Feeling disconnected from yourself|DEFAECATION URGENCY=Sudden need to pass stool|FAECES SOFT=Soft stool|PULMONARY THROMBOSIS=Blood clot in the lung vessels
PROGRESSIVE MULTIFOCAL LEUKOENCEPHALOPATHY=Rare brain infection (PML)|BRAIN NEOPLASM=Brain tumor|DYSGRAPHIA=Trouble writing|CUSHINGOID=Signs of too much steroid|BONE DENSITY DECREASED=Weaker bones|HAEMARTHROSIS=Bleeding into a joint|PITUITARY TUMOUR=Tumor of the pituitary gland|TARDIVE DYSKINESIA=Lasting uncontrolled movements from medicine
BLOOD CALCIUM INCREASED=High calcium|BLOOD POTASSIUM DECREASED=Low potassium (blood test)|TRANSPLANT REJECTION=Body rejecting a transplant|HEREDITARY ANGIOEDEMA=Inherited swelling attacks|PERITONITIS BACTERIAL=Infection of the belly lining|ERECTILE DYSFUNCTION=Trouble getting an erection|EXTRAPYRAMIDAL DISORDER=Movement problems from medicine|AGRANULOCYTOSIS=Dangerously low white blood cells
DRUG INEFFECTIVE=Drug did not work|OFF LABEL USE=Used for a purpose the FDA has not approved|PRODUCT DOSE OMISSION ISSUE=Missed dose|PRODUCT USE IN UNAPPROVED INDICATION=Used for an unapproved condition|INAPPROPRIATE SCHEDULE OF PRODUCT ADMINISTRATION=Taken at the wrong time|INCORRECT DOSE ADMINISTERED=Wrong dose taken|NO ADVERSE EVENT=No problem reported
WRONG TECHNIQUE IN PRODUCT USAGE PROCESS=Used the wrong way|PRODUCT USE ISSUE=Problem using the product|DRUG DOSE OMISSION BY DEVICE=Device failed to give a dose|ACCIDENTAL EXPOSURE TO PRODUCT=Accidental contact with the product|PRODUCT STORAGE ERROR=Stored incorrectly|EXTRA DOSE ADMINISTERED=Extra dose taken|THERAPY INTERRUPTED=Treatment paused|UNDERDOSE=Dose too small`;

const PLAIN = Object.fromEntries(EFFECTS.trim().split(/[|\n]/).map((x) => x.split('=')));
const PLACES = { INJECTION: 'where injected', INFUSION: 'where the drip went in', STOMA: 'around the stoma' };

/** Everyday name of a reaction, or null when the medical name is all there is. */
export function plainEffect(name) {
  if (PLAIN[name]) return PLAIN[name];
  const [, place, rest] = /^(INJECTION|INFUSION|STOMA) SITE (.+)$/.exec(name || '') || [];
  if (place) return `${PLAIN[rest] || term(rest)} ${PLACES[place]}`;
  const immune = /^IMMUNE-MEDIATED (.+)$/.exec(name || '');
  return immune ? `${PLAIN[immune[1]] || term(immune[1])}, caused by the immune system` : null;
}
export const effectName = (name) => plainEffect(name) || term(name);

/** Reactions whose everyday name contains the words typed, such as "hair loss" for ALOPECIA. */
export function matchEffects(query, limit = 4) {
  const q = query.toLowerCase();
  return Object.entries(PLAIN).filter(([, plain]) => plain.toLowerCase().includes(q))
    .sort((a, b) => a[1].toLowerCase().indexOf(q) - b[1].toLowerCase().indexOf(q) || a[1].length - b[1].length).slice(0, limit).map(([name]) => name);
}

// Drug: common US brand names, what it is mainly used for, and words that mark that illness in the reports
const DRUGS = `
DUPILUMAB=Dupixent=eczema and asthma=DERMATITIS|ECZEMA|ASTHMA|NASAL POLYP|EOSINOPHILIC OESO
TIRZEPATIDE=Mounjaro, Zepbound=type 2 diabetes and weight loss=DIABETES|BLOOD GLUCOSE INC|OBESITY
SEMAGLUTIDE=Ozempic, Wegovy=type 2 diabetes and weight loss=DIABETES|BLOOD GLUCOSE INC|OBESITY
DULAGLUTIDE=Trulicity=type 2 diabetes=DIABETES|BLOOD GLUCOSE INC
LENALIDOMIDE=Revlimid=multiple myeloma, a blood cancer=MYELOMA
POMALIDOMIDE=Pomalyst=multiple myeloma, a blood cancer=MYELOMA
RISANKIZUMAB-RZAA=Skyrizi=psoriasis and Crohn's disease=PSORIA|CROHN|COLITIS ULC
ADALIMUMAB=Humira=arthritis, psoriasis and Crohn's disease=ARTHRITIS|PSORIA|CROHN|COLITIS ULC|SPONDYL|HIDRADEN
UPADACITINIB=Rinvoq=arthritis, eczema and bowel disease=ARTHRITIS|PSORIA|CROHN|COLITIS ULC|DERMATITIS ATOPIC|SPONDYL
TOFACITINIB=Xeljanz=rheumatoid arthritis and ulcerative colitis=ARTHRITIS|COLITIS ULC|PSORIA|RHEUMATOID
ACETAMINOPHEN=Tylenol=pain and fever=PYREXIA
IBUPROFEN=Advil, Motrin=pain and fever=PYREXIA
VEDOLIZUMAB=Entyvio=Crohn's disease and ulcerative colitis=CROHN|COLITIS
INFLIXIMAB=Remicade=Crohn's disease and arthritis=CROHN|COLITIS|ARTHRITIS|PSORIA|SPONDYL
SECUKINUMAB=Cosentyx=psoriasis and arthritis=PSORIA|SPONDYL|HIDRADEN|ARTHRITIS
ETANERCEPT=Enbrel=arthritis and psoriasis=ARTHRITIS|PSORIA|SPONDYL|RHEUMATOID
ABATACEPT=Orencia=rheumatoid arthritis=ARTHRITIS|RHEUMATOID
USTEKINUMAB=Stelara=psoriasis and Crohn's disease=PSORIA|CROHN|COLITIS
GUSELKUMAB=Tremfya=psoriasis=PSORIA|CROHN|COLITIS
METHOTREXATE=Trexall=arthritis, psoriasis and some cancers=ARTHRITIS|PSORIA|RHEUMATOID|LEUKAEMIA|LYMPHOMA
ABALOPARATIDE=Tymlos=osteoporosis (weak bones)=OSTEOPORO|FRACTURE|BONE DENSITY
DENOSUMAB=Prolia, Xgeva=osteoporosis and bone problems from cancer=OSTEOPORO|BONE DENSITY
SOMATROPIN=Norditropin, Genotropin=growth hormone deficiency=GROWTH RET|INSULIN-LIKE GROWTH
RITUXIMAB=Rituxan=lymphoma and rheumatoid arthritis=LYMPHOMA|ARTHRITIS|RHEUMATOID
INSULIN GLARGINE=Lantus, Basaglar=diabetes=DIABETES|BLOOD GLUCOSE INC|HYPERGLYC
INSULIN LISPRO=Humalog=diabetes=DIABETES|BLOOD GLUCOSE INC|HYPERGLYC
METFORMIN=Glucophage=type 2 diabetes=DIABETES|BLOOD GLUCOSE INC|HYPERGLYC
DAPAGLIFLOZIN=Farxiga=diabetes, heart failure and kidney disease=TYPE 2 DIAB|DIABETES MELL|BLOOD GLUCOSE INC|CARDIAC FAIL
EVOLOCUMAB=Repatha=high cholesterol=CHOLESTEROL|LIPOPROTEIN
ATORVASTATIN=Lipitor=high cholesterol=CHOLESTEROL|LIPOPROTEIN
PIMAVANSERIN=Nuplazid=hallucinations in Parkinson's disease=HALLUCINATION|PARKINSON|DELUSION
OMALIZUMAB=Xolair=asthma and long-lasting hives=ASTHMA|URTICARIA|NASAL POLYP
PEMBROLIZUMAB=Keytruda=several cancers=NEOPLASM|CANCER|METASTA|TUMOUR
APIXABAN=Eliquis=preventing blood clots and stroke=ATRIAL FIB|THROMBOSIS|EMBOLISM
ALBUTEROL=Ventolin, ProAir=asthma and breathing problems=ASTHMA|DYSPNOEA|WHEEZ|OBSTRUCTIVE
CLOZAPINE=Clozaril=schizophrenia=SCHIZO|PSYCHO|HALLUCINATION|DELUSION
SERTRALINE=Zoloft=depression and anxiety=DEPRESS|ANXIETY
BUPROPION=Wellbutrin=depression and quitting smoking=DEPRESS
LEVETIRACETAM=Keppra=epilepsy=SEIZURE|EPILEP
LEVOTHYROXINE=Synthroid=underactive thyroid=HYPOTHYROID|THYROID
AMLODIPINE=Norvasc=high blood pressure=HYPERTENSION|BLOOD PRESSURE INC
VALSARTAN=Diovan=high blood pressure and heart failure=HYPERTENSION|BLOOD PRESSURE INC|CARDIAC FAIL
OXYCODONE=OxyContin=severe pain=^PAIN
ISOTRETINOIN=Accutane=severe acne=^ACNE
MEDROXYPROGESTERONE=Depo-Provera=birth control=$^
LEVONORGESTREL=Mirena, Plan B=birth control=$^`;
const INFO = Object.fromEntries(DRUGS.trim().split('\n').map((line) => {
  const [name, brands, use, ...illness] = line.split('=');
  return [name, { brands, use, illness: new RegExp(illness.join('=')) }];
}));

export const drugInfo = (name) => INFO[name] || null;
/** True when the reaction looks like the illness the drug is taken for, which people often report too. */
export const maybeIllness = (drug, reaction) => Boolean(INFO[drug]?.illness.test(reaction));
