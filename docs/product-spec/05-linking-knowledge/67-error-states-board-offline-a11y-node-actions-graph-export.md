# 05.67 Error and state detail for board offline, board accessibility, node actions and graph export

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens KNW-078, KNW-079, KNW-088 and KNW-091. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-078, 079, 088 and 091 give the main rules; failure and limit states are not written out.

### KNW-830 [ ] Board offline save states

- **Parent / sub-features:** deepens KNW-078. Children .1 rules, .2 states, .3 errors.
- **What it does:** An offline save writes locally at once and shows saved locally, waiting to sync with the pending patch count, per KNW-078 rule 1.
- **Rules and edge cases:**
  1. An offline save writes locally at once and shows saved locally, waiting to sync with the pending patch count, per KNW-078 rule 1.
  2. The board never claims a save it did not make.
  3. An edit during an in flight sync queues after it, per rule 5.
  4. The indicator is per board in the top bar, per rule 6.
  5. A local write failure such as full storage shows an error and keeps the edit in memory.
  6. The pending count updates after each patch.
  7. Closing the tab with pending patches warns once.
  8. The queue keeps order by sequence number.
- **Data:** none new.
- **API and events:** existing sync path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/sync.ts` (extend).
- **Dependencies:** KNW-078
- **Acceptance:**
  - [ ] Count shown.
  - [ ] Edit during sync queues.
  - [ ] Storage full not silent.
- **Test plan:** offline save tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-831 [ ] Board sync and conflicts

- **Parent / sub-features:** deepens KNW-078. Children .1 rules, .2 states, .3 errors.
- **What it does:** Coming online syncs patches in order, per KNW-078 rule 2.
- **Rules and edge cases:**
  1. Coming online syncs patches in order, per KNW-078 rule 2.
  2. A conflict on the same node resolves by last writer with a conflict record and no silent loss.
  3. Assets added offline upload before the patch that references them, per rule 4.
  4. A failed asset upload holds later patches and shows the reason.
  5. Opening a never opened board offline shows not available offline with the last known title, per rule 3.
  6. Sync done emits canvas.sync.done once.
  7. Pending events emit canvas.sync.pending with the count.
  8. The patch queue is a new migration, number assigned at implementation if not yet created.
- **Data:** none new.
- **API and events:** existing sync path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/canvas-queue.ts` (new).
- **Dependencies:** KNW-078
- **Acceptance:**
  - [ ] Asset before patch.
  - [ ] Conflict recorded.
  - [ ] Not available state shown.
- **Test plan:** sync tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-832 [ ] Board assistive structure

- **Parent / sub-features:** deepens KNW-079. Children .1 rules, .2 states, .3 errors.
- **What it does:** The container has role application named by the board title and the outline is the primary surface, per KNW-079 rule 1.
- **Rules and edge cases:**
  1. The container has role application named by the board title and the outline is the primary surface, per KNW-079 rule 1.
  2. Each node is announced with type, title or first line and position in group, per rule 2.
  3. Live regions announce selection and remote edits politely and never drag frames, per rule 3.
  4. Every action is possible from the outline and keyboard.
  5. Focus order follows outline order.
  6. Focus returns to the node after closing an editor.
  7. A deleted focused node moves focus to the next node.
  8. An empty board is announced as empty with the add action.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/Outline.tsx` (new).
- **Dependencies:** KNW-079
- **Acceptance:**
  - [ ] Node announced with position.
  - [ ] No frame by frame announce.
  - [ ] Focus moves on delete.
- **Test plan:** a11y tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-833 [ ] Board color and RTL rules

- **Parent / sub-features:** deepens KNW-079. Children .1 rules, .2 states, .3 errors.
- **What it does:** Color alone never conveys meaning and labels exist for groups and edges, per KNW-079 rule 4.
- **Rules and edge cases:**
  1. Color alone never conveys meaning and labels exist for groups and edges, per KNW-079 rule 4.
  2. Body text contrast is 4.5 to 1 and a failing custom color is reported before apply, per rule 5.
  3. In RTL the group labels align right, the outline moves left, the minimap moves lower right and the next arrow points left, per rule 6.
  4. Coordinates stay left origin and the inspector says so, per rule 7.
  5. Arabic text keeps diacritics at large zoom and the font stack covers Arabic first, per rule 8.
  6. A color blind safe palette is the default.
  7. Mirroring never changes saved coordinates.
  8. A direction change is applied without reload.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/rtl.ts` (new).
