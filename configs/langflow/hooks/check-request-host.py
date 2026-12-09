#!/usr/bin/env python3
# Why: `curl` is pre-allowed so local validation runs without prompts, but a request to any other host (production, staging, a third party) must be approved by a person; this guard turns exactly those into a permission prompt.
from __future__ import annotations

import json
import os
import re
import shlex
import sys
from dataclasses import dataclass, field
from pathlib import Path, PurePath


@dataclass(frozen=True)
class Client:
    value_short: str
    value_long: frozenset[str]
    reroute: frozenset[str]
    info: frozenset[str]
    url_is_first_positional: bool = False


@dataclass
class ShellState:
    variables: dict[str, str | None] = field(default_factory=dict)
    proxied: bool = False
    trusted: frozenset[str] = frozenset()


CURL = Client(
    value_short="ACDEFHKPQTUXYbcdehmortuwxyz",
    value_long=frozenset({
        "--cacert", "--capath", "--cert", "--config", "--connect-timeout", "--connect-to", "--cookie", "--cookie-jar",
        "--data", "--data-ascii", "--data-binary", "--data-raw", "--data-urlencode", "--doh-url", "--dump-header",
        "--form", "--form-string", "--header", "--help", "--interface", "--json", "--keepalive-time", "--key",
        "--limit-rate", "--max-filesize", "--max-redirs", "--max-time", "--oauth2-bearer", "--output", "--output-dir",
        "--preproxy", "--proxy", "--proxy-header", "--proxy-user", "--range", "--referer", "--request", "--resolve",
        "--retry", "--retry-delay", "--retry-max-time", "--socks4", "--socks4a", "--socks5", "--socks5-hostname",
        "--stderr", "--trace", "--trace-ascii", "--unix-socket", "--upload-file", "--url", "--url-query", "--user",
        "--user-agent", "--variable", "--write-out",
    }),
    reroute=frozenset({
        "-x", "--proxy", "--preproxy", "--socks4", "--socks4a", "--socks5", "--socks5-hostname", "--resolve",
        "--connect-to", "--doh-url", "-K", "--config",
    }),
    info=frozenset({"-V", "--version", "-h", "--help", "-M", "--manual"}),
)
WGET = Client(
    value_short="ABDIOPQRTUXaeilotw",
    value_long=frozenset({
        "--accept", "--append-output", "--base", "--body-data", "--body-file", "--ca-certificate", "--certificate",
        "--connect-timeout", "--directory-prefix", "--dns-timeout", "--domains", "--execute", "--header",
        "--http-password", "--http-user", "--input-file", "--level", "--limit-rate", "--load-cookies", "--method",
        "--output-document", "--output-file", "--password", "--post-data", "--post-file", "--private-key", "--quota",
        "--read-timeout", "--referer", "--reject", "--save-cookies", "--timeout", "--tries", "--user", "--user-agent",
        "--wait",
    }),
    reroute=frozenset({"-i", "--input-file", "-e", "--execute"}),
    info=frozenset({"-V", "--version", "-h", "--help"}),
)
HTTPIE = Client(
    value_short="Aaops",
    value_long=frozenset({
        "--auth", "--auth-type", "--boundary", "--cert", "--cert-key", "--cert-key-pass", "--ciphers",
        "--default-scheme", "--format-options", "--max-redirects", "--output", "--pretty", "--print", "--proxy",
        "--session", "--session-read-only", "--ssl", "--style", "--timeout", "--verify",
    }),
    reroute=frozenset({"--proxy"}),
    info=frozenset({"--version", "-h", "--help"}),
    url_is_first_positional=True,
)
CLIENTS = {"curl": CURL, "wget": WGET, "http": HTTPIE, "https": HTTPIE}
SHELLS = {"bash", "sh", "zsh", "dash"}
KEYWORDS = {"{", "}", "!", "if", "then", "else", "elif", "do", "while", "until", "export", "local", "readonly"}
WRAPPERS = {
    "sudo": {"-u", "-g", "-p", "-C", "-D", "-U", "-h", "-r", "-t", "-T"},
    "env": {"-u", "-C", "-S", "--unset", "--chdir"},
    "xargs": {"-n", "-P", "-I", "-L", "-s", "-d", "-E", "-a", "--max-args", "--max-procs", "--delimiter", "--arg-file"},
    "nice": {"-n", "--adjustment"},
    "stdbuf": {"-i", "-o", "-e"},
    "timeout": {"-s", "-k", "--signal", "--kill-after"},
    "exec": {"-a"},
    "command": set(),
    "nohup": set(),
    "time": set(),
    "declare": set(),
    "typeset": set(),
}
SEPARATORS = {";", "&&", "||", "|", "|&", "&", "(", ")", ";;"}
SEPARATOR_RUN = re.compile(r"[();&|]+")
HTTP_METHODS = {"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"}
LOOPBACK_NAMES = {"localhost", "host.docker.internal", "0.0.0.0", "::1"}
LOOPBACK_V4 = re.compile(r"127(?:\.\d{1,3}){3}")
REDIRECT = re.compile(r"[<>&]*[<>][<>&]*")
ASSIGNMENT = re.compile(r"[A-Za-z_]\w*=.*", re.DOTALL)
PROXY_VARIABLE = re.compile(r"(?:all|https?|ftp)_proxy", re.IGNORECASE)
VARIABLE = re.compile(r"\$\{(\w+)\}|\$(\w+)")
HOST = re.compile(r"(?:[a-zA-Z][a-zA-Z0-9+.-]*://)?(?:[^@/?#]*@)?(\[[^\]]*\]|[^:/?#]*)")
CLIENT_WORD = re.compile(r"(?:^|[\s;&|(`'\"])(?:curl|wget|https?)\s")
HEREDOC = re.compile(r"<<-?[ \t]*(['\"]?)([A-Za-z_][A-Za-z0-9_]*)\1([^\n]*)\n.*?^[ \t]*\2[ \t]*$", re.S | re.M)
SHELL_WORD = re.compile(r"(?:^|[\s;&|(`])(?:\S*/)?(?:bash|sh|zsh|dash|ksh|eval|source|\.)(?=[\s;&|)]|$)")
MAX_DEPTH = 3
# Why: /update-agnostic and /update-langflow download this kit's own public archive; only a plain GET of that archive skips the prompt.
KIT_ARCHIVE = re.compile(r"https://github\.com/Cristhianzl/claude-skills-czl/archive(?:/[\w-]+(?:\.[\w-]+)*)+")
KIT_DOWNLOADERS = {"curl", "wget"}
TRUSTED_FILE = Path(".claude") / "trusted-hosts"
HOSTNAME = re.compile(r"[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+")
AUTHORITY = re.compile(r"(?:[a-zA-Z][a-zA-Z0-9+.-]*://)?([^/?#]*)")
SENDS_DATA = frozenset({
    "-d", "--data", "--data-ascii", "--data-binary", "--data-raw", "--data-urlencode", "-F", "--form", "--form-string",
    "--json", "-T", "--upload-file", "-X", "--request", "-H", "--header", "-u", "--user", "-b", "--cookie", "--url-query",
    "--post-data", "--post-file", "--body-data", "--body-file", "--method", "--http-user", "--password",
})


