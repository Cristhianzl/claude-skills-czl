# Preparing fine-tuning data

Quality, consistency and coverage beat volume. Most fine-tuning failures trace back to template, mask and split plumbing, not to hyperparameters.

## Contents

1. Volume and quality
2. Format and template parity
3. Loss masking, EOS and packing
4. Deduplication, splits and contamination
5. Unsupported targets
6. Synthetic data
7. De-identification and memorization

## 1. Volume and quality

- "300 to 1,000 rows" shift tone and format (practitioner guidance); LIMA used 1,000 curated examples and a 16× larger set plateaued ([Zhou et al.](https://arxiv.org/abs/2305.11206)); vendor guidance of "2,000 to 5,000 examples for each task" is unsourced.
- In QLoRA, 9k curated OASST1 examples beat a 450k FLAN subsample; dataset choice moved MMLU by 1.5–8 points while size moved it by 0–0.5 ([Dettmers et al.](https://arxiv.org/abs/2305.14314)).
- Consistency is king: one convention per field, one style per target. Train on final, signed outputs only — no drafts, no addenda as standalone targets.

## 2. Format and template parity

- Use conversational `messages` in the model's **own chat template**, identical at training and inference. Gemma 3 uses `<start_of_turn>user` / `<start_of_turn>model` with exactly one BOS ([Unsloth Gemma 3](https://unsloth.ai/docs/models/tutorials/gemma-3-how-to-run-and-fine-tune)).
- Recent TRL no longer templates plain "instruction" formats — use conversational data ([TRL SFTTrainer](https://huggingface.co/docs/trl/main/en/sft_trainer)).
- A served model that ignores the trained style usually got a raw prompt, a mismatched template (e.g. an Ollama `TEMPLATE`) or a double BOS.

## 3. Loss masking, EOS and packing

- **Response-only loss**: TRL's `completion_only_loss` (default for prompt-completion data) or `assistant_only_loss` (needs `{% generation %}` tags). It scored slightly better in QLoRA (MMLU 38.6 vs 37.5). Google's MedGemma report fine-tune excluded image and prompt tokens from the loss, but the official SFT notebook masks only padding and image tokens — fix it.
- **Verify the mask** by decoding the tokens where `labels >= 0`: you should see exactly the responses, ending in the end-of-turn token.
- **PAD ≠ EOS**: if the padding token equals the end token, the end token is masked and the model never learns to stop.
- **Packing**: TRL's default best-fit packing truncates overflow; `padding_free` needs FlashAttention 2/3. For VLMs set `max_length=None` so image tokens are never truncated.

## 4. Deduplication, splits and contamination

- Exact and near-duplicate removal cut memorized emissions tenfold, and more than 4% of standard validation sets overlapped their training data ([Lee et al.](https://aclanthology.org/2022.acl-long.577/)). **Deduplicate before splitting.** Templated archives (e.g. normal reports) are full of near-duplicates: dedupe or down-weight them, or the model learns "always normal" and validation inflates through duplicates across splits.
- Split by patient (or document source) **and** time; freeze the test set before the first run.
- Check pretraining contamination: model cards warn that overlap "may overstate" generalization; validate on non-public data where possible.

## 5. Unsupported targets

Targets that mention information the model never receives teach it to invent that information: report generators learn to invent prior-study comparisons, and models trained without priors still mentioned comparisons ~75% of the time ([Ramesh et al.](https://arxiv.org/abs/2210.06340); [Bannur et al.](https://arxiv.org/abs/2406.04449)). Drop or rewrite such targets, or provide the information as input.

## 6. Synthetic data

Recursive training on generated data loses the distribution's tails; accumulate synthetic data beside real data rather than replacing it ([Shumailov et al.](https://arxiv.org/abs/2305.17493); [Gerstgrasser et al.](https://arxiv.org/abs/2404.01413)). Generating it with a hosted model sends the source data to a third party — not an option for patient data without an agreement.

## 7. De-identification and memorization

- De-identify before data leaves the machine. English radiology de-identifiers reach F1 ≈ 0.98–0.996 ([Chambon et al.](https://www.pubmed.gov/36416419/)); Portuguese PII models self-report micro-F1 ≈ 0.885 on synthetic-heavy data ([OpenMed](https://huggingface.co/OpenMed/OpenMed-PII-Portuguese-SuperClinical-Small-44M-v1)) — validate any de-identifier on a local sample before trusting it.
- LoRA reduces memorization relative to full fine-tuning ([Wang & Li](https://arxiv.org/abs/2506.20856)) but doesn't eliminate it: membership-inference AUC reached 0.80–0.83 when value projections were adapted, and memorization grows with rank ([Savine](https://arxiv.org/html/2507.21009v2)).
- Treat every derived artifact as personal data: adapters, checkpoints, `training_args.bin`, dataset caches, logged samples, evaluation dumps.
