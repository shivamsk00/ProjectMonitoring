# Project Monitoring: Impact Review Skill

A [Claude Code](https://claude.com/claude-code) skill that checks whether a developer's work really solves a client-reported issue, and what it does to the rest of the project. It reads git history and diffs, finds the root cause, scores each requirement as met / partial / pending, assesses impact and regression risk, and writes a structured report. It never modifies source code.

Original spec: [prompt.md](prompt.md).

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

Give it the client issue (pasted text, a file, or an issue link) and the scope (PR number, branch, or commit range). The report is saved to `.project-monitor/reports/YYYY-MM-DD-<slug>.md` in that project. A later run on the same issue adds a "Changes since last review" section.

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
