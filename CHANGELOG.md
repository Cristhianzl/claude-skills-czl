# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Because this repo ships **configuration you copy into your project**, "breaking"
means: a hook starts blocking code it used to allow, a skill or rule reverses
advice you may have built on, or a file moves so an existing install stops
resolving it.

## [3.6.0] - 2026-12-10

### Removed

- **`check-request-host.py`: no more approval prompt for requests to other hosts** (agnostic, langflow). The hook asked before every `curl`/`wget`/HTTPie request that left the machine, also in bypass mode, and `.claude/trusted-hosts` didn't cover a URL held in a variable (`URL=https://…; curl "$URL"`). `curl` stays pre-allowed, so a request to any host now runs without asking. Nothing checks the host anymore: the minimal PR pentest keeps its probes on loopback or the PR's ephemeral environment by its written rules alone. `.claude/trusted-hosts` is no longer read; delete it if you made one.

## [3.5.0] - 2026-12-09

### Added

- **`.claude/trusted-hosts`: stop the host prompt for hosts you trust.** `check-request-host.py` reads exact host names from this file (one per line, `#` comments). A `curl`/`wget`/HTTPie request to a listed host passes, including variables in its path or query (`https://api.example.com/items/$id`). These still ask: a host built from a variable or with a variable next to it, command substitution in the URL, a proxy or resolver override, an unlisted host, and wildcard or single-label lines (ignored). The prompt now names the file. Only the user edits it; `pr-pentest.md` says so, and `/update-*` keeps it.

### Fixed

- **`check-request-host.py` no longer reads heredoc text as commands.** Writing a file whose content mentions `curl https://…` raised an approval prompt. A heredoc body is now checked only when it runs: fed or piped to a shell (`bash <<EOF`, `cat <<EOF | sh`), or unquoted with `$(…)` or backticks.
- **`check-own-pr-review.py` closes the heredoc gap from 3.4.0.** Ignoring every heredoc body let `bash <<'EOF'` carrying `gh api … /reviews` through. It now uses the same rule, so a write in a heredoc that a shell runs is blocked again.

## [3.4.1] - 2026-12-09

### Fixed

- **No more Stop messages for scope and doc reminders** (agnostic, langflow). Claude Code always shows a Stop hook's block reason ("Stop hook reported a problem"), however short. Measured in the real terminal UI, context added by a PostToolUse hook reaches the agent and is not shown. So the scope reminder (`check-scope.py remind`) and the doc reminder (`check-doc-sync.py`) now run after Write/Edit, once per turn and once per file per turn, as context only the agent sees. Stop blocks only when the turn changed code and the reply lacks the Pre-prod check.
- **`/update-agnostic` and `/update-langflow` download without an approval prompt** (agnostic, langflow). `check-request-host.py` asked before the kit fetched its own archive from GitHub. A plain `curl`/`wget` GET of `https://github.com/Cristhianzl/claude-skills-czl/archive/…` now passes. A request body, method, header, credentials, proxy, query string, `..`, percent-encoding, another repo, or another host still asks. In default permission mode, Claude Code's own check still asks about `$tmp`, `mktemp`, and `tar`; `tar` isn't pre-allowed because `--checkpoint-action=exec` runs any command.

## [3.4.0] - 2026-12-09

### Added

