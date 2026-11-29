# 05.59 Error and state detail for groups, undo, orphans and edges

Per state and per error detail that deepens KNW-065, KNW-066, KNW-071 and KNW-087. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-065, 066, 071 and 087 state the main rules; failure and state detail is not written out.

### KNW-730 [ ] Group membership by geometry

- **Parent / sub-features:** deepens KNW-065. Children .1 rules, .2 states, .3 errors.
- **What it does:** A node belongs to the smallest group whose bounds fully contain it, per KNW-065 rule 1.
- **Rules and edge cases:**
  1. A node belongs to the smallest group whose bounds fully contain it, per KNW-065 rule 1.
  2. Membership is recomputed at pointer up, not per frame.
  3. A node exactly on the border counts as outside.
  4. A node in two equal sized frames goes to the one created last.
  5. The inspector names the owning group.
  6. Membership is stored as a derived value and can be rebuilt.
  7. Rebuild after import gives the same result.
  8. Zoom level never changes membership.
- **Data:** none new.
- **API and events:** none; client and import path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/membership.ts` (new).
- **Dependencies:** KNW-065
- **Acceptance:**
  - [ ] Border is outside.
  - [ ] Equal frames tie rule holds.
  - [ ] Zoom has no effect.
- **Test plan:** geometry tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-731 [ ] Moving and resizing groups

- **Parent / sub-features:** deepens KNW-065. Children .1 rules, .2 states, .3 errors.
- **What it does:** Moving a group moves nodes fully inside at drag start, per KNW-065 rule 2.
- **Rules and edge cases:**
  1. Moving a group moves nodes fully inside at drag start, per KNW-065 rule 2.
  2. A partly outside node is not moved and shows a brief outline.
  3. Resizing never resizes members, per rule 3.
  4. Shrinking past a member releases it.
  5. Released members are listed in a small notice with a count.
  6. A move is one undo step (KNW-071 rule 1).
  7. Locked members block the group move with a message.
  8. Moves over 500 members show progress.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/group-move.ts` (new).
- **Dependencies:** KNW-065
- **Acceptance:**
  - [ ] Partly outside stays.
  - [ ] Shrink releases members.
  - [ ] Locked member blocks move.
- **Test plan:** group move tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-732 [ ] Nesting and deletion

- **Parent / sub-features:** deepens KNW-065. Children .1 rules, .2 states, .3 errors.
- **What it does:** Groups nest to depth four and a fifth level is refused, per KNW-065 rule 5.
- **Rules and edge cases:**
  1. Groups nest to depth four and a fifth level is refused, per KNW-065 rule 5.
  2. The refusal names the limit.
  3. Deleting a group asks to delete or keep members, default keep, per rule 6.
  4. Keep moves members to the parent group or the board root.
  5. Deleting a group with nested groups asks once for the whole tree.
  6. Delete is one undo step.
  7. A collapsed group keeps member data, per rule 4.
  8. Collapsed members are excluded from find results unless chosen.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/group-delete.ts` (new).
- **Dependencies:** KNW-065
- **Acceptance:**
  - [ ] Level five refused.
  - [ ] Default is keep.
  - [ ] Delete is one step.
- **Test plan:** nesting tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-733 [ ] Edge creation errors

- **Parent / sub-features:** deepens KNW-066. Children .1 rules, .2 states, .3 errors.
- **What it does:** A self loop is refused with a message, per KNW-066 rule 2.
- **Rules and edge cases:**
  1. A self loop is refused with a message, per KNW-066 rule 2.
  2. An edge needs two existing nodes.
  3. Creating an edge to a locked node is refused with the locked notice.
  4. A duplicate pair is allowed and drawn with an offset, per rule 5.
  5. More than 10 edges between one pair are refused.
  6. Edge creation on a read only board is refused.
  7. A refused drag leaves no stub.
  8. Messages name the cause.
- **Data:** none new.
- **API and events:** edge create route.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/edge-create.ts` (new).
- **Dependencies:** KNW-066
- **Acceptance:**
  - [ ] Self loop refused.
  - [ ] Eleventh parallel edge refused.
  - [ ] No stub remains.
- **Test plan:** edge tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-734 [ ] Edge endpoint behavior

- **Parent / sub-features:** deepens KNW-066. Children .1 rules, .2 states, .3 errors.
- **What it does:** Endpoints attach to a side or to the nearest side, per KNW-066 rule 1.
- **Rules and edge cases:**
  1. Endpoints attach to a side or to the nearest side, per KNW-066 rule 1.
  2. Automatic endpoints recompute on every move.
  3. A dashed stub shows while dragging.
  4. Deleting either node deletes the edge in the same transaction, per rule 3.
  5. Undo restores node and edge together.
  6. Resizing a node keeps side attachments.
  7. A node moved onto another node keeps its edges.
  8. Orthogonal routes keep one bend, per rule 6.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/edge-geometry.ts` (new).
- **Dependencies:** KNW-066
- **Acceptance:**
  - [ ] Auto recompute on move.
  - [ ] Undo restores both.
  - [ ] One bend max.
- **Test plan:** geometry tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-735 [ ] Edge labels and arrowheads

- **Parent / sub-features:** deepens KNW-066. Children .1 rules, .2 states, .3 errors.
- **What it does:** Labels are single line and at most 80 characters, per KNW-066 rule 4.
- **Rules and edge cases:**
  1. Labels are single line and at most 80 characters, per KNW-066 rule 4.
  2. Longer text is cut with the field shown in error.
  3. A newline is replaced by a space.
  4. Labels have a background plate for readability.
  5. Arrowheads are none, triangle or open at start, end or both, per rule 7.
  6. Colors come from a palette and meet 3 to 1 contrast on the plate.
  7. Label text keeps its own direction.
  8. Empty labels show no plate.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/edge-label.ts` (new).
