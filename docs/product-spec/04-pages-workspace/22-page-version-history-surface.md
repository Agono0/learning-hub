# 04.22 Page version history surface

What a person sees and does with the history of one page: the version list, the compare view, restore, naming, and limits. Storage and retention are lane 12; this file owns the page surface and the rules the person can check.

Research: `../research/notion-inventory-04-sharing.md` (page history by plan), `../research/obsidian-inventory-05-sync.md` (file recovery and version list), `../research/gap2b-obsidian-anki-recovery.md` (recovery behavior). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No page history surface exists. `packages/db/src/schema.ts` has no page version table; lane 12 owns storage. Notes are overwritten in place on save.

### PGS-330 [ ] Version list

- **Parent / sub-features:** parent PGS-330. Children .1 grouping, .2 labels, .3 paging.
- **What it does:** A side list shows saved versions of a page, newest first, grouped by day.
- **Rules and edge cases:**
  1. A version is created after 10 minutes of editing activity or on an explicit named save, whichever is first.
  2. The list groups by local day with a header showing the date and the count.
  3. Each row shows the time, the author names (up to 3, then a count), and a short summary such as 4 blocks changed.
  4. The list loads 30 versions and a Load more action loads 30 more.
  5. The current version is the first row and is labelled Current, and has no restore action.
  6. The retention window per plan is shown at the bottom of the list as one sentence.
  7. A person with view only rights cannot open the list; one with comment rights can read it but not restore.
  8. The list is a region with role list and rows reachable by arrow keys.
- **Data:** reads lane 12 `page_versions`.
- **API and events:** `GET /api/pages/[id]/versions?cursor=`; emits none.
- **UI:** a side panel list with day headers and rows.
- **Repo placement:** `apps/web/src/components/history/VersionList.tsx` (new).
- **Dependencies:** lane 12.
- **Acceptance:**
  - [ ] Days group by local day.
  - [ ] The current row has no restore.
  - [ ] Rights gate the list.
- **Test plan:** grouping test across a timezone; paging test; rights test.
- **Sources:** `../research/gap2b-obsidian-anki-recovery.md` (behavior only); our surface rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dates use the user calendar and digit setting; the panel sits on the inline end side.

### PGS-331 [ ] Compare view

- **Parent / sub-features:** parent PGS-330. Children .1 diff, .2 navigation, .3 options.
- **What it does:** A person compares any version with the current one or with another version.
- **Rules and edge cases:**
  1. The diff is block based; added blocks are marked, removed blocks are marked and changed blocks show inline word changes.
  2. Marks use an icon and a text label as well as color.
  3. Next and previous change actions move through changes in document order, with a count such as 3 of 12.
  4. A toggle hides unchanged blocks and shows only changes, with a count of hidden blocks.
  5. Property changes show as a list before the body, with old and new values.
  6. A moved block shows as moved with the old and new position, not as a delete and an add.
  7. A comparison of versions more than 1000 blocks apart in size shows a notice that it may take a moment and runs in a worker.
  8. The diff is read only and copying text from it is allowed.
- **Data:** none.
- **API and events:** `GET /api/pages/[id]/versions/[v]/diff?against=`; emits none.
- **UI:** a diff pane, change navigation, a hide unchanged toggle.
- **Repo placement:** `apps/web/src/components/history/VersionDiff.tsx` (new), `packages/core/src/history/block-diff.ts` (new).
- **Dependencies:** PGS-330.
- **Acceptance:**
  - [ ] Moves show as moves.
  - [ ] Marks are not color only.
  - [ ] Navigation shows a count.
- **Test plan:** diff fixtures for add, remove, change, move; navigation test.
- **Sources:** `../research/gap2b-obsidian-anki-recovery.md` (behavior only); our surface rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Inline word diffs run on logical order and isolate bidi runs.

### PGS-332 [ ] Restore a version

- **Parent / sub-features:** parent PGS-330. Children .1 whole page, .2 one block, .3 undo.
- **What it does:** A person can restore a whole version or copy one block from it.
- **Rules and edge cases:**
  1. Restore whole page needs edit rights and replaces the body and properties with the old version.
  2. A restore first saves the current state as a new version named Before restore, so nothing is lost.
  3. Restore one block copies that block below the current block with a mark, without replacing anything.
  4. A restore of a deleted block brings it back at its old position if the neighbours exist, otherwise at the end.
  5. The confirm dialog names the version time and the count of blocks that will change.
  6. A restore is undoable by restoring the Before restore version, and the toast links to it for 10 seconds.
  7. Restore is refused on a locked page with the lock named.
  8. A restore is logged with actor and version in the page activity.
