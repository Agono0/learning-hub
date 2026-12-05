# 04.105 State and error detail for the version list, compare view, restore and named versions

Per state and per error detail that deepens PGS-330, PGS-331, PGS-332 and PGS-333. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/craft-inventory-01-documents-sharing-dailynotes.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-330 to 333 give the main rules; version creation timing, diff moves, block restore and named version limits are not written out.

### PGS-1190 [ ] Version creation and list paging

- **Parent / sub-features:** deepens PGS-330. Children .1 rules, .2 states, .3 errors.
- **What it does:** A version is created after 10 minutes of editing activity or on an explicit named save, whichever is first, per PGS-330 rule 1.
- **Rules and edge cases:**
  1. A version is created after 10 minutes of editing activity or on an explicit named save, whichever is first, per PGS-330 rule 1.
  2. The 10 minutes is a labeled proposal.
  3. The list groups by local day with date and count, per rule 2.
  4. The list loads 30 and Load more loads 30, per rule 4.
  5. A failed load keeps the loaded rows and shows retry.
  6. The current version is the first row, labelled Current, with no restore action, per rule 5.
  7. A page with one version shows only the current row and a note.
  8. Days are cut in the viewer time zone.
- **Data:** none new.
- **API and events:** GET versions.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-330
- **Acceptance:**
  - [ ] 10 minute rule.
  - [ ] Paging by 30.
  - [ ] Current first.
- **Test plan:** version list tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` and `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1191 [ ] Rows, retention and access

- **Parent / sub-features:** deepens PGS-330. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each row shows time, up to 3 author names then a count, and a short summary, per PGS-330 rule 3.
- **Rules and edge cases:**
  1. Each row shows time, up to 3 author names then a count, and a short summary, per PGS-330 rule 3.
  2. A summary such as 4 blocks changed counts changed blocks only.
  3. The retention window per plan shows at the bottom as one sentence, per rule 6.
  4. A version past retention is removed and not listed.
  5. View only rights cannot open the list, per rule 7.
  6. Comment rights can read it but not restore.
  7. The list is a region with role list and rows reachable by arrow keys, per rule 8.
  8. Author names of removed people show as removed.
- **Data:** none new.
- **API and events:** GET versions.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-330
- **Acceptance:**
  - [ ] Author cap 3.
  - [ ] View only blocked.
  - [ ] Arrow keys work.
- **Test plan:** row and access tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` and `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1192 [ ] Diff marks and navigation

- **Parent / sub-features:** deepens PGS-331. Children .1 rules, .2 states, .3 errors.
- **What it does:** The diff is block based with added, removed and changed blocks, per PGS-331 rule 1.
- **Rules and edge cases:**
  1. The diff is block based with added, removed and changed blocks, per PGS-331 rule 1.
  2. Changed blocks show inline word changes.
  3. Marks use an icon and a text label as well as color, per rule 2.
  4. Next and previous move in document order with a count such as 3 of 12, per rule 3.
  5. Next at the last change wraps to the first and announces it.
  6. A toggle hides unchanged blocks with a count of hidden blocks, per rule 4.
  7. Two identical versions show a no changes state.
  8. The diff is read only and text can be copied, per rule 8.
- **Data:** none new.
- **API and events:** GET version diff.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-331
- **Acceptance:**
  - [ ] Marks not color only.
  - [ ] Count of changes.
  - [ ] No changes state.
- **Test plan:** diff tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` and `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1193 [ ] Properties, moves and large diffs

- **Parent / sub-features:** deepens PGS-331. Children .1 rules, .2 states, .3 errors.
- **What it does:** Property changes show as a list before the body with old and new values, per PGS-331 rule 5.
- **Rules and edge cases:**
  1. Property changes show as a list before the body with old and new values, per PGS-331 rule 5.
  2. A moved block shows as moved with old and new position, per rule 6.
  3. A moved and edited block shows both marks.
  4. A comparison more than 1000 blocks apart in size shows a notice and runs in a worker, per rule 7.
  5. The 1000 block figure is a labeled proposal.
  6. A worker failure shows an error and offers a plain side by side view.
  7. A cancel stops the worker.
  8. Arabic text diffs by word with right to left runs kept intact.
