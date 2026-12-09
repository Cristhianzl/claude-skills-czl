#!/usr/bin/env python3
# Why: the reply modes are on by default, so their rules must reach every session (and survive compaction) without the user invoking anything; the on/off commands only flip a small per-user state file.
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

MODES = ("caveman", "i-have-adhd")
OFF_COMMAND = {"caveman": "/caveman-off", "i-have-adhd": "/ihaveadhd-off"}
MAX_CONTEXT = 9500


def state_file() -> Path:
    override = os.environ.get("CLAUDE_REPLY_MODES_FILE")
    return Path(override) if override else Path.home() / ".claude" / "reply-modes.json"


def load_state() -> dict[str, bool]:
    try:
        data = json.loads(state_file().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        data = {}
    return {mode: bool(data.get(mode, True)) for mode in MODES}


def save_state(state: dict[str, bool]) -> None:
    path = state_file()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")


def skill_body(mode: str) -> str | None:
    root = Path(os.environ.get("CLAUDE_PROJECT_DIR") or ".")
    try:
        text = (root / ".claude" / "skills" / mode / "SKILL.md").read_text(encoding="utf-8")
    except OSError:
        return None
    return re.sub(r"\A---\n.*?\n---\n", "", text, count=1, flags=re.S).strip()


def inject(mode: str) -> None:
    if not load_state().get(mode):
        return
    body = skill_body(mode)
    if not body:
        return
    header = f"Reply mode `{mode}` is ON (turn off: {OFF_COMMAND[mode]}). Follow these rules in every reply:\n\n"
    context = (header + body)[:MAX_CONTEXT]
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": context}}))


def set_mode(mode: str, value: str) -> None:
    state = load_state()
    state[mode] = value == "on"
    save_state(state)
    print(f"{mode}: {'on' if state[mode] else 'off'} (saved in {state_file()})")


def main() -> None:
    args = sys.argv[1:]
    if len(args) == 2 and args[0] == "inject" and args[1] in MODES:
        try:
            sys.stdin.read()
        except OSError:
            pass
        inject(args[1])
    elif len(args) == 3 and args[0] == "set" and args[1] in MODES and args[2] in ("on", "off"):
        set_mode(args[1], args[2])
    elif args == ["status"]:
        print(json.dumps(load_state()))
    else:
        sys.stderr.write("usage: reply-modes.py inject <mode> | set <mode> on|off | status\n")
        sys.exit(1)
    sys.exit(0)


if __name__ == "__main__":
    main()
