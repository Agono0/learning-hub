# 12.74 History of titles and slugs

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Title and slug are separate fields.

### HIS-800 History of title changes

- **Parent / sub-features:** parent HIS-001, children HIS-800.1 to HIS-800.2
- **What it does:** Records each change to a page title.
- **Rules and edge cases:**
  1. Each rename keeps old and new title, actor and time.
  2. Typing is grouped: one entry per 10 seconds of quiet (proposal).
  3. Titles are up to 200 characters (proposal).
  4. An empty title is stored as Untitled with a flag.
  5. History shows the last 100 renames, then a count.
  6. A test asserts that typing groups into one entry.
- **Data:** title history rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a rename list.
- **Repo placement:** `packages/core/src/history/titles.ts` (new)
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] Grouping holds.
  - [ ] Cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No title history exists.
- **Arabic and RTL:** Titles keep their own direction.

### HIS-801 Restore a title

- **Parent / sub-features:** parent HIS-800, children HIS-801.1 to HIS-801.2
- **What it does:** Brings back an old title.
- **Rules and edge cases:**
  1. Restore writes a new rename entry.
  2. Restore needs the editor role.
  3. A restored title that clashes with the slug rule is fine, since slugs are separate.
  4. Restore on a trashed page is refused until the page is restored.
  5. The member sees the old and new title before confirm.
  6. A test asserts that slugs do not change on title restore.
- **Data:** none.
- **API and events:** `POST /api/history/titles/:id/restore`.
- **UI:** a restore action.
- **Repo placement:** `packages/core/src/history/title-restore.ts` (new)
- **Dependencies:** HIS-800
- **Acceptance:**
  - [ ] New entry.
  - [ ] Slug unchanged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No title restore exists.
- **Arabic and RTL:** None.

### HIS-802 Slug change history

- **Parent / sub-features:** parent HIS-800, children HIS-802.1 to HIS-802.2
- **What it does:** Records slug changes and releases.
- **Rules and edge cases:**
  1. Each slug change and release keeps old slug, new slug, actor and time.
  2. Entries are visible to owners.
  3. Slug entries are kept as long as the redirect, 365 days (proposal).
  4. After that the old slug is freed and the entry says so.
  5. A freed slug can be taken by any page.
  6. A test asserts that freed slugs can be taken.
- **Data:** slug history rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** an owners list.
- **Repo placement:** `packages/core/src/history/slugs.ts` (new)
- **Dependencies:** HIS-800, COL-1130
- **Acceptance:**
  - [ ] Entries kept.
  - [ ] Freed slugs reusable.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No slug history exists.
- **Arabic and RTL:** Slugs stay ASCII.

### HIS-803 Title search in history

- **Parent / sub-features:** parent HIS-800, children HIS-803.1 to HIS-803.2
- **What it does:** Finds pages by old titles.
- **Rules and edge cases:**
  1. Search matches old titles of pages the member can open.
  2. Results say matched an old title.
  3. Search never matches titles of pages without access.
  4. Old titles are searched locally when offline.
  5. Results are capped at 50 (proposal).
  6. A test asserts that no access pages are not matched.
- **Data:** none.
- **API and events:** `GET /api/search?q=...&old_titles=1`.
- **UI:** a match label.
- **Repo placement:** `packages/core/src/history/title-search.ts` (new)
- **Dependencies:** HIS-800
- **Acceptance:**
  - [ ] Old titles found.
  - [ ] Access respected.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No old title search exists.
- **Arabic and RTL:** Arabic matching ignores diacritics.

### HIS-804 Title and link text

- **Parent / sub-features:** parent HIS-800, children HIS-804.1 to HIS-804.2
- **What it does:** States how links show titles.
- **Rules and edge cases:**
  1. A link to a page shows its current title.
  2. An export freezes the title at export time.
  3. A link to a page without access shows Page, not the title.
  4. A trashed page shows its last title with a trash mark.
  5. A deleted page shows Deleted page.
  6. A test asserts that exports freeze titles.
- **Data:** none.
- **API and events:** none.
- **UI:** link labels.
- **Repo placement:** `packages/core/src/history/link-titles.ts` (new)
- **Dependencies:** HIS-800
- **Acceptance:**
  - [ ] Current title shown.
  - [ ] No leak.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No link title rule exists.
- **Arabic and RTL:** Link text keeps its own direction.

### HIS-805 Title sync

- **Parent / sub-features:** parent HIS-800, children HIS-805.1 to HIS-805.2
- **What it does:** States how renames merge.
- **Rules and edge cases:**
  1. Renames merge by last writer on the server clock.
  2. The losing rename stays in history marked superseded.
  3. Offline renames apply on reconnect.
  4. A rename of a deleted page is dropped and counted.
  5. A device with an old format ignores title history rows and shows a notice.
  6. A test asserts that the loser is kept.
- **Data:** none.
- **API and events:** rename ops in the sync batch.
- **UI:** a notice.
- **Repo placement:** `packages/core/src/history/title-sync.ts` (new)
- **Dependencies:** HIS-800
- **Acceptance:**
  - [ ] Loser kept.
  - [ ] Notice shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No title sync exists.
- **Arabic and RTL:** Notice text is translated.
