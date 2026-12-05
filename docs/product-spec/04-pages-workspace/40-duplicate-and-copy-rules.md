# 04.40 Duplicate and copy rules for pages

**Status:** reachable - `packages/core/src/pages/duplicate.ts` exists and the import graph reaches it; `packages/core/tests/pages-duplicate.test.ts` imports it; not driven in a browser.

Exact rules for what duplicating or copying a page does, item by item. PGS-005 gives the baseline; this file is the checkable list of what is copied, what is not and how names and links change.

Research: `../research/notion-inventory-02-blocks.md` (duplicate behavior), `../research/appflowy-inventory-10-import-export.md` (copy as export), `../research/capacities-inventory-01-core-model.md` (object duplicates). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-005 specifies duplicate, move and copy as link at a baseline. The item level rules below are not written elsewhere.

### PGS-510 [ ] What a duplicate copies

- **Parent / sub-features:** parent PGS-510. Children .1 content, .2 properties, .3 children.
- **What it does:** A complete list of copied items.
- **Rules and edge cases:**
  1. Copied: title with a copy suffix, blocks, page properties, icon, cover, description, accent, direction, language and display settings.
  2. Copied if chosen: child pages, as a deep copy with the same rules.
  3. Not copied: comments, suggestions, version history, share rows, publish state, locks, bookmarks, reminders, favorites and viewers.
  4. Attachments are copied by reference with a use count, not duplicated on storage.
  5. Block ids are new; internal links among copied pages are rewritten to the copies.
  6. Owner is the person duplicating.
  7. The new page goes after the original unless a target is chosen.
  8. The copy suffix is the word Copy, translated, and a numeric suffix on clash.
- **Data:** none new.
- **API and events:** `POST /api/pages/[id]/duplicate`; emits `page.duplicated`.
- **UI:** a duplicate dialog with a list of what is copied.
- **Repo placement:** `packages/core/src/pages/duplicate.ts` (new).
- **Dependencies:** PGS-005.
- **Acceptance:**
  - [ ] Comments are not copied.
  - [ ] Internal links are rewritten.
  - [ ] Attachments share storage.
- **Test plan:** item by item test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our item list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Copy suffix is localized; attachments keep names.

### PGS-511 [ ] Duplicate of databases and views inside a page

- **Parent / sub-features:** parent PGS-510. Children .1 inline, .2 linked, .3 rows.
- **What it does:** Databases inside a page follow clear rules.
- **Rules and edge cases:**
  1. An inline database is copied with its schema, views and rows.
  2. A linked view stays linked to the same source database.
  3. A relation to a database outside the copied set stays pointing to the original.
  4. A relation to a database inside the copied set points to the copy.
  5. Row page ids are new and rows keep property values.
  6. Formulas are copied as text and recomputed.
  7. The report lists databases copied and linked.
  8. Duplicate of a database with over 5000 rows runs as a job with progress.
- **Data:** none.
- **API and events:** duplicate route.
- **UI:** report lines.
- **Repo placement:** `packages/core/src/pages/duplicate-db.ts` (new).
- **Dependencies:** PGS-510, lane 03.
- **Acceptance:**
  - [ ] Linked views stay linked.
  - [ ] Relations follow the set.
  - [ ] Large copies run as jobs.
- **Test plan:** database fixtures.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our item list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Report is translated.

### PGS-512 [ ] Copy as link and copy as text

- **Parent / sub-features:** parent PGS-510. Children .1 link, .2 text, .3 markdown.
- **What it does:** Different copy actions put different things on the clipboard.
- **Rules and edge cases:**
  1. Copy link puts the page address on the clipboard and nothing else.
  2. Copy as page link puts a typed link that pastes as a link chip inside the app and as an address outside.
  3. Copy as Markdown puts the page as Markdown including front matter off by default.
  4. Copy as plain text puts text without formatting or links.
  5. Copy links keep the address stable across renames.
  6. Each action shows a toast with the action name.
  7. The clipboard format list is a constant with a test.
  8. Copy never includes private blocks of a published page when run from the public view.
