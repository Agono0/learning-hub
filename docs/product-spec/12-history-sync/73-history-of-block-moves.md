# 12.73 History of block moves

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A move changes parent and position only.

### HIS-790 History of block moves

- **Parent / sub-features:** parent HIS-001, children HIS-790.1 to HIS-790.2
- **What it does:** Records when a block is moved in a page.
- **Rules and edge cases:**
  1. A move entry holds block id, old parent, old position, new parent and new position.
  2. A move by drag and a move by keyboard are the same entry type.
  3. Many moves in 5 seconds by one member group into one entry (proposal).
  4. A move of a block with children moves the children and records one entry.
  5. The entry shows titles, not ids.
  6. A test asserts that moves within 5 seconds group.
- **Data:** move entry type; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a history row.
- **Repo placement:** `packages/core/src/history/moves.ts` (new)
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] Entry recorded.
  - [ ] Grouping holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No move history exists.
- **Arabic and RTL:** Positions are logical, so a move reads the same in RTL.

### HIS-791 Undo a move

- **Parent / sub-features:** parent HIS-790, children HIS-791.1 to HIS-791.2
- **What it does:** Reverses a move.
- **Rules and edge cases:**
  1. Undo puts the block back to its old parent and position.
  2. If the old parent is gone, the block goes to the page root.
  3. If the old position is out of range, it goes last.
  4. Undo is a new entry.
  5. Undo needs the editor role.
  6. A test asserts the root fallback.
- **Data:** none.
- **API and events:** `POST /api/history/moves/:id/undo`.
- **UI:** an undo action.
- **Repo placement:** `packages/core/src/history/move-undo.ts` (new)
- **Dependencies:** HIS-790
- **Acceptance:**
  - [ ] Fallbacks hold.
  - [ ] New entry written.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No move undo exists.
- **Arabic and RTL:** None.

### HIS-792 Concurrent moves

- **Parent / sub-features:** parent HIS-790, children HIS-792.1 to HIS-792.2
- **What it does:** Resolves two moves of one block.
- **Rules and edge cases:**
  1. Two moves of one block resolve by last writer.
  2. The losing move stays in history marked superseded.
  3. A move into a block that is being deleted lands at the root.
  4. Moves that would make a block its own child are refused.
  5. The refused move is shown to the mover.
  6. A test asserts the cycle refusal.
- **Data:** none.
- **API and events:** error code `move_cycle`.
- **UI:** an error note.
- **Repo placement:** `packages/core/src/history/move-merge.ts` (new)
- **Dependencies:** HIS-790
- **Acceptance:**
  - [ ] Cycle refused.
  - [ ] Superseded marked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No move merge exists.
- **Arabic and RTL:** Error text is translated.

### HIS-793 Move across pages

- **Parent / sub-features:** parent HIS-790, children HIS-793.1 to HIS-793.2
- **What it does:** States cross page moves.
- **Rules and edge cases:**
  1. A move to another page records an entry on both pages.
  2. The source entry says moved out, the target says moved in.
  3. Both entries link to each other.
  4. A member who can edit only one page cannot move.
  5. Comments and highlights travel with the block.
  6. A test asserts that both pages get entries.
- **Data:** none.
- **API and events:** none.
- **UI:** linked rows.
- **Repo placement:** `packages/core/src/history/move-cross.ts` (new)
- **Dependencies:** HIS-790
- **Acceptance:**
  - [ ] Both logged.
  - [ ] Permission enforced.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cross page move exists.
- **Arabic and RTL:** None.

### HIS-794 Move sync

- **Parent / sub-features:** parent HIS-790, children HIS-794.1 to HIS-794.2
- **What it does:** States how moves reach other devices.
- **Rules and edge cases:**
  1. A move syncs as one op with the new parent and position.
  2. Positions use fractional keys so no other block is rewritten.
  3. Keys longer than 64 characters trigger a rebalance (proposal).
  4. A rebalance is one logged entry.
  5. Offline moves queue in order.
  6. A test asserts the rebalance trigger.
- **Data:** fractional key column; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** move ops in the sync batch.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/move-sync.ts` (new)
- **Dependencies:** HIS-790
- **Acceptance:**
  - [ ] No rewrite of others.
  - [ ] Rebalance logged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No move sync exists.
- **Arabic and RTL:** None.

### HIS-795 Move history display

- **Parent / sub-features:** parent HIS-790, children HIS-795.1 to HIS-795.2
- **What it does:** Makes moves readable.
- **Rules and edge cases:**
  1. A move reads as Moved X from A to B.
  2. A long list collapses after 50 rows with a count (proposal).
  3. A filter shows only moves.
  4. Each row links to the block if it still exists.
  5. A deleted block shows as removed.
  6. A test asserts the 50 row collapse.
- **Data:** none.
- **API and events:** none.
- **UI:** a filter chip.
- **Repo placement:** `packages/core/src/history/move-view.ts` (new)
- **Dependencies:** HIS-790
- **Acceptance:**
  - [ ] Text right.
  - [ ] Collapse works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No move view exists.
- **Arabic and RTL:** The sentence is translated with its order kept natural in Arabic.
