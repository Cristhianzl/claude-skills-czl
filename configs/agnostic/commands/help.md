---
description: List the available commands
---

# /help

## Session

|Command|What it does|
|-------|---------|
|`/init`|Session briefing (branch, phase, next tasks)|
|`/check`|Health check (lint + tests on the changed areas)|
|`/test`|Runs tests for the modified files|
|`/review`|Review the diff against the rules|

## Deliver

|Command|What it does|
|-------|---------|
|`/commit [msg]`|Lint + tests + commit|
|`/done [msg]`|Review + check + commit|
|`/push`|Push the current branch|
|`/pr [title]`|Create a PR on GitHub, then review it|

## Reply modes (on by default)

|Command|What it does|
|-------|---------|
|`/caveman-off` · `/caveman-on`|Terse replies: answer first, no ceremony, every technical fact kept|
|`/ihaveadhd-off` · `/ihaveadhd-on`|Next action first, numbered steps, short lists, restated state|

## Companion tools

|Command|What it does|
|-------|---------|
|`/install-explainer`|Install visual-explainer (visual HTML explanations)|
|`/explainer <what>`|Explain something as a visual page|
|`/install-archify`|Install Archify (clickable diagrams)|
|`/archify <what>`|Diagram a system, flow, or schema|
|`/install-understand`|Install Understand-Anything (codebase knowledge graph)|
|`/understand [path]`|Build the graph, or explain one part of the code|

## Roadmap

|Command|What it does|
|-------|---------|
|`/roadmap`|Status of all phases|
|`/next`|Pick the next pending task|
|`/task [name]`|Mark a task as done|

## Project health

|Command|What it does|
|-------|---------|
|`/sync`|Check docs and configs vs code|
|`/security`|Security audit|

## Typical flow

```text
/init                  # start
/next                  # pick a task
... code ...
/done "feat: ..."      # finalize
/push                  # send
/pr                    # open PR + review it
```
