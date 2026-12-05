# 06.26 Page designer: duplication and bulk actions

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/lib/plugins.ts` and `packages/core/src/design-tokens/index.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-2600 Duplicating a page

- **Parent / sub-features:** child of DSG-100, children DSG-2600.1 (copy), DSG-2600.2 (identity), DSG-2600.3 (placement)
- **What it does:** Copies a page with all its blocks and layout, gives the copy fresh identity, and puts it next to the original, so a user can branch a page without rebuilding it.
- **Rules and edge cases:**
  - 1. The copy includes blocks, layout, page properties, language settings and page level style overrides.
  - 2. The copy gets a new page id and new block anchors, and internal links inside the copy point at the copy (DSG-2400).
  - 3. Comments and page history are not copied; the copy starts with an empty history and a first entry naming the source page.
  - 4. The copy's title is the source title plus a numbered suffix, and a title that already exists gets the next free number.
  - 5. The copy is created in the same parent location as the source, immediately after it, and the user is taken to the copy.
  - 6. Permissions are not copied from the source page; the copy inherits from its parent location, and the user is told when that differs.
  - 7. Duplicating a page the user can read but not edit is refused, with the reason shown rather than a silent failure.
- **Data:** page copy record, source page reference.
- **API and events:** page duplicated event.
- **UI:** duplicate action in the page menu.
- **Repo placement:** page service, page menu.
- **Dependencies:** DSG-100, DSG-2400, DSG-2000.
- **Acceptance:**
  - [ ] Blocks, layout and properties copied.
  - [ ] New ids and rewritten internal links.
  - [ ] No comments or history copied.
  - [ ] Permission inheritance stated.
- **Test plan:** integration (duplicate a page with links and comments), unit (title numbering), permission test (read only source).
- **Sources:** our design.
- **Baseline:** `[ ]` no page duplication.
- **Arabic and RTL:** Title suffix uses locale digits (DSG-1703); the copy keeps the source direction settings.

### DSG-2601 Duplicating a block or a selection

- **Parent / sub-features:** child of DSG-2600, children DSG-2601.1 (single), DSG-2601.2 (multi), DSG-2601.3 (bindings)
- **What it does:** Copies one block or a selection into the same page or another page, keeping settings but never duplicating a live data binding by accident.
- **Rules and edge cases:**
  - 1. A copied block keeps its type, style and settings, and gets a new anchor.
  - 2. A copied block's data binding is kept as a reference to the same source, and the copy is marked as sharing the binding.
  - 3. A multi block copy keeps relative positions and internal spacing between the copied blocks.
  - 4. Pasting into another page is allowed when the user can edit that page, and refused with a message otherwise.
  - 5. A copied block whose type is not available on the target page (a removed widget) pastes as a placeholder naming the type, never silently dropped.
  - 6. Copy and paste within one page is one undo step per paste.
  - 7. Copied blocks never carry comments; the paste notes that comments stayed with the original.
- **Data:** block copy record, shared binding marker.
- **API and events:** none.
- **UI:** copy and paste actions, paste placeholder.
- **Repo placement:** designer canvas, block model.
- **Dependencies:** DSG-2600, DSG-1200.
- **Acceptance:**
  - [ ] New anchor per copy.
  - [ ] Shared binding marked, not duplicated.
  - [ ] Unavailable type pastes as a named placeholder.
  - [ ] Comments stay with the original.
- **Test plan:** integration (copy across pages), unit (binding marker), UI (undo granularity).
- **Sources:** our design.
- **Baseline:** `[ ]` no block copy path.
- **Arabic and RTL:** Placeholder text translated; copied blocks keep their own direction settings.

### DSG-2602 Bulk style changes

- **Parent / sub-features:** child of DSG-2600, children DSG-2602.1 (scope), DSG-2602.2 (preview), DSG-2602.3 (undo)
- **What it does:** Applies a style change to many blocks at once, with a count and a preview before it lands, so a page wide restyle does not need fifty clicks.
- **Rules and edge cases:**
  - 1. Scope options are: selection, all blocks of a type on the page, all blocks in a container, or the whole page.
  - 2. The control shows how many blocks the scope covers before any change.
  - 3. A preview applies the change visually with a way to cancel, and nothing is written until the user confirms.
  - 4. A bulk change is one undo step, whatever the block count.
  - 5. Blocks that already have an explicit override of the changed property are listed separately, and the user chooses whether to include them.
  - 6. A bulk change never touches a block on another page.
  - 7. A bulk change that would break a block's minimum size (DSG-2504) is refused for those blocks and the count is reported.
- **Data:** scope, affected block list, overrides list.
- **API and events:** none.
- **UI:** a bulk style panel with scope selector and preview.
- **Repo placement:** designer canvas, style engine.
- **Dependencies:** DSG-200, DSG-2504.
- **Acceptance:**
  - [ ] Four scope options with counts.
  - [ ] Preview before write.
  - [ ] Overrides handled explicitly.
  - [ ] One undo step.
- **Test plan:** UI (each scope), unit (undo), integration (override inclusion).
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk style path.
- **Arabic and RTL:** Panel labels translated; preview renders in the page's own direction.

### DSG-2603 Bulk move and bulk delete

- **Parent / sub-features:** child of DSG-2600, children DSG-2603.1 (move), DSG-2603.2 (delete), DSG-2603.3 (safety)
- **What it does:** Moves or deletes several selected blocks in one action, with a clear statement of what will happen to their links, bindings and comments.
- **Rules and edge cases:**
  - 1. Bulk move reorders the selection as a group and keeps relative order.
  - 2. Bulk move to another page rewrites links as in DSG-2404 and reports the rewritten count once.
  - 3. Bulk delete states the block count, the comment count and the backlink count before confirming.
  - 4. Deleted blocks keep their 30 day tombstones so links resolve to a removed state (DSG-2400).
  - 5. Bulk delete is one undo step and the undo restores anchors, comments and bindings together.
  - 6. A locked block in the selection is skipped and named in the confirmation, not silently included.
  - 7. Bulk delete of more than 50 blocks requires typing the page title to confirm.
