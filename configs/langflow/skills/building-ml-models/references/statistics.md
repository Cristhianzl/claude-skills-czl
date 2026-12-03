# Statistics for ML evaluation

Every number needs an interval sized to its sample, and every comparison needs the test that matches its design. Small test sets support estimation and qualitative review — never ranking variants.

## Contents

1. Intervals
2. What small sets can and cannot show
3. Comparing models
4. Run-to-run variance
5. Many variants, one report
6. Sample size for a validation study
7. Readers and non-inferiority

## 1. Intervals

- **Proportions** (sensitivity, specificity, accuracy, exact-match rate): Wilson or Jeffreys; Clopper–Pearson (exact) when you need guaranteed coverage. The Wald interval has erratic coverage even at moderate n ([Brown, Cai & DasGupta](https://doi.org/10.1214/ss/1009213286)) — and statsmodels' `proportion_confint` **defaults to Wald** ([statsmodels](https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.proportion_confint.html)), so naive code reproduces it.
- **AUROC**: DeLong ([DeLong et al.](https://doi.org/10.2307/2531595)), or a bootstrap that resamples patients; clustered ROC when patients repeat ([Obuchowski](https://doi.org/10.2307/2533958)).
- **Anything else** (F1, report scores, whole-read exact match): bootstrap over the unit of independence (patients), 1,000–2,000 resamples.
- Mitchell's chapter 5 used normal approximations restricted to n ≥ 30 or n·p(1−p) ≥ 5 and told readers to use exact binomial values below that ([Mitchell p.153](https://www.cs.cmu.edu/~tom/files/MachineLearningTomMitchell.pdf#page=153)); the rule survives, the Wald formula does not.

## 2. What small sets can and cannot show

| Quantity | Value | Meaning |
|---|---|---|
| Sensitivity, 3 of 3 positives detected | exact 95% CI 0.29–1.00 | Sensitivity can't be estimated |
| Specificity, 10 of 10 negatives correct | exact 95% CI 0.69–1.00 | Neither can specificity |
| 17 of 30 correct | Wilson 95% CI 0.39–0.73 | Compatible with ~40% to ~73% |
| Unopposed wins for exact McNemar p < 0.05 on 30 paired cases | 6 (9 after Bonferroni for 10 comparisons) | Differences of 1–5 cases are noise |
| Expected optimism of the best of 10 equally good variants on 30 cases | +10 to +14 points | Selecting on the 30 inflates the winner by 3–4 cases |
| Positives that must all be detected for an exact lower bound of 0.90 | 36 | A sensitivity claim needs dozens of positives |
| Positives to estimate sensitivity 0.90 ± 0.05 | 139 (6,950 cases at 2% prevalence) | Rare classes need large labeled sets ([Buderer](https://doi.org/10.1111/j.1553-2712.1996.tb03538.x)) |
| AUROC from 3 positives vs 10 negatives | 31 attainable values; SE ≈ 0.13 | Skip AUROC below ~10–20 positives ([Hanley & McNeil](https://doi.org/10.1148/radiology.143.1.7063747)) |
| Mitchell's normal interval at 50% accuracy, ±5 points | ~385 cases | Precision is expensive |

Exact-match on multi-label outputs compounds errors: 14 independent labels at 96% accuracy each give an exact-match rate near 0.57. Keep exact match as a product metric ("reports needing zero edits") beside per-class sensitivity and specificity.

## 3. Comparing models

| Design | Use | Avoid |
|---|---|---|
| Two fixed models, one test set, per-case right/wrong | Exact or mid-p McNemar on discordant pairs ([Fagerland et al.](https://doi.org/10.1186/1471-2288-13-91)); patient-level paired bootstrap for the difference | Two-proportion z-test; judging by overlapping intervals ([Schenker & Gentleman](https://doi.org/10.1198/000313001317097960)) |
| Two models, one test set, AUROC | DeLong; clustered ROC or patient bootstrap when patients repeat | Image-level resampling |
| Any other metric | Paired bootstrap or permutation at the patient level ([Koehn](https://aclanthology.org/W04-3250/)) | Unpaired bootstrap; point estimates |
| Two training recipes, retrainable ~10 times | 5×2cv t-test or F-test ([Dietterich](https://doi.org/10.1162/089976698300017197); [Alpaydin](https://doi.org/10.1162/089976699300016007)) | t-tests over repeated random splits — "should never be used" |
| Repeated k-fold cross-validation | Nadeau–Bengio corrected resampled t-test ([Nadeau & Bengio](https://doi.org/10.1023/A:1024068626366)) | Fold standard error used as an interval |
| Stochastic training or fine-tuning | ~29 runs per arm varying seeds **and** splits; report P(A > B) with an interval ([Bouthillier et al.](https://arxiv.org/abs/2103.03098)) | Best seed against best seed |
| Many variants, one to report | Select on validation; confirm one pre-registered pick; Holm or Benjamini–Hochberg for the rest, or label them exploratory | A best-of-k test score reported as confirmatory |

Correcting for overlapping folds turned p = 0.005 into p = 0.227 in scikit-learn's own worked example ([scikit-learn](https://scikit-learn.org/stable/auto_examples/model_selection/plot_grid_search_stats.html)). Model sentence for a review: "21/30 vs 19/30 with three discordant cases against one (exact McNemar p = 0.625) is no detectable difference on 30 studies."

## 4. Run-to-run variance

Data sampling, not seeds, is the largest source of benchmark variance; seeding only the initialization captures one or two sources of variation; confirmatory comparisons need about 29 runs per arm ([Bouthillier et al.](https://arxiv.org/abs/2103.03098)). Fine-tuning results differ substantially by seed alone ([Dodge et al.](https://arxiv.org/abs/2002.06305)). For exploratory work use at least 5 seeds across patient-level resplits; report the spread, not the best run.

## 5. Many variants, one report

Selection bias from tuning on evaluation data can rival the differences between algorithms ([Cawley & Talbot](https://jmlr.org/papers/v11/cawley10a.html)); undisclosed analytic flexibility pushed simulated false-positive rates above 60% ([Simmons et al.](https://doi.org/10.1177/0956797611417632)). Picking the best of K variants on m cases adds roughly ln K to the error bound: on 30 cases a one-sided deviation of ~±22 points for one pre-specified system widens to ~±32 after a best-of-20 search (Hoeffding; Mitchell ch. 7). Large benchmarks are more forgiving — fresh ImageNet and CIFAR test sets showed drops from distribution shift rather than adaptive overfitting ([Recht et al.](https://arxiv.org/abs/1902.10811)) — which is exactly why a 30-case set needs a pre-registration commit, an append-only test-access ledger and a variant ledger.

## 6. Sample size for a validation study

Size from target precision, not convenience. Riley et al.'s worked binary example required 949 participants, driven by the calibration-slope criterion ([Riley et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC11778934/)); external validation needs at least 100 events, ideally 200 ([Collins et al.](https://doi.org/10.1002/sim.6787)).

## 7. Readers and non-inferiority

- Model vs radiologists: multi-reader multi-case analysis ([iMRMC](https://github.com/DIDSR/iMRMC)). With one reader, report agreement with that reader — never "beats radiologists".
- Non-inferiority or equivalence: a pre-specified margin compared with a one-sided bound ([Piaggio et al.](https://doi.org/10.1001/jama.2012.87802)); p > 0.05 never shows equivalence.

Code for Wilson, exact, McNemar and the paired patient bootstrap: `evaluation-harness.md`.
