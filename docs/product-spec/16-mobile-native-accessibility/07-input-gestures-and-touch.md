# 16.7 Touch, pointer, gestures and input devices

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. `apps/web/src/platform/haptics.ts` exists (verified file, behavior unverified). Research: `../research/obsidian-inventory-17-mobile.md` (docs only) and `../research/android-platform-07.md` (flagged provisional). Gesture behavior that depends on the OS is `[unverified]` until tested on device.

### INP-001 Gesture vocabulary and conflicts

- **Parent / sub-features:** INP-000 input. Children INP-002 swipe actions, INP-003 long press, INP-004 pinch.
- **What it does:** The app uses a small fixed gesture set, and a gesture never means two things in the same surface. Where a system gesture exists, the app does not compete with it.
- **Rules and edge cases:**
  1. The set: tap, long press, swipe left or right on a row, swipe down to refresh, pinch to zoom, two finger tap to undo (proposal).
  2. A horizontal swipe starting within 20 px of the screen edge is ignored, so the system back gesture wins.
  3. A vertical swipe inside a horizontally scrollable area scrolls the page, not the row.
  4. Every gesture has a visible or menu equivalent (A11-025).
  5. A gesture in progress is cancelled if the pointer leaves the window.
- **Data:** none.
- **API and events:** none.
- **UI:** a gestures reference page in Help with short animations that respect reduce motion.
- **Repo placement:** `apps/web/src/lib/gestures.ts` (new), `apps/web/app/help/gestures/page.tsx` (new), tests `apps/web/tests/gesture-vocabulary.test.ts` (new).
- **Dependencies:** A11-025, MOB-001.
- **Acceptance:**
  - [ ] Edge swipes within 20 px are ignored.
  - [ ] Vertical swipes inside a horizontal scroller scroll the page.
  - [ ] Every gesture has a menu equivalent.
  - [ ] Leaving the window cancels a gesture.
- **Test plan:** device test on Android with gesture navigation, e2e synthetic pointer sequences, manual.
- **Sources:** our design; the edge width follows the system gesture inset, which is read at runtime where available.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** swipe left and right swap meaning in RTL so "swipe toward the reading end" stays consistent; the gesture page documents both directions.

### INP-002 Swipe actions on list rows

- **Parent / sub-features:** INP-001.
- **What it does:** A row in a list can be swiped to reveal one action per direction, with a threshold and a confirmation for destructive actions.
- **Rules and edge cases:**
  1. Short swipe reveals the action button; a full swipe past 60 percent of the row width triggers it (proposal).
  2. A destructive full swipe still asks for confirmation unless the user turned that off for that action.
  3. Only one row is open at a time.
  4. The row snaps back if the swipe is under 20 percent.
  5. Actions are announced by a screen reader as buttons after the swipe.
  6. A row inside a horizontally scrolling table does not swipe.
- **Data:** per user setting for each action's confirmation.
- **API and events:** none.
- **UI:** swipe container with a revealed action and a haptic tick at the threshold.
- **Repo placement:** `apps/web/src/ui/SwipeRow.tsx` (new), tests `apps/web/tests/swipe-row.test.ts` (new).
- **Dependencies:** INP-001, A11-025.
- **Acceptance:**
  - [ ] A short swipe reveals and a full swipe triggers.
  - [ ] A destructive action confirms unless disabled.
  - [ ] Only one row is open.
  - [ ] Rows in a table do not swipe.
- **Test plan:** e2e with synthetic swipes, manual on a phone, screen reader check.
- **Sources:** our design.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** the action appears on the reading end side and the threshold is measured in the same logical direction.

### INP-003 Long press, context menu and drag threshold

- **Parent / sub-features:** INP-001.
- **What it does:** A long press of 500 ms opens the context menu on touch, a longer hold starts a drag, and the two never trigger together.
- **Rules and edge cases:**
  1. Long press opens the menu at the press point, clamped to the window.
  2. Holding past 800 ms with movement starts a drag and closes the menu (proposal).
  3. Movement over 10 px before the menu threshold cancels the long press.
  4. A long press on a link or an image uses the platform menu on web and our menu in the native shell, with the same items.
  5. Haptics fire once at the menu threshold.
