# 16.20 Keyboard, switch and pointer alternatives

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover operating the app without fine touch or a mouse. Core accessibility is 16.1; shortcuts are 16.14.

### SWC-001 Full keyboard operation
- **Parent / sub-features:** SWC-000 alternative input. Children SWC-002 to SWC-008.
- **What it does:** Every function on web and desktop works with a keyboard alone, with no keyboard trap.
- **Rules and edge cases:**
  1. Tab order follows reading order and visual order.
  2. Escape closes the top layer and returns focus to its opener.
  3. Custom widgets expose roles and arrow key behavior from a single table.
  4. Skip links jump to main, navigation and the study queue.
  5. Shortcuts never override browser or screen reader keys.
  6. A test walks every route with Tab only.
- **Data:** none.
- **API and events:** none.
- **UI:** focus ring and skip links.
- **Repo placement:** `packages/core/src/a11y/keyboard.ts` (new), tests `packages/core/tests/keyboard.test.ts` (new)
- **Dependencies:** ['A11-001', 'PSG-001']
- **Acceptance:**
  - [ ] Every route is tab reachable.
  - [ ] No trap exists.
  - [ ] Escape restores focus.
  - [ ] Skip links work.
- **Test plan:** automated Tab walk, manual run.
- **Sources:** WCAG 2.1.1 and 2.1.2 (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SWC-002 Switch scanning mode
- **Parent / sub-features:** SWC-001.
- **What it does:** One or two switch scanning moves a highlight across controls in groups, so a person with one switch can use the app.
- **Rules and edge cases:**
  1. Auto scan interval is 1 to 5 seconds, default 2 (proposal).
  2. Groups scan first, then items inside the chosen group.
  3. A scan can be paused and reversed.
  4. Scanning skips disabled controls.
  5. Selecting an item can require a hold of 0 to 2 seconds to avoid errors.
  6. Scan state never times out the session.
- **Data:** `prefs.scan` object.
- **API and events:** none.
- **UI:** scan highlight and a settings page.
- **Repo placement:** `packages/core/src/a11y/scan.ts` (new), tests `packages/core/tests/scan.test.ts` (new)
- **Dependencies:** ['SWC-001']
- **Acceptance:**
  - [ ] Auto scan runs at the set interval.
  - [ ] Groups then items order holds.
  - [ ] Hold time is configurable.
  - [ ] Disabled items are skipped.
- **Test plan:** simulated switch test, manual with a USB switch if available (unverified).
- **Sources:** platform switch control docs (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SWC-003 Sticky and slow keys friendly input
- **Parent / sub-features:** SWC-001.
- **What it does:** The app never needs two keys held together and gives alternatives for chords.
- **Rules and edge cases:**
  1. Every chord has a single key or menu path.
  2. Repeat and hold gestures have a tap alternative.
  3. Double click and long press have a menu equivalent.
  4. Key presses are acted on release only for destructive commands.
  5. A hold to confirm option exists for delete.
  6. The shortcut table lists alternatives.
- **Data:** none.
- **API and events:** none.
- **UI:** a shortcut table.
- **Repo placement:** `packages/core/src/a11y/chords.ts` (new), tests `packages/core/tests/chords.test.ts` (new)
- **Dependencies:** ['SWC-001']
- **Acceptance:**
  - [ ] No function needs a chord.
  - [ ] Destructive keys act on release.
  - [ ] Hold to confirm exists.
  - [ ] Table lists alternatives.
- **Test plan:** audit of the shortcut table, manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior; arrow keys follow visual direction.

### SWC-004 Target size and spacing
- **Parent / sub-features:** SWC-001.
- **What it does:** Touch and pointer targets are at least 44 px by 44 px with spacing, with a larger option.
- **Rules and edge cases:**
  1. Default minimum is 44 px, large option 56 px (proposal).
  2. Dense lists keep rows 44 px tall.
  3. Close controls on cards meet the same size.
  4. Adjacent destructive controls have extra gap.
  5. Icon only buttons have a visible label option.
  6. A lint check flags hit areas under the minimum.
- **Data:** `prefs.target_size`.
- **API and events:** none.
- **UI:** a target size selector.
- **Repo placement:** `packages/core/src/a11y/targets.ts` (new), tests `packages/core/tests/targets.test.ts` (new)
- **Dependencies:** ['A11-002']
- **Acceptance:**
  - [ ] All targets reach 44 px.
  - [ ] Large option reaches 56 px.
  - [ ] Lint flags small targets.
  - [ ] Destructive gap holds.
- **Test plan:** lint rule test, visual check.
- **Sources:** WCAG 2.5.8 (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SWC-005 Drag alternatives
- **Parent / sub-features:** SWC-001.
- **What it does:** Every drag action has a non drag path: reorder, move card, resize and ink transforms.
- **Rules and edge cases:**
  1. Reorder has move up and move down commands.
  2. Card moves use a Move to menu.
  3. Ink transforms use numeric fields (LYR-007).
  4. Drag start has a tolerance of 8 px (proposal).
  5. Drops show a clear target and can be cancelled with Escape.
  6. A test list names every drag and its alternative.
- **Data:** none.
- **API and events:** none.
- **UI:** menu items and numeric fields.
- **Repo placement:** `packages/core/src/a11y/drag.ts` (new), tests `packages/core/tests/drag.test.ts` (new)
- **Dependencies:** ['LYR-007', 'A11-001']
- **Acceptance:**
  - [ ] Every drag has an alternative.
  - [ ] Escape cancels a drag.
  - [ ] Tolerance holds.
  - [ ] List is complete.
- **Test plan:** audit and manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** move up and down are vertical and not mirrored.

### SWC-006 Timeouts and session warnings
- **Parent / sub-features:** SWC-001.
- **What it does:** Time limits can be extended, and warnings arrive in text and sound before a session ends.
- **Rules and edge cases:**
  1. A warning appears at least 60 seconds before expiry.
  2. Extend is one key press and can be done 10 times.
  3. Timed exam sections state their limit before start (see exams spec).
  4. Autosave runs before expiry so nothing is lost.
  5. Reading and notes have no timeouts.
  6. The warning is a live region.
- **Data:** none.
- **API and events:** event `session.expiring`.
- **UI:** a dialog with extend action.
- **Repo placement:** `packages/core/src/a11y/timeouts.ts` (new), tests `packages/core/tests/timeouts.test.ts` (new)
- **Dependencies:** ['A11-006']
- **Acceptance:**
  - [ ] Warning arrives 60 seconds early.
  - [ ] Extend works.
  - [ ] Autosave runs first.
  - [ ] Dialog is a live region.
- **Test plan:** timer test with fake clock.
- **Sources:** WCAG 2.2.1 (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SWC-007 Pointer gestures with single pointer paths
- **Parent / sub-features:** SWC-001.
- **What it does:** Multi point and path gestures have single pointer alternatives, including on ink pages.
- **Rules and edge cases:**
  1. Pinch has plus and minus buttons.
  2. Two finger pan has scroll bars.
  3. Rotate has numeric entry.
  4. Swipe has next and previous buttons.
  5. Edge gestures never carry unique functions.
  6. The gesture table lists alternatives.
- **Data:** none.
- **API and events:** none.
- **UI:** buttons next to the canvas.
- **Repo placement:** `packages/core/src/a11y/gestures.ts` (new), tests `packages/core/tests/gestures.test.ts` (new)
- **Dependencies:** ['MAG-003']
- **Acceptance:**
  - [ ] Every gesture has a button route.
  - [ ] Edge gestures are not unique.
  - [ ] Table is complete.
  - [ ] Plus and minus zoom works.
- **Test plan:** audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** swipe direction for next and previous follows reading direction; buttons are labeled in words.

### SWC-008 Dwell and assistive pointer support
- **Parent / sub-features:** SWC-001.
- **What it does:** The app works with OS dwell and head pointer tools by avoiding hover only controls and fast pop ups.
- **Rules and edge cases:**
  1. No function depends on hover only.
  2. Menus stay open until dismissed.
  3. Tooltips are reachable by focus.
  4. Hit areas are stable during hover changes.
  5. Click and hold timers are configurable or avoidable.
  6. A manual pass with the OS tool is logged as unverified until run.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/dwell.ts` (new), tests `packages/core/tests/dwell.test.ts` (new)
- **Dependencies:** ['SWC-004']
- **Acceptance:**
  - [ ] No hover only functions.
  - [ ] Menus stay open.
  - [ ] Tooltips reachable by focus.
  - [ ] Manual pass is logged honestly.
- **Test plan:** audit and manual (unverified until run).
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
