---
name: fine-tuning-models
description: Fine-tune pretrained models only when it is the right lever, and prove the gain. First decide between prompting, retrieval, a linear probe on frozen embeddings, more data and fine-tuning; then build a deduplicated, patient/time-split, de-identified dataset in the model's chat template; pick LP-FT, LoRA/QLoRA/DoRA or full fine-tuning with memory math; train with verified loss masks, seeds and held-out checkpoints; and beat the best non-fine-tuned baseline on a locked test with paired statistics and a forgetting check. Covers vision encoders, LLMs and VLMs (SFT, DPO/GRPO), Apple Silicon (MLX, MPS) and rented GPUs. Use whenever the user wants to fine-tune, train on their own data, adapt or specialize a model, "teach the model our style", LoRA/QLoRA, SFT, instruction tuning, RLHF/DPO/GRPO, or asks whether fine-tuning would help, even if they only say "train the model with our reports". For model building and evaluation use building-ml-models; to audit results use reviewing-ml-experiments.
license: MIT
---

# Fine-tuning models

Fine-tuning changes **behavior** — format, style, length, which of its existing abilities a model uses — far more reliably than it adds **knowledge** or **perception**. It is the most overused lever in applied ML: retrieval beat fine-tuning for new facts (0.875 vs 0.504), examples the model can't already ground raise hallucination, and full fine-tuning of a good encoder often loses out of distribution against a linear probe. So this skill starts with whether to fine-tune at all, and ends with proof: the tuned model must beat the best non-fine-tuned baseline on a locked test, with a paired comparison and a forgetting check.

All of `skills/building-ml-models` applies — above all its master question, **"which data chose this?"**, asked of every hyperparameter, checkpoint, prompt and threshold.

## Read first (always)

List `learnings/` and read anything relevant — the project's models, hardware, data-handling rules, accepted recipes and known failures belong there and override the defaults below.

## Workflow

### 1. Decide whether fine-tuning is the lever

Name what is actually wrong, then pick the lever that changes it:

| Symptom | Lever | Not this |
|---|---|---|
| Output format, style, length or tone is off | Prompting with examples → retrieval of the user's own examples → SFT with LoRA | Continued pre-training |
| Missing or changing facts | Retrieval (RAG) | SFT — it barely adds knowledge and raises hallucination |
| The model can't see the thing (image findings, rare classes) | Better labels, a probe on frozen embeddings, more representative data; encoder LP-FT/LoRA only with hundreds of positives | Style fine-tuning on text |
| A classification task on embeddings | Linear probe first (`skills/building-ml-models`) | End-to-end fine-tuning from a random head |
| Reasoning answers it could already produce sometimes | Prompting, decoding budget, then RL with a verifiable reward | SFT on more examples |
| Cost or latency | Distill into a smaller model; quantize | A bigger fine-tune |

Before training anything, write down: the best prompt-only (and retrieval) baseline and its score, the locked test set, the success bar ("≥ 6 more correct cases with none lost", "no class worse"), and the diagnosis that says the problem is behavior and not perception, knowledge or label shift (learning curves, a training-dev split, error analysis by parts). Details: `references/decision-framework.md`.

### 2. Build the dataset

- **Quality and consistency beat volume.** A few hundred to a few thousand clean examples shift tone and format; LIMA used 1,000 curated examples and a 16-fold larger set plateaued.
- **Deduplicate before splitting** (exact and near), then split by patient/document source **and** time. Freeze the test set before the first training run.
- Use the model's **own chat template**, identical at training and serving; **PAD ≠ EOS** (or the model never learns to stop); loss on the **response only**, verified by decoding the label mask; never truncate image tokens.
- Remove or rewrite **targets that mention information the model won't receive** (prior studies, history, measurements from other systems) — models learn to invent them.
- **De-identify before anything leaves the machine**, validate the de-identifier on local data, and treat every derived artifact — adapters, checkpoints, caches, logged samples — as personal data.
- Synthetic data accumulates beside real data, never replaces it; generating it with a hosted model sends the source data to a third party.

Details: `references/data-preparation.md`.

### 3. Choose the method