- **Data:** none.
- **API and events:** none.
- **UI:** context menu component shared by list, editor and canvas.
- **Repo placement:** `apps/web/src/ui/ContextMenu.tsx` (new), tests `apps/web/tests/long-press.test.ts` (new).
- **Dependencies:** INP-001, INP-002.
- **Acceptance:**
  - [ ] A 500 ms press opens the menu.
  - [ ] Movement over 10 px cancels it.
  - [ ] Menu and drag never both start.
  - [ ] The menu stays inside the window.
- **Test plan:** e2e with timed pointer events, manual on a phone and a tablet.
- **Sources:** our design.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** the menu opens aligned to the reading start side of the press point and mirrors.

### INP-004 Pinch zoom and two finger pan

- **Parent / sub-features:** INP-001.
- **What it does:** Pinch zooms in the PDF, the canvas and the image viewer, and two finger pan moves the view without selecting or drawing.
- **Rules and edge cases:**
  1. Zoom range is 25 to 400 percent in readers and 10 to 800 percent on the canvas.
  2. Pinch anchors at the midpoint between the fingers.
  3. Two finger pan never creates a stroke or a selection.
  4. A pinch that starts on an interactive control is ignored by the control and handled by the view.
  5. Releasing one finger during a pinch continues as a one finger pan.
- **Data:** per document zoom stored with the view.
- **API and events:** none.
- **UI:** zoom indicator that fades after 1 second.
- **Repo placement:** `apps/web/src/lib/pinch.ts` (new), tests `apps/web/tests/pinch-zoom.test.ts` (new).
- **Dependencies:** PDF-001, INK-009.
- **Acceptance:**
  - [ ] Pinch anchors at the midpoint.
  - [ ] Two finger pan creates no ink.
  - [ ] Releasing one finger continues as pan.
  - [ ] Zoom range limits are enforced.
- **Test plan:** e2e with synthetic multi-touch, manual on a tablet.
- **Sources:** our design.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** the zoom indicator is direction free; the canvas never mirrors.

### INP-005 Drag handles, reorder and drop targets

- **Parent / sub-features:** INP-001, A11-025.
- **What it does:** Lists and boards reorder by drag with a handle, drop targets highlight, and auto scroll runs near the edges.
- **Rules and edge cases:**
  1. A drag starts only from the handle on touch; on desktop the whole row can drag with a modifier.
  2. Auto scroll starts within 40 px of the edge and speeds up with proximity.
  3. A drop between two items shows a line; a drop into a container shows a box.
  4. Dropping outside any target returns the item with no write.
  5. Reorder writes one mutation per moved item, not one per position.
- **Data:** none beyond the ordering column.
- **API and events:** `PATCH /api/order` with the moved id and the new position.
- **UI:** drag handle, drop indicator, auto scroll.
- **Repo placement:** `apps/web/src/ui/DragList.tsx` (new), tests `apps/web/tests/drag-reorder.test.ts` (new).
- **Dependencies:** INP-003, area 03 boards.
- **Acceptance:**
  - [ ] Touch drag starts only from the handle.
  - [ ] Auto scroll starts within 40 px.
  - [ ] A cancelled drop writes nothing.
  - [ ] One mutation per moved item.
- **Test plan:** e2e drag sequences, manual on a phone, unit on the position math.
- **Sources:** our design.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** the drop line and handle mirror; position indexes stay logical from the reading start.

### INP-006 Keyboard on tablets and hardware keyboards

- **Parent / sub-features:** INP-001, MOB-005.
- **What it does:** A hardware keyboard on a tablet or a desktop gives the full shortcut set, and the software keyboard hides while it is connected.
- **Rules and edge cases:**
  1. Tab navigation reaches every control; the shortcut sheet lists tablet specific keys.
  2. The software keyboard does not appear when a hardware keyboard is attached, except when the user forces it.
  3. `Cmd` or `Ctrl` shortcuts follow the platform convention, not the web convention.
  4. A hardware keyboard with an Arabic layout works per ARS-010.
  5. Focus rings are visible when navigating by keyboard, not after touch.
