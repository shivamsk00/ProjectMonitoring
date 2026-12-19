# Project Monitoring: Impact Review Skill

A [Claude Code](https://claude.com/claude-code) skill that checks whether a developer's work really solves a client-reported issue, and what it does to the rest of the project. It reads git history and diffs, finds the root cause, scores each requirement as met / partial / pending, assesses impact and regression risk, and writes a structured report. It never modifies source code.

## Install

Per project:

```bash
git clone https://github.com/shivamsk00/ProjectMonitoring.git
cp -r ProjectMonitoring/.claude/skills/project-impact-review <your-project>/.claude/skills/
```

For all your projects, copy the folder to `~/.claude/skills/` instead.

## Use

In the project you want to review:

```
/project-impact-review
```

Give it the client issue (pasted text, a file, an issue link, or a Jira ticket copied as text) and the scope (PR number, branch, or commit range). The written report is saved to `.project-monitor/reports/YYYY-MM-DD-<slug>.md` in that project. A later run on the same issue and branch adds a "Changes since last review" section.

## Get an Excel, PDF or HTML summary

Just say it in plain words, in the same message as the review or right after it:

| You say | You get |
|---|---|
| "…give me an **Excel** summary" | `.xlsx` file |
| "…give me a **PDF**" | `.pdf` file |
| "…give me an **HTML** page" | `.html` file |
| "…**Excel and PDF**" | both files |
| "…show it **visually**" (no format named) | HTML, built automatically |

Example:

```
/project-impact-review Client issue: issues/ISSUE-101.md. Scope: branch fix/ISSUE-101 vs main. Give me an Excel summary.
```

If you say nothing about visuals, the agent ends its reply by asking **"Want a visual summary? Excel, PDF or HTML."** Reply with just the format, for example `PDF`. It reuses the review it just did and does not repeat it.

**What is in the file:** only the project name and, for each changed file, four columns: **File | Issue | What changed | Impact / problem solved**. The impact text starts with Fixed, Partly fixed, Not fixed or Side effect, so you can see which problems were solved. A requirement that no file addresses gets its own row marked `(not changed)`. The files are saved next to the report in `.project-monitor/reports/`, and the agent tells you the full path.

**Needs:**
- Node.js. Claude Code asks permission the first time it runs `node`; say yes.
- PDF: Chrome or Edge installed (set `CHROME_PATH` if yours is elsewhere).
- Excel is a real `.xlsx` written without any library.

Want more? Say "give me the **detailed** view" for the full developer dashboard (verdict, impact map, diffs, risks, tests, fix-next list).

**Other AI agents** (Codex, Cursor, Gemini CLI) don't have the `/project-impact-review` command. Say it in plain words instead, for example: "Review PR #2 against this client issue: <paste it>. Follow AGENTS.md. Then make a PDF summary." See [AGENTS.md](AGENTS.md).

## Rules it follows

- Read-only on the project. Its only writes are the report and summary files in `.project-monitor/reports/`.
- Every finding cites evidence (commit, file:line, issue text). No evidence means `not evidenced`.
- Every impact finding is labelled confirmed / likely / speculative.
- Completion is `met X / N requirements`, not a made-up percentage.

## Limits

- Impact tracing is grep-based, so dynamic dispatch and cross-service calls can be missed.
- It doesn't run tests unless you ask. Performance and security findings come from reading code.
- Each run is a snapshot. For repeated runs, use `/loop` or `/schedule`.
- `allowed-tools` limits git/gh to read commands, but `Write` is not path-restricted by the tool list. The "report folder only" rule is an instruction in the skill.
