# Coverage, evidence, and retest

A report that lists findings but not what was examined can't be told apart from one that examined nothing. This reference covers the parts of a review that make its result believable: the ledger of what was looked at, the evidence behind each finding, the retest after the fix, and how far to trust the tools.

## Keep a coverage ledger

One row per area, filled in while you work, not reconstructed at the end:

| Area | Examined | Outcome | Reason or evidence |
|---|---|---|---|
| Authorization | 41 of 43 routes, 3 roles | 1 finding | 2 webhook routes not reachable locally |
| Cryptography | Password hashing, token signing | Ruled out | `hash_password` at `auth.py:18` |
| WebAssembly | — | Not applicable | No `.wasm` in the build |

- Take the areas from the OWASP Web Security Testing Guide, so nothing depends on memory: information gathering, configuration and deployment, identity, authentication, authorization, sessions, injection, error handling, cryptography, business logic, client side, APIs, and WebAssembly.
- Cite its tests by name as well as by ID. OWASP renumbered them on 2026-11-21 (SQL injection moved from `INJT-05` to `INJT-04`), so an ID alone can point at the wrong test.
- Count with a denominator. "41 of 43 routes" says something; "reviewed the API" doesn't. Get the total from the code's route table, not from the routes you happened to open.
- An outcome is a finding, ruled out by a control you can name, not examined, or not applicable. The last two need a reason.
- "No findings" is a valid result only with the ledger next to it.

## Evidence

- State the proof level of each finding (`../../reviewing-code/references/closing-security-findings.md`) and where it was established: locally, in staging, or by reading the code.
- A tool's alert or a matching version number is a lead. Linux distributions backport fixes without raising the upstream version, so confirm it in the code, the lockfile, or the image's package list.
- Measure the impact as a number out of a total: "any member can read all 1,204 invoices of the workspace", not "sensitive data exposure".
- In a report, group instances of one root cause into one finding that lists every location. On a PR, each location keeps its own comment.
- Missing hardening with no path to harm (a header, a version banner) goes in one grouped, low-severity finding. It rises only when it makes another finding worse; say which one.
- Leave tokens, cookies, and personal data out of the evidence. A secret found during the review is compromised: rotate it, then report it.

## Retest after the fix

Close a finding with one of three verdicts, the date, and the commit:

| Verdict | When |
|---|---|
| **Fixed** | The build contains the fix, the original reproduction no longer works, and a normal request from a legitimate user still does |
| **Reproduced** | The original reproduction still works |
| **Inconclusive** | The environment differs, the test account expired, a rate limit answered first, or the reproduction never ran |

One failed request isn't proof of a fix: an expired session fails too. Then look for the same root cause elsewhere before closing it, because the fix usually lands on the one route in the report.

Review again after a new role, a change to login or permissions, a new integration, or an incident, not only on a calendar.

## How far to trust a scanner or an AI reviewer

- A clean scan rules out what the tool looks for, not the class of bug. Scanners are weakest at authorization and business logic, and broken access control is #1 in the OWASP Top 10 2025.
- Measure it on an application whose defects are already known, plus a copy with those defects fixed. **Recall** is the known defects it found out of all known defects; **precision** is the confirmed findings out of all the findings you checked. Always name the denominator.
- Count a defect as found only when the tool names the right component, the right class, and the right mechanism, with evidence. "Possible injection somewhere in the API" matches nothing.
- One finding can match one known defect, so a vague finding can't collect several.
- With a small set, give the counts ("6 of 8") instead of a percentage, and repeat the run when the tool isn't deterministic (`evaluating-ai-output`).

→ verify: the report has a ledger row for every area, each with an outcome; every finding has a proof level and a measured impact; every fixed finding has a retest verdict with a date and a commit.