- **Data:** none.
- **API and events:** platform keyboard events.
- **UI:** no new screen; the shortcut sheet gains a tablet section.
- **Repo placement:** `apps/web/src/lib/keyboard-mode.ts` (new), tests `apps/web/tests/hardware-keyboard.test.ts` (new).
- **Dependencies:** A11-029, ARS-010.
- **Acceptance:**
  - [ ] Tab reaches every control on a tablet.
  - [ ] The software keyboard stays hidden with a hardware keyboard.
  - [ ] Platform modifier keys are used.
  - [ ] Focus rings appear for keyboard navigation only.
- **Test plan:** device test with a Bluetooth keyboard, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** the shortcut sheet shows keys as they appear on the active layout.

### INP-007 Stylus pressure, tilt and eraser end

- **Parent / sub-features:** INP-001, INK-002.
- **What it does:** A stylus that reports pressure, tilt or an eraser end is used fully: pressure changes width, tilt changes shape where the pen supports it, and the eraser end erases without switching tools.
- **Rules and edge cases:**
  1. Pressure maps to width with a floor from INK-002.
  2. Tilt is used only by pens that declare tilt support; otherwise it is ignored.
  3. The eraser end triggers the stroke eraser regardless of the selected tool.
  4. A device that reports pressure as a constant 0.5 is treated as no pressure.
  5. Stylus input is sampled at the platform rate and stored with timestamps for replay.
- **Data:** stroke points with `pressure`, `tilt`, `t`.
- **API and events:** none.
- **UI:** pen settings with a pressure curve preview.
- **Repo placement:** `packages/core/src/ink/input.ts` (new), tests `packages/core/tests/stylus.test.ts` (new).
- **Dependencies:** INK-002, INK-009.
- **Acceptance:**
  - [ ] Pressure changes width with the floor.
  - [ ] The eraser end erases without a tool switch.
  - [ ] A constant pressure reading is treated as none.
  - [ ] Timestamps are stored for replay.
- **Test plan:** device test on two stylus models, unit on the pressure mapping.
- **Sources:** our design; per device capabilities are `[unverified]`.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** no direction-specific behavior.

### INP-008 Text selection handles on touch

- **Parent / sub-features:** INP-001.
- **What it does:** Text selection on touch uses draggable handles with a magnifier where the platform provides one, and selection never jumps when a handle passes a block boundary.
- **Rules and edge cases:**
  1. Handles are 44 px targets with a visible caret line.
  2. Dragging a handle past a block boundary extends the selection into the next block in reading order.
  3. A long press on a word selects the word; a double tap selects the sentence (proposal).
  4. Selection of an image selects the whole image with a border.
  5. The selection menu appears above the selection and never covers it.
- **Data:** none.
- **API and events:** none.
- **UI:** selection handles and menu.
- **Repo placement:** `apps/web/src/ui/SelectionHandles.tsx` (new), tests `apps/web/tests/touch-selection.test.ts` (new).
- **Dependencies:** RDG-012, A11-008.
- **Acceptance:**
  - [ ] Handles meet the 44 px floor.
  - [ ] Dragging past a block boundary extends in reading order.
  - [ ] Long press selects a word.
  - [ ] The menu never covers the selection.
- **Test plan:** device test on Android and iOS, e2e with synthetic touch, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** handles and the menu follow reading direction and the selection stays logical.

### INP-009 Pull to refresh and its limits

- **Parent / sub-features:** INP-001.
- **What it does:** Pull to refresh reloads a list from the local store first, then syncs, and it never loses scroll position on a list the user was reading.
- **Rules and edge cases:**
  1. The gesture triggers at 64 px of pull with a haptic tick.
  2. Refresh shows a spinner for at most 5 seconds, then reports "showing stored data" with the last sync time.
  3. Scroll position is restored after refresh when the item count is unchanged.
  4. Pull to refresh is disabled in the reader and in any screen with unsaved input.
  5. A refresh during a sync queues behind it and does not start a second one.
- **Data:** none.
- **API and events:** none.
- **UI:** pull indicator and the stored data line.
- **Repo placement:** `apps/web/src/ui/PullToRefresh.tsx` (new), tests `apps/web/tests/pull-refresh.test.ts` (new).
- **Dependencies:** INP-001, DSK-012.
- **Acceptance:**
  - [ ] The 64 px threshold triggers.
  - [ ] The spinner stops at 5 seconds with a line.
  - [ ] Scroll position is restored.
  - [ ] The gesture is disabled in the reader.
