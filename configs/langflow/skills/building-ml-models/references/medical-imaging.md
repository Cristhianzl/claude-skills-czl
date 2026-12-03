# Medical imaging specifics

Medical imaging adds failure modes that general ML guidance underplays: site shortcuts, weak labels, hidden strata, operating points that don't travel, tiny local test sets and regulation. Read this for any clinical or imaging model.

## Contents

1. Documented failure modes
2. Shortcut checks
3. Labels and the reference standard
4. Small local benchmarks
5. Reporting guidelines
6. Regulation and clinical exposure

## 1. Documented failure modes

- **Frankenstein datasets**: of 2,212 COVID-19 imaging studies screened, none of the 62 that passed quality review was of potential clinical use; repackaged datasets made train and test overlap unknowingly ([Roberts et al.](https://www.nature.com/articles/s42256-021-00307-0)).
- **Site confounding**: CNNs identified the hospital system with 99.95–99.98% accuracy; pneumonia prevalence was 34.2% at one site and 1.2% at another, and a model using prevalence alone reached an AUC of 0.861 on the pooled test ([Zech et al.](https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002683)).
- **Shortcuts that survive external tests** ([DeGrave et al.](https://www.nature.com/articles/s42256-021-00338-7)).
- **Hidden stratification**: pneumothorax AUC 0.94 with chest drains vs 0.77 without, with 80% of test pneumothoraces already drained ([Oakden-Rayner et al.](https://arxiv.org/abs/1909.12475)).
- **Encoded demographics**: a chest radiograph foundation model encoded sex and race, with pleural-effusion performance 10.7–11.6% lower for Black patients ([Glocker et al.](https://pubs.rsna.org/doi/10.1148/ryai.230060)); classifiers systematically underdiagnosed under-served groups ([Seyyed-Kalantari et al.](https://www.nature.com/articles/s41591-021-01595-0)).
- **Degradation at new sites** in 81% of externally validated radiology algorithms ([Yu et al.](https://pubs.rsna.org/doi/10.1148/ryai.210064)).
- **Prevalence moves accuracy**: across 6,909 diagnostic-accuracy studies, the highest-prevalence quartile showed higher sensitivity (OR 1.47) and lower specificity (0.47) ([Murad et al.](https://doi.org/10.1503/cmaj.221802)).

## 2. Shortcut checks

- **Site/source probe**: train a classifier to predict the site or dataset from the embedding; near-perfect accuracy means provenance is available to every head.
- **Prevalence-only baseline** on pooled tests: if it scores well, pooled AUROC is measuring site mix.
- **Leave-one-source-out** estimates.
- **Strata**: with and without devices (drains, tubes, lines), AP vs PA, portable vs fixed, sex, age, site.
- **Burned-in text and markers**: mask them and confirm scores don't move much; laterality markers and hospital tokens are classic shortcuts.

## 3. Labels and the reference standard

- Report-derived labels are weak supervision (negation misses, PPVs 10–30 points below documentation, report-vs-image disagreement — see `data-and-leakage.md` §5).
- Test only against image-level references with several readers and reported agreement. CheXpert's test set uses a five-radiologist consensus with three separate benchmark readers for exactly this reason ([Irvin et al.](https://arxiv.org/abs/1901.07031)).
- **A model cannot be shown to beat its reference standard.** With one reader, every number measures agreement with that reader; add a second reader and report kappa before calling anything "accuracy".
- Comparing a model with radiologists needs a multi-reader multi-case analysis ([iMRMC](https://github.com/DIDSR/iMRMC)).

## 4. Small local benchmarks

A few dozen local cases are valuable for qualitative review and for estimating rough agreement, and useless for ranking variants or claiming sensitivity (3/3 detected → exact CI 0.29–1.00; see `statistics.md` §2). Protect them:

- freeze them as confirmation-only, with a test-access ledger;
- choose thresholds, prompts and catalogs on other data (leave-one-out at least);
- grow a fresh local set split by patient and time, labeled by more than one reader;
- report agreement per finding with intervals, not only whole-report exact match.

## 5. Reporting guidelines

| Guideline | Scope | Items that bite most often |
|---|---|---|
| CLAIM 2024 (44 items) ([Tejani et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC11304031/)) | AI in medical imaging | Patient-level disjoint partitions; uncertainty for every metric; reference standard and inter-reader variability; calibration; failure analysis |
| TRIPOD+AI (27 items) ([Collins et al. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11019967/)) | Prediction models with AI | Rationale for every threshold; recalibration reported; sample-size justification |
| TRIPOD-LLM ([Gallifant et al.](https://pubmed.ncbi.nlm.nih.gov/39779929/)) | LLM components (e.g. a VLM reader) | Prompts, decoding, versions, self-agreement |
| STARD-AI (2025) | Diagnostic accuracy studies of AI | Flow of participants, reference standard, indeterminate results |
| PROBAST+AI (2025) | Risk of bias in prediction-model studies | Participants, predictors, outcome, analysis |
| DECIDE-AI ([Vasey et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC9116198/)) | Early live clinical evaluation — applies as soon as clinicians use the tool, even in a "study mode" | Version locking, output presentation, user agreement, "users changing their mind" |

## 6. Regulation and clinical exposure

Regulators decide by intended purpose, not by disclaimer (high-level summary, not legal advice):

- **US:** FDA's clinical decision support guidance (revised January 2026) keeps software that analyzes a medical image a device, even when a clinician reviews the output ([FDA](https://www.fda.gov/media/109618/download)).
- **Brazil:** ANVISA RDC 657/2022 treats software with a medical purpose as SaMD; its in-house exemption is narrow — risk classes I–II, developed and used exclusively by the health service, validation records kept for ten years, no commercialization ([ANVISA RDC 657](https://www.gov.br/anvisa/pt-br/assuntos/produtosparasaude/temas-em-destaque/arquivos/2024/rdc-657-2022-en.pdf)). <!-- i18n-ok: official ANVISA URL path -->
- **EU:** software informing diagnosis is at least class IIa under the MDR ([EU MDR](https://eur-lex.europa.eu/eli/reg/2017/745/oj)); the AI Act's research exemption excludes real-world testing ([AI Act Article 2](https://artificialintelligenceact.eu/article/2/)).

Practical rules for research models shown to clinicians: keep model output out of signed reports unless the device question is settled; record the clinician's independent read before showing suggestions; keep an AI-unexposed evaluation stream; respect dataset licences (many public imaging datasets are research-only); get regulatory advice before any clinical use.
