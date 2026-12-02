# 18.62 Reading several documents together

Header: repo checked at commit 37105ab. Core built on `batch/core-reading-ink`: `packages/core/src/multidoc/` with WDW-001 to WDW-006 and 36 tests. No panes, tab strip or diff rendering yet. Template: `../00-entry-template.md`. These entries cover side by side reading, comparison and linked views. Core reading is 18.4.

### WDW-001 Side by side documents

- **Parent / sub-features:** WDW-000 multi document. Children WDW-002 to WDW-008.
- **What it does:** Two documents open side by side with independent scroll.
- **Rules and edge cases:**
  1. Split layout.
  2. Swap.
  3. Focus indicator.
  4. Close one.
  5. Remember pairs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/split.ts` (new), tests `packages/core/tests/split.test.ts` (new)
- **Dependencies:** DSK-003
- **Acceptance:**
  - [ ] Independent scroll.
- **Test plan:** Unit, `packages/core/tests/multidoc.test.ts`, `describe('WDW-001 side by side documents')`: two documents open one per side, scroll is independent and clamped, swap keeps each document with its own scroll, closing a pane leaves focus on the other, and the pair memory holds without duplicates up to its limit.
- **Sources:** our design
- **Baseline:** `[x]` the split state, independent scroll, swap, close, focus and the pair memory. `[ ]` the drawn split, the focus indicator and the independent scroll containers are UI.
- **Arabic and RTL:** the split follows the document direction per pane, so an Arabic document on the right reads right to left without turning the whole window around; scroll offsets are fractions and are direction free.

### WDW-002 Linked scrolling

- **Parent / sub-features:** WDW-001.
- **What it does:** An option links scroll positions by page or by heading.
- **Rules and edge cases:**
  1. Off default.
  2. Mode choice.
  3. Offset adjust.
  4. Keyboard toggle.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/linked.ts` (new), tests `packages/core/tests/linked.test.ts` (new)
- **Dependencies:** WDW-001
- **Acceptance:**
  - [ ] Toggle works.
- **Test plan:** Unit, `packages/core/tests/multidoc.test.ts`, `describe('WDW-002 linked scrolling')`: off by default, one key cycles off, page, heading, off, page mode copies the fraction with the offset, a follower that runs out says so, and heading mode follows the section the leader is inside.
- **Sources:** our design
- **Baseline:** `[x]` the modes, the toggle, the offset and the heading mapping. `[ ]` the keyboard binding itself and the scroll containers are UI.
- **Arabic and RTL:** the split follows the document direction per pane, so an Arabic document on the right reads right to left without turning the whole window around; scroll offsets are fractions and are direction free.

### WDW-003 Compare two versions

- **Parent / sub-features:** WDW-001.
- **What it does:** Two versions of a text are compared with simple differences.
- **Rules and edge cases:**
  1. Local diff.
  2. Words level.
  3. Navigate changes.
  4. No cloud.
  5. Export list.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/compare.ts` (new), tests `packages/core/tests/compare.test.ts` (new)
- **Dependencies:** WDW-001
- **Acceptance:**
  - [ ] Navigate changes.
- **Test plan:** Unit, `packages/core/tests/multidoc.test.ts`, `describe('WDW-003 compare two versions')`: a changed word becomes one change, an addition and a removal are reported with an empty side, identical text has no changes, navigation wraps both ways, the list exports as lines, and a document too large for the table is not claimed to have been compared word by word.
- **Sources:** our design
- **Baseline:** `[x]` the local word diff, the change list, navigation and export. `[ ]` the two-pane rendering of the diff is UI. Nothing leaves the device.
- **Arabic and RTL:** the split follows the document direction per pane, so an Arabic document on the right reads right to left without turning the whole window around; scroll offsets are fractions and are direction free.

### WDW-004 Copy between documents

- **Parent / sub-features:** WDW-001.
- **What it does:** Quotes copy across panes with source kept.
- **Rules and edge cases:**
  1. Drag or action.
  2. Source anchor.
  3. Undo.
  4. Keyboard.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/copy.ts` (new), tests `packages/core/tests/copy.test.ts` (new)
- **Dependencies:** QTA-001
- **Acceptance:**
  - [ ] Source kept.
- **Test plan:** Unit, `packages/core/tests/multidoc.test.ts`, `describe('WDW-004 copy between documents')`: a copy keeps its source and page, undo removes only the copied text, and undo with nothing to undo changes nothing.
- **Sources:** our design
- **Baseline:** `[x]` the copy with its source reference, the citation line and undo. `[ ]` drag between panes and the keyboard path are UI.
- **Arabic and RTL:** the split follows the document direction per pane, so an Arabic document on the right reads right to left without turning the whole window around; scroll offsets are fractions and are direction free.

### WDW-005 Tabs for documents

