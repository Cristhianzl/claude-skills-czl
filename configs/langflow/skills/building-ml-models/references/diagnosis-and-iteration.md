# Diagnosis and iteration

Diagnose before you model more. Each experiment should answer a question the previous one raised, and the evaluation set must not quietly become the thing you optimize.

## Contents

1. The baseline ladder
2. Learning curves and the training-dev split
3. Error analysis
4. Plateaus
5. Budgets and stop rules
6. Rules of ML worth keeping

## 1. The baseline ladder

Report each rung on the same metric and cases, with an interval: dummy prior classifier → heuristic or template → zero-shot model → linear head on frozen features → small MLP → fine-tuning → end-to-end generator. **A rung is climbed only when its measured gain exceeds its uncertainty and its cost.** The four papers in Kapoor and Narayanan's case study that claimed complex models beat logistic regression were exactly the four with leakage ([Kapoor & Narayanan](https://ar5iv.labs.arxiv.org/html/2207.07048)) — a surprising win over the simple baseline is a reason to look for leakage first.

## 2. Learning curves and the training-dev split

- Plot validation performance against training-set size. If training error already exceeds the target, "adding more data will not, by itself, be sufficient" ([Machine Learning Yearning](https://home-wordpress.deeplearning.ai/wp-content/uploads/2022/03/andrew-ng-machine-learning-yearning.pdf)).
- Keep a **training-dev** split drawn from the training distribution. Example: 1% training error, 1.5% training-dev, 10% dev → **data mismatch**, not variance; more of the same training data won't help, data from the target distribution will.
- A curve still rising at your largest size says more data of that kind helps; a flat curve with a large gap to the target says the representation, the labels or the distribution is the limit.

## 3. Error analysis

- Sample ~100 failures from validation (never the test), tag each with its cause, and tally. The share of a cause bounds the gain from fixing it.
- **Error analysis by parts / oracle ceiling**: in a pipeline, substitute a perfect output for one stage at a time; the first stage whose perfection fixes most errors is the bottleneck. Example: if perfect finding decisions would lift exact-match reports from 7 to only 11 of 30 while the rest fail on phrasing that appears nowhere in the catalog, phrase coverage — not perception — limits the drafts.
- Slice errors by site, device, view, sex, age and suspected shortcuts before believing an aggregate.

## 4. Plateaus

When performance plateaus, "look for qualitatively new sources of information" rather than refining existing signals ([Rules of ML](https://developers.google.com/machine-learning/guides/rules-of-ml)): new labels from a better reference standard, a new data source from the target distribution, a new input. Re-tuning hyperparameters on the same evaluation set at a plateau mostly manufactures winner's-curse optimism.

## 5. Budgets and stop rules

- Write the variant budget and the adoption criterion before starting (e.g. "at most 3 variants on the local set; adopt only with ≥ 6 unopposed wins").
- Log every variant in the variant ledger, dead ends included.
- Gate expensive steps: a variant that fails on validation never touches the test or the local benchmark.
- Once a small benchmark has been used to choose among many variants, call it a development set and get fresh, untouched cases for confirmation.

## 6. Rules of ML worth keeping

From Google's [Rules of Machine Learning](https://developers.google.com/machine-learning/guides/rules-of-ml) (last updated 2025):

- Ship a heuristic or simple model first; get the pipeline and metrics right before the model.
- Test the infrastructure separately from the model.
- Reuse training code at serving time and log serving features — the cheapest defence against training/serving skew.
- Learned features from external systems go stale and change meaning; pin foundation-model embeddings by weights hash.
- Watch for silent failures: a model that degrades without errors still serves.

Source quality note: generic "tips" content often contains wrong advice (e.g. "train longer is always better", "the random seed is a hyperparameter to tune", fixed minimum dataset sizes). Prefer primary documentation and peer-reviewed evidence.
