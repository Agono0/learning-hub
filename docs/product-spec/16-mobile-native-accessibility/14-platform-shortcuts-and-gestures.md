# 16.14 Desktop shortcuts, command palette and system gesture conflicts

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover keyboard use on desktop and hardware keyboards on tablets, plus the system gestures that fight the app. Touch gestures inside the app are 16.7 (INP-001 to INP-012); this file is about the keyboard layer and about gestures the operating system owns. Research: `research/gap7-platform-accessibility-performance.md` (verified), `research/android-platform-07.md` (verified, provisional).

### PSG-001 One shortcut registry

- **Parent / sub-features:** PSG-000 keyboard. Children PSG-002 palette, PSG-003 conflicts, PSG-004 back gesture, PSG-005 hardware keyboard on tablet, PSG-006 long press and hover, PSG-007 shortcut help, PSG-008 remapping.
- **What it does:** Every keyboard shortcut is declared in one registry that also generates the help sheet, the command palette entries and the conflict checks.
- **Rules and edge cases:**
  1. A shortcut entry declares an id, a default chord, a scope (global, reader, planner) and a label.
  2. No component binds a key directly; a component asks the registry.
  3. Two entries with the same chord in the same scope fail a test at build time.
  4. A chord uses a physical key code, so a shortcut works on an Arabic layout and a Latin one.
  5. The registry marks which chords the browser or operating system already owns (PSG-003).
  6. Every registry entry appears in the help sheet, so nothing is hidden.
  7. A disabled feature's shortcut is listed as unavailable rather than removed.
- **Data:** the registry is code; user overrides are stored per device.
- **API and events:** `registerShortcut(entry)` and a single global key handler; no route.
- **UI:** none of its own; the help sheet and palette read from it.
- **Repo placement:** `packages/core/src/keyboard/registry.ts` (new), `apps/web/src/platform/keyboard.ts` (new), tests `packages/core/tests/keyboard-registry.test.ts` (new).
- **Dependencies:** DSK-001, PSG-002.
- **Acceptance:**
  - [ ] A duplicate chord in one scope fails the build.
  - [ ] Shortcuts fire on an Arabic layout.
  - [ ] Every entry appears in the help sheet.
  - [ ] No component binds keys directly.
- **Test plan:** unit on the registry and the duplicate check, manual shortcut test with the keyboard layout switched.
- **Sources:** `research/gap7-platform-accessibility-performance.md` (verified).
- **Baseline:** `[ ]` no keyboard registry exists.
- **Arabic and RTL:** the help sheet follows interface direction; chords are displayed as Latin key caps in both directions.

### PSG-002 Command palette

- **Parent / sub-features:** PSG-001.
- **What it does:** One chord opens a searchable list of every action, so a user who cannot remember a chord can still reach the action.
- **Rules and edge cases:**
  1. The palette lists actions with their shortcut beside the label, filtered as the user types.
  2. Search matches the label in the interface language and in English, so an English term finds an Arabic label.
  3. Arrow keys move, Enter runs, Escape closes and focus returns to where it was.
  4. An action that needs a selection is shown disabled with the reason.
  5. The palette lists at most twenty results and says how many more match.
  6. A destructive action from the palette asks for the same confirmation as its menu entry.
  7. The palette is reachable from the keyboard alone and announces its result count.
- **Data:** reads the registry.
- **API and events:** none.
- **UI:** an overlay with a search field, a list, and a footer with the counts.
- **Repo placement:** `apps/web/src/components/CommandPalette.tsx` (new), tests `apps/web/tests/command-palette.test.ts` (new).
- **Dependencies:** PSG-001.
- **Acceptance:**
  - [ ] Typing filters and the count is announced.
  - [ ] English terms find Arabic labels.
  - [ ] A disabled action states its reason.
  - [ ] A destructive action still confirms.
- **Test plan:** UI test on filtering and focus return, manual screen reader run, visual check at 320 px.
- **Sources:** our design.
- **Baseline:** `[ ]` no palette exists.
- **Arabic and RTL:** the palette follows interface direction and its search folds Arabic per the shared normalizer.

### PSG-003 Shortcuts the system already owns

- **Parent / sub-features:** PSG-001.
- **What it does:** The app avoids chords the browser or operating system uses, and when a chord does collide it says so instead of silently failing.
- **Rules and edge cases:**
  1. The registry marks a chord as reserved when it is a browser tab, window or address bar chord, or a system chord on the current platform.
  2. A reserved chord is refused as a default and refused as a user override, with the reason shown.
  3. A chord that only works while the app has focus is marked as such and never advertised as global.
  4. A global chord is only used where the platform grants it, which on the web means not at all outside the tab.
  5. A platform that intercepts a chord at the system level is listed with the chord, so the help sheet can say it may not work there.
  6. The list of reserved chords is per platform and is reviewed at each release.
  7. A collision discovered in testing is fixed by changing our default, never by asking the user to change the system.
