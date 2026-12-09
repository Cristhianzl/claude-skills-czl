---
description: Diagram a system, flow, or schema with Archify (installs it first if it isn't installed yet)
argument-hint: "<what to diagram>"
---

# /archify

This command runs only while the Archify skill is **not** installed — once `~/.claude/skills/archify` exists, Claude Code runs the real Archify skill for `/archify` instead of this file.

1. Tell the user in one line that Archify isn't installed yet, and ask whether to install it now.
2. If they say yes, follow `/install-archify` (the steps in `commands/install-archify.md`), then ask them to run `/reload-plugins` (or start a new session) and send `/archify $ARGUMENTS` again.
3. If they say no, stop.