| Method | Use for | Defaults (sweep around them) |
|---|---|---|
| Linear probe → LP-FT | Vision encoders under possible site shift | Train the head first; then tune with a small LR; optionally interpolate weights (WiSE-FT) |
| LoRA on an encoder | Hundreds of positives, diagnosed acquisition shift | Rank 8–16, LR 1e-4 to 2e-4, head initialized from the probe |
| LoRA / QLoRA on an LLM or VLM | Style, format, behavior with small data | All linear layers of the language model, r = 16, α = r–2r, LR swept 2e-5 → 2e-4, 1–3 epochs, effective batch ~16 |
| DoRA | A/B against LoRA at low rank | `use_dora=True`, merge for inference |
| Full fine-tuning | Large clean data, enough memory | LR ~10× lower than LoRA (≈1e-5–5e-5 encoders; MedGemma's report fine-tune used 1e-7–1e-6) |
| DPO / GRPO | After SFT, with clean preference pairs or a verifiable reward | LR ≈ 5e-6 with LoRA; KL budget; watch for reward hacking |

For vision-language models adapt the language model first and keep the vision tower frozen unless perception is the target; on Gemma 3, `"all-linear"` also wraps the vision tower, so check the targeted module list. Recipes: `references/vision-encoders.md`, `references/llm-vlm-recipes.md`.

### 4. Size the hardware

- Full fine-tuning with AdamW needs ≈16–18 bytes per parameter plus activations (a 4B model: 64–72 GB). LoRA in bf16 needs ≈2 bytes per parameter for the frozen weights plus a small adapter state; QLoRA ≈0.5–0.85 bytes per parameter.
- Activations scale with sequence length (and image tokens); gradient checkpointing and SDPA cut them; large vocabularies make logits expensive. Never make a 262k-token embedding trainable for a style adapter (~10.7 GB of optimizer state).
- Apple Silicon keeps data local and suits text LoRA with MLX-LM, embedding extraction and head training; MLX-LM's Gemma 3 loader drops the vision tower, and MPS has no float64 and no FlashAttention. Image+text LoRA and encoder sweeps belong on a CUDA GPU — after de-identification and a data-handling agreement.

Details: `references/hardware-and-memory.md`.

### 5. Train with hygiene

- Seed everything, and run **≥ 5 seeds across patient-level resplits** before believing a difference (≈ 29 runs per arm for a confirmatory claim).
- Log training and held-out loss **and** held-out generation samples; pick the checkpoint by held-out task quality, not by loss — perplexity doesn't track generation quality.
- Early-stop on a grouped validation split. Training loss below ~0.2 with flat held-out quality means memorization of templated or duplicated data.
- Keep the base model's evaluation on the same cases as the baseline you must beat.
- Turn off every sharing default before the first run: no `push_to_hub`, no hosted trackers, no Drive mounts, no hosted conversion with patient data.

Failure signs and fixes: `references/llm-vlm-recipes.md`.

### 6. Prove the gain

- Compare tuned vs baseline **paired, on the locked test**: exact McNemar for right/wrong, a patient-level paired bootstrap for scores (`skills/building-ml-models/references/statistics.md`).
- For classifiers: re-fit calibration and **re-derive thresholds after any weight change** — old cutoffs don't carry over.
- For generated text: measure content and style separately. Content = per-finding precision/recall on your own label schema plus error checks (invented findings, omissions, laterality, negation flips, comparisons without a prior). Surface metrics (BLEU/ROUGE) are never primary; LLM judges have position and verbosity biases; error counting against a reference beats preference questions.
- Run a **forgetting suite** on every other task the model serves, and evaluate the **exact artifact you will serve** (merged, quantized, same template, same decoding).

Details: `references/evaluating-fine-tunes.md`.

### 7. Ship

Version the adapter with its data manifest hash, config, seeds and evaluation report; load it behind a feature flag; keep the base model for tasks the adapter wasn't evaluated on; keep a rollback. Merging into a quantized base is lossy — re-evaluate after merging.

## Anti-patterns — stop and fix

- Fine-tuning to add knowledge, or to fix perception with text-only data.
- No prompt-only / retrieval baseline on the same locked test.
- Splitting after deduplication was skipped; near-duplicate templated reports on both sides.
- Prompt tokens left in the loss; PAD = EOS; a different chat template at serving.
- Copying a notebook's protocol: per-image splits, test reused as validation, 0.5 thresholds, `push_to_hub=True`.
- Picking the checkpoint by training loss or by the test score.
- One seed per arm; best seed against best seed.
- Old thresholds reused after the weights changed.
- BLEU/ROUGE or an LLM preference vote as the headline metric for clinical text.
- Patient data in hosted trackers, Hub pushes or third-party synthetic-data generation.

## References

| File | Read when |
|---|---|
| `references/decision-framework.md` | Deciding whether to fine-tune; what each lever changes; pre-flight checklist |
| `references/data-preparation.md` | Building the dataset: volume, templates, masking, dedup, splits, unsupported targets, de-identification |
| `references/vision-encoders.md` | Adapting image encoders: LP, LP-FT, WiSE-FT, surgical unfreezing, LoRA, official medical notebooks |
| `references/llm-vlm-recipes.md` | LoRA/QLoRA/DoRA defaults, failure signs, VLM towers, DPO/GRPO, the official MedGemma notebooks |
| `references/evaluating-fine-tunes.md` | Proving the gain: paired tests, generation metrics, clinical text, forgetting, served artifact |
| `references/hardware-and-memory.md` | Memory math, Apple Silicon (MLX, MPS), rented GPUs, serving, privacy |

## Capture a learning

When a recipe works or fails on this project's data, or you hit a tooling trap, append a `learnings/YYYY-MM-DD-slug.md` (or use `/learn`).

## See also

- `skills/building-ml-models` — the evaluation harness, splits, thresholds, statistics.
- `skills/reviewing-ml-experiments` — audit a fine-tuning claim before trusting it.
- `skills/evaluating-ai-output` — pass@k / pass^k evals for non-deterministic output.
