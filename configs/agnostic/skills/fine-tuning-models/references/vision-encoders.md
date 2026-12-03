# Fine-tuning vision encoders

Adapt an image encoder only after a linear probe on its frozen embeddings has been measured — and adapt it in a way that protects out-of-distribution accuracy.

## Contents

1. Why the head goes first
2. Recipes
3. The official medical notebooks
4. After the weights change
5. A fair "does fine-tuning help?" test

## 1. Why the head goes first

Full fine-tuning from a random head distorts good pretrained features: across ten shift benchmarks it gained ~2% in distribution and lost ~7% out of distribution against a linear probe, while LP-FT (probe first, then fine-tune) beat plain fine-tuning by ~1% and ~10% ([Kumar et al.](https://arxiv.org/abs/2202.10054)). Interpolating the original and tuned weights (WiSE-FT) added 4–6 points out of distribution at no cost ([Wortsman et al.](https://arxiv.org/abs/2109.01903)). Tuning only the blocks matched to the type of shift "matches or outperforms" tuning all of them ([Lee et al.](https://arxiv.org/abs/2210.11466)). In chest X-ray transfer, LoRA beat full fine-tuning in 13 of 18 tasks with under 1% of parameters trained ([Lian et al.](https://arxiv.org/abs/2401.12215)).

## 2. Recipes

| Method | Recipe |
|---|---|
| Linear probe | L2-normalized pooled embedding → L2 logistic regression; `C` by patient-grouped CV; class weights |
| LP-FT | Train the probe; initialize the head from it; unfreeze with LR ~1e-5 to 5e-5 (blocks) and ~10× for the head; warmup, cosine decay; early stopping on a grouped split |
| Surgical unfreezing | Unfreeze only the blocks matched to the shift (early blocks for acquisition shift, late for label semantics) |
| LoRA on the encoder | Rank 8–16 on attention and MLP projections, LR 1e-4 to 2e-4, head from the probe |
| Full fine-tuning | Only with tens of thousands of labeled studies; LR ~1e-5 to 5e-5, weight decay 0.01–0.05 |
| WiSE-FT | `θ = (1 − α)·θ_original + α·θ_tuned`; choose α on validation |

Augmentation for radiographs: no horizontal flips, small rotations/translations only, intensity/gamma jitter, mild noise and compression (`skills/building-ml-models/references/adaptation-ladder.md`).

## 3. The official medical notebooks

Use them for mechanics, not evaluation protocol ([Google-Health/medsiglip](https://github.com/Google-Health/medsiglip)):

- The MedSigLIP classification notebook fine-tunes the whole encoder (LR 5e-5, effective batch 64, 3 epochs, `pos_weight` cross-entropy) on a dataset that "was included in MedSigLIP's training data", splits **per image** although a case contributes up to three images, fixes the threshold at **0.5** ("optimal threshold selection is not demonstrated"), and, by the code, pads at training but not at test.
- The embedding-head notebook uses its **test set as validation**.
- Keep the preprocessing contract (pad to square, resize to 448, normalize to [−1, 1], L2-normalize the pooled embedding, one resizer everywhere) and replace the protocol with grouped splits, a separate validation set, per-class thresholds and an untouched test.

Beginner tutorials carry similar bugs worth recognizing: one PyTorch tutorial never calls `model.train()` after evaluating (BatchNorm stays in eval mode after epoch 1) and selects checkpoints on the test set.

## 4. After the weights change

- Calibration and thresholds are invalidated: re-fit the calibrator and re-derive every per-class threshold on validation data.
- Re-run the external tests and the subgroup slices; out-of-distribution loss is the expected failure.
- Recompute any cached embeddings and bump the cache key (weights hash).

## 5. A fair "does fine-tuning help?" test

A no-gain result is weak evidence unless the test controlled for the known traps (pretraining already covering the domain, a random head, tuning the wrong blocks, cross-site drops caused by label or prevalence shift — [Cohen et al.](https://arxiv.org/abs/2002.02497)). A fair test:

1. LP-FT or rank 8–16 LoRA, head initialized from the trained probe.
2. Early stopping on a patient-grouped validation split.
3. At least two external sources, not derived from the training sources.
4. Several seeds across resplits; the paired difference with an interval.
5. An adoption bar fixed in advance (e.g. ≥ 0.02 AUROC on several external sets with no class worse).
6. On a rented CUDA GPU — encoder sweeps on Apple Silicon are slow and MPS lacks float64.
