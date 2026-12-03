# Hardware, memory and serving

Size the run before renting or buying anything, and decide where the data may go before choosing hardware.

## Contents

1. Memory math
2. Worked example: a 4B vision-language model
3. Apple Silicon
4. Rented CUDA GPUs
5. Serving
6. Privacy defaults

## 1. Memory math

| Component | Rule of thumb |
|---|---|
| Full fine-tuning, mixed precision + AdamW | ≈ 16–18 bytes per parameter + activations ([HF model memory anatomy](https://huggingface.co/docs/transformers/model_memory_anatomy)) |
| Frozen weights in bf16 (LoRA) | 2 bytes per parameter |
| Frozen weights in NF4 (QLoRA) | ≈ 0.5–0.85 bytes per parameter (embeddings often kept in bf16) |
| LoRA adapter + AdamW state | Small: parameters × ~16 bytes (r = 16 on a 4B model ≈ 30M params ≈ 0.5 GB) |
| Activations | Grow with batch × sequence length (and image tokens); checkpointing cuts them by an order of magnitude; SDPA roughly halves eager attention |
| Logits | Batch × sequence × vocabulary — large for 262k-token vocabularies |
| Trainable embedding copy | Vocabulary × hidden × ~16 bytes — avoid unless you add tokens |

## 2. Worked example: a 4B vision-language model

For Gemma 3 / MedGemma 4B (computed from the config; measure peak memory on real data):

- Weights: ≈ 8.6 GB bf16; ≈ 2.4 GB NF4 (≈ 3.4 GB with a bf16 embedding).
- LoRA r = 16: ≈ 29.8M parameters (0.69%), adapter + AdamW ≈ 0.48 GB.
- Activations at batch 1, 2,048 tokens: ≈ 11.8 GB eager, ≈ 6.1 GB SDPA, ≈ 0.36 GB with full checkpointing.
- Logits: ≈ 1–2 GB per 2,048-token sequence (262,208-token vocabulary).
- Images: 256 tokens each; training vision layers adds ≈ 4.3 GB of activations per image without checkpointing.
- Full fine-tuning: 64–72 GB — out of reach for a 24 GB GPU or a laptop.
- Why the official notebooks ask for 40 GB: batch 4 with images, eager attention and trainable `lm_head`/`embed_tokens` copies — not the 4B weights.

## 3. Apple Silicon

- Strength: data never leaves the laptop. Unified memory lets a 36 GB machine hold bf16 LoRA on a 4B model and QLoRA on ~12B; bandwidth (~150 GB/s on an M3 Pro) makes it slower than a datacenter GPU.
- **MLX-LM**: text LoRA/QLoRA with `--mask-prompt` for completion-only loss. Its Gemma 3 loader **drops the vision tower** — a fused MLX model is text-only and must never replace the multimodal model ([mlx-lm](https://github.com/ml-explore/mlx-lm/blob/main/mlx_lm/models/gemma3/checkpoint.py)). Its LoRA `scale` is not alpha/rank (alpha = scale × r) — keep scale × LR comparable to PEFT settings ([mlx-lm tuner](https://github.com/ml-explore/mlx-lm/blob/main/mlx_lm/tuner/lora.py)).
- **MLX-VLM** adapts language linears by default (`--train-vision` unfreezes the tower); verify support for your model before planning on it.
- **PyTorch MPS**: bf16 + SDPA work; no float64 ([PyTorch MPS](https://docs.pytorch.org/docs/2.15/notes/mps.html)); no FlashAttention; quantization support is limited; use `pad_to_multiple_of=64` (the MPS graph cache grows with every new batch shape) and `PYTORCH_ENABLE_MPS_FALLBACK=1` ([HF Apple silicon](https://huggingface.co/docs/transformers/perf_train_special)). Fine for embeddings and heads; slow for encoder or VLM sweeps.
- Check whether your preferred trainer supports macOS at all before planning (some only target CUDA).

## 4. Rented CUDA GPUs

| GPU | Memory | 4B model | Notes |
|---|---|---|---|
| NVIDIA L4 | 24 GB, ~300 GB/s | bf16 LoRA ✓; 12B QLoRA ✓; 27B QLoRA borderline | TRL + PEFT + bitsandbytes, Unsloth, vLLM; FlashAttention 2 supported |
| A100 40 GB | 40 GB | Official notebook defaults as written | |
| A100 80 GB / H100 | 80 GB | Full fine-tuning of small models | |

Estimate cost as (GPU-hours per run × runs for the seed/resplit plan × hourly price) before starting, and stop instances when done. Data leaving the machine needs de-identification first, a data-processing agreement, ephemeral encrypted volumes and deletion afterwards.

## 5. Serving

- Merge for single-adapter latency (`merge_and_unload()` is not in-place; merging into a quantized base is lossy) or keep adapters separate for multi-adapter batching.
- vLLM serves LoRA on the language backbone of supported VLMs; merged 16-bit weights serve cleanly, merged 4-bit is discouraged.
- GGUF/llama.cpp/Ollama suit local serving; multimodal GGUF needs a separate projector file and a matching template.
- Re-evaluate the exact served artifact.

## 6. Privacy defaults

Turn off before the first run: `push_to_hub`, hosted experiment trackers (`report_to="none"`), cloud drive mounts, hosted model conversion. Adapters, checkpoints, caches and logged samples are personal data when trained on personal data — store them like the source data.
