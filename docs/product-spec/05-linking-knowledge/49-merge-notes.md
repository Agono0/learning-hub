# 05.49 Merge notes

**Status:** reachable - `packages/core/src/knowledge/merge.ts` exists and the import graph reaches it; `packages/core/tests/merge.test.ts` imports it; not driven in a browser.

Combining two notes into one without losing links. Rename refactoring is 05.15; this file owns merge.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No merge exists.

### KNW-620 [ ] Merge preview

- **Parent / sub-features:** parent KNW-620. Children .1 rules, .2 states, .3 errors.
- **What it does:** A merge picks a target and a source note.
- **Rules and edge cases:**
  1. A merge picks a target and a source note.
  2. The preview shows the combined text, counts of links moved and conflicts.
  3. Source content is appended under a heading with the source title.
  4. Aliases of both notes are kept.
  5. Tags are the union.
  6. Properties conflicts are listed for choice.
  7. Merging a note with itself is refused.
  8. Locked notes block the merge.
- **Data:** none.
- **API and events:** `POST /api/notes/merge/preview`.
- **UI:** merge dialog.
- **Repo placement:** `packages/core/src/knowledge/merge.ts` (new).
- **Dependencies:** aliases and rename (05.15)
- **Acceptance:**
  - [x] Self merge refused.
  - [ ] Locked blocks.
  - [ ] Preview changes nothing.
- **Test plan:** preview tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1, 3, 4, 5, 6, 7 and 8 as pure planning in `packages/core/src/knowledge/merge.ts`: `planMergePreview` refuses a note merged into itself and a locked note on either side, appends the source under a `## <source title>` heading, keeps both alias lists, unions the tags, and lists only the properties whose values differ. `summarizeMerge` gives the counts the preview shows. Rule 2's dialog and the preview route are not built.
- **Arabic and RTL:** Heading keeps source direction.

### KNW-621 [ ] Link rewrite

- **Parent / sub-features:** parent KNW-620. Children .1 rules, .2 states, .3 errors.
- **What it does:** Links to the source are rewritten to the target.
- **Rules and edge cases:**
  1. Links to the source are rewritten to the target.
  2. Block references to source blocks keep working through block ids.
  3. Link text is preserved when custom.
  4. Backlinks counts are recomputed.
  5. The rewrite is one transaction.
  6. Failure rolls back everything.
  7. Cross workspace links get an alias, not a rewrite.
  8. The report counts rewritten links.
- **Data:** none new.
- **API and events:** `POST /api/notes/merge`.
- **UI:** none.
- **Repo placement:** `packages/core/src/knowledge/merge-links.ts` (new).
- **Dependencies:** block references (05.16), cross workspace links (KNW-450)
- **Acceptance:**
  - [x] Block refs still resolve.
  - [ ] Failure leaves both notes intact.
  - [x] Counts are exact.
- **Test plan:** rewrite tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1, 2, 3, 7 and 8 in `packages/core/src/knowledge/merge.ts`: `rewriteLinks` rewrites links, embeds and aliased links that point at the source so they point at the target, keeps a heading or block anchor so a block reference still lands, keeps custom link text, leaves a cross workspace link alone and asks for an alias instead, and counts rewritten and aliased links separately. Rules 4, 5 and 6 (backlink recompute, one transaction, rollback) are the write.
- **Arabic and RTL:** No directional content.

### KNW-622 [ ] Source note fate

- **Parent / sub-features:** parent KNW-620. Children .1 rules, .2 states, .3 errors.
- **What it does:** The source is moved to trash by default.
- **Rules and edge cases:**
  1. The source is moved to trash by default.
  2. Option to keep a redirect stub that says Merged into with a link.
  3. Stubs are marked and hidden from search.
  4. Trashed source restores keep the links rewritten, with a warning.
  5. Stubs can be removed in bulk.
  6. History of both is kept.
  7. The merge is one history entry on the target.
  8. Audit event is written.
- **Data:** `notes.merged_into`. New migration, number assigned at implementation.
- **API and events:** same merge route.
- **UI:** option group in the dialog.
- **Repo placement:** `packages/core/src/knowledge/merge-source.ts` (new).
- **Dependencies:** trash.ts
- **Acceptance:**
  - [x] Stub is hidden from search.
  - [x] Source goes to trash by default.
  - [ ] History retained.
- **Test plan:** fate tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1, 2 and 3 in `packages/core/src/knowledge/merge.ts`: `planSourceFate` trashes the source by default, or returns a redirect stub that names the target and is marked out of search. Rules 4 to 8 (restore warning, bulk stub removal, history, the audit event) are the write and the history, and `notes.merged_into` is a table this head does not add.
- **Arabic and RTL:** Stub text translated.

### KNW-623 [ ] Undo merge

- **Parent / sub-features:** parent KNW-620. Children .1 rules, .2 states, .3 errors.
- **What it does:** Merge can be undone for 24 hours.
- **Rules and edge cases:**
  1. Merge can be undone for 24 hours.
  2. Undo restores source text and its links.
  3. Edits made to the target after merge are kept.
  4. Links created after merge stay on the target.
  5. After 24 hours undo is replaced by manual split.
  6. Undo is blocked if the source was purged.
  7. Undo is one history entry.
  8. Undo is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/notes/merge/[id]/undo`.
- **UI:** undo toast and history entry.
- **Repo placement:** `packages/core/src/knowledge/merge-undo.ts` (new).
- **Dependencies:** history (04.22)
- **Acceptance:**
  - [ ] Window is 24 hours.
  - [ ] Later edits kept.
  - [ ] Purged source blocks undo.
- **Test plan:** undo tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Toast translated.

### KNW-624 [ ] Bulk merge of duplicates

- **Parent / sub-features:** parent KNW-620. Children .1 rules, .2 states, .3 errors.
- **What it does:** Duplicate candidates share a normalized title.
- **Rules and edge cases:**
  1. Duplicate candidates share a normalized title.
  2. A review list shows pairs with a similarity score.
  3. Merging pairs is always one at a time with preview.
  4. No automatic merging exists.
  5. A pair can be dismissed for 90 days.
  6. The list shows up to 100 pairs.
  7. Candidates exclude daily notes.
  8. Scores are labeled proposals.
- **Data:** `merge_dismissals`. New migration, number assigned at implementation.
- **API and events:** `GET /api/notes/duplicates`.
- **UI:** review list.
- **Repo placement:** `packages/core/src/knowledge/duplicates.ts` (new).
- **Dependencies:** knowledge integrity (05.28)
- **Acceptance:**
  - [ ] Nothing merges automatically.
  - [ ] Dismissal lasts 90 days.
  - [ ] Daily notes excluded.
- **Test plan:** candidate tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** List mirrors.
