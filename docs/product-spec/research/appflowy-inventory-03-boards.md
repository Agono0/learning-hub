# AppFlowy Feature Inventory - Chunk 3: Boards (Kanban) - delta to chunk 2

Boards are a database view; chunk 2 (section 3.3) already carries the board baseline. This chunk adds only new verified details and corrections, per review. Conventions: **verified** = observed on cited official source; **proposal** = inference; **unknown** = not found. All "Proposed test" items are proposed tests, not verified runtime behavior.

Source URLs used in this chunk:

- B-125: https://appflowy.com/blog/appflowy-updates-tab-management-database-row-comments-board-colors-and-more (June 2026, v0.12.5)
- P-BOARD: https://pub.dev/packages/appflowy_board (pub.dev verified publisher appflowy.io)
- D-KANBAN: https://docs.appflowy.io/docs/documentation/software-contributions/architecture/frontend/database-view/kanban-board
- W1: https://appflowy.com/appflowy-blocks

## 1. Correction to chunk 2

### 1.1 Board column colors (was: unknown)

- Chunk 2 left board colors unverified (only a blog title seen). Now verified: Board columns can be colored from their group property, including the entire column container. Status: verified. Source: B-125.
- Data-model hint (proposal): color derives from the grouping field's select-option colors, so recoloring an option recolors its column; no separate per-view color map.
- Proposed test: Changing a status option's color recolors the whole column container in the board view.

## 2. New verified details beyond chunk 2

### 2.1 Standalone board package (architecture idea)

- AppFlowy publishes its Kanban board as a standalone Flutter widget, `appflowy_board`, from a pub.dev verified-publisher account (appflowy.io), and lists "AppFlowy Board - a customizable and draggable Kanban Board widget" among its published building blocks. Status: verified. Sources: P-BOARD, W1.
- Architecture pattern relevant to Learning Hub: the board UI is decoupled from data. A controller holds the board data and exposes move callbacks (group moved, item moved within a group, item moved across groups); the host app injects header, footer, and card builders; group data is an id plus an ordered item list with stable item ids. Status: verified from the package's documented API surface (P-BOARD).
- Data-model hint (proposal, inferred from the API shape): the widget itself owns no persistence; the host maps callback payloads to its own row/order storage.
- Proposed test (architecture spike): render two groups, drag a card across them, and confirm the host receives an across-group move callback carrying from/to group ids and indexes, with no widget-side storage.

## 3. Source-age flags on chunk 2 board claims

- D-KANBAN (the source for chunk 2's group-generation rules, group management, card semantics, and keyboard shortcuts) self-reports "Last updated 2 years ago". Details may have drifted from current behavior. In particular, the destructive semantics "deleting a group also deletes its cards" come only from this older developer doc; re-verify against the current app before treating as current. Status: verified as documented, flagged stale.
- The board keyboard-shortcut list in chunk 2 (section 3.4) comes from the same older page; treat as historical.
- The newer v0.12.5 notes (B-125) describe current board-adjacent behavior (column coloring, row-page comments) and do not contradict D-KANBAN, but they do not re-confirm group-deletion semantics either.

## 4. Gaps and unknowns (unchanged from chunk 2)

- Card-face property configuration beyond the per-view Properties settings: unknown.
- WIP limits per column: not mentioned in any observed official source: unknown.
