# 12.66 History of private notes and highlights

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` and HIS-450 to HIS-455 (own settings sync). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-970 notes and COL-980 highlights sync, restore and age.

### HIS-720 Personal data sync scope

- **Parent / sub-features:** parent HIS-000, children HIS-720.1 to HIS-720.2
- **What it does:** States that notes and highlights belong to the member.
- **Rules and edge cases:**
  1. Notes and highlights sync only to the author's devices.
  2. The server stores them encrypted at rest like other content and never reads them for features.
  3. They are excluded from workspace backups and bundles.
  4. They are included in the member's own backup.
  5. They are excluded from workspace audits.
  6. A test asserts the exclusion from workspace backups.
- **Data:** none beyond COL-970 and COL-980.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/personal-data.ts` (new).
- **Dependencies:** COL-970, COL-980, HIS-050
- **Acceptance:**
  - [ ] Author only.
  - [ ] Own backup includes them.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No personal data scope exists.
- **Arabic and RTL:** None.

### HIS-721 Merging notes

- **Parent / sub-features:** parent HIS-720, children HIS-721.1 to HIS-721.2
- **What it does:** States note conflicts.
- **Rules and edge cases:**
  1. Two devices editing one note merge by latest edit time with the earlier text kept in the note history.
  2. A note history keeps the last 5 versions (proposal).
  3. A delete wins over an older edit.
  4. A note on a deleted item follows the item's trash.
  5. The member can restore an older version.
  6. A test asserts the 5-version cap.
- **Data:** note version rows.
- **API and events:** none.
- **UI:** a versions list.
- **Repo placement:** `packages/core/src/history/notes.ts` (new).
- **Dependencies:** COL-970, HIS-034
- **Acceptance:**
  - [ ] Latest wins.
  - [ ] 5 versions.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No note history exists.
- **Arabic and RTL:** Versions keep their direction.

### HIS-722 Highlight history

- **Parent / sub-features:** parent HIS-720, children HIS-722.1 to HIS-722.2
- **What it does:** States what is recorded.
- **Rules and edge cases:**
  1. Only create, remove and color change are recorded, with time, for the author.
  2. Ranges are not kept in history after removal.
  3. The record is kept 90 days (proposal).
  4. Offsets are never exposed to others.
  5. Account deletion removes everything (HIS-430).
  6. A test asserts that ranges are dropped on removal.
- **Data:** highlight history rows.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/highlights.ts` (new).
- **Dependencies:** COL-980, HIS-430
- **Acceptance:**
  - [ ] Three events.
  - [ ] Ranges dropped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No highlight history exists.
- **Arabic and RTL:** None.

### HIS-723 Restoring pages under highlights

- **Parent / sub-features:** parent HIS-720, children HIS-723.1 to HIS-723.2
- **What it does:** States how a page restore affects highlights.
- **Rules and edge cases:**
  1. Restoring a page to an older version rebases highlights by text match.
  2. Highlights whose text no longer matches are listed as orphaned, not deleted.
  3. Orphans stay 30 days (proposal) and can be re-attached by the author.
  4. The summary states counts of kept and orphaned highlights.
  5. Notes on blocks are unaffected by text restores.
  6. A test asserts that orphans are listed.
- **Data:** an orphan flag.
- **API and events:** restore path.
- **UI:** an orphan list.
- **Repo placement:** `packages/core/src/restore/highlights.ts` (new).
- **Dependencies:** COL-981, HIS-345
- **Acceptance:**
  - [ ] Orphans listed.
  - [ ] Notes unaffected.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No highlight restore exists.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-724 Leaving a workspace

- **Parent / sub-features:** parent HIS-720, children HIS-724.1 to HIS-724.2
- **What it does:** States what happens to personal data.
- **Rules and edge cases:**
  1. A leaving member is offered an export of their notes and highlights.
  2. If they decline, personal data is kept 30 days then deleted.
  3. Re-joining within 30 days restores it (COL-971).
  4. Removed members do not get the offer; owners can allow an export link for 7 days (proposal).
  5. The offer is recorded as a count, not content.
  6. A test asserts the 30-day deletion.
- **Data:** none.
- **API and events:** none.
- **UI:** an export prompt.
- **Repo placement:** `packages/core/src/sync/leave-personal.ts` (new).
- **Dependencies:** COL-971, HIS-432
- **Acceptance:**
  - [ ] Offer on leave.
  - [ ] 30 days kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No leave rule for personal data exists.
- **Arabic and RTL:** The prompt is Arabic-ready.

### HIS-725 Export of personal data

- **Parent / sub-features:** parent HIS-720, children HIS-725.1 to HIS-725.2
- **What it does:** States the format.
- **Rules and edge cases:**
  1. Notes export as Markdown with item titles and a JSON file with ids.
  2. Highlights export as quoted text with block ids.
  3. The export states what was left out, such as orphaned ranges.
  4. Exports never include other members' data.
  5. The export runs on the device when possible.
  6. A test asserts that others' data is absent.
- **Data:** none.
- **API and events:** none.
- **UI:** an export action.
- **Repo placement:** `packages/core/src/history/personal-export.ts` (new).
- **Dependencies:** COL-970, COL-980, HIS-414
- **Acceptance:**
  - [ ] Own data only.
  - [ ] On device when possible.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No personal export exists.
- **Arabic and RTL:** Files are UTF-8 and keep both scripts.