- **Data:** reserved chord list per platform in code.
- **API and events:** registry validation.
- **UI:** the override field shows the reserved reason when a user tries one.
- **Repo placement:** `packages/core/src/keyboard/reserved.ts` (new), tests `packages/core/tests/keyboard-reserved.test.ts` (new).
- **Dependencies:** PSG-001, PSG-008.
- **Acceptance:**
  - [ ] A reserved chord cannot be set as a default or an override.
  - [ ] The reason is shown.
  - [ ] The help sheet names platform intercepted chords.
- **Test plan:** unit against the reserved lists, manual check on macOS, Windows and Linux.
- **Sources:** `research/gap7-platform-accessibility-performance.md` (verified).
- **Baseline:** `[ ]` no reserved list exists.
- **Arabic and RTL:** no direction-specific behavior.

### PSG-004 Back, edge swipe and the system gesture

- **Parent / sub-features:** PSG-000.
- **What it does:** The system back gesture and the back button do the thing the user expects, including closing a panel before leaving the screen.
- **Rules and edge cases:**
  1. A back gesture closes the topmost layer: palette, then dialog, then side panel, then the screen.
  2. A screen with unsaved changes asks before leaving, and the gesture can be cancelled by a second gesture back into the screen.
  3. A back gesture inside a reader keeps the reading position and returns to the shelf row.
  4. An Android back press on the root screen exits the app only after a second press within two seconds, with a line saying so.
  5. An edge swipe that starts on an interactive control, such as a slider or an ink canvas, is not treated as back.
  6. A horizontal swipe inside an ink page never triggers back navigation while a stroke is in progress.
  7. The behaviour is identical for the hardware back button and the gesture.
- **Data:** none.
- **API and events:** one history-aware layer stack; no route.
- **UI:** each layer registers with the stack; no visible control changes.
- **Repo placement:** `apps/web/src/platform/history.ts` (new), tests `apps/web/tests/back-stack.test.ts` (new).
- **Dependencies:** DSK-001, INK-001, MOB-002.
- **Acceptance:**
  - [ ] Back closes the topmost layer first.
  - [ ] Unsaved changes ask before leaving.
  - [ ] An ink stroke in progress never navigates.
  - [ ] A double press is needed to exit from the root.
- **Test plan:** unit on the layer stack, manual gesture test on Android and iOS, manual stroke test at the screen edge.
- **Sources:** `research/android-platform-07.md` (verified, provisional).
- **Baseline:** `[ ]` no layer stack exists.
- **Arabic and RTL:** the gesture is edge based and mirrors with the interface direction where the platform does.

### PSG-005 Hardware keyboard on a tablet

- **Parent / sub-features:** PSG-000.
- **What it does:** A tablet with a keyboard behaves like a desktop for typing and shortcuts, and the software keyboard does not cover the field being edited.
- **Rules and edge cases:**
  1. Every desktop shortcut that makes sense on a tablet works, and those that do not are absent rather than broken.
  2. The software keyboard never overlaps the focused field: the view scrolls so the field and its save action stay visible.
  3. Escape dismisses the software keyboard before closing a panel.
  4. Tab moves between fields in a form and never enters the toolbar.
  5. External keyboard layout changes are honoured, including an Arabic layout.
  6. A hardware keyboard connected or removed mid edit does not lose the field's content or focus.
  7. Pointer hover states appear only when a pointer is present, so a touch never leaves a stuck hover.
- **Data:** none.
- **API and events:** none.
- **UI:** layouts that respond to the keyboard inset and to pointer capability.
- **Repo placement:** `apps/web/src/platform/input.ts` (new), tests `apps/web/tests/hardware-keyboard.test.ts` (new).
- **Dependencies:** PSG-001, MOB-001, INP-001.
- **Acceptance:**
  - [ ] The keyboard never covers the focused field or its save action.
  - [ ] Escape dismisses the keyboard first.
  - [ ] An Arabic hardware layout fires shortcuts.
  - [ ] No stuck hover after a touch.
- **Test plan:** manual on an iPad with a keyboard case and an Android tablet, layout switch test, connect and disconnect mid edit.
- **Sources:** `research/gap7-platform-accessibility-performance.md` (verified).
- **Baseline:** `[ ]` no hardware keyboard handling exists.
- **Arabic and RTL:** the inset and scroll logic is direction independent; form tab order follows visual order.

