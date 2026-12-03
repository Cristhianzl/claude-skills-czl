# Domain checks

Checks that general ML review misses: medical imaging, fine-tuning, LLM/VLM readers, and ML features running in a product.

## Contents

1. Medical imaging
2. Fine-tuning claims
3. LLM and VLM readers
4. ML in production
5. Clinical exposure and data use

## 1. Medical imaging

- **Provenance of every external set**: derived datasets (RSNA Pneumonia, ChestX-Det ⊂ NIH ChestX-ray14) and the encoder's pretraining data (the MedSigLIP card names MIMIC-CXR and warns overlap "may overstate generalization").
- **Shortcuts**: a site/source probe on the embeddings; a prevalence-only baseline on pooled tests ([Zech et al.](https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002683)); masking of burned-in text and markers; subgroups with and without devices (pneumothorax AUC 0.94 with drains vs 0.77 without — [Oakden-Rayner et al.](https://arxiv.org/abs/1909.12475)), AP vs PA, sex, age.
- **Labels**: report-derived labels used as weak supervision only; the test reference image-level and multi-reader with agreement reported; uncertain and not-mentioned policies explicit; label definitions harmonized across sources.
- **Operating points**: per-class thresholds chosen on validation with a declared rule; no accuracy-optimal cutoffs for rare critical findings; validation prevalence recorded; recalibration plan per site.
- **Small local benchmarks**: frozen as confirmation-only with a ledger; per-finding agreement with exact intervals; no ranking of variants; the number of configurations scored on it disclosed; trivial baselines (normal template, flag-all) reported next to the model.
- **Negatives**: specificity measured on production-like absent findings, not only on findings the reference explicitly ruled out.
- **Augmentation**: no horizontal flips for laterality-dependent labels.
- **Guidelines** worth checking against: CLAIM 2024, TRIPOD+AI, STARD-AI, DECIDE-AI once clinicians use the tool live (`skills/building-ml-models/references/medical-imaging.md`).

## 2. Fine-tuning claims

- The best prompt-only and retrieval baselines were measured on the same locked test.
- Deduplication happened before splitting; splits grouped by patient and time; no contamination of the test by training or prompt design.
- Loss on responses only (decoded labels shown); PAD ≠ EOS; identical chat template at serving.
- Checkpoint chosen on held-out quality, not on the test.
- Several seeds across resplits; paired comparison with an interval; "no gain" stated as "no detectable gain" with the interval of the difference.
- After a weight change: calibration and thresholds re-derived; external tests and slices re-run; forgetting suite run; the served artifact (merged/quantized) evaluated.
- Sharing defaults off (`push_to_hub`, hosted trackers) when the data is personal.

## 3. LLM and VLM readers

- Prompt, model version, decoding settings and token budget frozen and recorded; a token cap can move a headline metric by tens of points.
- Parse failures and truncated outputs counted, not silently dropped.
- Self-agreement measured (run twice on the same inputs).
- Zero-shot log-odds treated as uncalibrated scores; any calibration fit on data disjoint from the reported cases.
- Prompt and catalog selection done on cases other than the reported ones.
- Results reported per modality and exam type; reporting per TRIPOD-LLM ([Gallifant et al.](https://pubmed.ncbi.nlm.nih.gov/39779929/)).

## 4. ML in production

A starting set adapted from the ML Test Score ([Breck et al.](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/aad9f93b86b7addfea4c419b9100c6cdd26cacea.pdf)) and Sculley et al.'s technical-debt patterns ([Sculley et al.](https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html)):

- **Training/serving skew test** — "perhaps the most important and least implemented test": run the research pipeline and the production path on the same fixture inputs and assert identical features and scores within tolerance.
- Input schema invariants enforced in both paths (modality, photometric interpretation, bit depth, view, size range); privacy tests (identifying tags removed, burned-in text masked).
- Golden tests for preprocessing (windowing, resizing, normalization): a fixed input reproduces a stored embedding within tolerance.
- Steps that alter the input on one path only — e.g. de-identification that paints over burned-in text before the model reads the image — measured on a public set: report how much they shift scores and decisions.
- Pinned encoder weights and library versions, with alerts on change; embedding caches keyed by weights and preprocessing.
- A kept baseline (linear head, normal template); slice metrics; a pre-deployment gate on a frozen validation set.
- Head loading, output shapes and threshold application unit-tested; an end-to-end test from input to reading.
- Monitoring of reading distributions, flag rates, and user acceptance/edit rates; checks for NaN, infinities and out-of-range scores.
- Shadow or canary mode, feature flag, one-step rollback.
- Displayed numbers labeled honestly (a score is not a probability).

## 5. Clinical exposure and data use

- Model output kept out of signed reports unless the regulatory question is settled; software that analyzes medical images is a device in most jurisdictions regardless of disclaimers.
- The clinician's independent read recorded before suggestions are shown; an AI-unexposed evaluation stream kept — drafts approved after AI exposure are biased labels (a hidden feedback loop), and reader accuracy falls when the AI is wrong ([Dratsch et al.](https://doi.org/10.1148/radiol.222176)).
- Dataset licences respected (many public imaging datasets are research-only); personal data never sent to hosted tools without an agreement.
