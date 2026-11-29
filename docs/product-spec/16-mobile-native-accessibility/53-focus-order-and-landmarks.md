# 16.53 Focus order and landmarks

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover landmarks, headings, skip links and focus order rules. Core accessibility is 16.1.

### TRF-001 Landmarks per screen
- **Parent / sub-features:** TRF-000 focus order. Children TRF-002 to TRF-008.
- **What it does:** Each screen has one main landmark plus navigation, search and complementary regions where used.
- **Rules and edge cases:**
  1. One main per screen.
  2. Regions have labels.
  3. No empty landmarks.
  4. Same names across screens.
  5. Table of screens in the spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/focus/landmarks.ts` (new), tests `packages/core/tests/landmarks.test.ts` (new)
- **Dependencies:** SDB-001
- **Acceptance:**
  - [ ] One main on every screen.
  - [ ] Labels unique per type.
- **Test plan:** Automated audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRF-002 Heading structure
- **Parent / sub-features:** TRF-001.
- **What it does:** Headings form a logical outline with no skipped levels.
- **Rules and edge cases:**
  1. One h1 per screen.
  2. Levels not skipped.
  3. Headings are real headings, not styled text.
  4. Document reader headings come from content.
  5. Lint rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/focus/headings.ts` (new), tests `packages/core/tests/headings.test.ts` (new)
- **Dependencies:** TRF-001
- **Acceptance:**
  - [ ] Lint passes.
  - [ ] Outline matches.
- **Test plan:** Lint and manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRF-003 Skip links and shortcuts to regions
- **Parent / sub-features:** TRF-001.
- **What it does:** Skip to main, skip to navigation and a region cycle shortcut.
- **Rules and edge cases:**
  1. Skip link first tab stop.
  2. Visible on focus.
  3. Region cycle key proposal F6.
  4. Works on web and desktop.
  5. Mobile uses rotor and actions.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/focus/skip.ts` (new), tests `packages/core/tests/skip.test.ts` (new)
- **Dependencies:** KYB-001
- **Acceptance:**
  - [ ] Skip link works.
  - [ ] F6 cycles.
- **Test plan:** Keyboard test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRF-004 Tab order rules
- **Parent / sub-features:** TRF-001.
- **What it does:** Composite widgets use one tab stop with arrow key movement (roving tabindex), no positive tabindex anywhere, and focus never gets trapped except in a modal.
- **Rules and edge cases:**
  1. Toolbars, tab lists, menus and radio groups use `createRovingTabindexState(items, {orientation, loop})` and `handleRovingKey` from `packages/core/src/a11y/wcag.ts` (verified).
  2. Disabled items are skipped by next and previous, and Home and End go to the first and last enabled item.
  3. `loop` is true for toolbars and menus, false for tab lists with a visible end.
  4. Horizontal widgets answer Left and Right; vertical ones Up and Down; `both` answers all four. In RTL the horizontal pair swaps.
  5. No element has `tabindex` greater than 0. A lint rule fails the build on it.
  6. Offscreen and hidden items are removed from the tab order (`display:none` or `inert`).
  7. A modal traps Tab inside and returns focus to the trigger on close; this is the only trap allowed (WCAG 2.1.2).
- **Data:** No table. Widget state `{items, focusedIndex, orientation, loop}` in memory.
- **API and events:** Client: `createRovingTabindexState`, `moveRovingIndex`, `handleRovingKey` (verified).
- **UI:** Focus ring on the active item (see TRF-005). The first tab into the widget lands on the last focused item.
- **Repo placement:** `packages/core/src/focus/tab.ts` (new), tests `packages/core/tests/tab.test.ts` (new)
- **Dependencies:** TRF-001
- **Acceptance:**
  - [ ] With items [A, B(disabled), C] focus on A and Next goes to C.
  - [ ] With loop on, Next at C goes to A; with loop off it stays on C.
  - [ ] Home goes to the first enabled item and End to the last enabled item.
  - [ ] In an RTL toolbar Right Arrow moves to the previous item in DOM order.
  - [ ] Lint fails on `tabindex="1"`.
  - [ ] Tab from inside a modal never leaves it; Escape closes it and returns focus to the trigger.
- **Test plan:** Existing tests cover 'skips disabled items', 'loops around boundary', 'clamps at boundary', 'navigates to first and last enabled items on Home/End' (verified in `packages/core/tests/a11y-wcag.test.ts`). New cases: `rtl_horizontal_swaps_arrows`, `hidden_item_not_in_order`, `lint_rejects_positive_tabindex`, `modal_trap_and_return_focus` in `apps/web/tests/focus.test.ts`.
- **Sources:** our design
- **Baseline:** `[~]` the roving tabindex state machine exists and is tested (`packages/core/src/a11y/wcag.ts`, verified). RTL swap, the lint rule and the modal trap are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### TRF-005 Focus visibility
- **Parent / sub-features:** TRF-001.
- **What it does:** Focus rings meet contrast in all themes and never get clipped.
- **Rules and edge cases:**
  1. Ring at least 2 px, 3:1 contrast.
  2. Not clipped by overflow.
  3. Same ring everywhere.
  4. High contrast theme tested.
  5. Focus not removed on mouse for keyboard users.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/focus/ring.ts` (new), tests `packages/core/tests/ring.test.ts` (new)
- **Dependencies:** CLR-001
- **Acceptance:**
  - [ ] Contrast checked in three themes.
- **Test plan:** Visual test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRF-006 Dialogs, sheets and popovers
- **Parent / sub-features:** TRF-001.
- **What it does:** Dialogs set the label, trap focus and return it on close.
- **Rules and edge cases:**
  1. Role dialog and label.
  2. Escape closes unless unsaved.
  3. Unsaved asks first.
  4. Sheets on mobile follow same rules.
  5. Stacked dialogs avoided.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/focus/dialogs.ts` (new), tests `packages/core/tests/dialogs.test.ts` (new)
- **Dependencies:** TRF-004
- **Acceptance:**
  - [ ] Focus returns.
  - [ ] Escape rule holds.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRF-007 Lists, tables and grids
- **Parent / sub-features:** TRF-001.
- **What it does:** Collections use the right roles and announce position and count.
- **Rules and edge cases:**
  1. Lists use list roles.
  2. Tables have headers.
  3. Grids only for 2D navigation.
  4. Position and count in labels.
  5. Virtual lists announce total.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/focus/lists.ts` (new), tests `packages/core/tests/lists.test.ts` (new)
- **Dependencies:** TRF-001
- **Acceptance:**
  - [ ] Roles correct.
  - [ ] Count announced.
- **Test plan:** Audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRF-008 Focus order test plan
- **Parent / sub-features:** TRF-001.
- **What it does:** A test plan covers each screen with a screen reader and keyboard.
- **Rules and edge cases:**
  1. Per screen checklist.
  2. Twice per release.
  3. Defects tagged.
  4. Results saved.
  5. Owner per area.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/focus/plan.ts` (new), tests `packages/core/tests/plan.test.ts` (new)
- **Dependencies:** TRF-001
- **Acceptance:**
  - [ ] Checklist exists for every screen.
- **Test plan:** Process review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
