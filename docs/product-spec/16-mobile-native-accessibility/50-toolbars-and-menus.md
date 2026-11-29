# 16.50 Toolbars and menus

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover toolbar layout, overflow menus, context menus and menu bars across devices. Core accessibility is 16.1.

### TBR-001 Toolbar roles and keyboard model
- **Parent / sub-features:** TBR-000 toolbars. Children TBR-002 to TBR-008.
- **What it does:** A toolbar is one tab stop with arrow key movement between buttons.
- **Rules and edge cases:**
  1. Role toolbar with a label.
  2. Arrow keys move, Home and End jump.
  3. Tab leaves the toolbar.
  4. Disabled items stay focusable with a reason.
  5. Order is the same on all devices.
  6. Arabic toolbars mirror.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/toolbars/model.ts` (new), tests `packages/core/tests/model.test.ts` (new)
- **Dependencies:** KYB-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBR-002 Overflow menu behavior
- **Parent / sub-features:** TBR-001.
- **What it does:** Items that do not fit move to an overflow menu in a fixed priority order.
- **Rules and edge cases:**
  1. Priority list per toolbar.
  2. Overflow button has a count in its label.
  3. Items keep shortcuts.
  4. No item is only in overflow if it is core.
  5. Resize is announced once.
  6. Order stable between sessions.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/toolbars/overflow.ts` (new), tests `packages/core/tests/overflow.test.ts` (new)
- **Dependencies:** TBR-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBR-003 Context menus by long press and right click
- **Parent / sub-features:** TBR-001.
- **What it does:** Context menus open by right click, long press and the menu key with the same items.
- **Rules and edge cases:**
  1. Same items on all inputs.
  2. Menu key and shift F10 work.
  3. Focus returns after closing.
  4. Destructive items last.
  5. Items have shortcuts shown.
  6. Long press delay follows system setting.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/toolbars/context.ts` (new), tests `packages/core/tests/context.test.ts` (new)
- **Dependencies:** SWC-007
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBR-004 Menu bar on desktop
- **Parent / sub-features:** TBR-001.
- **What it does:** The desktop app has a standard menu bar with every command reachable.
- **Rules and edge cases:**
  1. Standard menus: File, Edit, View, Go, Help.
  2. Every command has a menu path.
  3. Shortcuts shown.
  4. macOS uses the system menu bar.
  5. Search in Help menu.
  6. Menu items match palette names.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/toolbars/menubar.ts` (new), tests `packages/core/tests/menubar.test.ts` (new)
- **Dependencies:** DSK-001, PAL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBR-005 Floating selection toolbar
- **Parent / sub-features:** TBR-001.
- **What it does:** Selecting text shows a small toolbar with copy, highlight and note.
- **Rules and edge cases:**
  1. Placement avoids the selection.
  2. Keyboard reach through a shortcut.
  3. Dismiss on Escape.
  4. Does not cover the handles on touch.
  5. Items follow user pick list.
  6. Screen reader announces it.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/toolbars/selection.ts` (new), tests `packages/core/tests/selection.test.ts` (new)
- **Dependencies:** PEN-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBR-006 Customizable toolbar
- **Parent / sub-features:** TBR-001.
- **What it does:** Users choose and order toolbar items from a list.
- **Rules and edge cases:**
  1. Add, remove and reorder with keyboard.
  2. Reset to default.
  3. Per device storage.
  4. Core items cannot be removed.
  5. Limit of 12 visible items (proposal).
  6. Export with settings.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/toolbars/custom.ts` (new), tests `packages/core/tests/custom.test.ts` (new)
- **Dependencies:** SYS-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBR-007 Tooltips and labels
- **Parent / sub-features:** TBR-001.
- **What it does:** Icon buttons have visible text options and accessible names, with tooltips on hover and focus.
- **Rules and edge cases:**
  1. Accessible name for every icon.
  2. Tooltip on focus too.
  3. Label text setting shows text beside icons.
  4. No tooltip only info.
  5. Delay 500 ms (proposal).
  6. Translated labels.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/toolbars/labels.ts` (new), tests `packages/core/tests/labels.test.ts` (new)
- **Dependencies:** LBL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TBR-008 Toolbar tests
- **Parent / sub-features:** TBR-001.
- **What it does:** Tests cover toolbar keyboard, overflow and mirror behavior.
- **Rules and edge cases:**
  1. Keyboard test per toolbar.
  2. Overflow at four widths.
  3. RTL snapshots.
  4. Name checks automated.
  5. Run in CI.
  6. Failures block merge.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/toolbars/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** TBR-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