- **Test plan:** e2e with synthetic pulls, manual on a phone, unit on the queue.
- **Sources:** our design.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** the indicator mirrors and the last sync time uses locale format.

### INP-010 Hover, focus and pointer on desktop

- **Parent / sub-features:** INP-001, DSK-002.
- **What it does:** Desktop surfaces respond to hover with a visible affordance, keep hover and focus states distinct, and never hide an action that is only reachable by hover.
- **Rules and edge cases:**
  1. A row action appears on hover and on focus, and stays visible when the row is selected.
  2. Hover never triggers an action.
  3. A tooltip appears after 500 ms and hides on Escape.
  4. The pointer shape signals drag, resize and text where relevant.
  5. A hover-only preview (a page peek) can also be opened by keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** hover styles and a keyboard equivalent for each hover affordance.
- **Repo placement:** `apps/web/src/ui/HoverCard.tsx` (new), tests `apps/web/tests/hover.test.ts` (new).
- **Dependencies:** A11-027.
- **Acceptance:**
  - [ ] Row actions show on hover and focus.
  - [ ] Hover never triggers an action.
  - [ ] Escape hides a tooltip.
  - [ ] Hover previews open by keyboard.
- **Test plan:** e2e hover and keyboard, manual, visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** hover cards align to the reading start side and mirror.

### INP-011 Undo toast and accidental action recovery

- **Parent / sub-features:** INP-001, QCP-012.
- **What it does:** Any action that changes content without a confirmation shows a short undo toast, and the toast is reachable by keyboard and by screen reader.
- **Rules and edge cases:**
  1. The toast lasts 5 seconds for edits and 8 seconds for deletes (proposal).
  2. The toast is a live region message and the undo action is a real button in the tab order.
  3. A second action replaces the toast content and starts a new timer.
  4. The toast never covers the primary action area of the screen.
  5. Turning off toasts keeps the undo available in the menu.
- **Data:** none.
- **API and events:** none.
- **UI:** toast component with an undo button and a progress line.
- **Repo placement:** `apps/web/src/ui/UndoToast.tsx` (new), tests `apps/web/tests/undo-toast.test.ts` (new).
- **Dependencies:** A11-007, QCP-012.
- **Acceptance:**
  - [ ] The toast announces itself.
  - [ ] Undo is reachable by keyboard.
  - [ ] A second action replaces the toast.
  - [ ] The toast never covers the primary action.
- **Test plan:** e2e with a screen reader, manual, visual check at 200 percent.
- **Sources:** our design.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** the toast mirrors and the progress line fills from the reading start side.

### INP-012 Input latency and gesture feedback budget

- **Parent / sub-features:** INP-001, PRF-003.
- **What it does:** Touch feedback appears within one frame: the pressed state, the swipe follow, the drag ghost and the selection handle all track the pointer without visible lag.
- **Rules and edge cases:**
  1. Target (proposal): visual feedback under 16 ms from the pointer event on a mid-range phone.
  2. Gesture tracking runs on the compositor where possible, not on the main thread.
  3. A long task over 50 ms during a gesture is logged with its source.
  4. A drag ghost is rendered in a layer that does not relayout the list.
  5. The measurement runs on the gesture fixture page in CI.
- **Data:** none.
- **API and events:** marks `input.gesture.latency`.
- **UI:** no new screen; the result is felt.
- **Repo placement:** `apps/web/src/lib/perf-marks.ts` (new), tests `apps/web/tests/gesture-latency.test.ts` (new).
- **Dependencies:** PRF-003.
- **Acceptance:**
  - [ ] Feedback stays under 16 ms on the fixture.
  - [ ] Drag ghosts do not relayout the list.
  - [ ] Long tasks during a gesture are logged.
  - [ ] The measurement runs in CI.
- **Test plan:** synthetic pointer timing test, profiler capture, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` new; no existing code was checked for this entry (unverified).
- **Arabic and RTL:** no direction-specific behavior.