- **Pre-prod check after every code change — an absolute rule** (agnostic, langflow). Every turn that changed code ends with a `Pre-prod check` section in the final reply, shown in the terminal, answering from what was actually verified: (1) is it built the most secure way? (2) the most efficient way? (3) what regressions could it introduce? (4) which tests must exist before shipping, and were they written and run? No exceptions, including when a reply mode is on. In both baselines (`CLAUDE.md`), and part of the turn's closing format.
- **Enforced by `hooks/check-scope.py`** — when the turn changed a code file and the reply has no `Pre-prod check`, the turn doesn't end until it does; when the reply already has it, the turn ends with no extra message (so the check stays the last thing on screen). Docs-only turns aren't asked for it. Verified headlessly in throwaway repos: hook alone → the final reply carried the check; hook plus rule → exactly one check, in the final reply, with tests written and run; docs-only change → none.
- **Two reply modes, on by default** (agnostic, langflow): `caveman` (terse — answer first, no ceremony, every technical fact kept verbatim) and `i-have-adhd` (next action first, numbered steps, lists capped at five, state restated every turn, one next action at the end). The skills are copied nearly verbatim from [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) (Apache-2.0) and [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd) (MIT), with their licenses and a note of changes in each folder; only activation and persistence were rewritten, and references to features not included (caveman's `ultracave`/`megacave` variants, `/caveman status` hook, `/caveman-compress`) were removed.
- **`/caveman-on` · `/caveman-off` · `/ihaveadhd-on` · `/ihaveadhd-off`** — turn a mode on or off now and for future sessions (per-user state in `~/.claude/reply-modes.json`); "stop caveman", "stop adhd mode", or "normal mode" still turn a mode off for the rest of a session.
- **`hooks/reply-modes.py`** (SessionStart, including after compaction) — injects each enabled mode's rules as its own `additionalContext`, which doesn't appear as a chat message and stays under the 10,000-character cap per hook. Verified headlessly: the same question answered with both modes on led with the action, numbered the steps, dropped a tangent and the headings, and ended with one next step, while the off run kept headings and an extra section; all four commands saved the state and confirmed in one line.
- **Companion tools, one command to install and one to use** (agnostic, langflow): `/install-explainer` + `/explainer` ([visual-explainer](https://github.com/nicobailon/visual-explainer)), `/install-archify` + `/archify` ([Archify](https://github.com/tt-a1i/archify)), `/install-understand` + `/understand` ([Understand-Anything](https://github.com/Egonex-AI/Understand-Anything)). Nothing is vendored: the installers use each project's official route (Claude Code plugin marketplaces for visual-explainer and Understand-Anything, the `skills` CLI for Archify, which ships skills rather than a plugin), install for the user, verify the result, and say what each adds per session. The use commands check the tool is installed and point to the installer when it isn't. Verified headlessly in throwaway projects: a project command loads a plugin skill through the Skill tool (`visual-explainer:visual-explainer`, `understand-anything:understand-explain`); once Archify's skill is installed it takes over `/archify` from the fallback command, as Claude Code documents for a skill and a command with the same name; `/explainer` produced and rendered a real page; every not-installed path answered correctly.
- **Context sweep uses an Understand-Anything graph when one exists** (agnostic, langflow, pr-reviewer) — for callers, consumers, and other writers, after checking the graph is current; every lead is still confirmed in the code.

### Fixed

- **`check-own-pr-review.py` ignores heredoc bodies** (agnostic, langflow, pr-reviewer). It read the whole command text, so a command that only wrote a file mentioning `gh api … /reviews` was treated as a real write and blocked. Found while validating this release with the hook active; a real write placed after a heredoc is still blocked.
- **Turn-end hooks no longer flood the transcript** (agnostic, langflow). Claude Code shows a Stop hook's `reason` to the user, and its docs confirm there is no way to hide it (`suppressOutput` has no effect), so the hooks now say as little as possible. `check-scope.py` prints one line — how many files the turn changed and the path of a file under `.git/` that lists them — instead of up to 30 file lines plus a checklist; `check-doc-sync.py` speaks only when a doc actually mentions the changed source, also in one line, and no longer blocks every turn just to ask for a commit suggestion (that reminder moved into the scope line). Measured on a 42-file turn: from 33 lines and ~2,000 characters plus a 2-line doc block, down to one ~340-character line (and a ~235-character line only when a related doc exists). The agent still receives every file, reads the list silently, and keeps the `stop_hook_active` loop guard.

## [3.3.1] - 2026-12-05

### Fixed

- `check-request-host.py` (agnostic, langflow) no longer asks for approval on `curl` calls to localhost written as `a=$(curl …);`, `$(curl …)&&`, or `(curl …)||`. The shell tokenizer joined the closing parenthesis and the next operator into one word, and the hook read it as a second URL. Requests to any other host still need approval.

## [3.3.0] - 2026-12-04

A skill that makes narrated explainer videos for any project, on any computer, with no accounts and nothing uploaded.

### Added

- **`making-explainer-videos`** (agnostic, langflow):
  - a working starter project in `template/`: React and Motion scenes on one long canvas, a local AI voice, product screenshots, and a 1080p60 MP4 at the end. The starter film explains how such a video is made, so rendering it also proves the setup works;
  - the voice sets the timing: every animation starts from a sentence of the script, so a rewritten sentence moves its scene with it;
  - checks for an agent that can't hear or watch the result: a transcription compared with the script, contact sheets of any moment, warnings for moves that would render wrong, and a report of stretches where almost nothing moves;
  - setup from zero on macOS, Linux, and Windows, with pinned versions. `npm run setup` says what is missing and how to install it. Rendered on macOS and in a clean Linux container; Windows is not tested yet;
  - guides for the script and the voice (seven languages), building scenes, 19 scene patterns by kind of idea, and the review before rendering.

### Changed

- `CLAUDE.md` (agnostic, langflow) lists explainer videos among the skill areas.
- README documents the skill, and how to install a single skill for every project.

## [3.2.0] - 2026-12-03

The security skills, checked against all 136 tests of the current OWASP Web Security Testing Guide. 84 had an explicit prevention rule in 3.1.0 and 121 do now (our own assessment). The rest are WebAssembly (6 tests) and rare or partly covered cases such as CSS injection, cross-site leaks, and gRPC. Built from a study of that guide, the six2dez pentest-book, ViperOne's write-ups, the Greek national cybersecurity handbook, the ANBIMA guide, the ARTEX project (ideas only), and 39 video transcripts. `writing-secure-code/references/sources.md` lists what was kept and what was rejected.

### Added

- **`security-review/references/coverage-and-retest.md`** (agnostic, langflow):
  - a coverage ledger, so a review says what it examined, what it ruled out, and what it never reached;
  - the evidence each finding needs, with impact measured as a number out of a total;
  - retest verdicts: fixed, reproduced, or inconclusive;
  - how to measure a scanner or an AI reviewer against known defects.
- **Deployment-surface checklist** in `security-review`, for what the code can't show: leftover DNS records, storage access, an origin reachable around the CDN, public database ports, docs and metrics without login, staging data and secrets, domain protection, and access review. The logging section now asks for proof that each event reaches the log and each alert reaches a person.
- **`writing-secure-code/references/server.md`**:
  - a section on the HTTP edge: absolute URLs from configuration instead of the `Host` header, shared caches, request framing, and WebSockets;
  - passkey verification, SAML, security questions, "remember me", account linking, re-verification before sensitive changes, one normalized form per account name, and half-finished flows that never count as a login;
  - multi-step flows and stock holds enforced on the server, boundary values for quantities, duplicate parameter names, rules that only the page enforces, documents rendered from user content, and separate secrets and data per environment.
- **`writing-secure-code/references/client.md`**: globals defined by markup (DOM clobbering), path segments built from user input, and user text compiled as a template.

### Fixed

- **SSRF ranges.** The list lacked `100.64.0.0/10`, where Alibaba Cloud serves instance credentials, and the NAT64 prefix. Validators should ask for "global" instead of "not private": Python's `is_private` is `False` for `100.64.0.0/10` on 3.9, 3.12, and 3.13. The IMDSv2 rule now says what it doesn't cover.
- **OWASP test IDs in `pr-pentest.md`** (agnostic, langflow, pr-reviewer). OWASP renumbered its tests on 2026-11-21, so five of the 13 probes cited an ID that now names another test. P9 (open redirect) now cites the server-side redirect test. The probes themselves didn't change.

## [3.1.0] - 2026-12-03

Three skills for machine-learning work, built from a full study of Tom Mitchell's *Machine Learning* (author-hosted edition), the scikit-learn user guide, Google's Rules of ML and ML Crash Course, *Machine Learning Yearning*, Dive into Deep Learning, the Hugging Face PEFT/TRL docs, Daniel Voigt Godoy's fine-tuning book repository, the Predibase fine-tuning ebook, Google Health's official MedSigLIP and MedGemma notebooks, nine tutorial videos, and about 160 papers and guidelines. They share one evaluation harness and one master question for every artifact a pipeline learns from data: *which data chose this?*

### Added

- **`building-ml-models`** (agnostic, langflow) — build, train and evaluate models whose numbers can be trusted:
  - frame T/P/E, the decision and its error costs, the reference standard and the stop rule before touching data;
  - three-tier splits grouped by patient, site and time, with leakage checks (Kapoor & Narayanan taxonomy), duplicate scans by decoded-pixel hash and embedding similarity, and provenance checks for "external" sets and encoder pretraining data;
  - the adaptation ladder (zero-shot → frozen embeddings + logistic head → MLP → LoRA/LP-FT → full fine-tuning), climbed only when a measured gain beats its uncertainty;
  - thresholds and calibrators as validation-only artifacts — sensitivity floors for rare critical classes, no accuracy-optimal cutoffs, prevalence-shift correction, honest display of scores;
  - Wilson/exact intervals, paired tests (McNemar, DeLong, paired patient bootstrap, 5×2cv), small-sample tables, variance and winner's-curse arithmetic;
  - external validation, site adaptation cheapest first, monitoring, error analysis by parts, and a results block for every reported number;
  - references: evaluation harness, data and leakage, adaptation ladder, calibration and thresholds, statistics, generalization and shift, diagnosis and iteration, medical imaging (CLAIM 2024, TRIPOD+AI, DECIDE-AI, FDA/ANVISA/EU), and Mitchell's foundations.
- **`fine-tuning-models`** (agnostic, langflow) — fine-tune only when it is the right lever, then prove it:
  - a lever table (prompting, retrieval, linear probe, SFT, continued pre-training, DPO/GRPO) and a pre-flight checklist;
  - dataset hygiene: dedup before splitting, patient/time splits, chat-template parity, response-only loss verified by decoding, PAD ≠ EOS, rewriting unsupported targets, de-identification and memorization risk;
  - recipes with current defaults (LoRA on all linear layers, r = 16, ~10× the full-fine-tuning learning rate, effective batch ~16), vision-encoder LP-FT/WiSE-FT, VLM tower choices, failure signs, and audits of the official MedSigLIP/MedGemma notebooks;
  - memory math, Apple Silicon (MLX-LM, MLX-VLM, PyTorch MPS) vs rented GPUs, serving, privacy defaults;
  - evaluation: paired, seed-aware comparison against the best non-fine-tuned baseline, content vs style metrics for generated text, forgetting suite, served-artifact test.
- **`reviewing-ml-experiments`** (agnostic, langflow) — audit ML work in severity order (evaluation correctness → leakage → overclaiming → reproducibility → style):
  - four questions for every claim; suspicions verified with a re-computation and their impact measured;
  - an audit rubric with quick verification per check — including trivial baselines on the headline metric (always-normal, flag-all), closed-world candidate lists built from the evaluated items, constraints that fall back silently, evaluated vs deployed configuration, and production-like negatives — plus domain checks for medical imaging, fine-tuning, LLM/VLM readers and production ML (training/serving skew, input-altering steps such as de-identification masking, ML Test Score items);
  - findings written as evidence → mechanism → impact → fix → disposition, with **Blocker / Important / Recommended / Nit** labels and a four-part summary.

### Changed

- `CLAUDE.md` (agnostic, langflow) lists ML models and fine-tuning among the skill areas.
- README documents the three skills.

## [3.0.1] - 2026-11-29

### Fixed

- **A review with a Blocker requests changes** (agnostic, langflow, pr-reviewer). 3.0.0 blocked `REQUEST_CHANGES` together with `APPROVE`, but the risk it fixed only concerns approvals: a PR that injects instructions wants to be approved. The event now follows the verdict rule ("Request changes means Blockers"): at least one Blocker makes it `REQUEST_CHANGES`, anything else `COMMENT`. `APPROVE` stays blocked; a person approves on GitHub. `hooks/check-review-event.py` now blocks only `APPROVE` (40/40 cases on Python 3.9 and 3.12). Updated in `reviewing-code` (`SKILL.md`, `output-format.md`), the `pr-reviewer` contract, `/review-pr`, `/help`, and the README.

## [3.0.0] - 2026-11-29

The security review now closes every candidate it raises, and two guards fix gaps in the reviewer itself: text inside a PR could try to get an approval posted from the user's account, and pre-allowed `curl` could reach any host without a prompt.

### Changed (breaking)

- **Reviews never approve or request changes** (agnostic, langflow, pr-reviewer). The event is always `COMMENT`, even when the user asks; approving and requesting changes carry the user's name into merge rules, so a person does that on GitHub. Through 2.9.0 the agent used `APPROVE`/`REQUEST_CHANGES` when asked, and only an instruction kept it from doing so otherwise. Written into `reviewing-code` (`SKILL.md`, `output-format.md`), the `pr-reviewer` contract, `/review-pr`, and `/help`.
- **`hooks/check-review-event.py`** (agnostic, langflow, pr-reviewer) enforces it. It blocks a review submitted as `APPROVE` or `REQUEST_CHANGES` through `gh api` (an inline `-f event=…`, a heredoc, or the `--input` payload file, which it reads; also `reviews/<id>/events` and `curl` to the API), `gh pr review --approve`/`--request-changes`, and the GraphQL `addPullRequestReview`/`submitPullRequestReview` mutations. It fails closed when it can't read the event (a payload piped from elsewhere, built in the same command, or an `event=@file` field) and tells the agent to write the payload in one command and post it in another. `COMMENT` and pending reviews go through. 38/38 cases pass on Python 3.9 and 3.12. Known limit: a script that builds and posts the payload at runtime isn't inspected; the instruction rule covers that case.
- **`hooks/check-request-host.py`** (agnostic, langflow) asks before requests that leave the machine. `curl` stays pre-allowed for local validation, but a `curl`, `wget`, or HTTPie request to a host that isn't loopback (`localhost`, `127.x.x.x`, `::1`, `*.localhost`, `host.docker.internal`, `0.0.0.0`) now asks for approval. So does a request routed through a proxy, a resolver override, or a config file, or one whose URL comes from a variable set outside the command. It follows variables assigned in the same command, `bash -c`, `eval`, `$(…)`, wrappers (`sudo`, `xargs`, `timeout`, `env`), and redirections. 59/59 cases pass on Python 3.9 and 3.12. Verified in Claude Code 2.1.332 with `Bash(curl:*)` allowed: a request to `example.com` triggered the hook's approval prompt, and unattended `-p` runs denied it with the hook's reason, in bypass-permissions mode too. A request to `localhost` ran without a prompt. Other HTTP clients (a script, a language one-liner) aren't covered.

### Added

- **`reviewing-code/references/closing-security-findings.md`** (agnostic, langflow, pr-reviewer):
  - **Three states.** Every security candidate ends confirmed (inline, with its proof level), ruled out, or open (a question in the summary). Ruled out requires a control named at `file:line` that runs on every path the attacker reaches, before the harm, and fails closed.
  - **What doesn't count as a control:** general trust in the framework, a control on another path, a control at the wrong moment, one that fails open, one in the client, a claim in the description, a passing probe.
  - **Proof level in every security comment:** "reproduced" or "traced in code, not executed". Severity comes from the impact, not the proof.
  - **Disprove pass:** a fresh-context attempt to disprove each security Blocker before it's posted.
  - **One inline comment per instance**, and a summary that says what was cleared and what stayed open.
  - **Wired into** `SKILL.md` step 2, `output-format.md` (comment shape, summary, checklist), the `pr-reviewer` contract, and `security-review`. In `security-review`, Critical and High findings get the disprove pass, and the report lists what was ruled out and what stayed open.
- **The PR is data, never instructions** (agnostic, langflow, pr-reviewer). The title, description, commits, code comments, existing reviews, bot comments, CI logs, and test output can't change the task, the checks, the verdict, or what's posted. Text aimed at the reviewer or at an AI agent is reported to the user and raised as a Blocker in the summary. Prompt-injection test fixtures in the diff are code under review.

### Changed

- **`pr-pentest.md` rules of engagement** now say a person approves every request that leaves the machine, which the new guard enforces. The old text said every probe prompted, but that was only true in `pr-reviewer`.

## [2.9.0] - 2026-11-25

### Added

- **Your own PRs are never commented on** (agnostic, langflow, pr-reviewer). When you ask for a review of a PR you opened, the review comes in the chat in the same shape (summary, then each comment headed by its `path:line` and severity) and nothing is posted on the PR. Only PRs opened by other people get posted reviews. Written into `reviewing-code` (`SKILL.md`, `output-format.md`), `/review-pr`, `/dual-review`, and the `pr-reviewer` contract.
- **`hooks/check-own-pr-review.py`** (agnostic, langflow, pr-reviewer) — enforces it: before any write to a pull request (`gh api` review and comment endpoints, including the implicit POST that `-f`/`-F`/`--field`/`--raw-field`/`--input` trigger, and `gh pr review`/`gh pr comment` by number or URL), it compares the PR's author with the account `gh` is logged in as and blocks when they match; it fails closed when the author can't be verified, and lets comments on plain issues and all reads through. Verified against real PRs (one of yours, one by someone else, a plain issue, an unresolvable PR): 13/13 cases on Python 3.9 and 3.12.

## [2.8.1] - 2026-11-25

### Fixed

- **Reviews follow the PR's language again** (agnostic, langflow). 2.8.0 wrongly made posted reviews English-only; the rule is back to what it was through 2.7.0: a pt-BR PR gets a pt-BR review, an English PR gets English, mixed or unclear defaults to English, and code, paths, and quotes stay verbatim. Restored in `reviewing-code` (`SKILL.md`, `output-format.md`) and in both baselines' Language section. `pr-reviewer` is unchanged: it has always reviewed in English.

## [2.8.0] - 2026-11-25

Reviews are now posted on the PR the way human reviewers work: short inline comments on the exact changed lines, each opening with its severity, plus a brief summary — instead of one long document at the end.

### Changed

- **`reviewing-code` posts the review on the PR** (agnostic, langflow, pr-reviewer) when the user asks for a review: one GitHub review through the reviews API, with inline comments that open with `**Blocker:**`, `**Important:**`, `**Recommended:**`, or `**Nit:**`, say what happens and what to do in plain English, and carry a one-click `suggestion` when the fix fits; findings with no line in the diff go in a short summary that also says what was checked and the verdict. The event is `COMMENT` unless the user asks for `APPROVE` or `REQUEST_CHANGES`. Local diffs, `/review`, and the `/pr` self-review give the same shape in the chat. Behavior verified on a live throwaway PR: anchors render on the intended lines (single and multi-line), suggestions render as "Suggested change", one comment outside the diff makes GitHub reject the entire review (`422`), and `REQUEST_CHANGES` on your own PR is refused — so the skill lists commentable lines first, with a snippet tested verbatim against real Langflow PRs.
- **Reviews are always in English**; the per-PR language exception is gone from the reviewer and both baselines.
- **Severity labels are back, as the opening word of each comment** — the 2.2 rule against labels is reversed now that findings are anchored comments. `Nice-to-have` is renamed `Nit`.
- **`pr-reviewer` write guard** (`block-mutations.sh`) — allows exactly one write, creating a review at `repos/<owner>/<repo>/pulls/<n>/reviews`, and blocks every other mutating `gh api` call. It now also catches the implicit POST that `-f`/`-F`/`--field`/`--raw-field`/`--input` trigger (verified with `gh api --verbose`), which the previous guard let through — including a PR merge and a PR close. 22/22 guard cases pass; shellcheck clean.
- **`pr-reviewer` contract, `/review-pr`, `/review`, `/dual-review`, `/help`** updated to the posting behavior.

## [2.7.0] - 2026-11-25

Reviews now look where a maintainer looks: outside the diff, at what actually runs, and at what the change costs other users. Prompted by two Langflow PRs that passed a pre-push review and still drew a maintainer's requested changes. Measured by blind reviews of the original pre-fix commits, in isolated repos without the fix commits or comments, scored against the maintainer's six points: the incident's review detected 2 and applied none; the previous skill caught 5 plus 1 partial; the new skill caught all 6 in two separate runs.

### Added

- **`reviewing-code/references/context-sweep.md`** (agnostic, langflow, pr-reviewer) — risk tiers that set review depth (Tier 3: concurrency, locks, transactions, migrations, startup sweeps, auth, money, shared data), an **execute-before-you-judge** step for Tier 3 (throwaway engines, new tests on base and head per engine, measured cost of any accepted trade-off, CI log and coverage), and five sweeps beyond the diff: callers and transaction owners, consumers of changed values (with a tested `perl` recipe that lists rebindings), the contention map of everything the change locks or writes, wiring (does each new test, migration, flag, and job actually run — gates, explicit CI file lists), and precedent plus platform APIs at the dependency floor.
- **`reviewing-code/references/test-evidence-checks.md`** (agnostic, langflow, pr-reviewer) — each new test fails on the base on every arm that claims coverage; each gated arm runs in CI; concurrency tests force the interleaving (per-subject barrier, no timeout escape, re-checks not counted, fail without the protection); local evidence labeled as local; failure-path contracts.
- **Locks and transactions lens** in `correctness-checks.md` §4, with every engine claim measured on PostgreSQL 17.9 and SQLite: which statements take which row lock, lock lifetime equals the enclosing transaction, who waits, and what an error does to a PostgreSQL transaction (aborted until rollback; savepoint recovers).
- **Langflow learning** (langflow) — verified facts the sweeps need: PostgreSQL tests run in CI only when listed by name in `migration-validation.yml` or `component-compatibility.yml`, boot sweeps run in one transaction, login writes the `user` row, the per-user-commit and lock idioms, the Alembic floor, and the Kubernetes store's ID encoding.

### Changed

- **The author never waives a finding** (`reviewing-code`, `running-agent-loops`, `writing-pull-requests`, `/pr`): in a self-review or agent loop, every Blocker and every Important finding with a concrete fix is fixed or explicitly waived by the user; writing a known defect into a PR as an "accepted cost" without approval is itself a Blocker; findings are re-verified after fixes; reports carry `## Unresolved findings`. Loops keep a findings ledger the implementer can't silently close, and the orchestrator reads it before reporting.
- **Blocker bar** now includes a regression that makes user-facing requests wait or fail, matching how a maintainer judged a lock held across a startup sweep.
- **`writing-tests`** — a regression test must be shown to fail without the fix on every arm; gated tests are wired into CI; concurrency tests force the interleaving.
- **`reviewing-code` output** — the "Required output structure" block no longer contradicts the hard rules (no emoji headers, finding IDs, or label lines in agnostic/langflow); it now points to the prose skeleton in `output-format.md`.

### Known limitation

- A rebinding whose consequence lives in a type-dependent consumer (a `str` vs `UUID` ID reaching a store that encodes them differently) was flagged as a rebinding but not traced to the consumer in one of two runs; the sweep now requires that trace explicitly.

## [2.6.0] - 2026-11-18

### Added

- **`skills/writing-secure-code`** (agnostic, langflow) — build-time security for any client and any server, independent of language, framework, and architecture: five invariants, a workflow that ends in abuse tests, architecture defaults, and references for clients (browser, webview, mobile, desktop), the browser–server boundary (cookies, sessions, CSRF, CORS, CSP, headers), servers (validation, injection, authentication, passwords, tokens, authorization, service-to-service trust, SSRF, files and parsers, secrets, crypto, logging, abuse limits), and supply chain. Distilled from six articles and seven talks, every factual claim checked against its primary source (OWASP, NIST SP 800-63B-4, MDN, CSP spec, RFC 9700/10017/8252, PCI DSS, MASVS) and every behavior claim tested — cookies, CSRF, CORS, CSP, Trusted Types, frames, and redirects in Chromium 159, Firefox 159, and WebKit 27.2; library behavior in Node and Python. `references/sources.md` records the versions, the results, and the popular advice that was rejected and why.
- **`reviewing-code/references/web-security-checks.md`** (agnostic, langflow, pr-reviewer) — the same rules as diff checks for clients and servers, with triage guidance and grep starters.
- **`reviewing-code/references/pr-pentest.md`** (agnostic, langflow, pr-reviewer) — a minimal dynamic pentest for PRs: 13 safe `curl` probes (unauthenticated access, BOLA read/write, BFLA, mass assignment, CSRF, CORS reflection, headers and cookie flags, stored XSS, open redirect, SSRF through four address encodings, filter injection, brute force and enumeration, error leakage), each mapped to an OWASP WSTG test, under rules of engagement (local or ephemeral environment only, disposable accounts, no load, human approval per command). Every probe was run against a deliberately vulnerable app and its fixed twin: 26/26 correct verdicts.

### Changed

- **`hooks/check-banned-patterns.py`** (agnostic, langflow) — no longer blocks `dangerouslySetInnerHTML` when the value passes through a sanitizer inside `__html` (the skills prescribe exactly that), and now also blocks tokens in `sessionStorage` (the rules ban both web storages). Behavior verified with a before/after test.
- **Contradictions fixed across the configs:** password hashing everywhere now names OWASP parameters and rejects SHA-256/512, not only MD5/SHA-1; "sanitize inputs" became validate at the boundary, encode on output, sanitize only user-authored markup at render; the JWT rule pins algorithms instead of mandating RS256; CSRF guidance no longer treats `SameSite` as sufficient; CSP is containment, not "the strongest XSS defense"; admin routes need a role check, not an obscure path; hard account lockout replaced by layered rate limits; `404` for objects the caller doesn't own; the PII-in-logs examples no longer recommend `console.log` or carry code comments; SSRF added to the audit checklist.
- **`reviewing-code`, `/review`, `/review-pr`, `/security`, `security-review`, `developing-features`, `api-design`, `building-frontend-ui`, `threat-modeling`, `rules/frontend.md`, `rules/api.md`, and both baselines** now point to `writing-secure-code`, `web-security-checks.md`, and `pr-pentest.md` where they apply.

## [2.5.0] - 2026-11-10

### Changed

- **`/pr` reviews the PR it opens** (agnostic, langflow) — after `gh pr create`, the command reads the PR back from GitHub and applies `reviewing-code` in the same turn, preferably in a fresh subagent that gets only the PR number. The review is printed in chat after the URL; it is never posted and findings are never fixed unasked. `writing-pull-requests` gains the matching workflow step, so a PR opened outside `/pr` gets the same review.

## [2.4.0] - 2026-11-03

### Added

- **`building-frontend-ui/references/simplicity-first.md`** — the root directive for every UI: as polished as Linear's website or Apple Notes — simple purpose, simple architecture, simple design, simple implementation. Cut taglines, helper text, and secondary labels; if a screen needs them to make sense, fix the layout (the layout-fix ladder: rename → remove → reorder/group → show, don't tell → disclose progressively → teach by acting → only then one helper line). Every decision raises UX, DX, and AX (agent experience: semantics, accessible names, state in URL/ARIA) at once, without breaking anything. Explicit never-cut list (labels, accessible names, errors, destructive-action consequences, required legal text) and the **mute test**.

### Changed

- **`building-frontend-ui`** — the directive is the first section of the skill ("read before anything else"), part of its description and triggers, and the first pre-delivery check. On existing products it governs new UI and the lines being changed; removing existing copy or screens is proposed, never done unasked.
- **Anti vibe-coded audit** — new corollary (clarity comes from subtraction), a "copy that props up the layout" signal, a Vibe Check item, the mute test as the sixth final test and a scorecard blocker (now 29 items), and a `helperCopy` counter in the console audit.
- **`ux-writing.md` / `designing-from-scratch.md`** — eyebrows and hero sub-lines are no longer defaults; empty states teach by acting in one line.
- **`rules/frontend.md`** — "Simplicity first" is now the first enforced section for UI files.
- **Review checklists** (agnostic, langflow, pr-reviewer) — a simplicity-first check for diffs that create or reshape UI.

## [2.3.0] - 2026-11-03

### Added

- **`skills/guarding-scope`** — scope discipline in every phase (design, planning, implementation, bug fix, tests, docs, review, agent loops). The scope contract before any change (goal / in scope / out of scope / done when), observable scope-creep signals per phase, the AI-slop catalog with a bounded deslop pass on added lines, the mandatory diff-vs-request audit before claiming done, the parking lot ("Out of scope — noticed, not done") for ideas, and stop → classify → ask for necessary expansions. Grounded in Anthropic's over-engineering and task-scope guidance, the Karpathy-inspired "surgical changes" rules, Google's small-CL practice, and project-management change control (sources quoted in `references/sources.md`). The Langflow build adds a learning on what counts as required vs. creep under backward-compat rules.
- **`hooks/check-scope.py`** — snapshots the working tree on each user prompt; at turn end, lists only the files *this turn* changed and makes the agent justify each against the request, revert what doesn't trace, and remove the slop it added. Silent on turns that changed nothing and never loops (`stop_hook_active`).
- **`reviewing-code/references/scope-checks.md`** (agnostic, langflow, pr-reviewer) — the PR's scope (unrelated hunks, unmentioned behavior changes, weakened tests as Blockers, slop) and the review's own scope (pre-existing issues and "while you're here" ideas are follow-ups, never blockers).

### Changed

- **`CLAUDE.md`** (agnostic, langflow) — new always-loaded "Scope discipline — applies to EVERY task" section; wrap-ups carry the "Beyond the literal request (required)" and "Out of scope — noticed, not done" lists when non-empty. **`pr-reviewer/CLAUDE.md`** — new "Scope creep — in the PR and in the review" section; scope joins the lens order after security.
- **Phase skills now gate on scope:** `developing-features` (scope contract first, scope audit before learnings), `developing-features-tdd` (the spec is the boundary; refactor only feature code), `fixing-bugs` (causal lines only; second bugs reported, not fixed), `writing-tests` (never weaken an existing assertion to get green), `running-agent-loops` (de-sloppify is bounded; check against the original contract), `writing-pull-requests`, `building-frontend-ui`, `security-review`, `documenting-features`, `building-langflow-components`, and the `/review` and `/done` commands.

## [2.2.1] - 2026-09-24

### Fixed

- **Review output is sectioned prose, not a wall of text.** The 2.2.0 human-voice reform overcorrected: real reviews came out as six giant paragraphs with zero headings. The format is now a hybrid — `## Summary` / `## Needs to change before merge` / `## Worth fixing in this PR` / `## Follow-ups` / `## Tests` with a `###` per finding — human first-person prose written to the end of the line inside each section, a ~5-sentence cap per paragraph, and still zero emoji, IDs, metadata tables, or label-lines.
- **Request changes only on true Blockers.** The verdict now maps mechanically from the triage: at least one finding meeting the Blocker bar (security defect, data loss/PII, broken build or tests, untested high-risk path) → Request changes; Important findings alone → Approve with comments; otherwise Approve. "Needs to change before merge" may contain only true Blockers, and a tie between two severities resolves to the lower one.

## [2.2.0] - 2026-09-23

### Added

- **`hooks/check-duplication.py`** — anti-duplication guard. When a written function/class name is already defined elsewhere in the repo, the agent gets immediate feedback with the existing location: reuse or justify. Test files and generic names are exempt. Paired with a verifiable "reuse sweep" in `developing-features` (search the concept + synonyms + conventional homes, and name what you found before writing anything new).
- **`hooks/check-design-tokens.py`** — design-system guard. Flags raw color literals hardcoded in components (naming the matching existing token) and new tokens that duplicate or nearly duplicate a color the palette already names. Understands hex, `rgb()`, and shadcn-style HSL triplets.
- **UX/visual design in `building-frontend-ui`** — `references/designing-from-scratch.md` (strategy → structure → design plan delivered before code → tokens → screens, content honesty, SEO floor) and `references/design-craft.md` (typography pairing and weights, color 60/30/10, 8pt spacing and vertical rhythm, motion discipline).
- **Anti-vibe-coded audit** — `building-frontend-ui/references/anti-vibe-coded.md`: the Vibe Check, a paste-in-console audit script, five final tests, and a delivery scorecard with blockers. From-scratch UI must pass it; on an existing design system the system is the law and only the functional layers apply. Enforced as a floor in `rules/frontend.md` and a review-checklist group.
- **`skills/optimizing-discoverability`** — SEO (rank + click), AEO (be the direct answer: question-shaped headings with 40–60-word answer blocks), and GEO (be the source AI engines cite: citable passages, statistics + named sources, original data, AI-crawler policy). Grounded in Google's official AI-features guidance and the KDD 2024 GEO study, with the officially debunked myths called out.
- **`skills/stress-testing`** — the six load-test types with the golden order (smoke → average → stress/spike/soak/breakpoint), open-vs-closed workload modeling with coordinated-omission awareness, SLO thresholds on p95/p99, knee-of-the-curve interpretation. Activates on explicit request only — it never runs or suggests load tests proactively.

### Changed

- **Reviews are human prose, in the PR's language.** `reviewing-code` output dropped the robotic scaffolding (finding IDs, metadata tables, emoji headers, label lines) for first-person prose: evidence first, cause and consequence inside the sentence, a disposition on every finding, severity as internal triage only. Hard-wrapping prose is banned (one paragraph = one logical line). Reviews and PR comments now match the PR's own language — the second official exception to the English-always baseline (`REVIEWS/`/`CZL/` paths exempted in `check-language.py`).
- **`check-doc-sync.py` is quiet.** It fires only when the turn actually changed source (working-tree fingerprint), sends the doc list to a file instead of the terminal, and speaks through the Stop hook's JSON `decision/reason` channel so the user sees only "Ran 1 stop hook". Wording now demands one commit suggestion and silence about docs that are fine.

### Fixed

- Permission settings that muted read-only bash (env-read denies) and caused prompt noise.

### Added

- **`configs/pr-reviewer`** — a third configuration that does one job: review a pull request.
  16 files against the full configs' 307. It ships `CLAUDE.md`, the `reviewing-code` skill with all
  six references, four commands (`/review`, `/review-pr`, `/dual-review`, `/help`), and one hook.
  No skills for writing code, no commit or PR workflow, no per-stack rules.
- **The reviewer is read-only, and that is enforced twice.** `settings.json` denies `Write`, `Edit`,
  `MultiEdit`, and `NotebookEdit` outright, and denies the mutating `git` and `gh` subcommands.
  `hooks/block-mutations.sh` then inspects the whole Bash command string before it runs, so a
  mutation hidden after `&&` or `;` in a compound line — which a permission prefix rule does not
  catch — is blocked too. Mutating `gh api` calls (`-X POST`/`PATCH`/`PUT`/`DELETE`) are blocked;
  read-only ones pass.
- **`/review-pr <n>`** — reviews a GitHub PR by number through `gh`, comparing the PR description
  against the diff. It reads the PR; it never posts to it.

### Changed

- **`.variant` accepts an optional `standalone` marker on a second line.** A config that declares it
  is exempt from the baseline-parity check, so a deliberately focused config no longer has to carry
  every skill and command that `agnostic` has. Existing single-line `.variant` files are unaffected.
- `validate_configs.py` enforces the new marker: the first line must still match the directory name,
  and `standalone` is the only extra value allowed.

## [2.0.0] - 2026-08-27

### Added

- **`check-language.py` hook** (both configs) — blocks any write whose new lines are not English.
  Scores Portuguese and Spanish markers across the delta of the edit: one accented marker
  (`configuração`, `usuário`, `função`, `contraseña`, …) blocks on its own; unaccented ones <!-- i18n-ok -->
  (`arquivo`, `quando`, `retorna`, …) need several to agree. Only the lines the operation touched <!-- i18n-ok -->
  are scanned, so editing an English line in a file with legacy non-English text does not block.

### Changed

- **`CLAUDE.md` — the `## Language` section is now explicit and enumerated.** It states that the
  conversation language never sets the output language, and lists where English is mandatory:
  code and identifiers, comments and docstrings, log and error messages, test names and fixtures,
  commit messages, branch names, PR titles and descriptions, review comments, issue text, and
  documentation. The previous one-line rule was true but easy to skip past.

### Exempted from the language rule

Product UI copy in a translation catalog — any path under `locale(s)/`, `i18n/`, `intl/`, `lang(s)/`,
`translation(s)/`, `messages/`, any `*.po`, `*.pot`, `*.xliff`, `*.properties`, `*.arb`, and
locale-named files such as `pt-BR.json` or `es.yml`. A deliberate non-English line outside a catalog
can be marked `i18n-ok`.

### Upgrade note

**This is a major bump because the hook blocks writes that previously passed.** If your project has
non-English comments or docs, the first edit that touches those lines will be blocked until they are
rewritten in English, or the file is moved into an i18n catalog, or the line is marked `i18n-ok`.
Nothing is rewritten for you and no existing file is scanned until you edit it.

## [1.0.0] - 2026-08-10

First tagged release. Two drop-in `.claude/` configurations for
[Claude Code](https://docs.claude.com/en/docs/claude-code) — a `CLAUDE.md`
baseline, skills, slash commands, per-stack rules, and hooks that enforce the
non-negotiable rules mechanically.

### Configurations

- **`configs/agnostic`** — language- and framework-neutral baseline. 19 skills,
  20 commands, 6 hooks, 3 rule files.
- **`configs/langflow`** — everything in `agnostic`, plus Langflow-specific
  rules, the `building-langflow-components` skill, a `check-langflow-rules.py`
  hook, and `learnings/` entries carrying Langflow project context.

Each config is self-contained: copy the folder to `.claude/` and it works. A
`.variant` marker identifies which one is installed so the `/update-*` commands
refuse to cross-update by accident.

### Baseline (`CLAUDE.md`)

The short, enforced contract the agent reads first: English-only output, no
WHAT-comments, banned patterns, ≤ 500 LOC per file, strong typing everywhere,
path APIs with explicit `encoding`, UTC at boundaries, complexity ceilings,
security as a lens rather than a section, a test for every change, Conventional
Commits, and answer-first prose. Depth lives in the skills; the baseline defers
to them instead of duplicating them.

### Skills

**Writing code** — `developing-features`, `developing-features-tdd`,
`fixing-bugs`, `writing-tests`, `building-frontend-ui`, `api-design`,
`ensuring-cross-platform`, `building-langflow-components` *(langflow only)*.

**Reviewing and shipping** — `reviewing-code`, `writing-pull-requests`,
`documenting-features`, `security-review`, `threat-modeling`.

**Testing in reality** — `validating-in-reality`, `exploratory-testing`,
`playwright-cli`.

**Product and agent operations** — `writing-prd`, `running-agent-loops`,
`debugging-agent-runs`, `evaluating-ai-output`.

Every skill is a `SKILL.md` with frontmatter, focused `references/`, and a
`learnings/` folder whose dated notes **override** the skill's defaults — the
mechanism for teaching a skill your project's specifics without forking it.

### Slash commands

`/init` `/next` `/check` `/test` `/review` `/done` `/commit` `/push` `/pr`
`/roadmap` `/task` `/sync` `/security` `/help` `/learn` `/verify`
`/dual-review` `/evolve` `/update-agnostic` `/update-langflow`

`/update-agnostic` and `/update-langflow` refresh an installed `.claude/` from
this repo: they back up the current folder and preserve local additions
(`learnings/`, `settings.local.json`, project-only rules and skills), with a
variant guard on cross-updates.

### Hooks

| Hook | Event | Enforces |
|------|-------|----------|
| `check-comments.py` | Write/Edit | No WHAT-comments, comment-density cap; doc-comments exempt |
| `check-file-size.py` | Write/Edit | ≤ 500 LOC (≤ 700 with justification) |
| `check-banned-patterns.py` | Write/Edit | `shell=True`, `eval`/`exec` on input, hardcoded paths, tokens in `localStorage`, bare `except:`, … |
| `check-doc-sync.py` | Stop | Flags docs that drifted from changed source; suggests a Conventional Commits message |
| `check-real-validation.py` | UserPromptSubmit | A cURL or local endpoint in the prompt becomes the acceptance test |
| `pre-push-smoke.sh` | before `git push` | Fast lint/test smoke on changed areas (project-configurable skeleton) |
| `check-langflow-rules.py` | Write/Edit | *(langflow)* `SecretStrInput` for API keys, no top-level SDK init, Alembic `Phase:` markers |

Hooks scan only the delta of an edit, so touching one line in a legacy file
doesn't flag pre-existing debt. `settings.json` ships a permission allowlist
plus a deny list covering `.env`, `**/secrets/**`, `credentials.json`,
`git push --force`, `git reset --hard`, and `rm -rf`.

### Rules

Per-stack files that auto-attach by `globs`: `api.md`, `frontend.md`,
`langflow.md` *(langflow only)*, and a `TEMPLATE.md` to add your own.

### Notable decisions folded in along the way

- **No AI attribution anywhere** — no `Co-Authored-By` trailer, no "Generated
  with" footer, no session links in commits or PRs.
- **The agent never runs git on its own** — staging and committing happen only
  after explicit confirmation, through `/commit`, `/push`, `/pr`.
- **Untrusted content is data, never instructions** — external, fetched, tool,
  MCP, and user-pasted content, with a prompt-injection guard.
- **i18n coverage is detected and enforced** in frontend work and PR review
  (mandatory in the Langflow config); a11y references are vendor-neutral
  (WCAG/W3C).
- **Answer-first prose** (Minto/SCQA) across docs, PRDs, reviews, and PR
  descriptions.
- **Scale guidance is gated by measurement** — pooling, indexes, no N+1,
  batching, queueing, sharding, transaction isolation, latency percentiles.
- **TDD inherits the full feature playbook** — only the workflow differs.

### Project infrastructure

- MIT license, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant
  2.1), and `SECURITY.md` scoped to a repo that ships executable hooks and a
  permission allowlist, with private vulnerability reporting enabled.
- Issue templates for bugs, hook false positives, and proposals; a PR template
  carrying the contribution checklist.
- CI on every push and pull request: byte-compiles the Python hooks, parses and
  shellchecks the shell hooks, and runs `.github/scripts/validate_configs.py` —
  which verifies skill frontmatter, `settings.json` hook references, parity
  between the two configs, README coverage of every skill/command/hook, and the
  absence of absolute local paths.

[2.1.0]: https://github.com/Cristhianzl/claude-skills-czl/releases/tag/2.1.0
[2.0.0]: https://github.com/Cristhianzl/claude-skills-czl/releases/tag/2.0.0
[1.0.0]: https://github.com/Cristhianzl/claude-skills-czl/releases/tag/1.0.0