- **Dependencies:** KNW-066
- **Acceptance:**
  - [ ] 81 characters refused.
  - [ ] Newline becomes space.
  - [ ] Empty has no plate.
- **Test plan:** label tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-736 [ ] Undo steps

- **Parent / sub-features:** deepens KNW-071. Children .1 rules, .2 states, .3 errors.
- **What it does:** A drag is one undo step, per KNW-071 rule 1.
- **Rules and edge cases:**
  1. A drag is one undo step, per KNW-071 rule 1.
  2. Text edits coalesce per 800 ms pause, per rule 2.
  3. A structural change ends the coalescing.
  4. History holds 200 steps per board per session, per rule 3.
  5. The 201st step drops the oldest.
  6. Reload clears history and the UI never promises more.
  7. Undo buttons disable when the stack is empty.
  8. Steps hold patches, not snapshots, per rule 6.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/undo.ts` (new).
- **Dependencies:** KNW-071
- **Acceptance:**
  - [ ] 200 step cap.
  - [ ] Pause coalesces text.
  - [ ] Reload clears history.
- **Test plan:** undo tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-737 [ ] Undo with collaborators

- **Parent / sub-features:** deepens KNW-071. Children .1 rules, .2 states, .3 errors.
- **What it does:** A remote change is not in the local stack, per KNW-071 rule 4.
- **Rules and edge cases:**
  1. A remote change is not in the local stack, per KNW-071 rule 4.
  2. Undo never reverts someone else's edit.
  3. Undo of a node a collaborator has since changed skips that field and tells the user.
  4. Undo of a node a collaborator deleted shows it cannot be undone.
  5. Redo is cleared by any new edit, per rule 7.
  6. Undo of a delete restores id, position, size and edges, per rule 5.
  7. Every skipped field is counted in the notice.
  8. Behavior is tested with two simulated sessions.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/undo-remote.ts` (new).
- **Dependencies:** KNW-071
- **Acceptance:**
  - [ ] Remote edits are kept.
  - [ ] Skipped fields are told.
  - [ ] Redo clears on new edit.
- **Test plan:** collaboration tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-738 [ ] Orphan display

- **Parent / sub-features:** deepens KNW-087. Children .1 rules, .2 states, .3 errors.
- **What it does:** Orphans are off by default and appear as hollow nodes, per KNW-087 rule 1.
- **Rules and edge cases:**
  1. Orphans are off by default and appear as hollow nodes, per KNW-087 rule 1.
  2. A page with only a self link counts as an orphan.
  3. A page linked only from trashed notes counts as an orphan.
  4. The footer shows the orphan count and links to a list, per rule 7.
  5. The list sorts by last updated.
  6. Orphans are excluded from the cap count only when the cap is hit, per rule 5.
  7. The notice says so.
  8. The toggle is saved with the view, per rule 6.
- **Data:** none new.
- **API and events:** `GET /api/graph?orphans=1`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/orphans.ts` (new).
- **Dependencies:** KNW-087
- **Acceptance:**
  - [ ] Self link is orphan.
  - [ ] Footer count is exact.
  - [ ] Toggle is saved with view.
- **Test plan:** orphan tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-739 [ ] Unresolved target actions

- **Parent / sub-features:** deepens KNW-087. Children .1 rules, .2 states, .3 errors.
- **What it does:** An unresolved target is a dashed node labeled with typed text, per KNW-087 rule 2.
- **Rules and edge cases:**
  1. An unresolved target is a dashed node labeled with typed text, per KNW-087 rule 2.
  2. Create the page resolves every link with the same text, per rule 3.
  3. The graph updates without a reload.
  4. Remove the link asks whether to remove one occurrence or all.
  5. An alias match shows as resolved with an alias marker, per rule 4.
  6. Two pages sharing an alias show a choice and stay unresolved.
  7. Create is refused for text that is empty after trim.
  8. Actions need edit rights on the source note.
- **Data:** none new.
- **API and events:** `POST /api/knowledge/unresolved/create`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/unresolved.ts` (new).
- **Dependencies:** KNW-087
- **Acceptance:**
  - [ ] Create resolves all matches.
  - [ ] Ambiguous alias stays unresolved.
  - [ ] Needs edit rights.
- **Test plan:** unresolved tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
