# Generalization, external validation and shift

Learning theory assumes the training distribution equals the test distribution, an assumption that "must often be violated in practice" ([Mitchell p.18](https://www.cs.cmu.edu/~tom/files/MachineLearningTomMitchell.pdf#page=18)). Medical imaging has the best-documented record of what happens next.

## Contents

1. Expect degradation
2. Types of shift
3. Designing an external validation
4. Site adaptation, cheapest first
5. Monitoring after deployment

## 1. Expect degradation

- Of 86 externally validated radiology algorithms, **81% lost performance at external sites** and 24% lost at least 0.10, with no study characteristic predicting the drop ([Yu, Mohajer & Eng](https://pubs.rsna.org/doi/10.1148/ryai.210064)).
- Passing an external test does not prove a model uses pathology: shortcuts "may not impair performance in new hospitals" ([DeGrave et al.](https://www.nature.com/articles/s42256-021-00338-7)).
- In five of eight Kaggle medical-imaging challenges, evaluation noise exceeded the gap between the winner and the top 10% ([Varoquaux & Cheplygina](https://pmc.ncbi.nlm.nih.gov/articles/PMC9005663/)).

## 2. Types of shift

| Shift | What changes | Diagnostic | First fix |
|---|---|---|---|
| Acquisition / covariate | Scanner, protocol, processing, population demographics | Site or device probe on the embeddings; score-distribution drift | Early-layer tuning, LoRA, acquisition-matched data |
| Label / prevalence | How often each class occurs | Flag-rate change with stable class-conditional scores | Prior correction (intercept), EM prevalence estimate, threshold re-derivation |
| Label definition | What the label means at each source (report language, criteria) | Disagreement on matched cases; per-source label audit | Harmonize definitions; relabel a sample with one reference standard |

Cross-hospital degradation in chest X-ray is mostly the last two: generalization failures are "not due to a shift in the images but instead a shift in the labels" ([Cohen et al.](https://arxiv.org/abs/2002.02497)). Six foundation models each lost more than 10 points of macro-AUROC moving from adults to children, with deeper adaptation helping only on average ([Inácio et al.](https://arxiv.org/abs/2610.21809)).

## 3. Designing an external validation

- **Independent:** a different site, a different time, and no overlap with any training or pretraining source (provenance + duplicate scan — `data-and-leakage.md`).
- **Pre-registered:** the variant, threshold rule and primary metric are committed before the first look; everything else is exploratory.
- **Sized:** at least 100 events, ideally 200, for external validation ([Collins et al.](https://doi.org/10.1002/sim.6787)).
- **Reported fully:** discrimination with intervals, calibration (intercept, slope, curve), the operating point's sensitivity/specificity/PPV at the site's prevalence, slices by site, device, sex, age and hidden strata, and a case-mix table against the target population.
- **Labeled with a real reference:** image-level, multi-reader, with agreement reported.

## 4. Site adaptation, cheapest first

1. Re-derive per-class thresholds on a few hundred labeled local cases under the sensitivity floor.
2. Recalibrate per site — Platt or temperature; intercept first, intercept and slope with 100–200 events.
3. Estimate the local prevalence by EM on calibrated outputs and correct the intercept ([Saerens et al.](https://dipot.ulb.ac.be/dspace/bitstream/2013/68391/1/Decaestecker_NeuralComp02.pdf); [Alexandari et al.](https://arxiv.org/abs/1901.06852)).
4. Move to LP-FT, LoRA or early-layer tuning only when a site or scanner probe shows a strong acquisition signal.

Per-source embedding centering belongs to the AdaBN/CORAL family of unsupervised feature alignment ([Li et al.](https://arxiv.org/abs/1603.04779); [Sun et al.](https://arxiv.org/abs/1511.05547)). When sources differ in prevalence, the source mean partly encodes disease, so centering can **delete** signal — test it, don't assume it.

## 5. Monitoring after deployment

- Monitor input statistics, score distributions and per-class flag rates per site and device; alert on change.
- Performance monitoring alone is a poor proxy for drift ([Kore et al.](https://www.nature.com/articles/s41467-024-46142-w)); classifier-based two-sample tests detected simulated shifts best ([Koch et al.](https://www.nature.com/articles/s41746-024-01085-w)).
- Re-validate after any equipment or software upgrade — operating points can break while AUROC looks fine ([Roschewitz et al.](https://www.nature.com/articles/s41467-023-42396-y)).
- Fixed thresholds in a changing world are one of the technical-debt patterns of ML systems ([Sculley et al.](https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html)).
