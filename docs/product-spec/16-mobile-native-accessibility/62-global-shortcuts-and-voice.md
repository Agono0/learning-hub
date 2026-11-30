# 16.62 Global actions and voice control

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover system level actions, shortcuts and voice commands for the app. Core accessibility is 16.1.

### GLB-001 System shortcut actions

- **Parent / sub-features:** GLB-000 global actions. Children GLB-002 to GLB-008.
- **What it does:** The app exposes capture and search as system level actions.
- **Rules and edge cases:**
  1. Shortcuts for new capture, search, continue reading.
  2. Names localized.
  3. Works with voice assistant of the OS.
  4. No data in the action name.
  5. List in the spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/global/actions.ts` (new), tests `packages/core/tests/actions.test.ts` (new)
- **Dependencies:** QKA-001
- **Acceptance:**
  - [ ] Three actions exposed.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GLB-002 Voice control command names

- **Parent / sub-features:** GLB-001.
- **What it does:** Visible labels double as voice commands and duplicates get numbers.
- **Rules and edge cases:**
  1. Label match.
  2. Number overlay compatible.
  3. Short labels.
  4. No icon only controls.
  5. Test with OS voice control.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/global/voice.ts` (new), tests `packages/core/tests/voice.test.ts` (new)
- **Dependencies:** LBL-001
- **Acceptance:**
  - [ ] Commands work on core screens.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GLB-003 Global keyboard shortcuts on desktop

- **Parent / sub-features:** GLB-001.
- **What it does:** A global capture shortcut works when the app is in the tray.
- **Rules and edge cases:**
  1. User chosen key.
  2. Conflict check.
  3. Off by default.
  4. Permission notes per OS.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/global/hotkey.ts` (new), tests `packages/core/tests/hotkey.test.ts` (new)
- **Dependencies:** DSK-004
- **Acceptance:**
  - [ ] Conflict warning shown.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GLB-004 Shortcut cheat sheet

- **Parent / sub-features:** GLB-001.
- **What it does:** A searchable sheet lists every shortcut.
- **Rules and edge cases:**
  1. Open with question mark.
  2. Search.
  3. Per platform keys.
  4. Printable.
  5. Both languages.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/global/sheet.ts` (new), tests `packages/core/tests/sheet.test.ts` (new)
- **Dependencies:** KYB-001
- **Acceptance:**
  - [ ] Sheet lists all.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GLB-005 Custom shortcut mapping

- **Parent / sub-features:** GLB-001.
- **What it does:** Users can remap shortcuts with conflict detection.
- **Rules and edge cases:**
  1. Edit and reset.
  2. Conflict message.
  3. Export.
  4. Reserved keys list.
  5. Screen reader friendly editor.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/global/remap.ts` (new), tests `packages/core/tests/remap.test.ts` (new)
- **Dependencies:** GLB-004
- **Acceptance:**
  - [ ] Conflict detected.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GLB-006 Command palette parity

- **Parent / sub-features:** GLB-001.
- **What it does:** Everything reachable by shortcut is in the palette.
- **Rules and edge cases:**
  1. Parity check script.
  2. Names same.
  3. Keywords.
  4. Recent first.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/global/palette.ts` (new), tests `packages/core/tests/palette.test.ts` (new)
- **Dependencies:** PAL-001
- **Acceptance:**
  - [ ] Parity script passes.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GLB-007 Assistive tech compatibility list

- **Parent / sub-features:** GLB-001.
- **What it does:** A list of tested assistive tech with versions and gaps.
- **Rules and edge cases:**
  1. Versions recorded.
  2. Gaps listed.
  3. Updated per release.
  4. Public.
  5. Unverified until tested.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/global/compat.ts` (new), tests `packages/core/tests/compat.test.ts` (new)
- **Dependencies:** FNL-001
- **Acceptance:**
  - [ ] List exists.
- **Test plan:** Doc review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GLB-008 Global action tests

- **Parent / sub-features:** GLB-001.
- **What it does:** Tests that every global action is registered once, has a localized name, appears in the palette and has no conflicting key.
- **Rules and edge cases:**
  1. Registration: the registry holds one entry per action id; a duplicate id fails the test.
  2. Names: every action has an English and an Arabic name; a missing name fails; the Arabic name is not equal to the English one.
  3. Conflict: two actions with the same key chord in the same scope fail; the same chord in different scopes passes.
  4. Palette parity (GLB-006): every action with a shortcut is in the palette list; the palette can hold actions with no shortcut.
  5. Native: the desktop shell has no global shortcut or floating capture window today (verified by reading `apps/native/src-tauri/src`: focus.rs, idle.rs, lib.rs, lock_watchdog.rs, lock_win.rs, loopback_http.rs, main.rs, update.rs), so the tray capture test is marked expected failure.
  6. Voice control: visible label and accessible name must match (WCAG 2.5.3, label in name).
- **Data:** Registry row `{id, nameEn, nameAr, chord, scope, inPalette}` (proposal).
- **API and events:** Registry function `listActions()` (new).
- **UI:** Test only.
- **Repo placement:** `packages/core/src/global/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** GLB-001
- **Acceptance:**
  - [ ] Registry has no duplicate ids.
  - [ ] Each action has two distinct names.
  - [ ] No chord is shared inside one scope.
  - [ ] Every shortcut action is in the palette.
  - [ ] The tray capture test exists and is marked expected failure.
- **Test plan:** Named cases: `registry_unique_ids`, `names_en_ar_present_and_distinct`, `chord_conflict_same_scope_fails`, `chord_same_in_other_scope_ok`, `palette_contains_all_shortcut_actions`, `label_in_name_matches`, `tray_capture_expected_fail`. Inputs: registry fixtures; outputs: pass or fail with the id.
- **Sources:** Read `apps/native/src-tauri/src` file list; our design.
- **Baseline:** `[ ]` no global shortcut registry exists; the native shell has no global shortcut (verified by file list).
- **Arabic and RTL:** no direction-specific behavior.
