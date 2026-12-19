# Project Monitoring: Impact Review Skill

A [Claude Code](https://claude.com/claude-code) skill that checks whether a developer's work really solves a client-reported issue, and what it does to the rest of the project. It reads git history and diffs, finds the root cause, scores each requirement as met / partial / pending, assesses impact and regression risk, and writes a structured report. It never modifies source code.

## Install

You don't need to clone this repo. Run **one command** inside the project you want to review. It downloads only the skill folder.

**Any system with Node.js (easiest):**

```bash
npx degit shivamsk00/ProjectMonitoring/.claude/skills/project-impact-review .claude/skills/project-impact-review
```

**Mac / Linux / Git Bash (no Node needed for the download):**

```bash
mkdir -p .claude/skills && curl -sL https://github.com/shivamsk00/ProjectMonitoring/archive/refs/heads/main.tar.gz | tar -xz -C .claude/skills --strip-components=3 ProjectMonitoring-main/.claude/skills/project-impact-review
```

**Windows PowerShell:**

```powershell
mkdir .claude\skills -Force; curl.exe -sL -o skill.tgz https://github.com/shivamsk00/ProjectMonitoring/archive/refs/heads/main.tar.gz; tar -xzf skill.tgz -C .claude/skills --strip-components=3 ProjectMonitoring-main/.claude/skills/project-impact-review; del skill.tgz
```

**For all your projects**, install into your home folder instead: use `~/.claude/skills/project-impact-review` as the target in the `npx degit` command (on PowerShell, `$HOME\.claude\skills\project-impact-review`).

Then **start a new Claude Code session** in the project so it picks the skill up. Check with: `/project-impact-review`.

Prefer to look first? Browse the folder on GitHub: [.claude/skills/project-impact-review](.claude/skills/project-impact-review).

## Before you start

- The project you review must be a **git repository**, with the branch or PR you want to review available locally.
- Install **Node.js** (needed only for the Excel / PDF / HTML summary).
- Install and log in to the **GitHub CLI** (`gh auth login`) if you want to review a PR or read a GitHub issue by number. Not needed for plain branches and commit ranges.
- **Add `.project-monitor/` to the reviewed project's `.gitignore`.** Reports contain code excerpts, file names and findings about unfinished work. Keep them out of commits and pushes unless you mean to share them.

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

**What is in the file:** a plain-language contribution summary that a manager can read in a minute, top to bottom:
1. **Verdict** in plain words (*Ready*, *Needs more work*, *Not ready*) with a two-sentence "In short".
2. **Scorecard:** how many things the client asked for, how many are fixed, partly fixed or not fixed, how many new problems or risks appeared, how many improvements, and whether tests exist.
3. **What the client asked, and what happened:** one row per client request with its status and the result for the project.
4. **Better after this change** and **Worse, or at risk**, side by side.
5. **Next steps**, most important first.
6. **Files changed** (the detail), with the developer's name.

Contribution is shown by **outcomes**, not by lines of code, commits or hours. Those numbers are easy to inflate and say little about value, so the summary leaves them out. In Excel the summary is one sheet plus a "Files changed" sheet. **Where the file goes:** into the **folder you are working in** (the current directory, normally your project root), named `impact-summary-<date>-<issue>.xlsx` (or `.pdf` / `.html`). The agent tells you the full path. It never overwrites an existing file; it adds `-r2`, `-r3`. The files show up as untracked in git, so don't commit them unless you mean to. The written report and the data behind the summary stay in `.project-monitor/reports/`.

**Needs:**
- Node.js. Claude Code asks permission the first time it runs `node`; say yes.
- PDF: Chrome or Edge installed (set `CHROME_PATH` if yours is elsewhere).
- Excel is a real `.xlsx` written without any library.

Want more? Say "give me the **detailed** view" for the full developer dashboard (verdict, impact map, diffs, risks, tests, fix-next list).

**Other AI agents** (Codex, Cursor, Gemini CLI) don't have the `/project-impact-review` command. Say it in plain words instead, for example: "Review PR #2 against this client issue: <paste it>. Follow AGENTS.md. Then make a PDF summary." See [AGENTS.md](AGENTS.md).

## For best results

- **Always give the client's issue.** Paste the ticket text, point to a file, or give a GitHub issue number. Without it the skill can only judge the developer's own commit messages, and the report is marked "Requirements inferred (no client issue provided)".
- **Jira:** there is no direct Jira link. Copy the ticket (title, description, acceptance criteria, comments with decisions) into the chat or a text file.
- **Give a clear scope:** a PR number, a branch (compared with `main`), or a commit range. One issue per review. A PR that mixes several issues should be reviewed once per issue.
- **Re-review after fixes:** run it again on the same issue and branch. The new report adds "Changes since last review", so you can see what got fixed.

## How to read the report

- **Verdict:** *Satisfies requirements*, *Partially satisfies*, *Does not satisfy*, or *Cannot assess (missing evidence)*.
- **Completion** is `met X of N` requirements, plus how many are partial or pending. It is not a percentage.
- **Confidence on every finding:** *confirmed* (seen in the diff), *likely* (follows from reading the code), *speculative* (can't be checked without running it).
- **`not evidenced`** means no commit, issue or code backs the claim. The skill does not guess why a developer made a change.
- **It is a code review, not a test run.** It does not run tests or the app unless you ask. Treat "Fixed" as "the code looks right and the evidence supports it". Run the tests and try the fix yourself before you tell a client it is done.
- **It judges the work, not the person.** The developer's name appears only as the git author. Don't use a report to rate people.

## Troubleshooting

| Problem | Fix |
|---|---|
| `/project-impact-review` not found | The folder must be at `.claude/skills/project-impact-review/` (or `~/.claude/skills/`). Start a new Claude Code session. |
| No Excel / PDF / HTML file was made | Claude Code may have been refused permission to run `node`. Approve it, or run the command it prints. Check that Node.js is installed. |
| PDF fails | Chrome or Edge is not found. Install one, set `CHROME_PATH`, or ask for HTML or Excel instead. |
| Excel shows an error on open | Tell us in an issue. Use HTML or PDF meanwhile. (The file is checked with a Python library, not tested in every Excel version.) |
| `gh` errors on a PR | Run `gh auth login`, and check you can see the repo. |
| Report says "Requirements inferred" | You gave no client issue. Re-run with the ticket text. |

To update, run the install command again (add `--force` to the `npx degit` command so it overwrites the old copy). To remove it, delete the folder; old reports stay in `.project-monitor/reports/` until you delete them.

## Rules it follows

- Read-only on the project. Its only writes are the report and data files in `.project-monitor/reports/` and the summary file you ask for in the current directory.
- Every finding cites evidence (commit, file:line, issue text). No evidence means `not evidenced`.
- Every impact finding is labelled confirmed / likely / speculative.
- Completion is `met X / N requirements`, not a made-up percentage.

## Limits

- Impact tracing is grep-based, so dynamic dispatch and cross-service calls can be missed.
- It doesn't run tests unless you ask. Performance and security findings come from reading code.
- Each run is a snapshot. For repeated runs, use `/loop` or `/schedule`.
- `allowed-tools` limits git/gh to read commands, but `Write` is not path-restricted by the tool list. The "report folder only" rule is an instruction in the skill.
