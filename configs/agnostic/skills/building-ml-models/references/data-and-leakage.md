# Data, splits and leakage

Leakage is the most documented cause of irreproducible ML results. Kapoor and Narayanan's survey found errors affecting 648 papers across 30 fields, and in their case study the errors sat in exactly the four papers that claimed complex models beat logistic regression; fixing one shrank an AUC gap from 0.14 to 0.01 ([Kapoor & Narayanan](https://ar5iv.labs.arxiv.org/html/2207.07048); [living table](https://reproducible.cs.princeton.edu/)). A static analysis of more than 100,000 public notebooks flagged leakage in nearly 30% of them ([Yang et al.](https://arxiv.org/abs/2209.03345)).

## Contents

1. Split design
2. The leakage taxonomy and the test for each type
3. Duplicate and near-duplicate scans
4. Provenance of "external" data
5. Weak labels

## 1. Split design

| The claim is about… | Split key | scikit-learn |
|---|---|---|
| New patients from the same sites | patient | `GroupKFold`, `StratifiedGroupKFold`, `GroupShuffleSplit` |
| New sites | site (leave-one-site-out) | `LeaveOneGroupOut` on site |
| The future | time (train strictly before test) | manual cut, `TimeSeriesSplit` |
| All of the above | site **and** time, grouped by patient | manual |

- `train_test_split` "cannot account for groups", and stratifying folds "can artificially shrink the spread" of fold metrics ([scikit-learn cross-validation](https://scikit-learn.org/stable/modules/cross_validation.html)).
- Never call `fit` on test data. scikit-learn's demonstration selects features on 200 samples of pure noise and reports 0.76 accuracy where the honest answer is chance ([common pitfalls](https://scikit-learn.org/stable/common_pitfalls.html)).
- Report cross-validated scores after tuning only from **nested** cross-validation ([nested CV example](https://scikit-learn.org/stable/auto_examples/model_selection/plot_nested_cross_validation_iris.html)).
- Test sets "wear out" with use ([Google ML Crash Course](https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets)).

## 2. The leakage taxonomy and the test for each type

| Type | How it shows up with frozen embeddings or images | Mechanical test |
|---|---|---|
| L1.1 No independent test set | Numbers come from the set used to choose the variant, threshold or epoch | Trace every number to its split; assert disjoint index sets; keep a test-access ledger |
| L1.2 Preprocessing fit on train + test | Standardization, PCA, z-score populations or class weights computed on pooled data | Grep every `fit`, mean and std; wrap steps in a `Pipeline`; unit-test that scaler means equal the training rows' means |
| L1.3 Selection on train + test | Encoder, layer, prompt or head chosen by test score | Select inside folds; a shuffled-label run must score at chance |
| L1.3 Closed-world candidates | A catalog, vocabulary or candidate list built from the evaluated items themselves (e.g. phrases transcribed from the test reports) encodes their labels — a "flag every candidate" rule can score perfectly | Build candidate lists from training data only; report the flag-all and never-flag baselines; evaluate with the item's own entries held out |
| L1.4 Duplicates | The same image in two public datasets; re-encoded copies | SHA-256 of decoded pixels; perceptual hashes; embedding near-duplicate scan (§3) |
| L2 Illegitimate features | Burned-in text, laterality markers, site, view, devices, metadata | Feature-availability contract; masking ablations; site and view probes on the embeddings |
| L3.1 Temporal leakage | Test cases predate training cases in a prospective claim | Assert max(train date) < min(test date) |
| L3.2 Non-independence | One patient, or one study's views, on both sides | Group-overlap assertion on hashed patient ids; resample patients everywhere |
| L3.3 Sampling bias | An enriched test set, or an "external" set drawn from a training source | Case-mix table against the target population; provenance check (§4) |
| Test reuse | Many variants scored on the test, the winner picked afterwards | Pre-registration commit; append-only ledger; count the test looks |
| Pretraining overlap | The frozen encoder saw the "external" images in pretraining | Read the model card's data list; run the duplicate scan against those sources |

REFORMS turns the remedy into 32 reporting items; items 6a–6c ask authors to justify the absence of each leakage type ([REFORMS](https://reforms.cs.princeton.edu/)).

## 3. Duplicate and near-duplicate scans

1. **Exact**: hash the decoded pixels (not the file bytes — re-encoding changes bytes) or normalized text.
2. **Near**: cosine similarity of L2-normalized embeddings from the frozen encoder.
3. **Calibrate the cutoff** on pairs you know are different subjects (e.g. the nearest neighbour among different patients inside one dataset). Anything above the highest different-subject similarity is a duplicate or the same subject.
4. **Review** the top hits visually, then **measure the impact**: re-score with and without the flagged items. Report both — a duplicate finding without its effect size is half a finding.

```python
import numpy as np

def nearest_similarity(query: np.ndarray, reference: np.ndarray, block: int = 4096) -> np.ndarray:
    """Max cosine similarity of each query row to any reference row."""
    q = query / np.linalg.norm(query, axis=1, keepdims=True)
    r = reference / np.linalg.norm(reference, axis=1, keepdims=True)
    return np.concatenate([(q[i:i + block] @ r.T).max(axis=1) for i in range(0, len(q), block)])
```

Worked example (chest X-ray): inside NIH ChestX-ray14, the nearest different-patient neighbour never exceeded cosine 0.937; 518 of ChestX-Det's 3,578 images had a training-set neighbour above 0.95 (285 above 0.999), because ChestX-Det is a re-annotated NIH subset. Removing them moved macro AUROC by less than 0.002 — a real provenance problem with a small measured effect, and the test had to be relabeled "same source" for NIH-trained heads.

## 4. Provenance of "external" data

Public datasets are routinely derived from each other: RSNA Pneumonia is a re-annotated subset of NIH ChestX-ray14 ([Shih et al.](https://doi.org/10.1148/ryai.2019180041)); ChestX-Det "consists of 3578 images from NIH ChestX-14" ([ChestX-Det](https://github.com/Deepwise-AILab/ChestX-Det-Dataset)). The COVID-19 imaging review called the result "Frankenstein datasets" — repackaged data that made train and test overlap unknowingly ([Roberts et al.](https://www.nature.com/articles/s42256-021-00307-0)). A patient-hash split inside one dataset proves nothing across datasets. For every external set, write its parents in the provenance block and run the scan in §3 against every training and pretraining source.

## 5. Weak labels

Labels mined from reports or notes are weak supervision, not a reference standard:

- Rule-based negation detection missed about 22% of negated findings in its original evaluation ([Chapman et al.](https://doi.org/10.1006/jbin.2001.1029)).
- Visual review put ChestX-ray14 label PPVs mostly 10–30 points below their documentation ([Oakden-Rayner](https://arxiv.org/abs/1907.12720)).
- Radiologists labeling reports "significantly disagree" with radiologists labeling the images ([Jain et al.](https://arxiv.org/abs/2102.11467)).

Rules:

- Keep **not mentioned ≠ negative**. Mask (loss weight 0) a class a source never annotates; never fill it with zeros.
- Choose an **uncertain-label policy per class** (ones, zeros, ignore) on validation; CheXpert's best policy differed by finding ([Irvin et al.](https://arxiv.org/abs/1901.07031)).
- **Harmonize definitions** across sources and enforce the hierarchy (parent = union of children).
- **Audit** 100–200 cases per critical class against the raw data; report the measured label error.
- Fixing a labeler bug can change a class drastically (one negation fix cut a class's positives eightfold) — version the labeler and record its hash like any other artifact.
- Test only against image-level, multi-reader references with reported agreement.