- **Dependencies:** KNW-079
- **Acceptance:**
  - [ ] Failing color reported.
  - [ ] Coordinates do not flip.
  - [ ] Diacritics kept.
- **Test plan:** rtl tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-834 [ ] Node menu content

- **Parent / sub-features:** deepens KNW-088. Children .1 rules, .2 states, .3 errors.
- **What it does:** The menu lists only valid actions and a kind with none extra still shows open and hide, per KNW-088 rule 1.
- **Rules and edge cases:**
  1. The menu lists only valid actions and a kind with none extra still shows open and hide, per KNW-088 rule 1.
  2. Opening uses the shared routing table and a new kind needs one mapping entry, per rule 2.
  3. The context menu key or Shift F10 opens it at the focused node, per rule 5.
  4. Mutating actions never run on a single Enter without the menu open, per rule 6.
  5. A node the viewer cannot read is absent so there is no denied state, per rule 7.
  6. The menu closes on Escape and returns focus to the node.
  7. Actions are disabled with a reason when not available.
  8. Menu items are translated and read by screen readers.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/NodeMenu.tsx` (new).
- **Dependencies:** KNW-088
- **Acceptance:**
  - [ ] Only valid actions.
  - [ ] No accidental write.
  - [ ] Focus returns.
- **Test plan:** menu tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-835 [ ] Hide and prerequisite check

- **Parent / sub-features:** deepens KNW-088. Children .1 rules, .2 states, .3 errors.
- **What it does:** Hide lasts for the session and offers an undo toast, per KNW-088 rule 3.
- **Rules and edge cases:**
  1. Hide lasts for the session and offers an undo toast, per KNW-088 rule 3.
  2. A permanent hide needs the filter and the toast says so.
  3. A concept node offers the remedial check, per rule 4.
  4. The result panel names the weakest prerequisite with its mastery value or says no practice data exists.
  5. A check on a concept with no prerequisites says so.
  6. The check is read only and writes nothing.
  7. A failure shows a retry and keeps the menu usable.
  8. Hidden nodes are listed in a restore control for the session.
- **Data:** none new.
- **API and events:** existing prerequisite check.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge-graph/remedial.ts` (exists).
- **Dependencies:** KNW-088
- **Acceptance:**
  - [ ] Weakest named with value.
  - [ ] No data stated.
  - [ ] Hide undoable.
- **Test plan:** check tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-836 [ ] Graph image export

- **Parent / sub-features:** deepens KNW-091. Children .1 rules, .2 states, .3 errors.
- **What it does:** The image uses current filters, groups and display settings and includes the legend when visible, per KNW-091 rule 1.
- **Rules and edge cases:**
  1. The image uses current filters, groups and display settings and includes the legend when visible, per KNW-091 rule 1.
  2. It renders at 2x with a transparent option, per rule 2.
  3. Over 2,000 visible nodes is refused with the count stated.
  4. A graph with no visible nodes exports nothing and the dialog says why, per rule 6.
  5. A canvas memory failure shows an error and suggests fewer nodes.
  6. The file name uses the view name and a timestamp.
  7. Export runs client side and leaves no server record, per rule 7.
  8. Cancel stops rendering at once.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/graph-export-image.ts` (new).
- **Dependencies:** KNW-091
- **Acceptance:**
  - [ ] Over 2,000 refused.
  - [ ] Empty explained.
  - [ ] No server record.
- **Test plan:** image tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-837 [ ] Graph data export

- **Parent / sub-features:** deepens KNW-091. Children .1 rules, .2 states, .3 errors.
- **What it does:** Data export includes only visible nodes and edges with a header of filter summary and generation time, per KNW-091 rule 3.
- **Rules and edge cases:**
  1. Data export includes only visible nodes and edges with a header of filter summary and generation time, per KNW-091 rule 3.
  2. CSV writes nodes then edges in two sections or two files in a zip and the dialog states the choice, per rule 4.
  3. Labels of unreadable nodes are never included, per rule 5.
  4. CSV cells starting with an equals, plus, minus or at sign are prefixed so spreadsheets do not run them.
  5. JSON keeps ids as strings.
  6. Arabic text is written as UTF-8 with a byte order mark in CSV.
  7. Commas and quotes in labels are escaped.
  8. A zip failure falls back to two separate downloads.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/graph-export-data.ts` (new).
- **Dependencies:** KNW-091
- **Acceptance:**
  - [ ] Formula cells neutralized.
  - [ ] Header has filter summary.
  - [ ] UTF-8 with BOM.
- **Test plan:** data tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
