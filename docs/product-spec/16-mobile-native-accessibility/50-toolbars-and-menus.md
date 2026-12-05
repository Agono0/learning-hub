# 16.50 Toolbars and menus

**Status:** reachable - `apps/web/src/components/ui/tooltip.tsx` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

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
- **What it does:** Accessible names, tooltips and visible labels for icon buttons. Three kinds of tooltip already exist in the web app; the gap is consistent use and a text label setting.
- **Rules and edge cases:**
  1. Verified in `IconButton.tsx`: the required prop `label` is set as both `aria-label` and `title`, the default type is 'button', sizes are 32, 36 and 44 px (h-8, h-9, h-11) and sm and md grow to 44 px on coarse pointers; `loading` adds `aria-busy` and disables the button.
  2. Verified in `InfoHint.tsx`: a button toggles a bubble on tap, click and keyboard focus; Esc closes it and returns focus to the trigger; an outside pointer press closes it; `aria-expanded` is on the trigger and `aria-describedby` points at the bubble while open; default label 'More information'; placement top or bottom (default bottom).
  3. Verified in `components/ui/tooltip.tsx`: a Radix tooltip with hover delay 200 ms (library default is 700 ms) and a 300 ms skip window; it opens on hover and keyboard focus; its entrance animation is gated by `motionOK()`; its header comment says it replaces `title=` only affordances and names an audit count of 196 (a repo claim, unverified here).
  4. Verified by search: 154 lines in `apps/web/src` still use a `title="` attribute and 111 use `aria-label=`; a `title` is not reachable by touch or keyboard focus, so any control whose only explanation is a title fails rule 4. The new check lists those controls (the count is by line, not by element).
  5. Rule: every icon only control uses `IconButton` with a non empty label, or has a visible text; a lint rule or test fails a `<button>` whose only child is an svg and which has no `aria-label` and no text (5 multi line `<button>` openings were found by one grep, which is a lower bound, not a count of violations).
  6. Rule: the delay is the existing 200 ms (replaces the 500 ms proposal); the tooltip also opens on focus and closes on Esc without moving focus.
  7. Rule: a tooltip text never holds information that is not available elsewhere; long help goes to InfoHint, which opens on tap.
  8. Rule: a setting 'Show labels next to icons' (off by default) shows the `label` text beside the glyph in toolbars; when on, the tooltip is not shown for that button (the text is already visible).
  9. Rule: the label is the same string for `aria-label`, tooltip and visible text, so the three cannot disagree; each is translated through the app's text catalog (the Arabic text must be checked for length in the narrow toolbar).
- **Data:** Proposed `user_settings.show_toolbar_labels` boolean default false (placeholder migration 087).
- **API and events:** `IconButton` gains `showLabel` read from a context (proposal); no network call.
- **UI:** Icon buttons with tooltip on hover and focus; optional text labels beside icons; InfoHint for long help; a settings switch.
- **Repo placement:** `packages/core/src/toolbars/labels.ts` (new), tests `packages/core/tests/labels.test.ts` (new)
- **Dependencies:** LBL-001
- **Acceptance:**
  - [ ] Every `IconButton` has a non empty `aria-label` equal to its `title`.
  - [ ] A tooltip opens 200 ms after hover and at once on keyboard focus, and closes on Esc.
  - [ ] With labels on, the visible text equals the accessible name and no tooltip shows.
  - [ ] A control with only a `title` attribute is reported by the test and the count goes down over time.
  - [ ] Touch: the target is 44 px on a coarse pointer.
