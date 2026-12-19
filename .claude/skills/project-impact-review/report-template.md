# Impact Review: <issue title>

| | |
|---|---|
| Project | |
| Developer (git author) | |
| Scope reviewed | branch / PR / commit range |
| Review date | |

## 1. Client-reported issue / requirement
<verbatim or tight summary, with source. If no client issue exists, begin with: "Requirements inferred (no client issue provided)">

## 2. Root cause analysis
<cause, with file:line evidence>
**Fix type:** root-cause fix | partial | symptom-only workaround | `not evidenced`

## 3. Modules and files affected
| File | Change (created/updated/deleted) | What changed | Why (from commit/PR/issue, else `not evidenced`) |
|---|---|---|---|

Dependents affected: <callers/modules found by grep>

## 4. Summary of implemented changes
<short, behavior-level>

## 5. Resolution status
Requirements: **met X / N**, partial Y, pending Z

| # | Requirement | Status | Evidence |
|---|---|---|---|
| R1 | | met / partial / pending | |

Unnecessary or unrelated changes: <list or none>
Follows project architecture and conventions: <yes/no, evidence>

## 6. Project impact
| Area | Positive | Negative | Confidence |
|---|---|---|---|
| Existing functionality / business logic | | | |
| Other modules | | | |
| UI/UX | | | |
| API / database | | | |
| Performance / scalability | | | |
| Security / data integrity | | | |
| Maintainability | | | |
| Backward compatibility | | | |

## 7. Risks and regression issues
| Risk | Where | Confidence | Likelihood x impact |
|---|---|---|---|

## 8. Testing and validation
<tests added/changed, what they cover, gaps, or `no test evidence`>

## 9. Pending work
-

## 10. Recommended improvements
-

## 11. Changes since last review
<status changes, new and resolved risks; or `first review`>

## 12. Final assessment
**Verdict:** Satisfies requirements | Partially satisfies | Does not satisfy | Cannot assess (missing evidence)

<2-3 sentences tied to section 5>

---
Limits: <anything not checked, e.g. no tests run, grep-based tracing only>
