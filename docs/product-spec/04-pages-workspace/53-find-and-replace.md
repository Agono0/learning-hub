# 04.53 Find and replace across pages

Replace text in many pages. Search is 04.12; this file owns the replace action and its safety rules.

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Search exists as a design; no replace across pages exists.

### PGS-630 [ ] Replace scope

- **Parent / sub-features:** parent PGS-630. Children .1 rules, .2 states, .3 errors.
- **What it does:** Scope is current page, selected pages, a space or the workspace.
- **Rules and edge cases:**
  1. Scope is current page, selected pages, a space or the workspace.
  2. Only pages with edit rights are changed.
  3. Pages locked or archived are skipped and counted.
  4. Maximum 500 pages per run.
  5. Scope shows the page count before running.
  6. Guests cannot run replace.
  7. Private pages of others are never touched or counted by title.
  8. Scope is shown on the confirm step.
- **Data:** none.
- **API and events:** `POST /api/replace/preview` {query, scope}.
- **UI:** replace dialog with scope select.
- **Repo placement:** `packages/core/src/pages/replace.ts` (new).
- **Dependencies:** search experience (04.12), page locks (04.08)
- **Acceptance:**
  - [ ] 501 pages are refused.
  - [ ] Locked pages are skipped and counted.
  - [ ] Guests cannot open the dialog.
- **Test plan:** scope tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog mirrors.

### PGS-631 [ ] Match options

- **Parent / sub-features:** parent PGS-630. Children .1 rules, .2 states, .3 errors.
- **What it does:** Options are case sensitive, whole word and regular expression.
- **Rules and edge cases:**
  1. Options are case sensitive, whole word and regular expression.
  2. Regular expressions use a safe engine with a 200 ms limit per page.
  3. Invalid expressions show an error with position.
  4. Matches inside code blocks are excluded unless chosen.
  5. Matches inside links change the text only, not the target.
  6. Replacement can use up to 9 capture groups.
  7. Empty search is refused.
  8. Maximum search length is 200 characters.
- **Data:** none.
- **API and events:** same preview route.
- **UI:** options row.
- **Repo placement:** `packages/core/src/pages/replace-match.ts` (new).
- **Dependencies:** wiki link syntax (05.14)
- **Acceptance:**
  - [ ] Slow pattern aborts that page.
  - [ ] Code blocks excluded by default.
  - [ ] Link targets unchanged.
- **Test plan:** match tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Matching is Unicode aware.

### PGS-632 [ ] Preview and confirm

- **Parent / sub-features:** parent PGS-630. Children .1 rules, .2 states, .3 errors.
- **What it does:** Preview lists pages with match counts and up to 3 samples each.
- **Rules and edge cases:**
  1. Preview lists pages with match counts and up to 3 samples each.
  2. Total counts are exact.
  3. Each page can be unchecked.
  4. Confirm needs typing the total match count when over 100.
  5. A preview is valid for 10 minutes.
  6. A changed page invalidates its row.
  7. Preview shows text only, no private titles.
  8. Run is blocked while a preview is stale.
- **Data:** none.
- **API and events:** `POST /api/replace/run` {previewId}.
- **UI:** preview table.
- **Repo placement:** `apps/web/src/components/pages/ReplacePreview.tsx` (new).
- **Dependencies:** local graph (05.47)
- **Acceptance:**
  - [ ] Over 100 needs typed count.
  - [ ] Stale row blocks run.
  - [ ] Unchecked pages are untouched.
- **Test plan:** preview tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Samples keep text direction.

### PGS-633 [ ] Run and undo

- **Parent / sub-features:** parent PGS-630. Children .1 rules, .2 states, .3 errors.
- **What it does:** The run is a job with progress.
- **Rules and edge cases:**
  1. The run is a job with progress.
  2. Each page change is one history entry.
  3. Undo restores all pages from the run within 24 hours.
  4. Pages edited since are skipped on undo and listed.
  5. A page failure does not stop the run; failures are listed.
  6. Offline editors merge through normal sync.
  7. Runs are audit events.
  8. Only one run per workspace at a time.
- **Data:** `replace_runs`. New migration, number assigned at implementation.
- **API and events:** `POST /api/replace/[runId]/undo`.
- **UI:** progress bar and result report.
- **Repo placement:** `packages/core/src/pages/replace-run.ts` (new).
- **Dependencies:** history (04.22), audit log (PGS-540)
- **Acceptance:**
  - [ ] Second run is refused.
  - [ ] Edited pages skip undo.
  - [ ] Failures are listed.
- **Test plan:** run tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Report translated.

### PGS-634 [ ] Replace safety limits

- **Parent / sub-features:** parent PGS-630. Children .1 rules, .2 states, .3 errors.
- **What it does:** Replacing with empty text needs a second confirm.
- **Rules and edge cases:**
  1. Replacing with empty text needs a second confirm.
  2. Runs above 1000 matches need an admin.
  3. Rate limit is 5 runs per hour per person.
  4. Runs never change titles unless chosen.
  5. Runs never change property values unless chosen.
  6. Runs skip pages that are published unless chosen.
  7. Skips are counted by reason.
  8. All limits are constants labeled proposals.
- **Data:** none.
- **API and events:** same routes.
- **UI:** confirm step.
- **Repo placement:** `packages/core/src/pages/replace-limits.ts` (new).
- **Dependencies:** limits as constants (PGS-535)
- **Acceptance:**
  - [ ] Empty replace needs second confirm.
  - [ ] Published skipped by default.
  - [ ] Rate limit holds.
- **Test plan:** limit tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages translated.
