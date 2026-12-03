# Writing review findings

A finding is useful when the author can act on it without asking a follow-up question: it shows the evidence, names the mechanism, sizes the impact, proposes a fix with a way to verify it, and says how much it matters.

## Contents

1. Template
2. Severity labels
3. Examples by tier
4. A worked case: provenance of an "external" test
5. The summary
6. Anti-patterns

## 1. Template

```text
**<Severity>:** <evidence: file:line, run id, numbers>. <problem in one sentence, named by mechanism>.
<impact: direction and rough size of the bias; the claim it affects; measured if possible>.
<fix> — <how to verify the fix>. <disposition>.
```

Write in the first person, in complete sentences, in the language of the request.

## 2. Severity labels

| Label | Meaning | Disposition |
|---|---|---|
| **Blocker:** | The number is wrong or untrustworthy (computation error, test leakage, threshold tuned on the scored cases) | Blocks the claim until fixed |
| **Important:** | The claim is overstated or biased (CI-blind wording, unplanned variant presented as confirmatory, "external" overlap with small measured effect) | Fix before publishing or acting on it |
| **Recommended:** | Reproducibility or robustness gap (no registry, single seed, missing slices) | Fix soon |
| **Nit:** | Style | Optional |

An optimistic bias ranks above a conservative one of the same size.

## 3. Examples by tier

Illustrative, with hypothetical paths:

1. **Blocker:** In `eval_reference.py:142` the decision threshold maximizes agreement on all 30 reference studies, and the same 30 are then scored with it, so the reported 19/30 includes in-sample threshold optimism. Choose the threshold leave-one-out (fit on 29, score the held-out study) and report both numbers with Wilson intervals. I'd hold the headline number until this is fixed.
2. **Blocker:** The bootstrap in `compare_models.py:60` resamples images, but many patients contribute more than one image, so the interval treats correlated images as independent and is too narrow. Resample patient ids and keep each patient's images together; expect the 95% CI of the AUC gap to widen. This blocks the comparison claim.
3. **Blocker:** `metrics.py:33` computes AUROC from argmax labels instead of probabilities, so the value is a single-threshold balanced-accuracy-like number, not the area under the curve. Pass the probabilities and add a unit test against a hand-computed toy example.
4. **Important:** `prepare_embeddings.py:51` fits the scaler and PCA on the concatenated train+test matrix (leakage type L1.2). For a linear head the effect is usually small, but the held-out number is not held out. Move both steps into a `Pipeline` fit on the training fold and report the old and new numbers side by side.
5. **Important:** The summary says the new head "beats the radiologist" at 21/30 vs 19/30, but the paired data have three discordant studies against one (exact McNemar p = 0.625) and the Wilson intervals overlap almost entirely. Rewrite it as "no detectable difference on 30 studies", give the interval of the paired difference, and move the comparison to limitations.
6. **Important:** Variant H7 was chosen after seeing test results but is reported next to the pre-registered pick without an exploratory label. Keep it, label it exploratory, state how many variants were tried, and keep its number out of the summary.
7. **Recommended:** Table 2's numbers come from JSON files in a temporary folder with no commit, config or data hash, and two referenced files no longer exist, so I can't re-derive the table. Move results to a durable, append-only registry with provenance fields and add a script that regenerates the table.
8. **Nit:** Run names like `v3b_final2` don't map to configs; naming runs by config hash plus a short description would make the ledger searchable.

## 4. A worked case: provenance of an "external" test

> **Important:** The third-site check reports ChestX-Det as external for every head, but its README says it "consists of 3578 images from NIH ChestX-14", and the pooled head trained on NIH images. I scanned the embeddings: the nearest different-patient pair inside NIH never exceeds cosine 0.937, while 518 ChestX-Det images have a training neighbour above 0.95 (285 above 0.999) — the same radiographs. Re-scoring without them moves the pooled head's macro AUROC from 0.838 to 0.837 and its local-cutoff whole read from 0.277 to 0.280, so the numbers stand, but for NIH-trained heads this is a same-source test with better labels, not a third hospital. Relabel it in the write-up, keep the NIH-free heads' comparison as the external result, and add the overlap scan to the evaluation script.

Why it is a good finding: it verifies the suspicion (scan), calibrates the cutoff (different-patient maximum), measures the effect (with and without), separates what stands from what changes, and ends with a concrete fix.

## 5. The summary

After the findings, close with four short parts:

- **What holds up** — credit what is done right (pre-registration, grouped splits, paired bootstraps). Reviews that only list problems get ignored.
- **What is overstated** — each claim with corrected wording.
- **What is unverified** — and the check that would settle it.
- **Re-run plan** — ordered by information value: what to run first, on which data, and what result would change the conclusion.

## 6. Anti-patterns

- "The evaluation seems off; consider better statistics." (no evidence, mechanism, impact, fix or disposition)
- A suspected leak reported without being checked, or checked without its effect measured.
- Every deviation labeled Blocker.
- Style comments while the headline number is untraceable.
- Changing the model or its thresholds during the review on the data under review.