- **Data:** selection, deletion record with tombstones.
- **API and events:** none.
- **UI:** confirmation dialog with counts.
- **Repo placement:** designer canvas, page service.
- **Dependencies:** DSG-2602, DSG-2402.
- **Acceptance:**
  - [ ] Counts stated before delete.
  - [ ] Undo restores everything together.
  - [ ] Locked blocks skipped and named.
  - [ ] Title confirmation above 50 blocks.
- **Test plan:** integration (delete a selection then undo), UI (confirmation contents).
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk delete.
- **Arabic and RTL:** Dialog text translated; counts use locale digits; title confirmation compares the title as typed in its own direction.

### DSG-2604 Duplicating into another workspace

- **Parent / sub-features:** child of DSG-2600, children DSG-2604.1 (allowed), DSG-2604.2 (rewrite), DSG-2604.3 (limits)
- **What it does:** Lets a user carry a page into a second workspace they belong to, while making clear what cannot come along.
- **Rules and edge cases:**
  - 1. Duplication across workspaces requires edit rights in both, and is refused otherwise with the missing side named.
  - 2. Blocks whose data source does not exist in the target workspace paste as empty states naming the missing source, never as stale data.
  - 3. Theme tokens not present in the target workspace fall back to that workspace's nearest token, and the fallbacks are listed once.
  - 4. People references in text do not resolve in the target workspace and become plain names.
  - 5. Permissions are not carried across; the copy follows the target location.
  - 6. Comments, history and backlinks do not cross.
  - 7. The result summary lists the counts of fallbacks, empty states and unresolved names so the user knows what to fix.
- **Data:** cross workspace copy record.
- **API and events:** none.
- **UI:** a destination picker and a result summary.
- **Repo placement:** page service, workspace boundary.
- **Dependencies:** DSG-2600, DSG-2000.
- **Acceptance:**
  - [ ] Both side rights required.
  - [ ] Missing sources become empty states.
  - [ ] Token fallbacks listed.
  - [ ] Summary of what needs fixing.
- **Test plan:** integration (copy between two workspaces), permission test (one side read only).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross workspace copy.
- **Arabic and RTL:** Picker and summary translated; names keep their own direction.

### DSG-2605 Duplicating a whole section tree

- **Parent / sub-features:** child of DSG-2600, children DSG-2605.1 (tree), DSG-2605.2 (size), DSG-2605.3 (progress)
- **What it does:** Copies a page and everything under it as one operation, with progress and a stop action, so a whole area can be branched safely.
- **Rules and edge cases:**
  - 1. The copy takes the page, its child pages and their blocks, up to 200 pages per operation.
  - 2. Above 200 pages the action is refused with the count, and the user is told to copy in parts.
  - 3. Internal links between copied pages point at the copies; links to pages outside the tree keep pointing at the originals.
  - 4. Progress is shown per page with a running count, and a stop action leaves completed copies in place with a note naming the stop point.
  - 5. A stopped copy is not rolled back automatically, because partial trees are sometimes wanted; the note says so.
  - 6. Each copied page gets its own first history entry naming the source.
  - 7. Only pages the user can read are copied; a child page the user cannot read is skipped and listed at the end.
- **Data:** tree copy job record.
- **API and events:** copy job progress.
- **UI:** progress panel with stop.
- **Repo placement:** page service, job runner.
- **Dependencies:** DSG-2600, DSG-2604.
- **Acceptance:**
  - [ ] 200 page cap with a clear refusal.
  - [ ] Internal links rewritten within the tree only.
  - [ ] Stop leaves copies and names the stop point.
  - [ ] Unreadable children skipped and listed.
- **Test plan:** integration (copy a 5 page tree), unit (link rewrite boundaries), failure test (stop mid job).
- **Sources:** our design.
- **Baseline:** `[ ]` no tree copy.
- **Arabic and RTL:** Progress and notes translated; titles keep their own direction.

### DSG-2606 Duplication and the audit trail

- **Parent / sub-features:** child of DSG-2600, children DSG-2606.1 (record), DSG-2606.2 (visibility), DSG-2606.3 (retention)
- **What it does:** Records every copy so it is possible to see where a page came from, without treating a copy as suspicious.
- **Rules and edge cases:**
  - 1. Each copy records source page, source workspace, actor, time and the operation kind: page, block, selection or tree.
  - 2. The copy's own history shows the source on its first entry, visible to anyone who can read the copy.
  - 3. The source page's history does not list copies made from it, so a shared page does not reveal who copied it.
  - 4. Cross workspace copies are recorded on both sides, because both workspaces' auditors need the record.
  - 5. Records are kept for 400 days, aligned with page history retention (DSG-2200).
  - 6. A record never includes block content, only identifiers and counts.
  - 7. Deleting a copy does not delete the record of where it came from.
- **Data:** copy audit records.
- **API and events:** audit entry per copy.
- **UI:** first history entry on the copy.
- **Repo placement:** audit log, page history.
- **Dependencies:** DSG-2600, DSG-2200.
- **Acceptance:**
  - [ ] Record names source, actor, time, kind.
  - [ ] Source page does not reveal copiers.
  - [ ] Both sides recorded for cross workspace.
  - [ ] Record survives copy deletion.
- **Test plan:** integration (copy and read history), permission test (source page history), retention unit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no copy audit.
- **Arabic and RTL:** History entries translated; names and titles keep their own direction.
