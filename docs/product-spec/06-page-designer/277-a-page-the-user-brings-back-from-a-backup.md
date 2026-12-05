# 06.277 Page designer: a page the user brings back from a backup

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Page history and restoring is DSG-6600, the local draft after a crash is DSG-5700, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-27700 A page the user brings back from a backup

- **Parent / sub-features:** child of DSG-6600, children DSG-27700.1 (the restore), DSG-27700.2 (the user), DSG-27700.3 (limits)
- **What it does:** Brings a page back from a backup the user holds, and never overwrites a page that already exists without their word.
- **Rules and edge cases:**
  - 1. A page is restored from a backup as a copy with its own name, on the rule in DSG-6600.
  - 2. The app never overwrites an existing page through a restore, on the rule in DSG-27704.
  - 3. A user who restores sees what the backup holds before it lands, on the rule in DSG-27700.
  - 4. The app never restores a page whose backup is incomplete without saying so, on the rule in DSG-27704.
  - 5. A user who restores a page they already have sees both pages listed, on the rule in DSG-27700.
  - 6. The app never counts a restore as an edit by the user, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who restores a page whose owner has left gets the page under their own account, on the rule in DSG-27701.
- **Data:** the page and the backup.
- **API and events:** none.
- **UI:** the page list; states: restored copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and its blocks.
- **Dependencies:** DSG-6600.
- **Acceptance:**
  - [ ] Restored as a copy.
  - [ ] Nothing overwritten.
  - [ ] Contents shown first.
  - [ ] Incomplete backup named.
  - [ ] Both pages listed.