- **Data:** none.
- **API and events:** none.
- **UI:** menu items.
- **Repo placement:** `apps/web/src/lib/clipboard-page.ts` (new).
- **Dependencies:** PGS-510.
- **Acceptance:**
  - [ ] Plain text has no formatting.
  - [ ] Toasts name the action.
  - [ ] Public copy omits private blocks.
- **Test plan:** clipboard tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our item list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Clipboard text keeps logical order.

### PGS-513 [ ] Cross space copy

- **Parent / sub-features:** parent PGS-510. Children .1 permissions, .2 defaults, .3 links.
- **What it does:** Copying into another space applies that space's rules.
- **Rules and edge cases:**
  1. The copy takes the default permission and template settings of the target space.
  2. Tags are matched by normalized name and created if missing.
  3. Aliases that clash in the target get a suffix and are listed.
  4. Links to pages left behind remain working for those who can read them.
  5. The person needs create rights in the target.
  6. The report lists tags created and aliases changed.
  7. Properties not present in the target are kept as extra properties.
  8. A copy to a private space does not notify anyone.
- **Data:** none.
- **API and events:** `POST /api/pages/[id]/copy-to-space`.
- **UI:** a target picker and report.
- **Repo placement:** `packages/core/src/pages/copy-space.ts` (new).
- **Dependencies:** PGS-510, PGS-402.
- **Acceptance:**
  - [ ] Target defaults apply.
  - [ ] Tags are created.
  - [ ] Aliases are renamed and listed.
- **Test plan:** copy fixtures.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our item list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Report is translated.

### PGS-514 [ ] Duplicate limits and failures

- **Parent / sub-features:** parent PGS-510. Children .1 size, .2 failure, .3 undo.
- **What it does:** Large or failing duplicates behave predictably.
- **Rules and edge cases:**
  1. A duplicate of more than 500 pages runs as a job with progress and cancel.
  2. A failure rolls back all pages created in the run and reports the first error.
  3. Cancel keeps nothing.
  4. A duplicate is undoable for 10 minutes as one job.
  5. Limits of the space and plan apply, with a refusal naming the limit.
  6. Attachments over the plan limit are skipped and listed.
  7. The duplicate never changes the source page.
  8. Offline duplicate is queued and runs on reconnect, with a visible pending item.
- **Data:** `duplicate_jobs(id, source_id, state)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/duplicate`.
- **UI:** a progress toast.
- **Repo placement:** `packages/core/src/pages/duplicate-job.ts` (new).
- **Dependencies:** PGS-510.
- **Acceptance:**
  - [ ] Failure rolls back all.
  - [ ] Source is untouched.
  - [ ] Offline queues.
- **Test plan:** rollback test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our item list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Toasts are translated.

### PGS-515 [ ] Template from duplicate and reverse

- **Parent / sub-features:** parent PGS-510. Children .1 to template, .2 from template, .3 differences.
- **What it does:** Differences between duplicating and using a template are stated.
- **Rules and edge cases:**
  1. A duplicate keeps content as it is; a template applies placeholders.
  2. Save as template copies as in PGS-261 and drops more items.
  3. Using a template from the picker never copies history.
  4. Duplicating a template makes another template.
  5. A page made from a template and a duplicate of it differ in the applied template field.
  6. The dialog explains the difference in one sentence.
  7. Both actions log to the activity feed with their own names.
  8. Both are available from the page menu.
- **Data:** none.
- **API and events:** none.
- **UI:** dialog text.
- **Repo placement:** `apps/web/src/components/pages/DuplicateHelp.tsx` (new).
- **Dependencies:** PGS-510, PGS-261.
- **Acceptance:**
  - [ ] Dialog explains the difference.
  - [ ] Duplicating a template makes a template.
  - [ ] Both log.
- **Test plan:** text test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our item list.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Sentence is translated.
