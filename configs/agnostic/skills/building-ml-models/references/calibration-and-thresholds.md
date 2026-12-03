# Calibration and thresholds

Ranking (AUROC) and deciding (an operating point) are different problems. Operating points fail far more often than rankings when a model moves to a new population.

## Contents

1. Thresholds are hyperparameters
2. Choosing the rule
3. Calibration
4. Prevalence shift
5. Transferring an operating point to a new site
6. Displaying scores
7. Code

## 1. Thresholds are hyperparameters

The default 0.5 is "most certainly not ideal for most use cases", and "you should never use the same data for training the classifier and tuning the decision threshold" ([scikit-learn: tuning the decision threshold](https://scikit-learn.org/stable/modules/classification_threshold.html)). In scikit-learn's cost-sensitive example the tuned threshold was 0.03, and tuning on training data instead produced a plateau "symptomatic of overfitting" ([cost-sensitive example](https://scikit-learn.org/stable/auto_examples/model_selection/plot_cost_sensitive_learning.html)). The rule that produces a threshold is a hyperparameter too: declare it per class before testing and record the validation prevalence beside it.

## 2. Choosing the rule

| Threshold rule | Encodes the tuning set's prevalence? | Behavior at a new site | Use it for |
|---|---|---|---|
| Fixed 0.5 / argmax | Yes, as an equal-cost rule at that prevalence | Sensitivity collapses for rare classes while AUROC stays high | Nothing imbalanced |
| Accuracy-optimal | Yes | Predicts nearly everything negative at low prevalence | Never for critical classes |
| F1- or PPV-optimal | Yes (precision scales with prevalence) | Moves whenever prevalence moves | Only with local re-tuning |
| Sensitivity floor (e.g. 0.90) | No — depends on the positives' score distribution | Survives pure label shift; specificity and PPV change | Critical, time-sensitive classes |
| Cost ratio on calibrated probability | Only through calibration | Valid after recalibration or prior correction | Classes with explicit error costs |
| Population z-score | Fixes the **flag rate** instead (z > 1.645 flags ~5% at any prevalence) | Over-calls rare and under-calls common classes | Only as a monitored flag-rate rule, validated like any threshold |

Decision theory (Mitchell ch. 6): with calibrated probabilities, call positive when `p > C_FP / (C_FP + C_FN)`. Priors dominate: at 98% sensitivity, 97% specificity and 0.8% prevalence, the posterior after a positive is only 0.21 ([Mitchell p.169](https://www.cs.cmu.edu/~tom/files/MachineLearningTomMitchell.pdf#page=169)). At sensitivity = specificity = 0.90, **PPV is 0.08 at 1% prevalence, 0.32 at 5% and 0.69 at 20%** — a cutoff that looks excellent on a balanced validation set floods a low-prevalence clinic with false positives.

## 3. Calibration

- Fit the calibrator on data disjoint from the model's training data.
- Platt scaling is "most effective for small sample sizes"; isotonic regression "is more prone to overfitting" and competes only above roughly 1,000 samples; temperature scaling fits one parameter without changing accuracy; a lower Brier score "does not necessarily mean a better calibrated model" ([scikit-learn calibration](https://scikit-learn.org/stable/modules/calibration.html)).
- Assess with the calibration intercept, slope and a flexible calibration curve — not the Hosmer–Lemeshow test. A precise curve needs ~200 events and ~200 non-events; "in small datasets, it is defendable to evaluate only weak calibration" ([Van Calster et al.](https://bmcmedicine.biomedcentral.com/articles/10.1186/s12916-019-1466-7)). Expected calibration error "has numerous flaws" ([Nixon et al.](https://arxiv.org/abs/1904.01685)).
- Zero-shot log-odds (e.g. a VLM's yes/no log-odds) are an uncalibrated prior. With a handful of local cases, only a one- or two-parameter fit is defensible.
- Naive-Bayes-style products of per-class probabilities give wrong joint probabilities even when decisions are right — don't multiply per-finding probabilities into a "probability the study is normal".

## 4. Prevalence shift

If the class-conditional input distribution is stable and only prevalence changes (label shift), the correct posterior differs from the old one by an intercept shift:

```text
logit_new = logit_old + ln(π_new / (1 − π_new)) − ln(π_train / (1 − π_train))
```

When the new prevalence is unknown, estimate it by EM on calibrated outputs ([Saerens et al.](https://dipot.ulb.ac.be/dspace/bitstream/2013/68391/1/Decaestecker_NeuralComp02.pdf)); with bias-corrected calibration this is "a formidable and efficient baseline" for label shift ([Alexandari et al.](https://arxiv.org/abs/1901.06852)).

## 5. Transferring an operating point to a new site

| Local data available | What to refit |
|---|---|
| Unlabeled images only | Monitor score distributions and flag rates; estimate priors by EM after calibration |
| Tens of labeled cases | Intercept or temperature only |
| 100–200 events | Intercept and slope; re-derive the threshold |
| Hundreds of events | The head |

Simple recalibration improved calibration as much as extensive revision in a classic updating study ([Janssen et al.](https://doi.org/10.1016/j.jclinepi.2007.04.018)). Evidence that preset operating points don't travel: a commercial mammography AI's preset threshold produced a 48.3% recall rate at a new site against a 5.0% service level; a site-calibrated threshold brought it to 13.0%, and an equipment software upgrade tripled recall again ([de Vries et al.](https://pubs.rsna.org/doi/10.1148/ryai.220146)). Scanner changes can break operating points "even for models that generalise in terms of" AUROC ([Roschewitz et al.](https://www.nature.com/articles/s41467-023-42396-y)).

## 6. Displaying scores

A transformed score (e.g. `sigmoid(logit − cutoff)`, so 50% sits on the cutoff) is a convenient display but **not a probability**. Label it as a score, show bands or ranks, or calibrate before showing a percentage. Users read percentages as probabilities, and automation bias makes wrong suggestions costly: readers' accuracy fell when an AI suggestion was wrong ([Dratsch et al.](https://doi.org/10.1148/radiol.222176)).

## 7. Code

```python
import numpy as np

def threshold_for_sensitivity(y_val: np.ndarray, s_val: np.ndarray, floor: float = 0.90) -> float:
    """Highest cutoff whose validation sensitivity is at least `floor`."""
    positives = np.sort(s_val[y_val == 1])
    allowed_misses = int(np.floor((1 - floor) * positives.size))
    return float(positives[allowed_misses])

def em_prior(p_calibrated: np.ndarray, prior_train: float, iterations: int = 200) -> float:
    """Saerens et al. EM estimate of the new positive prevalence from calibrated probabilities."""
    prior = prior_train
    for _ in range(iterations):
        positive = p_calibrated * prior / prior_train
        negative = (1 - p_calibrated) * (1 - prior) / (1 - prior_train)
        prior = float(np.mean(positive / (positive + negative)))
    return prior
```

scikit-learn ships `TunedThresholdClassifierCV` (cross-validated threshold tuning for a scoring metric) and `FixedThresholdClassifier` (freeze a chosen cutoff inside the estimator) — pass a grouped CV splitter when samples are grouped.
