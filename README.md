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

If you say you want it visual ("make it visual", "show visually"), it builds the **HTML automatically**. If you name Excel or PDF, it builds that. If you say nothing, it ends by asking: **"Want a visual summary? Excel, PDF or HTML."** Other AI agents can use it too: see [AGENTS.md](AGENTS.md). The file it makes holds only the project name and, for each changed file, four columns: **File | Issue | What changed | Impact / problem solved**. The impact text starts with Fixed, Partly fixed, Not fixed or Side effect.

- **HTML**: one plain page, opens by double-click.
- **PDF**: printed from that page by an installed Chrome or Edge (set `CHROME_PATH` if yours is elsewhere).
- **Excel**: a real `.xlsx`, written without any library.

These are made by `export-summary.mjs`, so Node.js is needed. Claude Code asks permission the first time it runs `node`. Ask for the "detailed" view to get the full developer dashboard (verdict, impact map, diffs, risks, tests, fix-next list) built by `build-view.mjs`.

## Rules it follows

- Read-only on the project. Its only write is the report file.
- Every finding cites evidence (commit, file:line, issue text). No evidence means `not evidenced`.
- Every impact finding is labelled confirmed / likely / speculative.
- Completion is `met X / N requirements`, not a made-up percentage.

## Limits

- Impact tracing is grep-based, so dynamic dispatch and cross-service calls can be missed.
- It doesn't run tests unless you ask. Performance and security findings come from reading code.
- Each run is a snapshot. For repeated runs, use `/loop` or `/schedule`.
- `allowed-tools` limits git/gh to read commands, but `Write` is not path-restricted by the tool list. The "report folder only" rule is an instruction in the skill.
