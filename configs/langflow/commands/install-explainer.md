---
description: Install visual-explainer (nicobailon/visual-explainer) — turns explanations, diffs, and plans into visual HTML pages; then use /explainer
allowed-tools: Bash
---

# /install-explainer

Install the **visual-explainer** Claude Code plugin for this user (every project on this machine).

1. **Already installed?** Run `claude plugin list --json` and look for an entry whose `id` is `visual-explainer@visual-explainer-marketplace` with `scope: "user"` and `enabled: true`. If it's there, say so in one line and stop. An install at another scope (one project only) doesn't count: go on and install it for the user.
2. **Install** (two commands, run in order; stop and report the error if either fails):

   ```bash
   claude plugin marketplace add nicobailon/visual-explainer
   claude plugin install visual-explainer@visual-explainer-marketplace --scope user
   ```

3. **Verify** with `claude plugin list --json` that the entry now exists and is enabled.
4. **Tell the user**, briefly:
   - Run `/reload-plugins` to load it in this session (only the user can run it), or start a new session.
   - Then use `/explainer <what to explain>`; the plugin's own commands are `/visual-explainer:<name>` (for example `/visual-explainer:diff-review`).
   - The first page it renders may install `playwright-core` into the plugin's folder, which its renderer uses to check the page.
   - It adds about 480 tokens to every session. To remove it: `claude plugin uninstall visual-explainer@visual-explainer-marketplace`.
