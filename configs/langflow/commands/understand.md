---
description: Build or refresh the codebase knowledge graph with Understand-Anything, or explain one part of the code from it
argument-hint: "[path or file to explain]"
---

# /understand

Map the codebase with Understand-Anything.

1. Check that the plugin is installed: `claude plugin list --json` has `understand-anything@understand-anything` with `enabled: true`. If not, tell the user to run `/install-understand` (then `/reload-plugins`) and stop.
2. Pick the skill:
   - `$ARGUMENTS` names a file, function, or module that exists, and `.ua/knowledge-graph.json` (or the legacy `.understand-anything/knowledge-graph.json`) exists → load `understand-anything:understand-explain` with the Skill tool and explain that part.
   - Otherwise → load `understand-anything:understand` with the Skill tool and build or refresh the graph, passing `$ARGUMENTS` through (a directory or its flags such as `--full`). Before a first full run on a large repository, tell the user in one line that it reads the whole codebase and can use many tokens.
3. Follow the loaded skill. At the end, point to `/understand-anything:understand-dashboard` to explore the graph visually.
