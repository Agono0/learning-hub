# 19.50 Task archive tiers

**Status:** reachable - `packages/core/src/tasks/archive.ts` exists and the import graph reaches it; `packages/core/tests/tasks-archive.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/tasks/archive.ts` (142 lines, fully read): two tiers (young, old), defaults of 14 days to young and 60 more to old with a master switch, `desiredTier` from age since done, `planArchivePass` returning toArchive, toPromote and toRestore (idempotent, tiers only cool down), and `restoreFromArchive` which reopens a task and clears its done time. Findings: the header says restore keeps original timestamps but the code clears the done time; settings have no bounds; an unparseable date ages as infinite. How the handler saves rows (S3-16) was not read.

### PLN-475 Two archive tiers

- **Parent / sub-features:** PLN-463.
- **What it does:** Done tasks move out of lists in two steps by age.
- **Rules and edge cases:**
  - 1. The tiers are young and old, old being colder.
  - 2. A row holds the task id, the tier and the archive time.
  - 3. One row exists per archived task.
  - 4. Young tasks can be restored in place and old tasks are deep storage.
  - 5. The code only computes moves, and a handler saves them.
  - 6. The pass is a pure fold over tasks and existing rows.
  - 7. The code reads no clock, the time is passed in.
  - 8. A test asserts a row holds the three fields and no others.
- **Data:** archive tier rows per task.
- **API and events:** none.
- **UI:** an archive list.
- **Repo placement:** `packages/core/src/tasks/archive.ts`:`:1` to `:28`.
- **Dependencies:** PLN-475.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/archive.ts`:`:1` to `:28`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Day counts and dates follow the user's locale.

### PLN-476 Age rules and settings

- **Parent / sub-features:** PLN-475.
- **What it does:** Settings decide when a done task is archived.
- **Rules and edge cases:**
  - 1. The defaults are 14 days after completion for young and 60 more days for old.
  - 2. A master switch turns auto archive off, and it is on by default.
  - 3. The settings are numbers of days, with no bounds checked in this code, a finding.
  - 4. A bad date makes the age infinite, so such a task goes straight to old, a finding.
  - 5. An open task and a task with no done time get no tier.
  - 6. A done task under 14 days old gets no tier.
  - 7. The settings page shows the dates the defaults give.
  - 8. A test asserts day 13 gives none, day 14 young, and day 74 old.
- **Data:** archive tier rows per task.
- **API and events:** none.
- **UI:** an archive list.
- **Repo placement:** `packages/core/src/tasks/archive.ts`:`:30` to `:71`.
- **Dependencies:** PLN-475.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/archive.ts`:`:30` to `:71`.
- **Baseline:** `[x]` exists, bounds `[ ]`.
- **Arabic and RTL:** Day counts and dates follow the user's locale.

### PLN-477 The archive pass

- **Parent / sub-features:** PLN-475.
- **What it does:** A pass lists what to archive, promote and restore.
- **Rules and edge cases:**
  - 1. New archive rows go in the first list with their tier.
  - 2. A young row whose task is now old enough is promoted.
  - 3. A row whose task is open again, or whose wanted tier is none, is listed to remove.
  - 4. A row for a task no longer in the list is also listed to remove.
  - 5. A task already in its wanted tier gives nothing, so passes can repeat.
  - 6. A task archived as old that is wanted as young stays old, tiers only cool down.
  - 7. The three lists are returned and nothing is saved here.
  - 8. A test runs a pass twice and asserts the second gives three empty lists.
- **Data:** archive tier rows per task.
- **API and events:** none.
- **UI:** an archive list.
- **Repo placement:** `packages/core/src/tasks/archive.ts`:`:73` to `:130`.
- **Dependencies:** PLN-475.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/archive.ts`:`:73` to `:130`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Day counts and dates follow the user's locale.

### PLN-478 Switching auto archive off

- **Parent / sub-features:** PLN-475.
- **What it does:** Turning the switch off brings tasks back to their lists.
- **Rules and edge cases:**
  - 1. With the switch off no task wants a tier.
  - 2. So every existing row is listed to remove at the next pass.
  - 3. Done tasks are shown again in their usual lists.
  - 4. The screen warns that turning it off shows old done tasks again.
  - 5. The warning gives the count from a dry run of the pass.
  - 6. No task data changes, only tier rows.
  - 7. Turning it on archives by age again.
  - 8. A test with the switch off and 3 rows asserts 3 removals.
- **Data:** archive tier rows per task.
- **API and events:** none.
- **UI:** an archive list.
- **Repo placement:** `packages/core/src/tasks/archive.ts`:`:36` and `:61` to `:66` and `:106` to `:110`.
- **Dependencies:** PLN-475.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/archive.ts`:`:36` and `:61` to `:66` and `:106` to `:110`.
- **Baseline:** `[x]` the rule exists, the warning `[ ]`.
- **Arabic and RTL:** Day counts and dates follow the user's locale.

### PLN-479 Restoring a task

- **Parent / sub-features:** PLN-475.
- **What it does:** A restored task is open again and its row is removed.
- **Rules and edge cases:**
  - 1. Restore sets done to false, clears the done time and sets a new updated time.
  - 2. The row for that task id is returned to remove.
  - 3. Both writes are done together by the handler.
  - 4. Finding: the file header says restore returns the task with original timestamps, but the done time is cleared.
  - 5. The created time is kept.
  - 6. The next pass does not archive the task again, since it is open.
  - 7. A restored task shows in its project or list again.
  - 8. A test asserts done false, done time null and the removal id.
- **Data:** archive tier rows per task.
- **API and events:** none.
- **UI:** an archive list.
- **Repo placement:** `packages/core/src/tasks/archive.ts`:`:5` to `:7` and `:132` to `:141`.
- **Dependencies:** PLN-475.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/archive.ts`:`:5` to `:7` and `:132` to `:141`.
- **Baseline:** `[x]` exists, the header is stale.
- **Arabic and RTL:** Day counts and dates follow the user's locale.

### PLN-480 Archive and study planning

- **Parent / sub-features:** PLN-475.
- **What it does:** Archiving keeps finished study tasks out of the day plan.
- **Rules and edge cases:**
  - 1. The day plan reads open tasks only.
  - 2. Archiving never deletes a task.
  - 3. A learner can search the archive, `proposal`.
  - 4. Streak and count data keep archived tasks, `[unverified]`.
  - 5. Restoring puts a task in a plan again.
  - 6. No tier is shown as a score.
  - 7. The archive list is private.
  - 8. A test asserts an archived task does not appear in the day plan and does appear in the archive list.
- **Data:** archive tier rows per task.
- **API and events:** none.
- **UI:** an archive list.
- **Repo placement:** `packages/core/src/tasks/archive.ts`:`:1` to `:16`.
- **Dependencies:** PLN-475.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/archive.ts`:`:1` to `:16`.
- **Baseline:** `[ ]` proposal over the module.
- **Arabic and RTL:** Day counts and dates follow the user's locale.
