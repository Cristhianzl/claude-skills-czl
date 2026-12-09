---
description: Install Archify (tt-a1i/archify) — clickable architecture, flow, sequence, and ERD diagrams from a description or the codebase; then use /archify
allowed-tools: Bash
---

# /install-archify

Install the **archify** and **archify-pr** skills for this user (every project on this machine), the way Archify's README documents for Claude Code. Archify ships as skills, not as a Claude Code plugin.

1. **Already installed?** If `~/.claude/skills/archify/SKILL.md` exists, say so in one line and stop.
2. **Install** (needs Node.js; this downloads the skills from `archify.si`, Archify's official site):

   ```bash
   npx -y skills@latest add https://archify.si --skill archify --skill archify-pr --agent claude-code --global --copy --yes
   ```

   Stop and report the error if it fails.
3. **Verify** that `~/.claude/skills/archify/SKILL.md` and `~/.claude/skills/archify-pr/SKILL.md` exist.
4. **Tell the user**, briefly:
   - Run `/reload-plugins` or start a new session if `/archify` doesn't appear yet.
   - Then `/archify <what to diagram>` runs Archify directly (once the skill is installed it takes over the `/archify` name from this config's fallback command).
   - `archify-pr` offers a change diagram only for material diffs while preparing a PR.
   - To remove it: delete `~/.claude/skills/archify` and `~/.claude/skills/archify-pr`.
