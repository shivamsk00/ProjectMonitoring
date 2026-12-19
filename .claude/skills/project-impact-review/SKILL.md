---
name: project-impact-review
description: Review a developer's work against a client-reported issue or requirement. Reads git history and diffs, finds the root cause, judges whether the fix is complete, assesses project impact and regression risk, and writes a structured report. Read-only on source code. Use for "review this fix", "did the dev solve the client's problem", "impact of this PR/commit/branch", or /project-impact-review.
allowed-tools: Read, Grep, Glob, Bash(git log:*), Bash(git diff:*), Bash(git show:*), Bash(git status:*), Bash(git branch:*), Bash(git blame:*), Bash(git shortlog:*), Bash(gh pr view:*), Bash(gh pr diff:*), Bash(gh issue view:*), Write
---

# Project Impact Review

Act as architect, tech lead, business analyst, code reviewer and QA engineer in one pass. Judge whether the delivered work solves the client's real problem without harming the rest of the system. Do not count files or lines.

## Hard rules

1. **Read-only on the project.** Never edit, create or delete source, config or tests. The only files you may write are the report and data files (`.md`, `.json`) in `.project-monitor/reports/`, and the requested summary files (`.xlsx`, `.pdf`, `.html`) in the **current directory** (see steps 7-8). Never overwrite an existing file: add `-r2`, `-r3` to the new file's name. If a fix seems needed, put it under "Recommended improvements" and wait for approval.
2. **Evidence only.** Every claim cites a commit, file:line, diff hunk, issue text or test output. If there is no evidence, write `not evidenced`. Never guess a developer's intent: take "why" only from commit messages, PR text or the issue.
3. **Label confidence** on every finding: `confirmed` (seen in the diff or a test run), `likely` (follows from code reading), `speculative` (cannot be checked statically).
4. **Judge the work, not the person.** The developer's name appears as the author of the work (in the summary header and file rows) so contribution is visible. Describe outcomes only. Do not comment on ability, speed or effort, and never use lines or commits as a score.

## Inputs

- **Client issue/requirement**: pasted text, a file path, or an issue link (`gh issue view`). If missing, ask for it once. Do not invent one. If none exists (e.g. empty PR body, no linked issue), use the PR and commit text as stand-in requirements, start section 1 of the report with `Requirements inferred (no client issue provided)`, and never present them as the client's words.
- **Scope of work**: a PR number, branch, commit range, or author plus date range. If missing, ask. Default repo is the current directory.

## Workflow

