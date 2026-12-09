---
description: Install Understand-Anything (Egonex-AI/Understand-Anything) — maps a codebase into an interactive knowledge graph; then use /understand
allowed-tools: Bash
---

# /install-understand

Install the **Understand-Anything** Claude Code plugin for this user (every project on this machine).

1. **Already installed?** Run `claude plugin list --json` and look for an entry whose `id` is `understand-anything@understand-anything` with `scope: "user"` and `enabled: true`. If it's there, say so in one line and stop. An install at another scope (one project only) doesn't count: go on and install it for the user.
2. **Check its prerequisites.** Its first `/understand` run builds the plugin and needs **Node.js ≥ 22** and **pnpm ≥ 10** (`node --version`, `pnpm --version`). If either is missing or older, tell the user what to install (pnpm can come from `corepack enable pnpm`) and ask before installing anything on the system. Installing the plugin itself can go ahead either way.
3. **Install** (two commands, run in order; stop and report the error if either fails):

   ```bash
   claude plugin marketplace add Egonex-AI/Understand-Anything
   claude plugin install understand-anything@understand-anything --scope user
   ```

   The installer may note that the plugin's packages weren't installed because it uses a pnpm lockfile. That's expected: `/understand` builds them on its first run.
4. **Verify** with `claude plugin list --json` that the entry now exists and is enabled.
5. **Tell the user**, briefly:
   - Run `/reload-plugins` to load it in this session (only the user can run it), or start a new session.
   - Then run `/understand` in a project to build its graph (saved to `.ua/knowledge-graph.json`). The first run reads the whole codebase and can use many tokens on a large repo.
   - The plugin's other commands are `/understand-anything:<name>` (for example `/understand-anything:understand-explain <file>`, `/understand-anything:understand-dashboard`).
   - It adds about 1,300 tokens and two hooks to every session. To remove it: `claude plugin uninstall understand-anything@understand-anything`.
