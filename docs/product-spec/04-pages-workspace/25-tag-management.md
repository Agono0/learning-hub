# 04.25 Tag management

**Status:** reachable - `packages/core/src/tags/normalize.ts` exists and the import graph reaches it; `packages/core/tests/tags-normalize.test.ts` imports it; not driven in a browser.

Managing tags as objects: the tag list, rename, merge, nesting, colors, cleanup and tag pages. PGS-020 to 022 own basic tags and search by tag; this file owns the management surface and the rules that keep tags clean.

Research: `../research/obsidian-inventory-06-properties.md` (tags as properties), `../research/logseq-inventory-03-journals-graph-search.md` (tag pages), `../research/capacities-inventory-01-core-model.md` (tags and types). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/db/src/schema.ts` stores tags as text on notes with no tag table, no color and no nesting. There is no tag management screen.

### PGS-360 [ ] Tag list and counts

- **Parent / sub-features:** parent PGS-360. Children .1 list, .2 sort, .3 filter.
- **What it does:** A tag manager lists every tag with a count of pages.
- **Rules and edge cases:**
  1. The list shows the tag name, the count of pages and the count of other items that use it.
  2. Sort options are name, count and last used, with name as default and code point order after case folding.
  3. A filter box matches by prefix then substring.
  4. Counts update within 5 seconds of a change and are exact, not estimates.
  5. A tag with a count of zero is shown dimmed and offered for cleanup.
  6. Selecting a tag opens the search for that tag (PGS-021).
  7. The list is virtualized above 200 rows.
  8. The list is available to anyone with edit rights, and read only for others.
- **Data:** `tags(id, workspace_id, name, normalized, color, parent_id, created_at)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/tags?sort=&q=`; emits none.
- **UI:** a table with count columns and a filter.
- **Repo placement:** `apps/web/src/components/tags/TagManager.tsx` (new).
- **Dependencies:** PGS-020, PGS-021.
- **Acceptance:**
  - [ ] Counts are exact.
  - [ ] Zero count tags are dimmed.
  - [ ] Virtualized past 200 rows.
- **Test plan:** count test; sort test; virtualization test.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Sorting folds Arabic letter forms and ignores diacritics; the table mirrors.

### PGS-361 [ ] Tag name rules

- **Parent / sub-features:** parent PGS-360. Children .1 characters, .2 normalize, .3 length.
- **What it does:** A tag name has fixed rules for characters, case and length.
- **Rules and edge cases:**
  1. A name is 1 to 60 characters and may hold letters of any script, digits, hyphen, underscore and the nesting slash.
  2. Spaces are not allowed; a typed space ends the tag in the editor and is replaced by a hyphen in the manager.
  3. Names are stored as typed and compared by a normalized form: Unicode NFKC, case folded, Arabic diacritics removed, and tatweel removed.
  4. Two tags with the same normalized form cannot exist; the second add reuses the first.
  5. A name cannot start or end with a slash, and cannot hold two slashes in a row.
  6. A name made only of digits is refused to avoid clashing with issue numbers.
  7. Emoji are allowed and count as one character each.
  8. The refusal message names the rule that failed.
- **Data:** `tags.normalized` unique per workspace.
- **API and events:** `POST /api/tags`; emits `tag.created`.
- **UI:** an inline validation message.
- **Repo placement:** `packages/core/src/tags/normalize.ts` (new).
- **Dependencies:** PGS-360.
- **Acceptance:**
  - [ ] Normalized duplicates are reused.
  - [ ] Digits only is refused.
  - [ ] Messages name the rule.
- **Test plan:** normalization table test with Arabic cases; rule tests.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic diacritics and tatweel are ignored in comparison; the display keeps the typed form.

### PGS-362 [ ] Rename and merge tags

- **Parent / sub-features:** parent PGS-360. Children .1 rename, .2 merge, .3 undo.
- **What it does:** Renaming changes a tag everywhere, and merging combines two tags into one.
- **Rules and edge cases:**
  1. Rename updates the tag row once and pages show the new name without rewriting each page.
  2. A rename to a name whose normalized form exists is offered as a merge.
  3. Merge moves all uses of the source tag to the target and deletes the source after the move succeeds.
  4. A merge shows the counts that will move and the pages that already hold both tags.
  5. Merge and rename are one job and can be undone for 10 minutes from the activity list.
  6. Pages in a locked state still get tag changes, with the lock noted in the report, since a tag is not content.
  7. Tag references inside text, such as inline tags, are rewritten in the same job.
  8. A job that fails part way rolls back and reports the first failing page.
- **Data:** `tag_jobs(id, kind, source_id, target_id, state, undo_until)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/tags/[id]/rename`, `POST /api/tags/[id]/merge`; emits `tag.merged`.
- **UI:** a rename field, a merge dialog with counts.
- **Repo placement:** `apps/web/src/components/tags/MergeTag.tsx` (new).
- **Dependencies:** PGS-360, PGS-361.
- **Acceptance:**
  - [ ] Merge is undoable for 10 minutes.
  - [ ] Inline tags are rewritten.
  - [ ] Failure rolls back.
- **Test plan:** merge fixture test; undo test; rollback test.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Counts use the digit setting.

### PGS-363 [ ] Nested tags

- **Parent / sub-features:** parent PGS-360. Children .1 slash path, .2 tree, .3 move.
- **What it does:** A slash makes a tag a child of another, and the manager shows a tree.
- **Rules and edge cases:**
  1. A tag named a/b is a child of a, and a is created implicitly if missing.
  2. The tree view shows counts for each node and the sum of its descendants as a second figure.
  3. Searching for a parent tag includes children by default, with a toggle to exclude them.
  4. Renaming a parent renames all descendant paths in the same job.
  5. Moving a tag to another parent is a rename of its path and is checked for a clash.
  6. Depth is limited to 6 levels and deeper names are refused.
  7. Deleting a parent with children asks to delete the children or to move them up one level.
  8. The tree is keyboard navigable with arrow keys and expand and collapse keys.
- **Data:** uses `tags.parent_id`.
- **API and events:** `PATCH /api/tags/[id]/parent`; emits `tag.moved`.
- **UI:** a tree with counts and expanders.
- **Repo placement:** `apps/web/src/components/tags/TagTree.tsx` (new).
- **Dependencies:** PGS-360, PGS-361.
- **Acceptance:**
  - [ ] Depth over 6 is refused.
  - [ ] Parent search includes children by default.
  - [ ] Delete asks about children.
- **Test plan:** path rename test; depth test; keyboard test.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The tree indents on the leading side; expand and collapse arrows mirror.

### PGS-364 [ ] Tag colors and icons

- **Parent / sub-features:** parent PGS-360. Children .1 palette, .2 contrast, .3 default.
- **What it does:** A tag can carry a color and an icon for quick scanning.
- **Rules and edge cases:**
  1. The palette has 10 named colors, each with a light and dark theme pair that meets 4.5 to 1 text contrast.
  2. A tag without a color uses the neutral tone and never a random color.
  3. The icon is one emoji or one icon from the built in set, and is optional.
  4. A tag shows its color as a chip background with the name in readable text, and never as color alone, since the name is always shown.
  5. A child tag inherits the parent color unless set.
  6. Color changes apply live to chips in open pages.
  7. The color name is exposed to assistive technology only in the manager, not on every chip.
  8. Colors are workspace wide and not per person.
- **Data:** uses `tags.color`, `tags.icon`.
- **API and events:** `PATCH /api/tags/[id]`; emits `tag.styled`.
- **UI:** a color picker and an icon picker.
- **Repo placement:** `apps/web/src/components/tags/TagStyle.tsx` (new).
- **Dependencies:** PGS-360.
- **Acceptance:**
  - [ ] All palette pairs meet 4.5 to 1.
  - [ ] Children inherit.
  - [ ] Chips always show the name.
- **Test plan:** contrast test over the palette; inherit test.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Chips keep the name direction; the icon sits at the leading side.

### PGS-365 [ ] Unused tag cleanup

- **Parent / sub-features:** parent PGS-360. Children .1 detect, .2 delete, .3 undo.
- **What it does:** Tags with no uses can be found and removed in one step.
- **Rules and edge cases:**
  1. Unused means the page count and item count are both zero and it has no children in use.
  2. The cleanup list is shown with a checkbox per tag and a select all, and nothing is deleted without a confirm that names the count.
  3. A tag created in the last 24 hours is excluded from the list.
  4. Delete is soft for 30 days, so a tag can be restored with its color and parent.
  5. A tag used only in trashed pages counts as used until the pages are emptied from trash.
  6. The cleanup can be run only by managers.
  7. A cleanup logs the count and the actor in the audit log.
  8. A scheduled cleanup does not exist; cleanup is always manual.
- **Data:** `tags.archived_at`.
- **API and events:** `POST /api/tags/cleanup`; emits `tag.cleaned`.
- **UI:** a cleanup dialog.
- **Repo placement:** `apps/web/src/components/tags/TagCleanup.tsx` (new).
- **Dependencies:** PGS-360.
- **Acceptance:**
  - [ ] Trashed uses count as used.
  - [ ] New tags are excluded.
  - [ ] Delete is soft for 30 days.
- **Test plan:** unused detection test; soft delete test.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Confirm text is translated with a count variable.