- **Data:** none new.
- **API and events:** `POST /api/pages/[id]/versions/[v]/restore`; emits `page.restored`.
- **UI:** a restore button, a confirm dialog, a toast with an undo link.
- **Repo placement:** `apps/web/src/components/history/RestoreVersion.tsx` (new).
- **Dependencies:** PGS-330, PGS-331.
- **Acceptance:**
  - [ ] A Before restore version is saved.
  - [ ] Locked pages refuse.
  - [ ] One block copy replaces nothing.
- **Test plan:** before restore test; lock test; deleted block test.
- **Sources:** `../research/gap2b-obsidian-anki-recovery.md` (behavior only); our surface rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The confirm dialog is translated; block copy keeps the block direction.

### PGS-333 [ ] Named versions and notes

- **Parent / sub-features:** parent PGS-330. Children .1 name, .2 protect, .3 filter.
- **What it does:** A person can name a version and protect it from the normal retention clean up.
- **Rules and edge cases:**
  1. A name is up to 80 characters and a note up to 500, and both are plain text.
  2. A named version is kept for the life of the page and does not count toward the retention window.
  3. At most 25 named versions per page; the 26th asks to remove one first.
  4. The list can filter to named versions only.
  5. Renaming is allowed to the creator and managers.
  6. A named version shows a tag glyph and the name in place of the summary.
  7. Deleting a named version needs confirmation and can be done by managers only.
  8. The name appears in the activity feed when created.
- **Data:** `page_versions.name`, `note`, `protected`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/versions/[v]`; emits `version.named`.
- **UI:** a name field, a protected badge, a filter chip.
- **Repo placement:** `apps/web/src/components/history/NamedVersion.tsx` (new).
- **Dependencies:** PGS-330.
- **Acceptance:**
  - [ ] Named versions skip the retention clean up.
  - [ ] The 26th needs a removal.
  - [ ] Filter works.
- **Test plan:** retention test; limit test; filter test.
- **Sources:** `../research/gap2b-obsidian-anki-recovery.md` (behavior only); our surface rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Names accept any script and keep their direction.

### PGS-334 [ ] Authors and attribution in history

- **Parent / sub-features:** parent PGS-330. Children .1 authors, .2 colors, .3 privacy.
- **What it does:** Versions show who changed what, with colors that match the live collaboration colors.
- **Rules and edge cases:**
  1. A version lists the people who edited since the previous version and the number of blocks each changed.
  2. The author color in the diff matches the cursor color from lane 09 for that person.
  3. A guest author shows as Guest plus the name if the viewer may see it.
  4. A removed person shows their last known display name in a muted style.
  5. A bot or import author shows its source name, such as Import or Automation, and never a fake person.
  6. A person can hide their name from history only through the workspace privacy setting, which shows Someone instead; it applies to new versions only.
  7. Authors list is capped at 3 names with an overflow count and a tooltip with the rest.
  8. Attribution is not shown in the public page or exports unless the export option is on.
- **Data:** reads lane 12 version authors.
- **API and events:** part of version list response.
- **UI:** author chips, color keys.
- **Repo placement:** `apps/web/src/components/history/Authors.tsx` (new).
- **Dependencies:** PGS-330.
- **Acceptance:**
  - [ ] Bots are never shown as people.
  - [ ] Hide applies to new versions only.
  - [ ] Overflow shows a count.
- **Test plan:** author list test; privacy test; overflow test.
- **Sources:** `../research/gap2b-obsidian-anki-recovery.md` (behavior only); our surface rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Names isolate bidi; chips order is by change count.

### PGS-335 [ ] History across moves, renames and duplicates

- **Parent / sub-features:** parent PGS-330. Children .1 rename, .2 move, .3 duplicate.
- **What it does:** History follows the page when it is renamed or moved, and a duplicate starts fresh.
- **Rules and edge cases:**
  1. A rename is a version row with a summary Renamed from and to, and does not create a body copy.
  2. A move is recorded with the old and new parent names and never changes the body.
  3. A duplicate starts with one version Duplicated from and the source link, and does not copy the history.
  4. A page converted from one kind to another keeps history and logs the conversion.
  5. Merge of two pages logs a version on the target and keeps the source in trash with its own history.
  6. A page restored from trash resumes its history with a Restored row.
  7. History of a page moved to another workspace is copied once and marked as moved.
  8. The summary text for each kind comes from a fixed catalog.
- **Data:** none new.
- **API and events:** part of version create.
- **UI:** rows with kind icons.
- **Repo placement:** `packages/core/src/history/summaries.ts` (new).
- **Dependencies:** PGS-330.
- **Acceptance:**
  - [ ] A duplicate does not copy history.
  - [ ] A rename does not copy the body.
  - [ ] Restore resumes history.
- **Test plan:** kind summary tests; duplicate test.
- **Sources:** `../research/gap2b-obsidian-anki-recovery.md` (behavior only); our surface rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Summary templates are translated with positional variables so word order can change in Arabic.