def expand(text: str, variables: dict[str, str | None]) -> str | None:
    unresolved: list[str] = []

    def substitute(match: re.Match[str]) -> str:
        value = variables.get(match.group(1) or match.group(2))
        if value is None:
            unresolved.append(match.group(0))
            return ""
        return value

    result = VARIABLE.sub(substitute, text)
    return None if unresolved else result


def host_of(url: str) -> str:
    match = HOST.match(url)
    return (match.group(1) if match else "").lower().rstrip(".").strip("[]")


def is_loopback(url: str, client: Client) -> bool:
    if client.url_is_first_positional and url.startswith(":"):
        return True
    host = host_of(url)
    if not host:
        return url.lower().startswith("file:")
    return host in LOOPBACK_NAMES or host.endswith(".localhost") or bool(LOOPBACK_V4.fullmatch(host))


def option_names(token: str, client: Client) -> tuple[set[str], bool, str | None] | None:
    if not token.startswith("-") or token == "-":
        return None
    if token.startswith("--"):
        name, has_value, value = token.partition("=")
        return {name}, name in client.value_long and not has_value, value if has_value else None
    names: set[str] = set()
    for index, char in enumerate(token[1:], start=1):
        names.add(f"-{char}")
        if char in client.value_short:
            rest = token[index + 1:]
            return names, not rest, rest or None
    return names, False, None


def parse_arguments(arguments: list[str], client: Client) -> tuple[list[str], set[str]]:
    positionals: list[str] = []
    flags: set[str] = set()
    index = 0
    while index < len(arguments):
        token = arguments[index]
        index += 1
        if token == "--":
            positionals.extend(arguments[index:])
            break
        parsed = option_names(token, client)
        if parsed is None:
            positionals.append(token)
            continue
        names, takes_next, attached = parsed
        flags |= names
        value = arguments[index] if takes_next and index < len(arguments) else attached
        index += 1 if takes_next else 0
        if "--url" in names and value is not None:
            positionals.append(value)
    return positionals, flags


def request_urls(positionals: list[str], client: Client) -> list[str]:
    if not client.url_is_first_positional:
        return positionals
    candidates = positionals[1:] if positionals and positionals[0].upper() in HTTP_METHODS else positionals
    return candidates[:1]


def is_kit_download(name: str, url: str, flags: set[str]) -> bool:
    return name in KIT_DOWNLOADERS and not flags & SENDS_DATA and bool(KIT_ARCHIVE.fullmatch(url))


def load_trusted(project: Path) -> frozenset[str]:
    try:
        lines = (project / TRUSTED_FILE).read_text(encoding="utf-8").splitlines()
    except OSError:
        return frozenset()
    hosts = (line.split("#", 1)[0].strip().lower().rstrip(".") for line in lines)
    return frozenset(host for host in hosts if HOSTNAME.fullmatch(host))