- **Parent / sub-features:** WDW-001.
- **What it does:** Tabs hold open documents with a limit.
- **Rules and edge cases:**
  1. Limit 10 (proposal).
  2. Reorder.
  3. Close others.
  4. Restore on launch.
  5. Screen reader tab roles.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/tabs.ts` (new), tests `packages/core/tests/tabs.test.ts` (new)
- **Dependencies:** WDW-001
- **Acceptance:**
  - [ ] Restore works.
- **Test plan:** Unit, `packages/core/tests/multidoc-tabs.test.ts`, `describe('WDW-005 tabs for documents')`: opening activates, reopening does not duplicate, at the limit the oldest makes room, closing the active tab activates its neighbour, close others keeps one, reorder moves a tab, and restore drops a tab whose document is gone.
- **Sources:** our design
- **Baseline:** `[x]` the tab list, the limit, reorder, close others and restore. `[ ]` the tab strip and its screen reader roles are UI.
- **Arabic and RTL:** the split follows the document direction per pane, so an Arabic document on the right reads right to left without turning the whole window around; scroll offsets are fractions and are direction free.

### WDW-006 Window state restore

- **Parent / sub-features:** WDW-001.
- **What it does:** Window layout and positions restore after restart.
- **Rules and edge cases:**
  1. Per device.
  2. Layout stored.
  3. Missing doc handling.
  4. Reset.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/restore.ts` (new), tests `packages/core/tests/restore.test.ts` (new)
- **Dependencies:** WDW-005
- **Acceptance:**
  - [ ] Missing doc handled.
- **Test plan:** Unit, `packages/core/tests/multidoc-tabs.test.ts`, `describe('WDW-006 window state restore')`: state is saved per device and replaces the same device's earlier state, a layout restores with its scroll, a pane whose document is gone is dropped and linking turns off with it, and two missing documents give a clean layout.
- **Sources:** our design
- **Baseline:** `[x]` the per device state, the restore and the missing document handling. `[ ]` writing the state to storage on the device is the client's job.
- **Arabic and RTL:** the split follows the document direction per pane, so an Arabic document on the right reads right to left without turning the whole window around; scroll offsets are fractions and are direction free.

### WDW-007 Tablet multitasking

- **Parent / sub-features:** WDW-001.
- **What it does:** Support split screen and slide over on tablets.
- **Rules and edge cases:**
  1. Resize safe.
  2. State kept.
  3. Keyboard attach.
  4. Test sizes.
  5. Unverified OS limits.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/tablet.ts` (new), tests `packages/core/tests/tablet.test.ts` (new)
- **Dependencies:** DSP-001
- **Acceptance:**
  - [ ] Resize safe.
- **Test plan:** Manual. Split screen and slide over are the operating system's behaviour; the core layout above is resize safe because it holds fractions rather than pixels.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for tablet multitasking; the OS limits are unverified, as the entry says.
- **Arabic and RTL:** the split follows the document direction per pane, so an Arabic document on the right reads right to left without turning the whole window around; scroll offsets are fractions and are direction free.

### WDW-008 Multi document tests

- **Parent / sub-features:** WDW-001.
- **What it does:** Named tests for side by side reading: layout widths, linked scroll, restore and keyboard access, with exact numbers.
- **Rules and edge cases:**
  1. Layout cases at viewport widths 1280, 1024, 768 and 480: two panes with a 50 percent split at 1280 and 1024, a 50 percent split with a 44 pixel minimum divider target at 768, and a single pane with a Switch document button at 480 (below 600, proposal).
  2. Case: dragging the divider is limited to 25 to 75 percent; arrow keys on the divider move it by 5 percent steps and Home and End jump to 25 and 75.
  3. Case: Swap exchanges the panes and keeps each document's scroll position; focus stays on the Swap button.
  4. Linked scroll cases: with link on and a ratio of the two documents lengths 2000 to 1000 pixels, scrolling the left to 600 pixels puts the right at 300 pixels; with link off the right does not move; turning link on again keeps the current offset difference.
  5. Restore case: reopening restores both documents, split percent and scroll offsets within 1 percent; if one document was deleted the other opens alone with the notice 'The second document is no longer available'.
  6. Close case: closing one pane gives the other the full width and focus moves to it.
  7. A11y cases: each pane is a `region` with the document title as its name; the focused pane has a visible outline and text 'Active pane' (not color only); Tab order is pane 1, divider, pane 2.
  8. Pair memory: the last 10 pairs are kept (proposal) and listed by title.
- **Data:** Fixtures: 4 viewport widths, two documents of 2000 and 1000 pixel lengths, a stored layout.
- **API and events:** Functions under test: `layoutPanes(width)`, `moveDivider(percent, key)`, `linkedOffset(a, lenA, lenB)`, `restoreLayout(stored, docs)`.
- **UI:** Render tests at the four widths with names of the regions and the active pane text.
- **Repo placement:** `packages/core/src/multidoc/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** WDW-001
- **Acceptance:**
  - [ ] Layouts are two panes at 1280, 1024, 768 and one pane at 480.
  - [ ] The divider stays between 25 and 75 percent and moves 5 percent per arrow key.
  - [ ] Linked scroll 600 gives 300.
  - [ ] Restore is within 1 percent and handles a deleted document.
  - [ ] The active pane has the text label.
- **Test plan:** Vitest `packages/core/tests/side-by-side.test.ts`: `layout_1280_two_panes`, `layout_480_single_pane_switch`, `divider_clamped_25_75`, `divider_arrow_5_percent`, `swap_keeps_scroll_and_focus`, `linked_600_to_300`, `link_off_right_static`, `restore_within_1_percent`, `restore_deleted_second_doc_notice`, `close_one_gives_full_width`, `active_pane_text_label`.
- **Sources:** our design
- **Baseline:** `[ ]` side by side reading does not exist; no reader layout code was found under `apps/web/src/ui` in the component list read.
- **Arabic and RTL:** the split follows the document direction per pane, so an Arabic document on the right reads right to left without turning the whole window around; scroll offsets are fractions and are direction free.
