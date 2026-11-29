# 16.22 Tablet, foldable and multi window layout

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover layout classes, two panes, folds, split screen, rotation and wide screens. Core mobile is 16.2.

### TBF-001 Adaptive layout by width class
- **Parent / sub-features:** TBF-000 tablets and foldables. Children TBF-002 to TBF-008.
- **What it does:** The layout picks one of three width classes (compact under 600 px, medium 600 to 899, expanded 900 and up, proposal) and each screen defines its layout per class.
- **Rules and edge cases:**
  1. Classes are based on the window width, not the device type.
  2. Every screen in the spec table names its layout per class.
  3. A resize between classes keeps the user's place and focus.
  4. No content is hidden in compact; it moves behind a clear control.
  5. Class thresholds live in one constants file.
  6. A test renders each screen at the three widths.
- **Data:** none.
- **API and events:** none.
- **UI:** responsive layouts.
- **Repo placement:** `packages/core/src/layout/width-class.ts` (new), tests `packages/core/tests/width-class.test.ts` (new)
- **Dependencies:** ['A11-001']
- **Acceptance:**
  - [ ] Three classes defined in one file.
  - [ ] Resize keeps place and focus.
  - [ ] No content is lost in compact.
  - [ ] Test renders three widths.
- **Test plan:** render test at 360, 720 and 1100 px.
- **Sources:** `apps/web/src/ui` layout code (to read before build; unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBF-002 Two pane study layout
- **Parent / sub-features:** TBF-001.
- **What it does:** On medium and expanded widths, lists and detail show side by side, such as queue and card, or documents and notes.
- **Rules and edge cases:**
  1. Selecting an item shows detail in the second pane without navigation.
  2. On compact the same flow navigates to a detail page.
  3. Back from detail on compact returns to the list with scroll kept.
  4. The pane divider can be resized with keyboard and pointer.
  5. Pane sizes persist per device.
  6. Deep links open the right pane state.
- **Data:** local prefs.
- **API and events:** none.
- **UI:** a divider and two panes.
- **Repo placement:** `packages/core/src/layout/two-pane.ts` (new), tests `packages/core/tests/two-pane.test.ts` (new)
- **Dependencies:** ['TBF-001']
- **Acceptance:**
  - [ ] Two panes on medium and up.
  - [ ] Compact navigates.
  - [ ] Divider is keyboard usable.
  - [ ] Deep links work.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** the list pane sits on the leading side and swaps for RTL.

### TBF-003 Foldable and posture aware layout
- **Parent / sub-features:** TBF-001.
- **What it does:** On folding devices, content avoids the hinge and uses a tabletop style with controls on the lower half when half folded.
- **Rules and edge cases:**
  1. Hinge area is read from the platform and treated as a no content strip.
  2. Tabletop posture moves the toolbar to the lower half.
  3. Unfolding keeps the open document and position.
  4. Layout falls back to two pane when the posture API is absent.
  5. No feature requires a fold.
  6. The posture support is marked unverified until tested on a device.
- **Data:** none.
- **API and events:** event `layout.posture_changed` local.
- **UI:** posture layouts.
- **Repo placement:** `packages/core/src/layout/posture.ts` (new), tests `packages/core/tests/posture.test.ts` (new)
- **Dependencies:** ['TBF-002']
- **Acceptance:**
  - [ ] Hinge strip avoided.
  - [ ] Unfold keeps state.
  - [ ] Fallback works.
  - [ ] Status marked honestly.
- **Test plan:** emulator test, device test pending (unverified).
- **Sources:** platform foldable APIs (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBF-004 Multi window and split screen
- **Parent / sub-features:** TBF-001.
- **What it does:** The app works in OS split screen and multiple windows, with state that does not clash between windows.
- **Rules and edge cases:**
  1. Each window keeps its own route.
  2. Shared data updates in all windows.
  3. Two windows editing one note follow HND-004.
  4. The minimum supported width is 320 px.
  5. Drag and drop between windows moves text or files only.
  6. Closing one window never closes the others.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/layout/multiwindow.ts` (new), tests `packages/core/tests/multiwindow.test.ts` (new)
- **Dependencies:** ['TBF-001', 'HND-004']
- **Acceptance:**
  - [ ] Windows have own routes.
  - [ ] Shared data updates.
  - [ ] Min width 320.
  - [ ] Closing is independent.
- **Test plan:** manual and test.
- **Sources:** `apps/native/src-tauri/capabilities/default.json` (verified) for desktop windows.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBF-005 Orientation and rotation
- **Parent / sub-features:** TBF-001.
- **What it does:** Rotation keeps content, zoom and focus, and no screen is locked to one orientation unless it needs it.
- **Rules and edge cases:**
  1. Reading, notes and study work in both orientations.
  2. Ink pages keep zoom and position on rotation.
  3. Camera capture may lock but must say why.
  4. Exam mode follows the exams spec.
  5. Rotation never restarts an audio or timer.
  6. A test rotates mid draft.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/layout/orientation.ts` (new), tests `packages/core/tests/orientation.test.ts` (new)
- **Dependencies:** ['TBF-001']
- **Acceptance:**
  - [ ] Both orientations work.
  - [ ] Ink keeps zoom.
  - [ ] Draft survives rotation.
  - [ ] Locks state why.
- **Test plan:** manual and test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBF-006 Large screen and external display
- **Parent / sub-features:** TBF-001.
- **What it does:** On big monitors content has a maximum line width and does not stretch.
- **Rules and edge cases:**
  1. Text columns cap at 80 characters (proposal).
  2. Cards cap their width and center.
  3. Whitespace grows instead of font size.
  4. Wide tables scroll inside their container.
  5. Ink pages stay at page aspect ratio.
  6. Layout is tested at 2560 px.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/layout/wide.ts` (new), tests `packages/core/tests/wide.test.ts` (new)
- **Dependencies:** ['TBF-001']
- **Acceptance:**
  - [ ] Line width caps.
  - [ ] Tables scroll inside.
  - [ ] Ink aspect holds.
  - [ ] Tested at 2560.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBF-007 Keyboard and mouse on tablets
- **Parent / sub-features:** TBF-001.
- **What it does:** Tablets with keyboards and trackpads get shortcuts, hover hints and context menus.
- **Rules and edge cases:**
  1. Right click opens context menus with the same items as long press.
  2. Hover hints are never the only access.
  3. Shortcut table from PSG-001 applies.
  4. Trackpad scroll and pinch work.
  5. Pencil and mouse can be told apart for ink.
  6. Focus ring shows for keyboard use only.
- **Data:** none.
- **API and events:** none.
- **UI:** context menus.
- **Repo placement:** `packages/core/src/layout/input-mix.ts` (new), tests `packages/core/tests/input-mix.test.ts` (new)
- **Dependencies:** ['SWC-001', 'PSG-001']
- **Acceptance:**
  - [ ] Context menus match long press.
  - [ ] Hover is never alone.
  - [ ] Pencil and mouse distinct.
  - [ ] Focus ring rule holds.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBF-008 Layout evidence per release
- **Parent / sub-features:** TBF-001.
- **What it does:** Each release saves screenshots at three widths for ten key screens and a notes file, checked by a person.
- **Rules and edge cases:**
  1. Screenshots are made by a script where possible.
  2. They are stored outside the repo bulk limits, under 20 MB per release (proposal).
  3. A person signs off with a name and date.
  4. Failures list the screen and width.
  5. Nothing is claimed as checked if not run.
  6. Stored under `docs/a11y/layout/`.
- **Data:** files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/layout/evidence.ts` (new), tests `packages/core/tests/evidence.test.ts` (new)
- **Dependencies:** ['TBF-001', 'MAG-008']
- **Acceptance:**
  - [ ] Ten screens at three widths.
  - [ ] Sign off recorded.
  - [ ] Size under limit.
  - [ ] Honest status.
- **Test plan:** dry run.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
