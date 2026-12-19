# Instructions for AI coding agents

This repo holds one skill: `.claude/skills/project-impact-review/`. Any agent that reads `AGENTS.md` (Claude Code, Codex, Cursor, Gemini CLI and others) can use it.

When the user asks you to review a developer's work against a client issue, ticket or requirement, or to check the impact or regressions of a PR, branch or commit range:

1. Read `.claude/skills/project-impact-review/SKILL.md` and follow its workflow and rules. Where it says "this skill's base directory", use `.claude/skills/project-impact-review/` (copy it into the project you are reviewing if needed).
2. Stay read-only on the reviewed project. Only write report and data files under `.project-monitor/reports/`, plus the requested summary files (xlsx / pdf / html) in the current directory. Never overwrite an existing file.
3. If the user asks for a visual view ("visual", "visually", "make it visual", a chart, a summary page), build the HTML automatically. Write `.project-monitor/reports/<slug>.summary.json` (shape in SKILL.md step 8), then run from the current directory:

   ```
   node .claude/skills/project-impact-review/export-summary.mjs .project-monitor/reports/<slug>.summary.json impact-summary-<slug>.html
   ```

   Use `.xlsx` or `.pdf` as the output name when they ask for Excel or PDF. If they ask for nothing visual, offer it in one line and do not make files until they answer.
4. The visual file is a plain-language contribution summary for a manager: verdict, a 2-sentence headline, what the client asked vs what was done, better vs worse after the change, next steps, then file details. Use the exact JSON shape in SKILL.md step 8. Never use lines of code or commit counts as a measure of contribution.

Requires Node.js. PDF output needs Chrome or Edge installed.
