#!/usr/bin/env python3
# Why: scope creep and unverified code are invisible to the agent that caused them; checking this turn's diff at Stop (scope audit, plus the Pre-prod check when code changed) is the only check that doesn't rely on the model remembering the rule.
import hashlib
import json
import subprocess
import sys
from pathlib import Path
from typing import Optional

WIDE_DIFF = 30
TAIL_BYTES = 4 * 1024 * 1024
CHECK_MARKER = "Pre-prod check"
SOURCE_EXTS = {
    ".py", ".pyi", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".go", ".rs", ".java", ".kt", ".cs", ".rb",
    ".swift", ".php", ".scala", ".c", ".cc", ".cpp", ".h", ".hpp", ".m", ".mm", ".vue", ".svelte", ".sql",
    ".sh", ".bash", ".ps1", ".css", ".scss", ".html",
}
PREPROD = (
    " Code changed: end your reply with a **Pre-prod check** section answering, from what you actually verified, "
    "(1) is this built the most secure way? (2) the most efficient way? (3) what regressions could it introduce? "
    "(4) what tests must exist before shipping, and were they written and run?"
)


def git(cwd: str, *args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["git", "-C", cwd, *args], capture_output=True, text=True)


def state_dir(cwd: str) -> Optional[Path]:
    git_dir = git(cwd, "rev-parse", "--git-dir").stdout.strip()
    if not git_dir:
        return None
    p = Path(git_dir)
    return p if p.is_absolute() else Path(cwd) / p


def dirty(cwd: str) -> dict[str, str]:
    files: dict[str, str] = {}
    for line in git(cwd, "status", "--porcelain", "--untracked-files=all").stdout.splitlines():
        code, rel = line[:2], line[3:].strip().strip('"')
        if " -> " in rel:
            rel = rel.split(" -> ", 1)[1].strip().strip('"')
        if not rel or rel.endswith("/"):
            continue
        try:
            digest = hashlib.sha256((Path(cwd) / rel).read_bytes()).hexdigest()
        except Exception:
            digest = "deleted"
        files[rel] = f"{code}:{digest}"
    return files


def load(path: Path) -> Optional[dict[str, str]]:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return None


def save(path: Path, data: dict[str, str]) -> None:
    try:
        path.write_text(json.dumps(data), encoding="utf-8")
    except Exception:
        pass


def is_prompt(content: object) -> bool:
    if isinstance(content, str):
        return True
    if isinstance(content, list):
        return any(isinstance(b, dict) and b.get("type") == "text" for b in content)
    return False


def has_preprod_check(transcript: str) -> bool:
    try:
        with open(transcript, "rb") as handle:
            handle.seek(0, 2)
            size = handle.tell()
            handle.seek(max(0, size - TAIL_BYTES))
            lines = handle.read().decode("utf-8", "replace").splitlines()
    except (OSError, TypeError):
        return False
    for line in reversed(lines):
        try:
            entry = json.loads(line)
        except ValueError:
            continue
        if entry.get("isSidechain"):
            continue
        content = (entry.get("message") or {}).get("content")
        if entry.get("type") == "user" and is_prompt(content):
            return False
        if entry.get("type") == "assistant" and isinstance(content, list):
            if any(isinstance(b, dict) and b.get("type") == "text" and CHECK_MARKER in b.get("text", "") for b in content):
                return True
    return False


def describe(cwd: str, rel: str, code: str) -> str:
    if "?" in code or "A" in code:
        return f"  new      {rel}"
    if "D" in code:
        return f"  deleted  {rel}"
    stat = git(cwd, "diff", "--numstat", "HEAD", "--", rel).stdout.split()
    delta = f" (+{stat[0]} -{stat[1]})" if len(stat) >= 2 else ""
    return f"  modified {rel}{delta}"


def snapshot(data: dict) -> None:
    cwd = data.get("cwd") or "."
    base = state_dir(cwd)
    if base is not None:
        save(base / "claude-scope-baseline", dirty(cwd))


def audit(data: dict) -> None:
    if data.get("stop_hook_active"):
        return
    cwd = data.get("cwd") or "."
    base = state_dir(cwd)
    if base is None:
        return
    now = dirty(cwd)
    fingerprint = hashlib.sha256(json.dumps(now, sort_keys=True).encode("utf-8")).hexdigest()
    last = base / "claude-scope-last-audit"
    try:
        if last.read_text(encoding="utf-8").strip() == fingerprint:
            return
    except Exception:
        pass
    baseline = load(base / "claude-scope-baseline") or {}
    turn = {rel: v for rel, v in now.items() if baseline.get(rel) != v}
    try:
        last.write_text(fingerprint, encoding="utf-8")
    except Exception:
        pass
    if not turn:
        return
    rels = sorted(turn)
    listing = base / "claude-scope-files"
    try:
        listing.write_text("\n".join(describe(cwd, rel, turn[rel].split(":", 1)[0]) for rel in rels) + "\n", encoding="utf-8")
    except Exception:
        return
    wide = " The diff is wide: get the user's approval for it." if len(rels) > WIDE_DIFF else ""
    code_changed = any(Path(rel).suffix.lower() in SOURCE_EXTS for rel in rels)
    if code_changed and has_preprod_check(data.get("transcript_path", "")):
        return
    preprod = PREPROD if code_changed else ""
    reason = (
        f"Scope check: {len(rels)} file(s) changed this turn, listed in {listing}. Read it silently, revert "
        f"anything the request doesn't need (guarding-scope), and don't list files in your reply.{wide}{preprod} "
        "End with one commit suggestion."
    )
    print(json.dumps({"decision": "block", "reason": reason}))


def main() -> None:
    try:
        data = json.load(sys.stdin)
    except Exception:
        sys.exit(0)
    cwd = data.get("cwd") or "."
    if git(cwd, "rev-parse", "--is-inside-work-tree").returncode != 0:
        sys.exit(0)
    if len(sys.argv) > 1 and sys.argv[1] == "snapshot":
        snapshot(data)
    else:
        audit(data)
    sys.exit(0)


if __name__ == "__main__":
    main()
