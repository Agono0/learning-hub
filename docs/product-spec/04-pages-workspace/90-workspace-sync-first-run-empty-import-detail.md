# 04.90 State and error detail for workspace sync states, first run, empty workspaces and the first run import

Per state and per error detail that deepens PGS-224, PGS-225, PGS-226 and PGS-227. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-15-importer.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-224 to 227 give the main rules; offline choice, step failure, starter removal and import cancel states are not written out.

### PGS-1040 [ ] Switcher sync states

- **Parent / sub-features:** deepens PGS-224. Children .1 rules, .2 states, .3 errors.
- **What it does:** The switcher shows one of current, syncing, synced, offline copy and failed as a word plus an icon, per PGS-224 rule 1.
- **Rules and edge cases:**
  1. The switcher shows one of current, syncing, synced, offline copy and failed as a word plus an icon, per PGS-224 rule 1.
  2. A workspace never synced on this device is marked not available offline and opening it offline shows an unavailable state and not an empty workspace, per rule 2.
  3. A conflict shows a count badge for the owning workspace only, per rule 3.
  4. A failed sync offers retry from the row and the result updates the row, per rule 5.
  5. Switching to a mid sync workspace is allowed and shows progress, per rule 4.
  6. A retry that fails again shows the elapsed time.
  7. The conflict badge opens the conflict list.
  8. State changes are announced politely.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/workspace/sync-state.ts` (new).
- **Dependencies:** PGS-224
- **Acceptance:**
  - [ ] Five states with words.
  - [ ] Unavailable not empty.
  - [ ] Retry from row.
- **Test plan:** sync state tests.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1041 [ ] Offline choice per workspace

- **Parent / sub-features:** deepens PGS-224. Children .1 rules, .2 states, .3 errors.
- **What it does:** Offline availability is chosen per workspace as available offline or online only and the row menu states it, per PGS-224 rule 6.
- **Rules and edge cases:**
  1. Offline availability is chosen per workspace as available offline or online only and the row menu states it, per PGS-224 rule 6.
  2. An online only workspace never writes a local copy and the switcher says so before the person relies on it, per rule 7.
  3. Switching from online only to available offline starts a download with progress and a size estimate.
  4. Switching back to online only asks and deletes the local copy after confirmation.
  5. A download that fails keeps the workspace online only and says so.
  6. A download pauses on a metered connection when the setting says so.
  7. The estimate is labeled as an estimate.
  8. Insufficient storage refuses the download with the numbers.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/workspace-offline.ts` (new).
- **Dependencies:** PGS-224
- **Acceptance:**
  - [ ] Choice stated.
  - [ ] No local copy online only.
  - [ ] Estimate shown.
- **Test plan:** offline choice tests.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1042 [ ] Step flow rules

- **Parent / sub-features:** deepens PGS-225. Children .1 rules, .2 states, .3 errors.
- **What it does:** The flow is three steps or fewer and each fits 375 px without scrolling a primary action out of view, per PGS-225 rule 1.
- **Rules and edge cases:**
  1. The flow is three steps or fewer and each fits 375 px without scrolling a primary action out of view, per PGS-225 rule 1.
  2. The welcome step states three things the app does and one it does not, per rule 2.
  3. The setup step records the choice and routes and back keeps earlier answers, per rule 3.
  4. A step that fails to save keeps the answer and offers retry and never advances silently, per rule 8.
  5. The step number is text.
  6. A reload returns to the same step with answers.
  7. Focus moves to the step heading on advance.
  8. Back is available on every step after the first.
- **Data:** none new.
- **API and events:** onboarding endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/onboarding/steps.ts` (new).
- **Dependencies:** PGS-225
- **Acceptance:**
  - [ ] Three steps.
  - [ ] Retry on save failure.
  - [ ] Back keeps answers.
- **Test plan:** step tests.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1043 [ ] Skip, once and invitation

- **Parent / sub-features:** deepens PGS-225. Children .1 rules, .2 states, .3 errors.
- **What it does:** Skip is on every step and lands on an empty workspace with the checklist visible, per PGS-225 rule 4.
- **Rules and edge cases:**
  1. Skip is on every step and lands on an empty workspace with the checklist visible, per PGS-225 rule 4.
  2. The flow appears once per person and completion is stored with the person, per rule 5.
  3. An invitation arrival skips setup and lands in the invited workspace with the invitation state shown, per rule 6.
  4. The flow never asks for a paid plan, card or extra email and names no price, per rule 7.
  5. A person who skipped can reopen the flow from settings.
  6. A second device does not replay.
  7. An invitation to a workspace that was deleted shows a removed state.
  8. Skip is logged as skipped, not completed.
- **Data:** none new.
- **API and events:** onboarding endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/onboarding/skip.ts` (new).
- **Dependencies:** PGS-225
- **Acceptance:**
  - [ ] Checklist after skip.
  - [ ] Stored with person.
  - [ ] No payment asked.
