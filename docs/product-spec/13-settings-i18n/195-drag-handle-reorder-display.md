# 13.195 Drag handle and reorder display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GRB-001, GRB-002, GRB-003, GRB-004, GRB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GRB block: drag handles and reordering across lists, boards and outline surfaces, including keyboard reorder and drop-position feedback. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GRB-001 Drag handle presence contract

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Reorder controls.
- **What it does:** reorderable surfaces show drag handles in edit or reorder mode; reading mode keeps handles hidden and order stable.
- **Rules and edge cases:**
  1. Handles appear only in an explicit reorder or edit mode, never in plain reading mode, tested.
  2. The handle icon and placement come from the design tokens, identical across surfaces, documented.
  3. Entering reorder mode announces itself and states how to exit, tested.
  4. The handle hit target meets the platform minimum size (ACC rules), tested.
  5. RTL layouts mirror handle placement, tested.
- **Data:** None.
- **API and events:** None.
- **UI:** Drag handles.
- **Repo placement:** Lists; boards; outlines.
- **Dependencies:** ACC-001, LST-001, RTL-001.
- **Acceptance:**
  - [ ] Mode gating (UI test).
  - [ ] Mirrored placement (UI test).
- **Test plan:** UI.
- **Sources:** Platform design guidance.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handles mirror in RTL; mode text localizes.

### GRB-002 Drop position feedback

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Reorder controls.
- **What it does:** while dragging, the target position shows a clear insertion indicator; the item never jumps until drop.
- **Rules and edge cases:**
  1. An insertion line shows between rows at the hovered position; gap-opening animation follows motion settings (TRX rules), tested.
  2. The dragged row renders as a lifted overlay so list motion stays readable, tested.
  3. Dropping outside any valid target cancels cleanly with the item back in place, tested.
  4. Reordering across groups shows when a drop crosses a group boundary, documented per surface.
  5. The feedback set is identical on lists, boards and outlines, tested on each.
- **Data:** None.
- **API and events:** None.
- **UI:** Insertion indicator.
- **Repo placement:** Lists; boards; outlines.
- **Dependencies:** BRD-001, GRB-001, TRX-001.
- **Acceptance:**
  - [ ] Indicator rendering (UI tests).
  - [ ] Cancel behavior (UI test).
- **Test plan:** UI.
- **Sources:** Our design; platform guidance.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indicator direction follows RTL layout.

### GRB-003 Keyboard and assistive reorder

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Reorder controls.
- **What it does:** every reorderable surface offers move-up, move-down and move-to actions that work without dragging.
- **Rules and edge cases:**
  1. A row action menu and keyboard shortcuts offer move up, move down and move to position, tested.
  2. Each move announces the new position to assistive tech (for example: moved to position 3 of 8), tested.
  3. Move actions work in reading mode; no reorder mode needed for keyboard users, documented.
  4. Move to position accepts a numeric target in the locale's number format (FRM rules), tested.
  5. The actions list in help with their shortcuts.
- **Data:** None.
- **API and events:** Workspace routes.
- **UI:** Row actions; shortcuts.
- **Repo placement:** Lists; boards; outlines.
- **Dependencies:** ACC-002, FRM-001, GRB-001, KBD-001.
- **Acceptance:**
  - [ ] Action completeness (UI tests).
  - [ ] Announcements (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize; numeric input follows locale.

### GRB-004 Order persistence and sync

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Reorder controls.
- **What it does:** manual order persists per surface and syncs; the docs state which orders are per-device and which sync.
- **Rules and edge cases:**
  1. Manual order persists across launches, tested.
  2. Order syncs where the surface's items sync; per-device surfaces (like home widget layouts) keep order locally, listed in help (SYN rules).
  3. Concurrent reorders on two devices resolve by the sync conflict rules with both orders recoverable from history, documented.
  4. A reset-to-default-order action exists where a natural default order exists, documented per surface.
  5. Reorder never changes content, only position, stated.
- **Data:** Order indexes on rows.
- **API and events:** Workspace routes; sync.
- **UI:** Reorder surfaces.
- **Repo placement:** Lists; boards; outlines.
- **Dependencies:** GRB-001, SYN-001, WGT-001.
- **Acceptance:**
  - [ ] Persistence (unit test).
  - [ ] Conflict resolution (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior beyond strings.

### GRB-005 Reorder in filtered and sorted views

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Reorder controls.
- **What it does:** reordering is disabled while a list is filtered or auto-sorted; the surface says why instead of failing silently.
- **Rules and edge cases:**
  1. Entering reorder mode under an active filter or auto-sort shows a note that reordering needs the manual order view, tested.
  2. The note offers one action: switch to manual order, which clears the filter or sort, tested.
  3. The docs explain: positions are meaningless inside a filtered subset, stated plainly.
  4. Search results never offer reordering, enforced.
  5. The note copy localizes and stays neutral.
- **Data:** None.
- **API and events:** None.
- **UI:** Reorder note.
- **Repo placement:** Lists; boards.
- **Dependencies:** GRB-001, SRH-001, and the filter and sort view rules.
- **Acceptance:**
  - [ ] Note display (UI test).
  - [ ] Switch action (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note text localizes.
