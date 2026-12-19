# review.json schema (input to build-view.mjs)

Same facts as the markdown report. Plain text only: the page escapes everything. Omit a section by omitting its key.

```json
{
  "project": "string", "issueId": "ISSUE-101", "issueTitle": "string",
  "issueSource": "issues/ISSUE-101.md | pasted ticket | PR text",
  "inferred": false,
  "scope": "branch fix/ISSUE-101 vs main", "author": "git author", "date": "YYYY-MM-DD",
  "verdict": "Satisfies requirements | Partially satisfies | Does not satisfy | Cannot assess (missing evidence)",
  "verdictReason": "2-3 sentences tied to the requirements",
  "requirements": [
    { "id": "R1", "text": "client's wording", "status": "met | partial | pending",
      "evidence": "file:line, commit, test", "files": ["billing/invoice.py"] }
  ],
  "rootCause": { "text": "why it happens, with file:line", "fixType": "root-cause | partial | workaround | not evidenced" },
  "map": [
    { "from": "billing/config.py", "to": "billing/report.py:6 (finance export)",
      "risk": "high | medium | low | none", "note": "what happens to the target" }
  ],
  "files": [
    { "path": "billing/invoice.py", "change": "created | updated | deleted",
      "summary": "what changed", "why": "from commit/PR/issue, else not evidenced", "diff": "unified diff text (optional)" }
  ],
  "impact": [
    { "area": "API / database", "effect": "positive | negative | mixed | neutral",
      "positive": "", "negative": "", "confidence": "confirmed | likely | speculative" }
  ],
  "risks": [
    { "severity": "high | medium | low", "risk": "", "where": "file:line", "confidence": "confirmed | likely | speculative" }
  ],
  "tests": { "status": "good | partial | none", "summary": "", "items": [ { "name": "", "covers": "", "note": "" } ] },
  "next": [ { "priority": "high | medium | low", "task": "", "req": "R2" } ],
  "history": [ { "date": "YYYY-MM-DD", "label": "branch or commit range", "statuses": { "R1": "partial", "R2": "pending" } } ],
  "limits": "what was not checked"
}
```

Notes:
- `map` is the impact map: each entry is one line from something that changed to something it affects. Use real callers found by grep, not guesses.
- `history`: copy the `history` of the latest earlier review.json for the same issue and the same branch or scope, then append this review. Different branch means start a new history.
- Keep `diff` to the hunks that matter (about 40 lines a file). Never include secrets.