- **Test plan:** skip tests.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1044 [ ] Empty home and starter set

- **Parent / sub-features:** deepens PGS-226. Children .1 rules, .2 states, .3 errors.
- **What it does:** The empty home shows create a page, import and open the starter set and no fake page list, per PGS-226 rule 1.
- **Rules and edge cases:**
  1. The empty home shows create a page, import and open the starter set and no fake page list, per PGS-226 rule 1.
  2. The starter set is at most 8 pages in 3 folders and its contents are listed before adding, per rule 2.
  3. The starter set is available later from the create menu, per rule 7.
  4. A starter add is one job and one undo step.
  5. A failed add leaves nothing behind.
  6. Starter page titles are translated.
  7. The list before adding is the exact list added.
  8. Adding twice is refused and offers to open the existing set.
- **Data:** none new.
- **API and events:** starter endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspaces/starter.ts` (new).
- **Dependencies:** PGS-226
- **Acceptance:**
  - [ ] No fake list.
  - [ ] Contents listed first.
  - [ ] Available later.
- **Test plan:** starter tests.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1045 [ ] Starter removal and empty cases

- **Parent / sub-features:** deepens PGS-226. Children .1 rules, .2 states, .3 errors.
- **What it does:** Starter pages carry a marker and removal is one action and one undo step, per PGS-226 rule 3.
- **Rules and edge cases:**
  1. Starter pages carry a marker and removal is one action and one undo step, per PGS-226 rule 3.
  2. Removal never removes a page edited after adding unless the user confirms the edited titles, per rule 4.
  3. The empty state returns if every page is trashed with a line that trash is recoverable, per rule 5.
  4. A workspace empty because of a failed load shows an error with retry and never the empty home, per rule 6.
  5. The edited pages list names each title.
  6. The marker is not shown to other members.
  7. A restored starter page keeps its marker.
  8. The error state keeps cached pages if any exist.
- **Data:** none new.
- **API and events:** starter endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspaces/starter-remove.ts` (new).
- **Dependencies:** PGS-226
- **Acceptance:**
  - [ ] Edited pages kept.
  - [ ] Error not empty home.
  - [ ] Trash line shown.
- **Test plan:** starter remove tests.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1046 [ ] Import prompt content and job

- **Parent / sub-features:** deepens PGS-227. Children .1 rules, .2 states, .3 errors.
- **What it does:** The prompt lists accepted formats one line each and marks those that carry links and properties as better, per PGS-227 rule 1.
- **Rules and edge cases:**
  1. The prompt lists accepted formats one line each and marks those that carry links and properties as better, per PGS-227 rule 1.
  2. The prompt states what does not carry over before the file is chosen, per rule 2.
  3. The import runs as a job with progress and a report and the workspace stays usable, per rule 3.
  4. A failed import leaves the workspace as it was with no partial folder and the report names file and reason, per rule 4.
  5. A cancel mid job removes created pages in that job.
  6. Progress shows files done of total.
  7. The report is downloadable.
  8. A report row links to the created page.
- **Data:** none new.
- **API and events:** import endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/first-run.ts` (new).
- **Dependencies:** PGS-227
- **Acceptance:**
  - [ ] Carry over stated early.
  - [ ] No partial folder.
  - [ ] Workspace usable.
- **Test plan:** first import tests.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1047 [ ] Sample, large import and done

- **Parent / sub-features:** deepens PGS-227. Children .1 rules, .2 states, .3 errors.
- **What it does:** The prompt offers a sample file per format to test three pages first, per PGS-227 rule 5.
- **Rules and edge cases:**
  1. The prompt offers a sample file per format to test three pages first, per PGS-227 rule 5.
  2. An import over 2,000 files asks for confirmation with count and estimate and can be cancelled with a resume note, per rule 6.
  3. The done step shows the created page count and a link to the report, per rule 7.
  4. A resume continues from the last finished file.
  5. A sample import is marked and can be removed in one action.
  6. The estimate is labeled as an estimate.
  7. A cancelled large import keeps finished files only when the user chooses.
  8. Counts in the done step match the report.
- **Data:** none new.
- **API and events:** import endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/first-run-large.ts` (new).
- **Dependencies:** PGS-227
- **Acceptance:**
  - [ ] Sample of three pages.
  - [ ] Confirm over 2,000.
  - [ ] Done counts match report.
- **Test plan:** large import tests.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