- **Test plan:** Tests (new, `apps/web/tests/icon-button-labels.test.tsx`; none by that name): `label_sets_aria_and_title` (label 'Close' gives both 'Close'), `empty_label_rejected_type_level`, `size_md_grows_to_44_coarse` (computed style), `loading_sets_aria_busy_and_disabled`, `infohint_esc_returns_focus`, `infohint_outside_press_closes`, `infohint_describedby_only_when_open`, `tooltip_delay_200ms` (fake timers: closed at 199 ms, open at 200 ms), `tooltip_opens_on_focus`, `labels_on_hides_tooltip`, `title_only_audit_count_not_increasing` (baseline 154, a ratchet), `arabic_label_fits_narrow_toolbar` (manual).
- **Sources:** `apps/web/src/ui/IconButton.tsx`, `apps/web/src/ui/InfoHint.tsx` and `apps/web/src/components/ui/tooltip.tsx` (read); counts from grep over `apps/web/src` (run once, 111 `aria-label=` lines, 154 `title="` lines).
- **Baseline:** `[~]` `IconButton`, `InfoHint` and the Radix tooltip exist with the listed behavior (verified by reading, not run); the label setting, the audit ratchet and the lint are `[ ]`; 154 title only lines remain (verified by grep).
- **Arabic and RTL:** Labels and tooltips are in Arabic where the catalog has them; the tooltip placement flips with direction; the Arabic label may be longer, so toolbars wrap or fall back to icons with tooltips.

### TBR-008 Toolbar tests

- **Parent / sub-features:** TBR-001.
- **What it does:** Named tests for toolbar keyboard model, overflow at four widths and mirrored layout, using the existing roving tabindex helpers as the keyboard oracle.
- **Rules and edge cases:**
  1. Keyboard oracle: `createRovingTabindexState`, `moveRovingIndex` and `handleRovingKey` in `packages/core/src/a11y/wcag.ts` (read) are called with a 5 item toolbar where item 3 (index 2) is disabled.
  2. Case: with the real helper (`moveRovingIndex` skips disabled items, verified): ArrowRight from index 1 gives 3 (index 2 is disabled and skipped); ArrowRight from the last index wraps to 0 when `loop` is true and stays when false; Home gives 0; End gives 4; Tab leaves the toolbar and the tab stop count is 1. The TBR-001 rule that disabled items stay focusable needs the `focusableWhenDisabled` flag of KNG-001, so that case is marked as expected to fail until the flag exists.
  3. Case: in RTL, ArrowLeft should move to the next item; the real helper has no direction option, so this case is expected to fail until the `dir` option of KNG-001 exists.
  4. Overflow widths 320, 480, 768, 1024 pixels with 8 actions of 44 pixel width: expected visible actions 5, 5, 8, 8 and overflow menu counts 3, 3, 0, 0 (computed from 44 pixel targets plus 8 pixel gaps and a 44 pixel overflow button; the arithmetic is shown in the test).
  5. Case: every action in the overflow menu is reachable by keyboard and has the same accessible name as its toolbar form.
  6. Name checks: every toolbar has `aria-label`; a toolbar with no label fails with `toolbar_unlabeled`.
  7. Targets: every button passes `isTargetSizeCompliant` at 44 pixels (`packages/core/src/a11y/wcag.ts`).
- **Data:** Fixtures: 5 item toolbar with 1 disabled item, 8 action toolbar, four widths.
- **API and events:** Functions under test: the three roving helpers (exist), `layoutToolbar(width, actions)` (new).
- **UI:** Render tests at four widths with direction ltr and rtl; mirrored layout asserted by item order.
- **Repo placement:** `packages/core/src/toolbars/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** TBR-001
- **Acceptance:**
  - [ ] Roving keys give the listed indexes in ltr and rtl.
  - [ ] Visible actions are 5, 5, 8, 8 at the four widths.
  - [ ] The overflow count equals 8 minus visible.
  - [ ] An unlabeled toolbar fails the check.
  - [ ] All buttons are at least 44 pixels.
- **Test plan:** Vitest `packages/core/tests/toolbar.test.ts`: `arrow_right_0_to_1`, `end_goes_to_last`, `home_goes_to_first`, `disabled_item_still_focusable`, `rtl_arrow_left_is_next`, `layout_320_5_visible`, `layout_768_8_visible`, `overflow_items_same_names`, `unlabeled_toolbar_fails`, `target_44_passes`. Playwright render at the four widths.
- **Sources:** our design
- **Baseline:** `[~]` roving tabindex helpers and target size check exist (`packages/core/src/a11y/wcag.ts`, read, with tests in `packages/core/tests/a11y-wcag.test.ts`). Toolbar layout and these tests are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
