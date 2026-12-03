# Audit rubric

Every check, by severity tier, with a quick way to verify it. Severity grows with three things: whether the issue changes the headline claim, whether the bias is optimistic (worse) or conservative, and whether a reader could detect it from the write-up.

## Contents

1. Tier 1 — evaluation correctness
2. Tier 2 — leakage
3. Tier 3 — overclaiming
4. Tier 4 — reproducibility
5. Tier 5 — style
6. Instruments to borrow

## 1. Tier 1 — evaluation correctness

| Check | How to verify quickly | Typical finding |
|---|---|---|
| Every headline number traces to a run, a split and a metric definition | Recompute the metric from saved predictions; run the metric code on a toy case with a known answer | AUROC computed from hard labels; macro vs micro mixed; class index mismatch |
| Unit of analysis = unit of independence | Count images per patient in the evaluation set; inspect bootstrap and CV group keys | Image-level bootstrap with repeated patients → intervals too narrow |
| Test population matches the claim | Compare test case-mix with the claim; read the inclusion flow | A curated PA-only test supporting an "all chest films" claim |
| Thresholds and calibrators fit outside the test | Find where each cutoff is chosen; look for leave-one-out or nested fitting | Threshold tuned on the same cases it is scored on |
| Threshold rule fits prevalence | Check the rule per class against its prevalence | Accuracy-optimal cutoff on a rare class (AUROC high, sensitivity ~0); z-score rule fixing the flag rate |
| Right interval and paired test | Match the design to the statistics table | Unpaired test on paired data; overlapping CIs used as a test; Wald CI at small n |
| Reference standard quality | Who labeled, how many readers, agreement | One reader's labels presented as ground truth; report-text labels as the test reference |
| Metric fits the decision | Prevalence, costs, calibration needs ([Metrics Reloaded](https://doi.org/10.1038/s41592-023-02151-z)) | Accuracy at low prevalence; uncalibrated scores shown as probabilities |
| Comparisons on the same cases | Check that baseline and model were scored on identical item sets | Baseline from a paper on a different split |
| Trivial baselines on the same metric | Score always-negative, normal-template, flag-all and never-flag rules with the same harness | The headline metric is won by "always normal" (exact match on a mostly normal benchmark) |
| The evaluated configuration is the deployed one | Diff model, inputs, preprocessing and decoding between the evaluation script and the serving path | An ensemble evaluated but a single model deployed; the evaluation feeds inputs (manual choices, clean images) production lacks |
| Constraints fail loudly | Read the selection code for fallbacks when a constraint (e.g. a sensitivity floor) can't be met | Threshold calibration silently drops the floor and picks "flag nothing" |
| Negatives represent the deployment population | Check how negatives were defined and sampled | Specificity measured only on explicitly ruled-out "probe" findings, never on ordinary absent ones |

## 2. Tier 2 — leakage

The eight types of [Kapoor & Narayanan](https://ar5iv.labs.arxiv.org/html/2207.07048) plus test reuse and pretraining overlap, each with a mechanical test — see `skills/building-ml-models/references/data-and-leakage.md` §2. The ones most often found in practice:

- preprocessing, PCA, feature selection or normalization populations fit on pooled data;
- the same patient (or the same study's views) on both sides of a split;
- duplicates across public datasets derived from each other (RSNA Pneumonia and ChestX-Det are NIH ChestX-ray14 subsets);
- the variant, epoch or prompt chosen on the test, then reported as if pre-specified;
- an "external" test that the frozen encoder saw in pretraining.

Always quantify: re-score with and without the leaked items and report both.

## 3. Tier 3 — overclaiming

- Read the summary against the tables sentence by sentence.
- Wording must carry the interval: "no detectable difference on 30 studies", not "equal"; "no detectable gain", not "fine-tuning doesn't help".
- Exploratory results (unplanned variants, post-hoc subgroups) labeled as such, with the number of variants tried.
- Generalization bounded to the sites, devices and populations tested (REFORMS 8b).
- Sources of gains identified — tuning effort vs architecture, data vs model ([Lipton & Steinhardt](https://queue.acm.org/detail.cfm?id=3328534)).
- "Beats humans" requires several readers and a multi-reader analysis; with one reader, it is agreement.
- Same-source data called "external"; agreement with one author called "accuracy".

## 4. Tier 4 — reproducibility

REFORMS 2a–2e ([REFORMS](https://reforms.cs.princeton.edu/)): code, seeds, environment, data and split hashes, and a script that reproduces every reported number. Quick test: a fresh clone and one command. Typical findings: results only in temp folders; JSON outputs without commit, config or data hash; embedding caches not keyed by encoder weights and preprocessing; numbers in prose that no file contains.

## 5. Tier 5 — style

Opaque run names, unlabeled plots, unclear variable names. Optional, and only after tiers 1–4.

## 6. Instruments to borrow

- REFORMS — 32 items for ML-based science ([reforms.cs.princeton.edu](https://reforms.cs.princeton.edu/)).
- NeurIPS paper checklist — claims must match results; limitations are not penalized ([NeurIPS](https://neurips.cc/public/guides/PaperChecklist)).
- CLAIM 2024 and TRIPOD+AI for medical imaging and prediction models ([CLAIM](https://doi.org/10.1148/ryai.240300); [TRIPOD+AI](https://doi.org/10.1136/bmj-2023-078378)).
- The ML Test Score for systems in production ([Breck et al.](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/aad9f93b86b7addfea4c419b9100c6cdd26cacea.pdf)) — see `domain-checks.md`.
- Rankings in biomedical challenges were sensitive to test cases, metric, aggregation and annotator ([Maier-Hein et al.](https://doi.org/10.1038/s41467-018-07619-7)) — small differences need humility.