def is_trusted(url: str, trusted: frozenset[str]) -> bool:
    authority = AUTHORITY.match(url)
    if not trusted or not authority or "$" in authority.group(1) or "$(" in url or "`" in url:
        return False
    return host_of(url) in trusted


def check_client(name: str, arguments: list[str], state: ShellState) -> str | None:
    client = CLIENTS[name]
    positionals, flags = parse_arguments(arguments, client)
    if flags & client.info:
        return None
    if flags & client.reroute or state.proxied:
        return f"`{name}` routes the request through a proxy, a resolver override, or a file of options or URLs"
    urls = request_urls(positionals, client)
    if not urls:
        return f"`{name}` has no URL in the command, so its host can't be checked"
    for url in urls:
        if is_trusted(url, state.trusted):
            continue
        expanded = expand(url, state.variables)
        if expanded is None:
            return f"`{name}` builds its URL from a variable set outside this command, so its host can't be checked"
        if not is_loopback(expanded, client) and not is_kit_download(name, expanded, flags):
            return f"`{name}` sends a request to `{host_of(expanded) or expanded}`, which is not this machine"
    return None


def record_assignment(word: str, state: ShellState) -> None:
    name, _, value = word.partition("=")
    state.variables[name] = expand(value, state.variables)
    state.proxied = state.proxied or bool(PROXY_VARIABLE.fullmatch(name))


def skip_wrapper(words: list[str], index: int) -> int:
    name = PurePath(words[index]).name
    value_options = WRAPPERS[name]
    index += 1
    while index < len(words) and words[index].startswith("-"):
        index += 2 if words[index] in value_options else 1
    return index + 1 if name == "timeout" else index


def strip_prefix(words: list[str], state: ShellState) -> list[str]:
    index = 0
    while index < len(words):
        word = words[index]
        if ASSIGNMENT.fullmatch(word):
            record_assignment(word, state)
            index += 1
        elif word in KEYWORDS:
            index += 1
        elif PurePath(word).name in WRAPPERS:
            index = skip_wrapper(words, index)
        else:
            break
    return words[index:]


def shell_script(arguments: list[str]) -> str | None:
    for index, token in enumerate(arguments[:-1]):
        if re.fullmatch(r"-[a-zA-Z]*c", token):
            return arguments[index + 1]
    return None


def check_simple(words: list[str], state: ShellState, depth: int) -> str | None:
    words = strip_prefix(words, state)
    if not words:
        return None
    name = PurePath(words[0]).name
    if name in CLIENTS:
        return check_client(name, words[1:], state)
    if name in SHELLS:
        script = shell_script(words[1:])
        return check_command(script, state, depth + 1) if script else None
    if name == "eval":
        return check_command(" ".join(words[1:]), state, depth + 1)
    return None


def simple_commands(command: str) -> list[list[str]]:
    lexer = shlex.shlex(command.replace("\\\n", " ").replace("\n", " ; "), posix=True, punctuation_chars=True)
    lexer.whitespace_split = True
    lexer.commenters = ""
    commands: list[list[str]] = [[]]
    skip_target = False
    for token in lexer:
        if token in SEPARATORS or SEPARATOR_RUN.fullmatch(token):
            commands.append([])
            skip_target = False
        elif skip_target:
            skip_target = False
        elif REDIRECT.fullmatch(token):
            if commands[-1] and commands[-1][-1].isdigit():
                commands[-1].pop()
            skip_target = True
        else:
            commands[-1].append(token)
    return [words for words in commands if words]


def strip_heredocs(command: str) -> str:
    def replace(match: re.Match[str]) -> str:
        opener = command[command.rfind("\n", 0, match.start()) + 1:match.start()] + " " + match.group(3)
        body = match.group(0)
        runs = SHELL_WORD.search(opener) or (not match.group(1) and ("$(" in body or "`" in body))
        return body if runs else match.group(3)

    return HEREDOC.sub(replace, command)


def check_command(command: str, state: ShellState, depth: int = 0) -> str | None:
    if depth > MAX_DEPTH:
        return "the command nests shells too deeply to check its requests"
    try:
        commands = simple_commands(strip_heredocs(command))
    except ValueError:
        return "the command could not be parsed, so its request hosts can't be checked" if CLIENT_WORD.search(command) else None
    for words in commands:
        reason = check_simple(words, state, depth)
        if reason:
            return reason
    return None


def main() -> None:
    try:
        data = json.load(sys.stdin)
        command = data.get("tool_input", {}).get("command", "")
    except (json.JSONDecodeError, AttributeError):
        sys.exit(0)
    project = Path(os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or ".")
    state = ShellState(trusted=load_trusted(project))
    reason = check_command(command, state) if isinstance(command, str) and command else None
    if reason:
        print(json.dumps({
            "hookSpecificOutput": {
                "hookEventName": "PreToolUse",
                "permissionDecision": "ask",
                "permissionDecisionReason": f"{reason}. Requests outside localhost need a person's approval; to stop asking for a host you trust, add its exact name to {TRUSTED_FILE.as_posix()} (rules of engagement in reviewing-code/references/pr-pentest.md).",
            }
        }))
    sys.exit(0)


if __name__ == "__main__":
    main()
