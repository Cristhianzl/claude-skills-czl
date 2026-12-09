---
description: Explain something as a visual HTML page with visual-explainer — a concept, a diff, a plan, an architecture, a comparison
argument-hint: "<what to explain>"
---

# /explainer

Explain `$ARGUMENTS` visually.

1. Check that the plugin is installed: `claude plugin list --json` has `visual-explainer@visual-explainer-marketplace` with `enabled: true`. If not, tell the user to run `/install-explainer` (then `/reload-plugins`) and stop.
2. If `$ARGUMENTS` is empty, ask in one line what to explain and stop.
3. Load the skill `visual-explainer:visual-explainer` with the Skill tool and follow it to produce the page for `$ARGUMENTS`. For a diff, a plan, a comparison, or a recap, its focused skills fit better: `visual-explainer:diff-review`, `visual-explainer:plan-review`, `visual-explainer:compare`, `visual-explainer:project-recap`.
4. Reply with the page's path and one sentence on what it shows.
