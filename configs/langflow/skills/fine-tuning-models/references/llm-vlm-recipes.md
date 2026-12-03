# LLM and VLM fine-tuning recipes

The LoRA defaults have moved since the 2021 paper's attention-only, tiny-rank recipe. Start from the defaults below, sweep the learning rate, and verify the plumbing by decoding.

## Contents

1. What changed in LoRA practice
2. Default recipe
3. Vision-language models: which towers
4. Failure signs and fixes
5. The official MedGemma notebooks, audited
6. Preference and RL stages
7. Minimal TRL skeleton

## 1. What changed in LoRA practice

- Adapters on attention projections alone did not match 16-bit fine-tuning in QLoRA; adapters on **all linear layers** did ([Dettmers et al.](https://arxiv.org/abs/2305.14314)).
- LoRA matches full fine-tuning on small and medium supervised datasets when applied to all layers; attention-only "significantly underperforms" MLP-only; **the optimal LoRA learning rate is consistently ~10× the full-fine-tuning rate**; LoRA is "less tolerant of large batch sizes" ([Schulman et al., "LoRA Without Regret"](https://thinkingmachines.ai/blog/lora/)).
- LoRA "learns less and forgets less" — it kept held-out general ability at 0.617 against 0.545 for full fine-tuning after code continued pre-training — yet "is very sensitive to hyperparameters" ([Biderman et al.](https://arxiv.org/abs/2405.09673)). High learning rates create "intruder dimensions" that track forgetting, so forgetting less is "not a guarantee" ([Shuttleworth et al.](https://arxiv.org/abs/2410.21228)).

## 2. Default recipe

| Setting | Default | Why / range |
|---|---|---|
| Target modules | All linear layers of the **language model** | Attention-only underperforms; on Gemma 3 `"all-linear"` also wraps the vision tower — check `targeted_module_names` |
| Rank / alpha / dropout | r = 16 (8–64; 128–256 if underfitting large data), α = r–2r, dropout 0–0.05 | α = 2r gave fewer intruder dimensions; re-sweep the LR when the rank changes |
| Learning rate | Sweep 2e-5 → 2e-4 (QLoRA/notebook default 2e-4) | ~10× a full-FT rate; MedGemma's own full fine-tune used 1e-7–1e-6, so include low values |
| Schedule | Linear or cosine, warmup 3–10% | |
| Epochs / batch | 1–3 epochs, effective batch ~16 (e.g. 2 × 8 accumulation) | LoRA tolerates large batches poorly |
| Gradient clipping | 0.3 (QLoRA) to 1.0 (TRL default) | |
| Loss | Response tokens only, verified by decoding the labels | |
| Special tokens | PAD ≠ EOS, one BOS, identical template at serving | |
| Precision / memory | bf16; gradient checkpointing (`use_reentrant=False`); SDPA (FlashAttention 2 on Ampere+ CUDA only); QLoRA = NF4 + double quantization with bf16 compute | FP16 overflows; Gemma 3 on fp16-only GPUs produces infinities |
| Trainable embeddings | None (`modules_to_save=None`) unless you add tokens | A trainable Gemma embedding copy costs ~10.7 GB of optimizer state |
| Checkpoint choice | Held-out generation quality | Perplexity didn't track generation quality in LIMA |
| Overfitting signal | Training loss < ~0.2 with flat held-out quality | Unsloth's documented warning sign ([Unsloth](https://unsloth.ai/docs/get-started/fine-tuning-llms-guide/lora-hyperparameters-guide)) |
| DoRA | `use_dora=True` as an A/B test | +1.0 to +4.4 over LoRA on commonsense tasks ([Liu et al.](https://arxiv.org/abs/2402.09353)) |

## 3. Vision-language models: which towers

- Adapt the language model first; keep the vision tower and projector frozen unless perception is the target. Unsloth turns vision layers off for text tasks and on for vision tasks; LLaMA-Factory freezes the vision tower by default; vLLM serves LoRA on the language backbone, with tower/connector LoRA experimental.
- Google's MedGemma report fine-tune updated all parameters ([MedGemma report](https://arxiv.org/html/2507.05201v4)) — and still gained under one RadGraph point.
- SFT can degrade out-of-distribution visual recognition while RL improves it ([Chu et al.](https://arxiv.org/abs/2501.17161)) — test perception after any VLM SFT.
- MedGemma normalizes images to 896×896 at 256 tokens each and "has not been evaluated in use cases that involve comprehension of multiple images" ([model card](https://developers.google.com/health-ai-developer-foundations/medgemma/model-card)).

## 4. Failure signs and fixes

| Symptom | Likely cause | Fix |
|---|---|---|
| Generation never stops | PAD = EOS masked the end token; end-of-turn missing from labels or stop tokens | Separate PAD; verify end-of-turn in labels; add it to stop tokens |
| Served model ignores the style or rambles | No chat template, template mismatch, double BOS | Identical template; one BOS; declared stop tokens |
| Out of memory | Long sequences, eager attention, big-vocabulary logits, trainable embeddings | Shorter `max_length`, checkpointing, SDPA, batch 1 + accumulation, drop `modules_to_save`, QLoRA |
| NaN / inf loss | FP16 overflow | bf16 / fp32 compute; set the load dtype explicitly |
| Memory twice what you expect | TRL loads a model given by name in float32 | `model_init_kwargs={"dtype": torch.bfloat16}` |
| Training loss collapses, held-out flat | Memorizing templated or duplicated data | Dedupe; fewer epochs; lower LR; early stopping |
| Good loss, bad outputs | Loss doesn't track generation quality | Select checkpoints by held-out generation review |
| Response mask misses tokens | Context-dependent tokenization of the response marker | Use special-token ids; decode the labels |
| Other tasks degrade | Adapter applied globally; high LR | Keep the base model for other tasks; forgetting suite; lower LR |
| Invented comparisons with prior studies | Targets mention priors the model never saw | Rewrite targets or provide priors as input |
| VLM garbage after truncation | Image tokens cut by `max_length` | `max_length=None` |
| Batched generation corrupted | Right padding during generation | Left padding for generation, right for training |

## 5. The official MedGemma notebooks, audited

From [Google-Health/medgemma](https://github.com/Google-Health/medgemma):

- **SFT notebook**: 4-bit NF4 loading, eager attention, LoRA r = 16, α = 16, `"all-linear"`, `modules_to_save=["lm_head", "embed_tokens"]`, 1 epoch, LR 2e-4, effective batch 16, clipping 0.3, bf16, checkpointing, about 3 h on an A100 40 GB. Fix before use: mask the **prompt** (it masks only padding and image tokens), drop the trainable embedding copies, set `push_to_hub=False` (it defaults to pushing with a write token), check the warmup setting, and evaluate on a split grouped by patient.
- **RL notebook**: MedQA prompts, regex correctness reward, GRPO with LR 5e-6, 4 generations, 1,024-token cap, LoRA r = 64. Its jump from **0.141 to 0.705** is a lesson in behavior: the base model's long reasoning was being truncated before the answer. A decoding budget alone can move a headline metric by tens of points — freeze decoding settings in every comparison. It also mounts Google Drive by default.

## 6. Preference and RL stages

- Second stage after SFT, only as good as the signal. TRL's GRPO now defaults to the 2025 corrections, `loss_type="dapo"` with β = 0 ([TRL GRPO](https://huggingface.co/docs/trl/grpo_trainer)); LR ≈ 5e-6 with LoRA; low rank suffices (rank 1 matched full fine-tuning for policy-gradient RL in "LoRA Without Regret").
- DPO on near-identical pairs (e.g. a draft vs its lightly edited final version) is exactly what drives **likelihood displacement**: the chosen response's probability falls and mass moves toward opposite-meaning outputs ([Razin et al.](https://arxiv.org/abs/2410.08847)); direct-alignment methods over-optimize within one epoch ([Rafailov et al. 2024](https://arxiv.org/abs/2406.02900)).
- Proxy rewards get over-optimized predictably ([Gao et al.](https://arxiv.org/abs/2210.10760)); keep a KL budget and a human audit.

## 7. Minimal TRL skeleton

```python
import torch
from peft import LoraConfig
from trl import SFTConfig, SFTTrainer

peft_config = LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05, target_modules="all-linear", task_type="CAUSAL_LM")
args = SFTConfig(
    output_dir="runs/style-adapter-r16",
    num_train_epochs=2,
    per_device_train_batch_size=2,
    gradient_accumulation_steps=8,
    learning_rate=1e-4,
    lr_scheduler_type="cosine",
    warmup_ratio=0.05,
    max_grad_norm=0.3,
    bf16=True,
    gradient_checkpointing=True,
    completion_only_loss=True,
    eval_strategy="steps",
    save_strategy="steps",
    push_to_hub=False,
    report_to="none",
    model_init_kwargs={"dtype": torch.bfloat16},
)
trainer = SFTTrainer(model="<base-model-id>", args=args, train_dataset=train, eval_dataset=val, peft_config=peft_config)
```

Before `trainer.train()`: decode one batch's labels, check `peft_model.targeted_module_names`, and confirm PAD ≠ EOS. Argument names drift between TRL releases — check them against the installed version.
