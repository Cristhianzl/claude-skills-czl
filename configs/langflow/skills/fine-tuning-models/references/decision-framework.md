# Deciding whether to fine-tune

The first question is what is actually wrong. Fine-tuning changes behavior; it is a weak way to add facts and no way to add perception the inputs don't carry.

## Contents

1. Evidence
2. What each lever changes
3. Diagnosis before the decision
4. Pre-flight checklist

## 1. Evidence

- On current-events questions, retrieval lifted Mistral-7B from 0.481 to **0.875 while fine-tuning reached 0.504**, and a fine-tuned Llama-2-7B fell below its base model ([Ovadia et al.](https://aclanthology.org/2024.emnlp-main.15/)).
- Examples a model doesn't already know are fitted slowly and, once fitted, raise hallucination roughly linearly — models "mostly learn to expose" what they already know ([Gekhman et al.](https://aclanthology.org/2024.emnlp-main.444/)).
- LIMA's 1,000 curated examples produced a competitive assistant; a 16-fold larger set plateaued ([Zhou et al.](https://arxiv.org/abs/2305.11206)).
- With enough in-context examples, most models beat the best QLoRA model on clinical summarization ([Van Veen et al.](https://arxiv.org/abs/2309.07430)).
- In radiology, given the true findings, a few-shot verbalizer reached RadGraph F1 0.72–0.73 against 0.22 when generating from images — **perception, not style, is the bottleneck** ([Yan et al.](https://arxiv.org/abs/2310.17811)). Google's own MedGemma report fine-tune moved RadGraph F1 only from 29.5 to 30.3 ([MedGemma report](https://arxiv.org/html/2507.05201v4)).
- Reflective prompt evolution beat GRPO with up to 35× fewer rollouts ([Agrawal et al.](https://arxiv.org/abs/2507.19457)) — but on 30–50 cases any prompt search overfits unless selection and testing use different cases.
- GRPO raised majority-vote accuracy but not pass@k: RL sharpens what the model can already produce ([Shao et al.](https://arxiv.org/abs/2402.03300)).

## 2. What each lever changes

| Lever | What it changes | Data it needs | Typical failures |
|---|---|---|---|
| Prompting | Activates existing capability; format by instruction | None to a few examples | Trial and error; prompt sensitivity (MedGemma's card warns it "may make it more sensitive to the specific prompt used than Gemma 3") |
| Retrieval / few-shot from your own archive | Adds facts or exemplars to the context | An indexed corpus — a new store of personal data | Irrelevant retrievals; latency |
| SFT with LoRA / QLoRA | Behavior, format, style, length | A few hundred to a few thousand clean examples | Memorization, forgetting, hallucination from unsupported targets, template mismatch |
| Continued pre-training | Vocabulary and token distribution | Billions of tokens | LoRA lags full fine-tuning even at rank 256 ([Biderman et al.](https://arxiv.org/abs/2405.09673)); forgetting |
| DPO / GRPO | Sharpens behaviors the model already has | Clean preference pairs or verifiable rewards, after SFT | Reward hacking, length exploitation, likelihood displacement |
| Encoder LP-FT / LoRA | Perception under acquisition shift | Hundreds of labeled positives | Out-of-distribution loss if the head starts random ([Kumar et al.](https://arxiv.org/abs/2202.10054)) |

## 3. Diagnosis before the decision

Answer with data, not intuition:

1. **Is it knowledge, behavior or perception?** Feed the model the correct intermediate facts (oracle findings, retrieved documents). If quality jumps, the gap is upstream (perception or knowledge), and style tuning won't close it.
2. **Error analysis by parts.** Substitute a perfect output per pipeline stage; fix the first stage whose perfection fixes most errors.
3. **Learning curves and training-dev split.** Flat curve + large gap to target → representation or labels; training-dev ≈ training but dev much worse → data mismatch.
4. **Coverage.** In template-filling systems, measure how often the needed phrasing exists anywhere in the catalog; if most misses are uncovered phrasing, retrieval of the author's own past text or a text-only verbalizer trained on de-identified reports matches the bottleneck better than image fine-tuning.

## 4. Pre-flight checklist

- [ ] The problem is named (behavior / knowledge / perception / shift) with evidence.
- [ ] Best prompt-only and retrieval baselines measured on the locked test.
- [ ] Locked test frozen, split by patient and time, never seen in training or selection.
- [ ] Success bar and stop rule written (e.g. ≥ 6 unopposed paired wins on 30 cases; no class worse).
- [ ] Data-handling plan: de-identification validated, storage local or under agreement, sharing defaults off.
- [ ] Compute plan sized with the memory math, with a cost estimate.
- [ ] Evaluation plan: content and style metrics, forgetting suite, served-artifact test.
