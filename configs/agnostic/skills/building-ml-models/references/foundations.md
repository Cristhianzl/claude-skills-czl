# Foundations — what Mitchell's *Machine Learning* still teaches

Tom Mitchell's *Machine Learning* (1997; author-hosted PDF at [cs.cmu.edu](https://www.cs.cmu.edu/~tom/files/MachineLearningTomMitchell.pdf), page numbers below are PDF pages) remains the cleanest statement of why the rules in this skill exist. Its prescriptions survive; its statistics and bounds have been replaced.

## Contents

1. Framing and representation
2. Overfitting and the hold-out discipline
3. Evaluating hypotheses (what changed)
4. Bayesian decisions
5. Sample complexity — shapes, not numbers
6. Instance-based learning and embedding retrieval
7. Prior knowledge and transfer
8. Reinforcement learning and post-training
9. Summary table

## 1. Framing and representation

- Every project is a task T, a performance measure P and experience E (p.14).
- Learning theory "rests on the crucial assumption that the distribution of training examples is identical to the distribution of test examples", which "must often be violated in practice" (p.18) — the root of every external-validation rule.
- The chapter-1 checkers learner — fixed features feeding a linear function trained by least mean squares — is structurally a frozen embedding feeding a logistic head, and the limit applies verbatim: "a program can certainly never learn anything that it cannot at least represent" (p.25). The encoder sets the ceiling; the head chooses within it.
- Inductive bias is unavoidable: a learner with no prior assumptions "has no rational basis for classifying any unseen instances" (p.54). A zero-shot model is pure prior with no task experience.

## 2. Overfitting and the hold-out discipline

- Overfitting is defined against the whole distribution, not the training set (p.79).
- Capacity is chosen on a validation set; the reported number comes from "a third set of test examples that were not used in any way to influence training" (p.128). In modern pipelines "training" includes thresholds, calibrators, prompts, catalogs and the choice among variants.
- Early stopping keeps the best-on-validation weights and must not stop at the first rise of the validation curve (p.123); epoch-wise double descent has strengthened that caution ([Nakkiran et al.](https://arxiv.org/abs/1912.02292)).
- Information gain prefers a Date attribute that separates the training set perfectly and predicts nothing (p.85). Its modern descendants are patient, site, scanner and source-dataset signals.
- What didn't survive: parameter count as complexity. Standard networks fit random labels perfectly ([Zhang et al.](https://arxiv.org/abs/1611.03530)).

## 3. Evaluating hypotheses (what changed)

- Mitchell's intervals are Wald approximations restricted to n ≥ 30 or n·p(1−p) ≥ 5, with exact binomial values below (p.153). Use Wilson, Jeffreys or Clopper–Pearson today ([Brown et al.](https://doi.org/10.1214/ss/1009213286)).
- His paired t-test over repeated random splits is on Dietterich's list of tests that "should never be used"; use McNemar for a single trained model and 5×2cv for retrainable recipes ([Dietterich](https://doi.org/10.1162/089976698300017197)).
- His formula needs ~385 cases for ±5 points at 50% accuracy — precision is expensive.

## 4. Bayesian decisions

- Priors dominate: 98% sensitivity, 97% specificity, 0.8% prevalence → posterior 0.21 after a positive (p.169).
- With calibrated probabilities, call positive when `p > C_FP / (C_FP + C_FN)`; under label shift a new prevalence moves only the logit intercept ([Saerens et al.](https://dipot.ulb.ac.be/dspace/bitstream/2013/68391/1/Decaestecker_NeuralComp02.pdf)).
- Cross-entropy is the maximum-likelihood loss for probability outputs (p.182); the m-estimate stops a zero count from becoming a zero probability (p.191).
- Naive Bayes reaches correct decisions with wrong probabilities (p.210) — don't multiply per-class probabilities into a joint probability.
- A zero-shot reader is a prior and local labels are its update; an update estimated from a dozen local cases must stay small (one or two calibration parameters).

## 5. Sample complexity — shapes, not numbers

- Sample complexity grows with ln|H| or the VC dimension, with 1/ε for clean labels but **1/ε² for noisy labels**, and only with ln(1/δ) for confidence (pp.221–229).
- The VC bound asks ~1.48 million examples for a 1,152-d linear probe against a worst-case lower bound of ~720, while in-domain chest X-ray embeddings reached AUC 0.95 from 45 images ([Sellergren et al. 2022](https://research.google/pubs/simplified-transfer-learning-for-chest-x-ray-models-using-less-data/)) — use the capacity ordering (linear < MLP < LoRA < full fine-tuning) and learning curves, never bound arithmetic.
- Two lessons transfer quantitatively: text-mined (noisy) labels cost data quadratically, and picking the best of K variants on m cases adds ln K to the bound (~±22 → ~±32 points on 30 cases for a best-of-20 search).

## 6. Instance-based learning and embedding retrieval

k-NN (ch. 8) is today's embedding retrieval, with the same failure: distances are dominated by irrelevant attributes (p.246) — now site, view, devices and burned-in text — plus hubness in high dimensions ([Radovanović et al.](https://jmlr.org/papers/v11/radovanovic10a.html)). Deduplicate at the patient level or one-nearest-neighbour looks perfect; measure neighbour purity by site and view. Retrieving similar past cases into a prompt is the "lazy learning" route.

## 7. Prior knowledge and transfer

Prior knowledge cuts data needs only when it is correct; TangentProp "is not robust to wrong prior knowledge" (p.362). Pretraining, LoRA and augmentation are today's priors: validate every invariance (no horizontal flips for laterality-dependent labels). Chapter 12's desired properties for hybrid learners (p.349) are a ready acceptance test: a combined system must beat both the prior-only (zero-shot) model and the data-only heads on the same locked test.

## 8. Reinforcement learning and post-training

Chapter 13 survives as reward specification and credit assignment. Modern post-training tethers the policy to a reference model with a KL penalty ([Ouyang et al.](https://arxiv.org/abs/2203.02155)) and over-optimizes proxy rewards predictably ([Gao et al.](https://arxiv.org/abs/2210.10760)); RL mostly sharpens what the base model can already do. Tabular Q-learning convergence guarantees are of historical interest only.

## 9. Summary table

| Mitchell's principle | Status today | Rule to encode |
|---|---|---|
| Test data "not used in any way to influence training" | Holds; now covers thresholds, calibrators, prompts, catalogs, variant choice | Three tiers; test touched once and logged |
| Wald interval at n ≥ 30, exact below | Wald coverage erratic; libraries still default to it | Wilson / Jeffreys / Clopper–Pearson |
| Paired t-test over repeated splits | "Should never be used" | Exact McNemar, 5×2cv, corrected resampled t-test |
| Complexity tracks hypothesis-space size | Random-label fitting, double descent | Capacity ordering + learning curves |
| Early stopping with stored best weights | Double descent | Patience window, best checkpoint, report the whole curve |
| MAP decisions depend on priors | Calibration methods, EM prior correction | Thresholds from costs on calibrated probabilities |
| k-NN dominated by irrelevant attributes | Embedding shortcuts, hubness | Patient dedup; neighbour purity by site and view |
| Prior knowledge helps only if correct | Pretraining, LoRA, augmentation | Validate every invariance |
| Reward defines the task | KL-tethered PPO, GRPO, DPO | Verifiable rewards, KL budget, human audit |
