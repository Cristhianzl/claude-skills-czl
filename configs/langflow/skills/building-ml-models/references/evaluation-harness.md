# The evaluation harness

One small harness serves building, fine-tuning and reviewing. It makes the master question — *which data chose this?* — answerable from files instead of memory. A small team needs no platform: a few versioned files and a library of intervals are enough.

## Contents

1. Split manifest
2. Provenance block
3. Run record and results registry
4. Test-access ledger and variant ledger
5. Interval and paired-test library (code)
6. Reproducibility kit

## 1. Split manifest

A table committed to the repo (no personal data — hash identifiers with a keyed hash):

| column | meaning |
|---|---|
| `item_id` | image / study / document id |
| `group_id` | patient (keyed hash); the unit of independence |
| `site`, `device`, `date` | strata you will slice and split by |
| `source` | dataset of origin (after the provenance check) |
| `split` | `train` / `val` / `test` / `external-<name>` |

Record `sha256(manifest)` in every run. Assert at load time that no `group_id` appears in two splits:

```python
def assert_disjoint(groups_by_split: dict[str, set[str]]) -> None:
    names = list(groups_by_split)
    for i, first in enumerate(names):
        for second in names[i + 1:]:
            overlap = groups_by_split[first] & groups_by_split[second]
            if overlap:
                raise AssertionError(f"{len(overlap)} groups in both {first} and {second}")
```

## 2. Provenance block

One block per dataset, kept beside the manifest:

```text
Dataset:      <name, version, URL>
Licence:      <terms; research-only? commercial? clinical use?>
Derived from: <parent datasets — e.g. "re-annotated subset of NIH ChestX-ray14">
Labels:       <expert read of the data / report text / NLP rules / consensus of N readers; agreement>
Units:        <images, studies, patients>; sites; dates; prevalence per class
Overlap scan: <hash + embedding scan against every training and pretraining source; result>
```

Encoder pretraining counts as a training source: read the model card's data list (e.g. the MedSigLIP card names MIMIC-CXR and warns that "pre-training data overlap may overstate generalization" — [model card](https://developers.google.com/health-ai-developer-foundations/medsiglip/model-card)).

## 3. Run record and results registry

Every run appends one JSON line to an append-only registry **kept in the repo or durable storage, never only in a temp folder**:

```json
{"run_id": "2026-12-03-heads-r1", "git_sha": "abc123", "dirty": false, "lockfile_sha256": "…",
 "config_sha256": "…", "split_manifest_sha256": "…", "encoder_weights_sha256": "…",
 "preprocessing": "pad-square, resize 448 bilinear, [-1,1]", "seeds": [0, 1, 2, 3, 4],
 "chosen_by": {"hyperparameters": "val", "threshold": "val, sensitivity floor 0.90", "calibrator": "val"},
 "metrics": {"val": {"auroc": [0.91, 0.89, 0.93]}}, "test_access": null}
```

Embedding caches must be keyed by encoder weights hash **and** preprocessing hash — a cache hit from a different resizer silently changes every number downstream.

## 4. Test-access ledger and variant ledger

- **Pre-registration commit** before the first test look: the primary metric, the variant to confirm, the threshold rule, the success criterion.
- **Test-access ledger** (append-only): date, run id, variant, why, result. Each extra look is a choice made on the test; a set looked at many times is a development set.
- **Variant ledger**: every variant tried, including dead ends. It is the denominator for multiple-comparison corrections and the honest answer to "how many things did you try?". Picking the best of 10 equally good variants on 30 cases inflates the winner by about 10–14 points.

## 5. Interval and paired-test library

```python
import numpy as np
from statsmodels.stats.contingency_tables import mcnemar
from statsmodels.stats.proportion import proportion_confint

def wilson(k: int, n: int, alpha: float = 0.05) -> tuple[float, float]:
    """Proportion interval; statsmodels' default method is Wald, which is wrong for small n."""
    low, high = proportion_confint(k, n, alpha=alpha, method="wilson")
    return float(low), float(high)

def exact(k: int, n: int, alpha: float = 0.05) -> tuple[float, float]:
    low, high = proportion_confint(k, n, alpha=alpha, method="beta")  # Clopper–Pearson
    return float(low), float(high)

def mcnemar_exact(a_right: np.ndarray, b_right: np.ndarray) -> float:
    """Paired right/wrong of two fixed models on the same cases."""
    table = [[np.sum(a_right & b_right), np.sum(a_right & ~b_right)],
             [np.sum(~a_right & b_right), np.sum(~a_right & ~b_right)]]
    return float(mcnemar(table, exact=True).pvalue)

def paired_group_bootstrap(metric, y, score_a, score_b, groups, n_boot: int = 2000, seed: int = 0):
    """Interval of metric(A) - metric(B), resampling groups (patients), never rows."""
    rng = np.random.default_rng(seed)
    unique, inverse = np.unique(groups, return_inverse=True)
    rows = [np.flatnonzero(inverse == g) for g in range(len(unique))]
    deltas = []
    for _ in range(n_boot):
        pick = np.concatenate([rows[g] for g in rng.integers(0, len(unique), len(unique))])
        if np.unique(y[pick]).size == 2:
            deltas.append(metric(y[pick], score_a[pick]) - metric(y[pick], score_b[pick]))
    return np.quantile(deltas, [0.025, 0.975])
```

DeLong's test for two AUROCs on the same cases is available in R (`pROC::roc.test`); in Python a patient-level paired bootstrap is the safe default. With repeated patients, never resample images.

## 6. Reproducibility kit

- git SHA with a dirty flag, lockfile hash, one immutable config per run, recorded seeds.
- SHA-256 manifests of decoded data; the committed split manifest.
- One command that regenerates every reported table from the registry.
- Bit-identical results are not guaranteed across PyTorch releases, platforms, or CPU vs GPU even with fixed seeds ([PyTorch randomness notes](https://pytorch.org/docs/stable/notes/randomness.html)) — compare with tolerances and intervals, not equality.
- Tooling, if you want one: MLflow 3.x is current ([MLflow releases](https://mlflow.org/releases/)); DVC continues under lakeFS ([lakeFS](https://lakefs.io/blog/lakefs-acquires-dvc/)); Neptune's hosted service shut down on 5 March 2026 ([Neptune](https://docs.neptune.ai/transition_hub)). A JSONL registry plus the manifest is enough for a small team. Never send patient data to a hosted tracker.
