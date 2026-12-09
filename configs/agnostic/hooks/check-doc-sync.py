#!/usr/bin/env python3
# Why: a Stop block is always shown to the user, so the doc reminder rides on the edit itself as PostToolUse context, which only the agent sees.
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

DOC_EXTS = {".md", ".mdx", ".rst", ".adoc"}
DOC_NAME_HINTS = ("readme", "changelog", "contributing", "architecture")
DOC_DIRS = {"docs", "documentation", "doc"}
SOURCE_EXTS = {
    ".py", ".pyi", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".go", ".rs",
    ".java", ".kt", ".cs", ".rb", ".swift", ".php", ".scala", ".c", ".cc",
    ".cpp", ".h", ".hpp", ".m", ".mm", ".vue", ".svelte", ".sql",
}
DOC_PATHSPECS = ("*.md", "*.mdx", "*.rst", "*.adoc", "*README*", "*CHANGELOG*")
MAX_READ = 256 * 1024
MAX_DOCS = 4000


def is_doc(rel: str) -> bool:
    p = Path(rel)
    if {x.lower() for x in p.parts} & DOC_DIRS:
        return True
    if p.suffix.lower() in DOC_EXTS:
        return True
    return any(h in p.name.lower() for h in DOC_NAME_HINTS)


def is_source(rel: str) -> bool:
    return Path(rel).suffix.lower() in SOURCE_EXTS


def git(cwd: str, *args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["git", "-C", cwd, *args], capture_output=True, text=True)


def changed_paths(cwd: str) -> list[str]:
    paths = []
    for line in git(cwd, "status", "--porcelain").stdout.splitlines():
        rel = line[3:].strip().strip('"')
        if " -> " in rel:
            rel = rel.split(" -> ", 1)[1].strip().strip('"')
        if rel and not rel.endswith("/"):
            paths.append(rel)
    return paths


def all_doc_files(cwd: str) -> list[str]:
    res = git(cwd, "ls-files", "-z", "--", *DOC_PATHSPECS)
    return [p for p in res.stdout.split("\0") if p][:MAX_DOCS]


def topic_from(source: list[str]) -> tuple[set[str], set[str]]:
    tokens, dirs = set(), set()
    for rel in source:
        p = Path(rel)
        tokens.add(rel.lower())
        if len(p.name) >= 5:
            tokens.add(p.name.lower())
        parent = p.parent.as_posix()
        if parent not in ("", "."):
            dirs.add(parent)
    return tokens, dirs


def git_dir(root: str) -> Path | None:
    out = git(root, "rev-parse", "--git-dir").stdout.strip()
    if not out:
        return None
    p = Path(out)
    return p if p.is_absolute() else Path(root) / p


def first_reminder_this_turn(state_dir: Path, rel: str) -> bool:
    try:
        turn = str((state_dir / "claude-scope-baseline").stat().st_mtime_ns)
    except OSError:
        turn = "none"
    state_file = state_dir / "claude-doc-sync-state"
    try:
        state = json.loads(state_file.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        state = {}
    seen = state.get("files", []) if isinstance(state, dict) and state.get("turn") == turn else []
    if rel in seen:
        return False
    try:
        state_file.write_text(json.dumps({"turn": turn, "files": [*seen, rel]}), encoding="utf-8")
    except OSError:
        return False
    return True


def related_docs(root: str, rel: str) -> list[str]:
    touched = {p for p in changed_paths(root) if is_doc(p)}
    tokens, source_dirs = topic_from([rel])
    related = []
    for doc in all_doc_files(root):
        if doc in touched:
            continue
        if Path(doc).parent.as_posix() in source_dirs:
            related.append(doc)
            continue
        try:
            text = (Path(root) / doc).read_text(encoding="utf-8", errors="ignore")[:MAX_READ].lower()
        except OSError:
            continue
        if any(tok in text for tok in tokens):
            related.append(doc)
    return related


def repo_relative(cwd: str, file_path: str) -> tuple[str, str] | None:
    root = git(cwd, "rev-parse", "--show-toplevel").stdout.strip()
    if not root or not file_path:
        return None
    try:
        rel = Path(file_path).resolve().relative_to(Path(root).resolve()).as_posix()
    except (OSError, ValueError):
        return None
    return root, rel


def main() -> None:
    try:
        data = json.load(sys.stdin)
    except ValueError:
        sys.exit(0)
    file_path = (data.get("tool_input") or {}).get("file_path") or ""
    if not is_source(file_path):
        sys.exit(0)
    located = repo_relative(data.get("cwd") or ".", file_path)
    state_dir = git_dir(located[0]) if located else None
    if not located or state_dir is None or not first_reminder_this_turn(state_dir, located[1]):
        sys.exit(0)
    root, rel = located
    related = related_docs(root, rel)
    if not related:
        sys.exit(0)
    list_dir = state_dir / "claude-doc-sync"
    list_file = list_dir / (re.sub(r"[^\w.-]", "_", rel) + ".txt")
    try:
        list_dir.mkdir(exist_ok=True)
        list_file.write_text("\n".join(related) + "\n", encoding="utf-8")
    except OSError:
        sys.exit(0)
    note = (
        f"Docs: {len(related)} doc(s) may mention {rel}, listed in {list_file}. Before ending, read it silently and "
        "update only the docs this change made wrong; don't mention the rest."
    )
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PostToolUse", "additionalContext": note}}))
    sys.exit(0)


if __name__ == "__main__":
    main()
