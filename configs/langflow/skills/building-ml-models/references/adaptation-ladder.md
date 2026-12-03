# The adaptation ladder

How much of a pretrained model to adapt is a data-and-evidence question, not a taste question. The literature converges on: **start frozen, climb only on measured gain**.

## Contents

1. The evidence
2. Rungs and starting recipes
3. Preprocessing contract
4. Augmentation for medical images
5. Multi-label heads
6. Reading a "fine-tuning gave no gain" result
7. Hardware note

## 1. The evidence

- Across ten distribution-shift benchmarks, full fine-tuning gained ~2% in distribution but **lost ~7% out of distribution against a linear probe**, because a random head distorts good features during fine-tuning. Training the probe first, then fine-tuning (**LP-FT**), beat plain fine-tuning by ~1% in distribution and ~10% out of distribution ([Kumar et al. 2022](https://arxiv.org/abs/2202.10054)).
- Interpolating zero-shot and fine-tuned weights (**WiSE-FT**) added 4–6 points out of distribution at no cost ([Wortsman et al.](https://arxiv.org/abs/2109.01903)); tuning only the layers matched to the type of shift "matches or outperforms" tuning everything ([Lee et al.](https://arxiv.org/abs/2210.11466)). fastai's default `fine_tune` is itself a short LP-FT: one frozen epoch, then all layers with learning rates spread 100-fold ([fastai](https://raw.githubusercontent.com/fastai/fastai/main/fastai/callback/schedule.py)).
- ImageNet transfer gave "little benefit to performance" on large medical tasks ([Raghu et al.](https://arxiv.org/abs/1902.07208)); in-domain chest X-ray pretraining cut label needs by up to 688-fold, and nonlinear classifiers on frozen embeddings beat full fine-tuning on the tasks tested ([Sellergren et al. 2022](https://research.google/pubs/simplified-transfer-learning-for-chest-x-ray-models-using-less-data/)).
- ELIXR's mean AUC moved only from 0.893 (1% of training data) to 0.898 (10%) ([Xu et al.](https://arxiv.org/abs/2308.01317)); frozen chest encoders with linear heads were competitive with roughly 50–100 positives per finding, a figure extrapolated in-domain ([Nechaev et al.](https://arxiv.org/html/2510.11553v2)); the MedGemma report calls MedSigLIP linear probes strong from 512 examples ([MedGemma report](https://arxiv.org/html/2507.05201)).
- When the encoder must move, **LoRA beat full fine-tuning in 13 of 18 chest X-ray tasks** while tuning under 1% of parameters ([Lian et al.](https://arxiv.org/abs/2401.12215)).
- Zero-shot is the floor, not the target: MedSigLIP's CheXpert zero-shot AUC averages 0.844 but falls to 0.708 for fracture and 0.650 for "pleural other" ([MedSigLIP card](https://developers.google.com/health-ai-developer-foundations/medsiglip/model-card)), and data-efficient classifiers "tend to overtake it as labeled data grows" ([CXR Foundation card](https://developers.google.com/health-ai-developer-foundations/cxr-foundation/model-card)).

## 2. Rungs and starting recipes

| Rung | Use when | Starting recipe |
|---|---|---|
| Zero-shot prompts / prompt log-odds | Fewer than ~20–50 positives; extra signal for rare classes | Treat scores as uncalibrated; Platt-fit at most two parameters on target data |
| Frozen embedding + L2 logistic regression | Default from ~50–100 positives or ~512 examples | L2-normalize the embedding; choose `C` by patient-grouped CV; class weights for imbalance |
| Small MLP head | Thousands of examples and a nonlinear gain proven on external data | e.g. 512 → 256 units, light dropout and L2, early stopping on a real validation split, ≥ 3 seeds |
| Partial / surgical unfreezing | Moderate data or a diagnosed type of shift | Head learning rate ÷ 10 for the unfrozen blocks; early blocks for acquisition shift ([Lee et al.](https://arxiv.org/abs/2210.11466)) |
| LoRA on the encoder | Hundreds of positives, domain shift, or tight memory | Rank 8–16, learning rate 1e-4 to 2e-4, head initialized from the trained probe |
| Full fine-tuning | Tens of thousands of labeled studies | Learning rate ~1e-5 to 5e-5, warmup, cosine decay, weight decay 0.01–0.05 |
| LP-FT and WiSE-FT wrappers | Whenever encoder weights move and out-of-distribution accuracy matters | Initialize the head from the probe; interpolate tuned and original weights |

The linear-vs-MLP diagnostic: if both agree and perform well, the signal is linearly decodable; if both fail, the representation is the ceiling (Mitchell: "a program can certainly never learn anything that it cannot at least represent").

## 3. Preprocessing contract

Write it down and use one implementation everywhere (training, evaluation, serving). For MedSigLIP: pad to square, resize to 448, normalize to [−1, 1], take the pooled 1,152-d embedding and L2-normalize it; Google's evaluations used bilinear resizing without antialiasing ([Google-Health/medsiglip](https://github.com/Google-Health/medsiglip)). A different resizer, windowing or padding at serving time is training/serving skew — test for it with golden inputs.

Google's official notebooks are templates for **mechanics, not evaluation**: the MedSigLIP classification notebook fine-tunes on a dataset that "was included in MedSigLIP's training data", splits per image although a case has up to three images, fixes the threshold at 0.5 ("optimal threshold selection is not demonstrated"), and its embedding-head companion uses the test set as validation. Copy the plumbing, not the protocol.

## 4. Augmentation for medical images

- **Unsafe for radiographs:** horizontal flips (they mirror the heart and every laterality-dependent label and can look like dextrocardia — [arXiv 2407.09561](https://arxiv.org/pdf/2407.09561)); large rotations; aggressive random-resized crops that cut out the finding.
- **Defensible:** small rotations and translations, intensity/gamma jitter, mild noise, simulated compression.
- Frozen-embedding heads usually need no augmentation at all.
- Mitchell's chapter 12 warning applies: a wrong invariance is wrong prior knowledge, and methods that encode it "are not robust" to it.

## 5. Multi-label heads

- Independent sigmoids with `pos_weight` per class.
- Mask classes a source never annotated; never zero-fill.
- An uncertain-label policy per class, chosen on validation.
- Parent–child consistency (a parent is the union of its children; this alone can lift a parent class substantially when sources label at different granularity).
- Aggregate several images of one study with the maximum (or a learned pooling) and evaluate at the study level.
- Per-class thresholds on validation against a sensitivity target — one global threshold fails rare classes.

## 6. Reading a "fine-tuning gave no gain" result

A no-gain result is a weak test unless it controlled for the known traps: the encoder may already have seen the domain in pretraining; a head not initialized from the trained probe triggers feature distortion; the last blocks are the wrong target for acquisition shift; and cross-site drops are often **label and prevalence shift** ([Cohen et al.](https://arxiv.org/abs/2002.02497)), which no encoder tuning fixes. Report it as "no detectable gain" with the interval of the paired difference, and design a fair retry: LP-FT or rank 8–16 LoRA, early stopping on a patient-grouped split, at least two external sources, and an adoption bar fixed in advance (e.g. ≥ 0.02 AUROC on several external sets with no class worse).

## 7. Hardware note

Apple Silicon suits embedding extraction and head training; encoder sweeps belong on a rented GPU. PyTorch's MPS backend has no float64 ([PyTorch MPS notes](https://docs.pytorch.org/docs/2.15/notes/mps.html)), and the official medical notebooks assume a ~40 GB bf16 CUDA GPU. See `skills/fine-tuning-models/references/hardware-and-memory.md`.
