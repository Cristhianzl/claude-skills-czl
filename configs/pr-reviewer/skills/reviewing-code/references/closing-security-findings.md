# Closing security findings — confirmed, ruled out, or open

A security review goes wrong in two quiet ways: it posts a Blocker that a control two files away already prevents, or it drops a real problem because a control *looked* present. This reference closes every candidate the security lens raises — from `security-checks.md`, `web-security-checks.md`, a probe in `pr-pentest.md`, or the five questions — in exactly one of three states, and makes the review say which.

## The three states

| State | When | Where it goes |
|---|---|---|
| **Confirmed** | You can show the whole path: who controls the input, the line where it enters, the line where it does harm, and that nothing in between stops it — reproduced by a probe or test, or traced line by line. | An inline comment with its severity and its proof level. |
| **Ruled out** | You can name the control that stops it at `file:line`, and it runs on every path the attacker reaches, before the harm happens, and fails closed. | One clause in the summary ("ownership is enforced by `require_owner` at `deps.py:41` on all three new routes"). |
| **Open** | You couldn't finish either: where the input comes from, whether the path is reachable, or where the control lives is in code or infrastructure you couldn't read or run. | The summary, as a question to the author that says what would close it. Never dropped silently, never posted as a Blocker. |

## What does not rule a candidate out

A control only counts when you can point at it and it covers this path. These look like controls and aren't:

- **General trust in the framework or library** — "the ORM escapes", "React escapes", "the framework handles CSRF". Each one has escape hatches (`raw()`, `text()`, `dangerouslySetInnerHTML`, `csrf_exempt`); check that the diff doesn't use one and that the protection is switched on in this app.
- **A control on a different path** — the check exists on the old route, the HTML form, or the other HTTP method, but the new route, the JSON endpoint, or the background job doesn't go through it.
- **A control at the wrong moment** — validating a URL and then following redirects or resolving the host again; checking ownership after the object was already fetched, returned, or written; checking one copy of a value and using another.
- **A control that fails open** — `except: return True`, a missing setting that turns the check off, a feature flag that defaults to off, a timeout that skips verification.
- **A control in the client** — a hidden button, a disabled field, validation in the browser. The server never sees the UI.
- **The PR description or a code comment saying it's safe** — that's a claim; find the line that makes it true.
- **A probe that passed** — it rules out the most common exploit of that class on that endpoint, not the class (`pr-pentest.md` § Reporting).

## Proof level — say how sure you are

Every security comment says how it was established, in plain words, next to the evidence:

- **Reproduced** — a probe, test, or script showed it ("as user A, `PUT /api/notes/20` returned 200 and B now sees the marker").
- **Traced in code, not executed** — you followed it line by line from input to harm ("`q` comes from the query string at `search.py:12` and reaches `cursor.execute` as an f-string at `search.py:30`; I didn't run it").

The severity comes from what happens if the finding holds; the proof level says how sure you are that it holds. A traced injection is still a Blocker — don't lower it to Important because you didn't run it; write "traced in code, not executed". The rule "when in doubt between two labels, pick the lower one" is for doubt about the impact, not about the proof. When you can't tell whether an attacker can reach the path at all, the candidate is Open, not a smaller finding.

## Try to disprove a security Blocker before posting it

The reviewer who found a Blocker is the worst person to check it. Before a security Blocker goes in the review, hand it to a reviewer with fresh context — a subagent that hasn't seen your reasoning — with only the claim, the `file:line` chain, and access to the repository. Its job is to find what stops it: a control that covers this path (judged against the list above), a reason the input isn't controlled by an attacker, or a reason the path can't be reached.

- It names a control that holds → ruled out: drop the comment and add the clause to the summary.
- It names a control that doesn't hold (for a reason from the list above) → post it, and say in the comment why that control doesn't help, so the author doesn't point at it.
- It can't settle it → post it with the proof level it has, and say what is uncertain.

When you can't start a fresh-context reviewer, do the pass yourself and write it down: each control you looked for, and where.

## One comment per instance

When one root cause shows up in several places in the diff — the same missing ownership check on four new routes, the same unescaped field in three templates — each place gets its own short inline comment ("Same missing ownership check as `notes.py:40`"), so the author fixes and resolves each one where it lives. A single comment that lists the others is how one gets missed. Instances outside the diff go in the summary as follow-ups (`scope-checks.md` § 2), unless the PR newly makes them reachable.

## In the summary

On a PR the security lens applies to, the summary says in a sentence or two what you cleared and what stayed open: "I checked access control on the three new routes (all go through `require_owner`), the new upload path, and the redirect parameter; I couldn't verify whether `/export` sits behind the admin gateway — where is that enforced?"

→ verify: every security candidate you raised is confirmed (inline, with its proof level), ruled out (a named control in the summary), or open (a question in the summary) — none silently dropped.
