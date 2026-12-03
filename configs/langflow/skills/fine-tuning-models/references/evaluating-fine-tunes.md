# Proving a fine-tune worked

A fine-tune is adopted only when it beats the best non-fine-tuned baseline on a locked test, paired, with an interval — and doesn't break anything else.

## Contents

1. The comparison
2. Classifiers after a weight change
3. Generated text: two axes
4. Clinical and radiology text
5. Forgetting and the served artifact
6. Evaluation checklist

## 1. The comparison

- Same locked test, same decoding settings, same template, base vs tuned, **paired**: exact McNemar for right/wrong per case, a patient-level paired bootstrap for scores (`skills/building-ml-models/references/statistics.md`).
- Several seeds across patient-level resplits (≥ 5 exploratory, ~29 per arm confirmatory — [Bouthillier et al.](https://arxiv.org/abs/2103.03098)); fine-tuning results differ substantially by seed alone ([Dodge et al.](https://arxiv.org/abs/2002.06305)).
- On a 30-case local set a difference needs ≥ 6 unopposed wins to reach p < 0.05; smaller differences are noise. Freeze decoding: a token cap alone moved one notebook's accuracy from 0.141 to 0.705.

## 2. Classifiers after a weight change

Re-fit calibration and re-derive every per-class threshold on validation data; re-run external tests and subgroup slices; report "no detectable gain" with the interval of the paired difference when that is what the data say.

## 3. Generated text: two axes

Measure **content** and **style** separately:

- **Content**: per-item precision and recall on your own label schema (findings, entities, fields), plus targeted error checks — invented items, omissions, laterality, negation flips, comparisons without a prior — calibrated against expert annotations.
- **Style**: blinded "spot the AI" tests or edit distance to the author's final text; in one study physicians picked the AI report 20.3% of the time against 25% chance ([Yan et al.](https://arxiv.org/abs/2310.17811)).
- **Surface metrics are never primary**: BLEU-selected reports carried the most false findings (0.807 per report vs 0.427 for RadGraph-selected) and the composite RadCliQ gives BLEU zero weight ([Yu et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10499844)); surface metrics usually prefer an opposite-meaning rewrite to a synonymous one ([Zhao et al.](https://arxiv.org/abs/2406.16845)).
- **LLM judges**: counting errors against a reference agreed with radiologists far better than asking which report is better (0.62 vs 0.23 — [Ostmeier et al.](https://arxiv.org/abs/2405.03595)); judges show position and verbosity biases ([Zheng et al.](https://arxiv.org/abs/2306.05685)). Use rubric-based error counting, randomize order, and calibrate against human labels. For pass@k / pass^k evals see `skills/evaluating-ai-output`.

## 4. Clinical and radiology text

- Clinical-efficacy metrics (RadGraph F1, CheXbert/CheXpert-labeler F1, GREEN, RaTEScore) are **English and chest-specific**; for other languages and for CT/MR, the defensible content metric is per-finding precision/recall on the app's own schema plus the error checks above. RadGraph is blind to hedged observations ([Delbrouck et al.](https://arxiv.org/abs/2210.12186)).
- Blinded review by 27 radiologists found AI reports equal or better in 56.1–77.7% of cases while still carrying more errors per report than clinicians (0.49 vs 0.27 — [Tanno et al.](https://www.nature.com/articles/s41591-024-03302-1)) — preference and error rate are different questions; report both.
- A single author's reports measure agreement with that author, not correctness.

## 5. Forgetting and the served artifact

- Run a forgetting suite on every other task the model serves (other exam types, other prompts, general behavior). Keep the base model for tasks the adapter wasn't evaluated on.
- Evaluate the **exact artifact you serve**: merged or separate adapter, quantization, chat template, stop tokens, decoding. Merging into a quantized base is lossy ([PEFT quantization](https://huggingface.co/docs/peft/developer_guides/quantization)).

## 6. Evaluation checklist

- [ ] Locked test untouched by training, selection and prompt design.
- [ ] Base and best prompt/retrieval baselines scored on the same cases.
- [ ] Paired test or interval of the difference; seeds and resplits reported.
- [ ] Content and style measured separately; no surface metric as headline.
- [ ] Error checks calibrated against expert annotations.
- [ ] Thresholds and calibration re-derived after the weight change (classifiers).
- [ ] Forgetting suite run; served artifact evaluated.
- [ ] Results block attached (`skills/building-ml-models/SKILL.md`).