- **Test plan:** unit (restore path), manual script (restore a page from a backup of the same page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page and its blocks at commit 37105ab and no rule covers bringing one back from a backup.
- **Arabic and RTL:** The restored copy keeps each block's own direction, and its name reads in the direction the user wrote it.

### DSG-27701 A backup made by another person

- **Parent / sub-features:** child of DSG-27700, children DSG-27701.1 (the other backup), DSG-27701.2 (the user), DSG-27701.3 (limits)
- **What it does:** Restores a page from a backup another person made and shows who it came from, and never gives the user rights the backup's own owner did not have.
- **Rules and edge cases:**
  - 1. A restore from another person's backup names that person, on the rule in DSG-27700.
  - 2. The app never gives the user more reach than the backup's own page had, on the rule in DSG-27704.
  - 3. A user who restores such a page becomes its owner, on the rule in DSG-27701.
  - 4. The app never restores a backup of a page the user could not see at the time, on the rule in DSG-6600.
  - 5. A user who restores a page with comments gets them without their writers' own names, on the rule in DSG-18000.
  - 6. The app never counts another person's backup as a share, on the rule in DSG-27701.
  - 7. A user who restores a page from a backup of a deleted page gets a working copy, on the rule in DSG-27700.
- **Data:** the page and the backup.
- **API and events:** none.
- **UI:** the page list; states: restored from another person's backup.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and its blocks.
- **Dependencies:** DSG-27700.
- **Acceptance:**
  - [ ] Source person named.
  - [ ] No extra reach.
  - [ ] Restorer is the owner.
  - [ ] Comments without names.
  - [ ] Working copy.
- **Test plan:** unit (other backup path), manual script (restore a page from a backup a colleague made).
- **Sources:** our design.
- **Baseline:** no rule covers a backup made by another person at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27702 A restore that clashes with an open page

- **Parent / sub-features:** child of DSG-27700, children DSG-27702.1 (the open copy), DSG-27702.2 (the user), DSG-27702.3 (limits)
- **What it does:** Keeps an open page as it is when a restore lands beside it, and never merges the two.
- **Rules and edge cases:**
  - 1. A restore of a page the user has open lands as a separate copy, on the rule in DSG-27700.
  - 2. The app never merges a restored copy into the open page, on the rule in DSG-27704.
  - 3. A user with the page open sees the restored copy in the list without a reload, on the rule in DSG-27702.
  - 4. The app never closes the open page through a restore, on the rule in DSG-27702.
  - 5. A user who edits the open page after a restore keeps their own edits, on the rule in DSG-27700.
  - 6. The app never counts the restore as an edit in the open page's history, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who restores twice sees two copies with their own dates, on the rule in DSG-27702.
- **Data:** the page and the restored copy.
- **API and events:** none.
- **UI:** the page; states: restore beside an open page.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and its blocks.
- **Dependencies:** DSG-27700.
- **Acceptance:**
  - [ ] Separate copy.
  - [ ] Nothing merged.
  - [ ] Copy in the list.
  - [ ] Open page kept.
  - [ ] Two copies for two restores.
- **Test plan:** unit (clash path), manual script (open a page and restore a backup of it).
- **Sources:** our design.
- **Baseline:** no rule covers a restore that clashes with an open page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27703 A restore the user undoes

- **Parent / sub-features:** child of DSG-27700, children DSG-27703.1 (the undo), DSG-27703.2 (the user), DSG-27703.3 (limits)
- **What it does:** Removes a restored copy when the user undoes the restore, and never takes anything else with it.
- **Rules and edge cases:**
  - 1. An undo after a restore removes the restored copy, on the rule in DSG-27700.
  - 2. The app never removes another page through an undo of a restore, on the rule in DSG-27704.
  - 3. A user who undoes a restore sees the list as it was, on the rule in DSG-27703.
  - 4. The app never removes the copy once the user has edited it, without their word, on the rule in DSG-27703.
  - 5. A user who edited a restored copy and then undoes sees a plain line that it holds their own work, on the rule in DSG-27700.
  - 6. The app never counts an undone restore as a deleted page, on the rule in DSG-27703.
  - 7. A user who undoes a restore of a page they own keeps their own page as it was, on the rule in DSG-27700.
- **Data:** the restored copy.
- **API and events:** none.
- **UI:** the page list; states: restore undone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and its blocks.
- **Dependencies:** DSG-27700.
- **Acceptance:**
  - [ ] Copy removed.
  - [ ] Nothing else removed.
  - [ ] List as before.
  - [ ] Edited copy kept.
  - [ ] Own page kept.
- **Test plan:** unit (undo path), manual script (restore a page and undo it).
- **Sources:** our design.
- **Baseline:** no rule covers a restore the user undoes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27704 What a restore never changes

- **Parent / sub-features:** child of DSG-27700, children DSG-27704.1 (the limits), DSG-27704.2 (the user), DSG-27704.3 (limits)
- **What it does:** Keeps a restore a new copy, and never a change to the page it came from, the backup itself, or another person's own work.
- **Rules and edge cases:**
  - 1. A restore never changes the page the backup was made from, on the rule in DSG-27700.
  - 2. A restore never changes the backup file the user holds, on the rule in DSG-27704.
  - 3. A restore never changes another person's own page, on the rule in DSG-27701.
  - 4. A restore never changes the page's own history beyond one entry for the copy, on the rule in `packages/db/src/repos/canvas.ts`.
  - 5. A restore never changes who can see the original page, on the rule in DSG-6600.
  - 6. A restore never changes the user's own record of what they edited, on the rule in DSG-27704.
  - 7. A restore never changes the page's own comments on the original, on the rule in DSG-18000.
- **Data:** none.
- **API and events:** none.
- **UI:** the page list; states: any restore.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and its blocks.
- **Dependencies:** DSG-27700.
- **Acceptance:**
  - [ ] Original kept.
  - [ ] Backup kept.
  - [ ] Others untouched.
  - [ ] Reach kept.
  - [ ] Comments kept.
- **Test plan:** unit (no stored change beyond the copy), manual script (restore a page and compare the original and the backup).
- **Sources:** our design.
- **Baseline:** no rule covers what a restore never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