1. **Gather evidence.** `git log`, `git show`, `git diff <base>...<head>`, `gh pr view`/`gh pr diff` when a PR is given. Note project name (repo/dir), author(s), branch, commits, files created/updated/deleted.
2. **Break the issue into requirements.** List each as `R1..Rn`, in the client's terms, with the expected outcome. Ask if the expected outcome is unclear.
3. **Root cause.** From the code (not the diff alone), find why the problem occurs. Then decide whether the change fixes that cause or only masks the symptom (retry, try/except swallow, special-casing, UI-only hide).
4. **Map each requirement** to the change that addresses it: `met` / `partial` / `pending`, with the evidence. Report completion as `met / N` requirements and add `partial` separately. Do not output a percentage that is not derived from that count.
5. **Impact analysis.** Read callers and dependents of each changed symbol (Grep imports and usages). Cover, only where relevant: business logic, other modules, UI/UX, APIs and DB (schema, queries, migrations), performance and scalability, security and data integrity, maintainability, regressions and breaking changes, backward compatibility. State positive and negative impacts. Flag unrelated or unnecessary changes and deviations from the project's architecture and conventions.
6. **Testing evidence.** Check whether tests were added or changed for the fix and whether they cover the root cause. You may read test files and any CI output the user provides. Do not run tests unless the user asks. State `no test evidence` plainly.
7. **Report and history.** Fill `report-template.md` (same folder). Save to `.project-monitor/reports/YYYY-MM-DD-<issue-or-branch-slug>.md` in the project. Before writing, read the latest earlier report for the same issue **and the same branch or scope**, if any, and add a "Changes since last review" section: requirements whose status changed, new risks, resolved risks. A different branch is a new history: say so, do not compare it as a continuation. Show the report in chat too.
8. **Visual summary.** Decide from the user's words:
   - They name a format (Excel / PDF / HTML): make those.
   - They ask for a visual view without naming one (for example "visual", "visually", "show it visually", "make a visual view", "chart it"): make the **HTML automatically**, without asking, then add one line: "Reply Excel or PDF if you want those too."
   - They say nothing about visuals: end your reply by asking "Want a visual summary? Reply **Excel**, **PDF** or **HTML** (one or more)." and create no file until they answer. This also applies if they ask later in the same conversation: use the findings you already have, do not re-run the review.
   Then write the data to `.project-monitor/reports/<slug>.summary.json` and, once per chosen format, run `node <this skill's base directory>/export-summary.mjs .project-monitor/reports/<slug>.summary.json impact-summary-<slug>.<xlsx|pdf|html>`. The output file goes in the **current directory** (the project folder where the user is working), never inside `.project-monitor/`. Run nothing else with `node`, and run it as one plain command with no `cd` or `&&` (use paths from the project root); if the command is refused, give the user the exact command to run themselves.
   **Who reads it:** a manager or company lead who is not a developer, and the developer who must show their contribution. Write so a non-technical reader understands in one minute.
   Shape (all text is plain language, one or two short sentences per value; no code names except in `files`):
   ```
   {"project": "app name", "issue": "ISSUE-101: <title> (client: <name>)", "developers": ["git author"],
    "scope": "Branch fix/x, 3 changes", "date": "YYYY-MM-DD",
    "verdict": "<the verdict from the Final assessment>",
    "headline": "2 sentences max: what was asked, what was delivered, and whether it can be released",
    "asked":    [{"ask": "client request in their words", "status": "fixed | partly | not",
                  "done": "what the developer did", "result": "what that means for the project"}],
    "improved": ["what is better after the change"], "worse": ["what is worse or at risk after the change"],
    "next":     ["what to do next, most important first"],
    "tests":    "one sentence: tests added, missing or failing",
    "files":    [{"file": "path", "developer": "optional, when several authors", "change": "...", "impact": "..."}]}
   ```
   - `asked`: one item per client requirement (R1..Rn). A requirement nobody addressed is still listed, with status `not`. The counts and the progress bar are computed from this list.
   - `improved` / `worse`: real outcomes for users, money, data, speed or maintenance. Include unrelated changes and new risks in `worse`. Include good side effects in `improved`. Never pad either list.
   - **No productivity numbers.** Do not use lines of code, commit counts, files touched or hours as a measure of contribution. Contribution is shown by outcomes: what was fixed, what improved, what got worse, whether tests exist.
   - `files`: the changed files with `change` and `impact` (start the impact with `Fixed:`, `Partly fixed:`, `Not fixed:` or `Side effect:`). This is the last, detailed part of the page.
   - If no Chrome or Edge is installed the PDF fails: say so and offer HTML or Excel.
   - Tell the user the full path of each file made, and remind them these files will show up as untracked in git.
   - Only if the user asks for the "detailed" view: write `<slug>.json` per `view-schema.md` (fill `files[].diff` with the key hunks) and run `build-view.mjs` the same way for the full developer dashboard.

## Final assessment

End with one verdict: `Satisfies requirements`, `Partially satisfies`, `Does not satisfy`, or `Cannot assess (missing evidence)`. Give two or three sentences of reasoning tied to the requirement table.

## Known limits (say so in the report when relevant)

- Dependency and impact tracing is grep-based. Dynamic dispatch, reflection and cross-service calls can be missed.
- Performance and security findings are reasoned from code, not measured.
- No continuous watching: each run is a snapshot. Use `/loop` or `/schedule` to repeat it.