- **Data:** none new.
- **API and events:** GET version diff.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-331
- **Acceptance:**
  - [ ] Moves marked.
  - [ ] Worker for large.
  - [ ] Failure fallback.
- **Test plan:** diff move and size tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` and `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1194 [ ] Whole page restore

- **Parent / sub-features:** deepens PGS-332. Children .1 rules, .2 states, .3 errors.
- **What it does:** Restore whole page needs edit rights and replaces body and properties, per PGS-332 rule 1.
- **Rules and edge cases:**
  1. Restore whole page needs edit rights and replaces body and properties, per PGS-332 rule 1.
  2. Restore first saves the current state as Before restore, per rule 2.
  3. The confirm dialog names the version time and the count of blocks that will change, per rule 5.
  4. Restore is refused on a locked page with the lock named, per rule 7.
  5. A restore that fails leaves the page unchanged.
  6. A restore of a version older than retention is refused.
  7. Restore is undoable by restoring Before restore, with a toast link for 10 seconds, per rule 6.
  8. A restore is logged with actor and version, per rule 8.
- **Data:** none new.
- **API and events:** POST restore version.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-332
- **Acceptance:**
  - [ ] Before restore saved.
  - [ ] Locked refused.
  - [ ] Logged.
- **Test plan:** restore tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` and `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1195 [ ] Block restore and deleted blocks

- **Parent / sub-features:** deepens PGS-332. Children .1 rules, .2 states, .3 errors.
- **What it does:** Restore one block copies it below the current block with a mark and replaces nothing, per PGS-332 rule 3.
- **Rules and edge cases:**
  1. Restore one block copies it below the current block with a mark and replaces nothing, per PGS-332 rule 3.
  2. A restore of a deleted block returns it at its old position if neighbours exist, per rule 4.
  3. Otherwise it goes at the end of the page.
  4. Restoring a block twice creates two copies and says so.
  5. A block restore needs edit rights.
  6. A block with comments restores without its threads.
  7. The restored block gets a new id and a source note.
  8. Block restore is logged like a page restore.
- **Data:** none new.
- **API and events:** POST restore block.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-332
- **Acceptance:**
  - [ ] Copy below.
  - [ ] Old position.
  - [ ] Twice makes two.
- **Test plan:** block restore tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` and `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1196 [ ] Names, notes and limits

- **Parent / sub-features:** deepens PGS-333. Children .1 rules, .2 states, .3 errors.
- **What it does:** A name is up to 80 characters and a note up to 500, both plain text, per PGS-333 rule 1.
- **Rules and edge cases:**
  1. A name is up to 80 characters and a note up to 500, both plain text, per PGS-333 rule 1.
  2. A longer name or note is refused with the count.
  3. An empty name is refused.
  4. At most 25 named versions per page and the 26th asks to remove one first, per rule 3.
  5. The 25 limit is a labeled proposal.
  6. A named version is kept for the life of the page and outside retention, per rule 2.
  7. The name appears in the activity feed on creation, per rule 8.
  8. Two versions may share a name and show their times.
- **Data:** none new.
- **API and events:** POST named version.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-333
- **Acceptance:**
  - [ ] Name limit.
  - [ ] 26th asks.
  - [ ] Kept past retention.
- **Test plan:** named version tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` and `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1197 [ ] Filter, rename and delete

- **Parent / sub-features:** deepens PGS-333. Children .1 rules, .2 states, .3 errors.
- **What it does:** The list can filter to named versions only, per PGS-333 rule 4.
- **Rules and edge cases:**
  1. The list can filter to named versions only, per PGS-333 rule 4.
  2. A named version shows a tag glyph and the name in place of the summary, per rule 6.
  3. Renaming is allowed to the creator and managers, per rule 5.
  4. A rename by another person is refused with the rule.
  5. Deleting needs confirmation and is for managers only, per rule 7.
  6. Deleting a named version returns it to the normal retention window.
  7. Delete is logged in the activity feed.
  8. The filter choice is remembered for the session.
- **Data:** none new.
- **API and events:** PATCH and DELETE named version.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-333
- **Acceptance:**
  - [ ] Filter works.
  - [ ] Rename limited.
  - [ ] Delete confirmed.
- **Test plan:** rename and delete tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` and `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