### PSG-006 Long press, right click and hover

- **Parent / sub-features:** PSG-000.
- **What it does:** The same context actions are reachable by long press on touch, right click on desktop and the context menu key, with one menu definition.
- **Rules and edge cases:**
  1. One menu definition per object type serves all three entry points.
  2. Long press takes 500 milliseconds (proposal) and shows a small progress ring so it does not feel broken.
  3. A long press that turns into a drag cancels the menu.
  4. The context menu key opens the menu at the focused item.
  5. A hover-only affordance is always duplicated in the menu, so nothing is hover only.
  6. The menu closes on Escape, on an outside click and on scroll, and returns focus to its item.
  7. A long press on a link or an image inside the reader keeps the system menu where the platform provides one.
- **Data:** none.
- **API and events:** none.
- **UI:** a shared context menu component with keyboard navigation.
- **Repo placement:** `apps/web/src/components/ContextMenu.tsx` (new), tests `apps/web/tests/context-menu.test.ts` (new).
- **Dependencies:** PSG-001, INP-001.
- **Acceptance:**
  - [ ] All three entry points open the same menu.
  - [ ] A drag cancels the long press menu.
  - [ ] The menu key opens at the focused item.
  - [ ] No action is hover only.
- **Test plan:** manual on touch, mouse and keyboard, unit on the menu definition.
- **Sources:** our design.
- **Baseline:** `[ ]` no shared menu exists.
- **Arabic and RTL:** the menu follows interface direction and its items mirror.

### PSG-007 Shortcut help that is always current

- **Parent / sub-features:** PSG-001.
- **What it does:** A help sheet lists every shortcut by scope, generated from the registry, and can be opened from the keyboard and from settings.
- **Rules and edge cases:**
  1. The sheet groups by scope and shows the current chord, including a user override.
  2. It states the scope in words: works anywhere in the app, works in the reader.
  3. It marks platform intercepted chords per PSG-003.
  4. It is generated from the registry, so it cannot go stale.
  5. It opens with one chord and closes with Escape, returning focus to where it was.
  6. It is printable and exports as plain text for a support answer.
  7. An unavailable feature's shortcuts are listed in a separate section with the reason.
- **Data:** reads the registry and overrides.
- **API and events:** none.
- **UI:** an overlay with grouped lists, searchable, and a copy action.
- **Repo placement:** `apps/web/src/components/ShortcutHelp.tsx` (new), tests `apps/web/tests/shortcut-help.test.ts` (new).
- **Dependencies:** PSG-001, PSG-003.
- **Acceptance:**
  - [ ] The sheet is generated, not written by hand.
  - [ ] Overrides appear as the current chord.
  - [ ] Search filters and Escape closes.
  - [ ] The text export matches the sheet.
- **Test plan:** unit that compares the sheet with the registry, manual open and search.
- **Sources:** our design.
- **Baseline:** `[ ]` no help sheet exists.
- **Arabic and RTL:** the sheet follows interface direction and key caps stay Latin.

### PSG-008 Remapping with a safe reset

- **Parent / sub-features:** PSG-001.
- **What it does:** A user can change a shortcut, the change is validated, and one action restores every default.
- **Rules and edge cases:**
  1. Recording a new chord captures the next combination and shows it before saving.
  2. A chord already used in the same scope is refused with the conflicting action named.
  3. A reserved chord is refused per PSG-003.
  4. A chord requiring a modifier that the platform does not deliver is refused.
  5. Overrides are stored per device, not synced, because keyboards differ.
  6. Reset restores every default for this device after one confirmation, and reset per action is also offered.
  7. An override that becomes reserved after a release is dropped at startup with one line naming the action.
- **Data:** local storage overrides per device.
- **API and events:** registry validation on save.
- **UI:** a settings list of actions with a record button, a clear button and a reset all action.
- **Repo placement:** `apps/web/app/settings/` (extend), `packages/core/src/keyboard/overrides.ts` (new), tests `packages/core/tests/keyboard-overrides.test.ts` (new).
- **Dependencies:** PSG-001, PSG-003, PSG-007.
- **Acceptance:**
  - [ ] A conflicting chord is refused with the action named.
  - [ ] A reserved chord is refused.
  - [ ] Overrides stay on the device.
  - [ ] A newly reserved override is dropped with a line.
- **Test plan:** unit on the four refusals, manual remap and reset on two devices.
- **Sources:** our design.
- **Baseline:** `[ ]` no remapping exists.
- **Arabic and RTL:** the settings list follows interface direction; recorded chords display as Latin key caps.
