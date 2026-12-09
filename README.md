# claude-skills-czl

[![CI](https://github.com/Cristhianzl/claude-skills-czl/actions/workflows/ci.yml/badge.svg)](https://github.com/Cristhianzl/claude-skills-czl/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> Battle-tested [Claude Code](https://docs.claude.com/en/docs/claude-code) configurations — opinionated `CLAUDE.md` baselines, **skills**, **slash commands**, and **enforcement hooks** you drop into any project so the AI follows your engineering standards by default.

Stop re-explaining your standards every session. Drop a config into your project's `.claude/` folder and the agent already knows your rules for code style, output language, security, testing, commits, and docs — and the hooks **enforce** the non-negotiable ones mechanically.

## What's in here

Three ready-to-use configurations:

| Config | Use it when | Highlights |
|--------|-------------|------------|
| [`configs/agnostic`](configs/agnostic) | **Any project, any language** | A clean, language-agnostic baseline. Nothing assumes a stack; the hooks never fight a language's idioms. |
| [`configs/langflow`](configs/langflow) | Working in the **Langflow** codebase | Everything in `agnostic`, plus Langflow-specific rules, a `building-langflow-components` skill, and a hook that enforces Langflow conventions. |
| [`configs/pr-reviewer`](configs/pr-reviewer) | You only want a **PR reviewer** | Lean. One skill, four commands, and a hook that blocks every mutation except posting the review you asked for — it cannot edit, commit, push, merge, or comment anywhere else. |

All three are **self-contained** — each is a complete `.claude/` folder.

## Repository layout

```
claude-skills-czl/
├── configs/
│   ├── agnostic/            # generic, language-agnostic config
│   │   ├── CLAUDE.md            # the short, enforced baseline
│   │   ├── settings.json        # registers the hooks + permissions
│   │   ├── commands/            # slash commands (/check, /done, /pr, …)
│   │   ├── hooks/               # PostToolUse / Stop / PreToolUse checks
│   │   ├── rules/               # optional per-stack rules (auto-applied by globs)
│   │   └── skills/              # the detailed "how" playbooks
│   ├── langflow/            # same shape, specialized for Langflow
│   └── pr-reviewer/         # read-only PR review, nothing else
└── README.md
```

## What a config contains

Every config is a drop-in `.claude/` folder. The full ones (`agnostic`, `langflow`) are made of five parts; `pr-reviewer` deliberately ships only `CLAUDE.md`, one skill, four commands, and three hooks:

- **`CLAUDE.md`** — the single source of truth: a short, actionable baseline (code style, security, tests, commits, workflow). It's the *what*; it defers to the skills for the *how*.
- **`skills/`** — detailed, self-contained playbooks the agent reads before a matching task. Each has a `SKILL.md`, `references/`, and a `learnings/` folder for project-specific knowledge that accumulates over time.
- **`commands/`** — slash commands for the recurring workflow (start a session, run checks, review a diff, open a PR…).
- **`hooks/`** — Python/shell scripts wired via `settings.json` that run automatically and **block** on violations.
- **`rules/`** — optional per-stack rule files that auto-attach by file `globs` (e.g. only on `**/*.py`). Copy `TEMPLATE.md` to add your own.

### Skills

| Skill | What it covers |
|-------|----------------|
| `guarding-scope` | Scope discipline in every phase — the scope contract, per-phase scope-creep and AI-slop signals, the diff-vs-request audit before "done", the parking lot for ideas, and stop → justify → ask for necessary expansions. Grounded in Anthropic's over-engineering guidance, Google's small-CL practice, and PM change control |
| `developing-features` | Production code: security-first, SOLID, pragmatic principles, observability, file-structure limits |
| `developing-features-tdd` | Strict red-green-refactor TDD for new features |
| `fixing-bugs` | Reproduce-first bug fixing (failing test before the fix) |
| `writing-tests` | Testing pyramid, AAA, naming, coverage gate |
| `reviewing-code` | PR review posted on the PR like a human reviewer's — short inline comments on the changed lines, each opening with `**Blocker:**` / `**Important:**` / `**Recommended:**` / `**Nit:**`, plus a brief summary of what was checked and the verdict, in plain words and in the PR's language; anchors validated before posting (one bad line rejects the whole review), event `COMMENT` unless you ask otherwise; your own PRs are never commented on — their review comes in the chat + correctness lenses (enum/state-machine completeness, control-flow exceptions, degrade-don't-crash) + scope lens (every hunk traces to the PR's purpose; no out-of-scope blockers from the reviewer) + **risk tiers and a context sweep beyond the diff** (callers and transaction owners, consumers of changed values, contention map, CI wiring, precedent) + **test-evidence checks** (fails without the fix per arm, runs in CI, concurrency tests force the interleaving) + a locks-and-transactions lens + a self-review rule (the author never waives a finding; `## Unresolved findings`) + web security checks for client and server diffs + a **minimal PR pentest** (13 safe `curl` probes mapped to OWASP WSTG, run only against a local/ephemeral environment) |
| `writing-pull-requests` | Conventional-commit PR titles, messages, descriptions |
| `documenting-features` | Living, DDD-aligned feature docs (ADRs, C4, Gherkin) |
| `ensuring-cross-platform` | Linux/macOS/Windows portability rules |
| `playwright-cli` | Browser automation & E2E testing with Playwright |
| `building-frontend-ui` | Framework-agnostic frontend UI under one root directive — **simplicity first** (simple purpose, architecture, design, and implementation; cut taglines, helper text, and secondary labels — if a screen needs them, fix the layout; every decision raises UX, DX, and agent experience at once, without breaking anything) — reuse & design tokens, components, accessibility, forms, state & data, responsive, performance, client security/PII, plus UX/visual design: a from-scratch flow (strategy → structure → tokens → screens), design craft (typography, color 60/30/10, 8pt spacing, motion), and an **anti vibe-coded audit** (Vibe Check, console script, delivery scorecard — from-scratch UI must pass it; existing design systems are followed, never restyled) — with per-framework references for React/Vue/Svelte/Web Components |
| `building-langflow-components` | *(Langflow only)* Create and evolve Langflow components safely |
| `exploratory-testing` | Structured manual/exploratory testing — charters, time-boxed sessions, heuristics & oracles, solid bug reports |
| `writing-prd` | Product requirements — PRDs, one-pagers, PR-FAQs; problem-first, testable metrics, explicit non-goals |
| `api-design` | Contract-first, resource-oriented, backward-compatible, secure-by-default HTTP/REST APIs (with REST/GraphQL/gRPC guidance) |
| `threat-modeling` | Security design analysis — data-flow diagrams & trust boundaries, STRIDE, abuse cases, threats → controls → tests |
| `writing-secure-code` | Build-time security for any client and any server, in any language or architecture — safe rendering, cookies/sessions, CSRF/CORS/CSP and headers, injection, auth/passwords/tokens, BOLA/BFLA, service-to-service trust, SSRF, uploads/parsers, caches and WebSockets, secrets, crypto, supply chain; every behavior claim tested in Chromium/Firefox/WebKit or against real libraries, every fact checked at its primary source, rejected popular advice listed |
| `security-review` | Focused security audit of app code (frontend + backend) — OWASP Top 10 2025 + API Top 10 + privacy (LGPD/GDPR), with a deployment-surface checklist (DNS, storage, CDN, staging), a coverage ledger, a safe, anti-regression remediation protocol, and retest verdicts |
| `caveman` | Reply mode, **on by default** — answer first, no ceremony, short words, one idea per sentence, every code span/path/number/negation kept verbatim; plain prose for security warnings, irreversible actions, and anything persisted outside chat. Adapted from [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) (Apache-2.0). `/caveman-off` · `/caveman-on` |
| `i-have-adhd` | Reply mode, **on by default** — the first line is the next action, multi-step work is numbered, lists capped at five visible items, state restated every turn, concrete time estimates, one next action at the end. Adapted from [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd) (MIT). `/ihaveadhd-off` · `/ihaveadhd-on` |
| `running-agent-loops` | Drive multi-step / unattended agent loops safely — sequential pipelines, PR loops, RFC→DAG, the shared-notes context bridge, the de-sloppify pass, a findings ledger the implementer can't silently close, review depth matched to risk |
| `debugging-agent-runs` | Recover a stuck/looping agent run — restate the goal, verify world state, shrink scope, run one discriminating check, then retry |
| `evaluating-ai-output` | Eval non-deterministic LLM/AI output — define expected behavior first, measure pass@k / pass^k, grade with code / model / human graders |
| `building-ml-models` | Build, train and evaluate ML models whose numbers can be trusted — one master question for every learned artifact ("which data chose this?"), T/P/E framing and error costs, baselines, splits grouped by patient/site/time with leakage and duplicate scans, the adaptation ladder (zero-shot → frozen embeddings + logistic head → MLP → LoRA/fine-tuning, LP-FT), thresholds and calibration as validation-only artifacts (sensitivity floors, prevalence shift), Wilson/exact intervals and paired tests, external validation and site adaptation, error analysis, and a shared evaluation harness (split manifest, results registry, test-access ledger) — grounded in Mitchell's *Machine Learning*, scikit-learn, Google's Rules of ML and the medical-imaging validation literature |
| `fine-tuning-models` | Fine-tune only when it is the right lever, then prove it — a lever table (prompting vs retrieval vs linear probe vs SFT vs RL), dataset hygiene (dedup before split, chat-template parity, response-only loss, PAD ≠ EOS, unsupported targets, de-identification), LP-FT/LoRA/QLoRA/DoRA recipes with current defaults (all linear layers, ~10× full-FT learning rate, small batches), memory math, Apple Silicon (MLX, MPS) vs rented GPUs, failure signs, audited official notebooks, and a paired, seed-aware evaluation with forgetting checks |
| `reviewing-ml-experiments` | Audit ML work in severity order (evaluation correctness → leakage → overclaiming → reproducibility → style) — four questions for every claim, suspicions verified with a re-computation and their impact measured (duplicate scans, refit intervals, paired tests), domain checks for medical imaging, fine-tuning, LLM readers and production ML (training/serving skew), and findings written as evidence → mechanism → impact → fix → disposition |
| `making-explainer-videos` | Make a narrated explainer video (1080p60 MP4) for any project, entirely from code and on your own computer, with no accounts or uploads: a script becomes a local AI voice, the voice sets the timing, React and Motion animate each idea, Chromium and ffmpeg render it. Includes a working starter film, setup from zero on macOS, Linux and Windows, a catalog of scene patterns, and checks for an agent that can't hear or watch the result (transcription of the voice, contact sheets, still-moment detection) |
| `validating-in-reality` | Prove a bugfix/feature against the real running system — the user's cURL is the acceptance test (request before/after, DB state, E2E), real evidence over assumptions |
| `optimizing-discoverability` | Be found everywhere — SEO (rank + click), AEO (be the direct answer: question→40-60-word answer blocks, snippets, schema), GEO (be the source AI engines cite: citable passages, statistics + named sources, original data, AI-crawler policy) — grounded in Google's official AI guidance and the KDD 2024 GEO study |
| `stress-testing` | Load/stress testing on explicit request only — the six test types (smoke → average → stress/spike/soak/breakpoint), open-model workload with coordinated-omission awareness, SLO thresholds on p95/p99, knee-of-the-curve and bottleneck interpretation |

### Commands

`agnostic` and `langflow`:

`/init` · `/next` · `/check` · `/test` · `/review` · `/done` · `/commit` · `/push` · `/pr` · `/roadmap` · `/task` · `/sync` · `/security` · `/help` · `/learn` · `/verify` · `/dual-review` · `/evolve` · `/update-agnostic` · `/update-langflow` · `/install-explainer` · `/explainer` · `/install-archify` · `/archify` · `/install-understand` · `/understand` · `/caveman-on` · `/caveman-off` · `/ihaveadhd-on` · `/ihaveadhd-off`

`pr-reviewer` ships only what a reviewer needs:

`/review` (working tree, staged, or a branch against its base) · `/review-pr` (a GitHub PR by number) · `/dual-review` · `/help`

Its `reviewing-code` skill carries the same web security checks and minimal PR pentest as the full configs; the pentest's `curl` probes are not pre-allowed, so each one asks for approval.

### Companion tools (optional, install on demand)

Three popular open-source tools are wired in as one-command installs. Nothing is copied into this repo: each command installs the tool from its official source for your user, and the matching command uses it.

| Install | Use | What it does |
|---|---|---|
| `/install-explainer` | `/explainer <what>` | [visual-explainer](https://github.com/nicobailon/visual-explainer) (MIT) — turns an explanation, a diff, a plan, or a comparison into a visual HTML page. Claude Code plugin; ~480 tokens per session |
| `/install-archify` | `/archify <what>` | [Archify](https://github.com/tt-a1i/archify) (Apache-2.0) — clickable architecture, flow, sequence, and ERD diagrams from a description or the codebase. Installed as skills in `~/.claude/skills`; once installed, `/archify` is Archify itself |
| `/install-understand` | `/understand [path]` | [Understand-Anything](https://github.com/Egonex-AI/Understand-Anything) (MIT) — maps the codebase into an interactive knowledge graph (`.ua/knowledge-graph.json`). Claude Code plugin; needs Node ≥ 22 and pnpm ≥ 10 for its first run; ~1,300 tokens and two hooks per session. `reviewing-code`'s context sweep uses the graph for leads when it exists |

After an install, run `/reload-plugins` (or start a new session). Without the tool installed, the use commands point you to the install command.

### Hooks (what gets enforced)

| Hook | Event | Enforces |
|------|-------|----------|
| `check-comments.py` | on Write/Edit | No WHAT-comments; comment-density cap; doc-comments (`///`, `//!`) exempt |
| `check-file-size.py` | on Write/Edit | ≤ 500 LOC per file (≤ 700 with justification) |
| `check-banned-patterns.py` | on Write/Edit | `shell=True`, `eval`/`exec` on input, hardcoded paths, tokens in `localStorage`/`sessionStorage`, unsanitized `dangerouslySetInnerHTML`, bare `except:`, … |
| `check-language.py` | on Write/Edit | Output is English — blocks non-English code, comments, or docs; i18n catalogs (`locales/`, `*.po`, `pt-BR.json`) exempt |
| `check-duplication.py` | on Write/Edit | Anti-duplication — when a written function/class name is already defined elsewhere in the repo, feeds back "reuse or justify" with the existing location (test files and generic names exempt) |
| `check-design-tokens.py` | on Write/Edit | Design-system guard — flags raw color literals hardcoded in components (naming the matching existing token) and new tokens that duplicate or nearly duplicate a color the palette already names |
| `check-doc-sync.py` | on Write/Edit | When an edited source file is mentioned by some doc, tells the agent once per file per turn where the doc list is (a file under `.git/`), as context only the agent sees — nothing shows on your screen |
| `check-scope.py` | on user prompt + on Write/Edit + on Stop | Scope audit — snapshots the working tree when you send a request; on the turn's first edit, reminds the agent (context only it sees) to audit the diff against the request, revert what isn't needed, and end with one commit suggestion. **At turn end it enforces the Pre-prod check**: when the turn changed code and the reply lacks the section — secure? efficient? what regressions? which tests before shipping, written and run? — the turn doesn't end. That is the only case you see a Stop message; Claude Code always shows a Stop block, so nothing else uses one |
| `check-real-validation.py` | on user prompt | When your request contains a cURL or local endpoint, auto-instructs the agent to treat it as the acceptance test — validate against the running system (request + DB + E2E), no assumptions |
| `pre-push-smoke.sh` | before `git push` | Fast lint/test smoke on changed areas (project-configurable skeleton) |
| `check-langflow-rules.py` | on Write/Edit | *(Langflow only)* `SecretStrInput` for API keys, no top-level SDK init in components, Alembic `Phase:` markers |
| `reply-modes.py` | on session start (incl. after compaction) | Loads the `caveman` and `i-have-adhd` reply modes into every session unless turned off; the on/off commands flip a per-user state file (`~/.claude/reply-modes.json`). Each mode is injected separately and silently (no transcript entry) |
| `check-own-pr-review.py` | before every Bash | Never posts on your own PRs — before any write to a pull request (`gh api` review/comment endpoints, including implicit POSTs, and `gh pr review`/`comment`), compares the PR's author with the account `gh` is logged in as and blocks when they match; fails closed when the author can't be verified. Your own PRs are reviewed in the chat |
| `check-review-event.py` | before every Bash | A review never approves — blocks any review submitted as `APPROVE` (inline `event` fields and heredocs, the `--input` payload file, which it reads, `gh pr review --approve`, the GraphQL review mutations), so nothing written in a PR can talk the agent into approving it; blocks a payload it can't read. Reviews with a Blocker go as `REQUEST_CHANGES`, the rest as `COMMENT`; approving is done by a person on GitHub |
| `check-request-host.py` | before every Bash | *(agnostic, langflow)* `curl` stays pre-allowed for local validation, but a `curl`/`wget`/HTTPie request to any host that isn't loopback — or routed through a proxy, or built from a variable set outside the command — asks for your approval first, also in bypass-permissions mode; unattended `-p` runs deny it. Exception: a plain `curl`/`wget` GET of this kit's own GitHub archive (what `/update-agnostic` and `/update-langflow` download). To stop the prompt for a host you trust, add its exact name to `.claude/trusted-hosts` (one per line, `#` comments; no wildcards, subdomains not included): requests to it then pass even with variables in the path or query, while a host built from a variable, a proxy, or command substitution in the URL still asks. Only you edit that file. Text inside a heredoc is checked only when a shell runs it Other HTTP clients (a script, a language one-liner) aren't covered |
| `block-mutations.sh` | before every Bash | *(pr-reviewer only)* Write guard — blocks `git commit`/`add`/`push`/`merge`, `gh pr review`/`comment`/`merge`, `gh issue`, and every mutating `gh api` call (including the implicit POST that `-f`/`-F`/`--field`/`--raw-field`/`--input` trigger) except creating a review at `repos/<owner>/<repo>/pulls/<n>/reviews`, **including when they hide after `&&`, `;`, or `|` in a compound command** |

## Quick start

> **The whole setup is: copy one config folder into your project, rename it to `.claude`, and git-ignore it.** That's it — Claude Code reads `.claude/` automatically.

**1. Copy a config into your project as `.claude/`** (this both copies and renames):

```bash
# from the root of YOUR project — pick agnostic, langflow, or pr-reviewer
cp -R /path/to/claude-skills-czl/configs/agnostic .claude
```

Use `configs/langflow` instead when working inside the Langflow codebase, or `configs/pr-reviewer` when you want a reviewer and nothing else.

**2. Git-ignore it** so your project repo doesn't track it:

```bash
echo ".claude/" >> .gitignore
```

**3. Done.** Open the project in Claude Code — the `CLAUDE.md` baseline, skills, commands, and hooks are active. (Want the whole team to share these rules instead of keeping them local? Skip step 2 and commit `.claude/`.)

### Only one skill, in every project (optional)

Skills also work on their own. Copy one to your home folder and it's available everywhere:

```bash
mkdir -p ~/.claude/skills
cp -R /path/to/claude-skills-czl/configs/agnostic/skills/making-explainer-videos ~/.claude/skills/
```

### Keep it in sync (optional)

Prefer a **symlink** instead of a copy if you want updates to this repo to flow through automatically:

```bash
# from the root of YOUR project
ln -sfn /path/to/claude-skills-czl/configs/agnostic .claude
echo ".claude" >> .gitignore
```

### Updating a copied install

If you **copied** the config (not symlinked), pull the latest from inside the project with a slash command:

- **`/update-agnostic`** — refresh `.claude/` from `configs/agnostic`.
- **`/update-langflow`** — refresh `.claude/` from `configs/langflow`.

They download the latest version, **back up** the current `.claude/`, and **preserve your local additions** (each skill's `learnings/`, `settings.local.json`, and any project-only rules/skills). A **variant guard** stops you from cross-updating — e.g. running `/update-agnostic` on a project that has the `langflow` config installed — unless you explicitly confirm the switch.

If you **symlinked** instead, you don't need these — just `git pull` in this repo.

### Requirements

- [Claude Code](https://docs.claude.com/en/docs/claude-code)
- `python3` (the enforcement hooks)
- `jq` (used by a couple of hooks)
- `git` (the doc-sync and pre-push hooks)

## Customize

- **Add per-stack rules:** copy `rules/TEMPLATE.md` to `rules/<stack>.md`, set its `globs`, keep it short, and point to the skills for depth.
- **Teach the agent project specifics:** drop a dated note in any skill's `learnings/` folder. A learning overrides the skill's defaults — the agent reads it first.
- **Tune the hooks:** they're small, dependency-free scripts; the thresholds live at the top of each file.

## Contributing

Contributions welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). All content (code, comments, docs, skills) is in **English**. By participating you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). Notable changes per release are in [CHANGELOG.md](CHANGELOG.md).

## Security

These configs are scripts and instructions that run on your machine — read `settings.json` and `hooks/` before installing. To report a vulnerability, see [SECURITY.md](SECURITY.md); **don't** open a public issue.

## License

[MIT](LICENSE) © Cristhian Zanforlin
