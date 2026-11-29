# 16.81 Shortcut map and overrides

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the task shortcut map and its per device overrides, grounded in `packages/core/src/tasks/shortcuts.ts`, `packages/core/tests/tasks-shortcuts.test.ts` and `apps/web/src/lib/shortcut-overrides.ts` (read). Global actions are 16.62.

### SCO-001 Shortcut grammar and defaults
- **Parent / sub-features:** SCO-000 shortcuts. Children SCO-002, SCO-003.
- **What it does:** The configurable shortcut map exists for the task list; this entry records its exact grammar and the cases it gets wrong, so the global shortcut work of 16.62 builds on it.
- **Rules and edge cases:**
  1. Verified defaults in `DEFAULT_SHORTCUTS`: `task.cursor-down` j, `task.cursor-up` k, `task.select` x, `task.open` enter, `task.complete` shift+enter (surface task-list); `app.cheat-sheet` ? and `app.cancel` escape (surface global). Seven bindings, all ids unique.
  2. Verified grammar: lowercase, modifiers only `ctrl`, `alt`, `shift` in that fixed order, one final key; `normalizeCombo('Shift+Ctrl+J')` gives `ctrl+shift+j`; an unknown modifier such as `meta+j` or `cmd+j` returns null.
  3. Gap, verified by reading: with a modifier present the final key must match a single character pattern, so `normalizeCombo('ctrl+enter')`, `'alt+escape'` and `'ctrl+arrowdown'` return null and an override with them is silently ignored, while `comboFromEvent` would produce exactly those strings; and the default `shift+enter` only works because defaults skip normalization. Fix: accept named finals (`enter`, `escape`, `tab`, `space`, `arrowup`, `arrowdown`, `arrowleft`, `arrowright`, `home`, `end`, `backspace`, `delete`, `f1` to `f12`).
  4. Gap: there is no `meta` modifier and `ShortcutEvent` has no `metaKey`, so Command shortcuts on a Mac cannot be bound; fix: add `meta` after `ctrl` in the order (proposal).
  5. Gap: the event key is matched, not the physical key code, so on an Arabic keyboard layout pressing the physical J key gives an Arabic letter, `comboFromEvent` returns null (the final key regex allows only Latin letters, digits and symbols) and j and k do nothing; fix: fall back to the event code (`KeyJ`) when the key is not Latin (proposal).
  6. Rule: single letter bindings apply only on the task list surface and never while an input, textarea, select or editable element has focus (WCAG 2.1.4 character key shortcuts); a settings switch can turn single key shortcuts off.
- **Data:** Shapes `ShortcutBinding {id, defaultCombo, label, surface}`, `ShortcutEvent {key, ctrlKey, shiftKey, altKey}` (verified); proposed addition `metaKey`, `code`.
- **API and events:** Functions `normalizeCombo`, `effectiveShortcuts`, `comboFromEvent`, `resolveShortcut` (exist).
- **UI:** The cheat sheet lists label and combo for each binding; a combo is shown as separate key caps.
- **Repo placement:** `packages/core/src/packages/core/src/tasks/shortcuts.ts (exists).ts` (new), tests `packages/core/tests/shortcuts.ts (exists).test.ts` (new)
- **Dependencies:** GLB-001
- **Acceptance:**
  - [ ] `ctrl+enter` is accepted as an override.
  - [ ] `cmd+j` is rejected with a clear message and `meta+j` is accepted after the change.
  - [ ] On an Arabic layout, physical J moves the cursor down.
  - [ ] Typing j in a text field does not move the cursor.
  - [ ] A switch turns all single key shortcuts off.
- **Test plan:** Existing tests in `packages/core/src/tasks/shortcuts.ts`, `packages/core/tests/tasks-shortcuts.test.ts` and `apps/web/src/lib/shortcut-overrides.ts` (read) ('canonicalizes modifiers into ctrl, alt, shift order', 'rejects unknown modifiers and junk finals', 'accepts symbol finals like ?', 'defaults mirror the shipped behavior', 'every default binding id is unique', 'resolves plain key events against the map', 'resolves the ? cheat sheet from both shapes', 'comboFromEvent drops unmatchable keys'). New: `normalize_ctrl_enter_ok` (expected fail today), `normalize_meta_j`, `arabic_layout_physical_j_resolves` (expected fail today), `no_single_key_in_input`, `single_key_switch_off`.
- **Sources:** `packages/core/src/tasks/shortcuts.ts`, `packages/core/tests/tasks-shortcuts.test.ts` and `apps/web/src/lib/shortcut-overrides.ts` (read).
- **Baseline:** `[x]` grammar, seven defaults and resolver exist with tests (`packages/core/src/tasks/shortcuts.ts`, verified). Named finals, meta, layout fallback and the input guard are `[ ]`.
- **Arabic and RTL:** Shortcuts must not depend on a Latin layout; the cheat sheet labels exist in Arabic.

### SCO-002 Override storage and conflicts
- **Parent / sub-features:** SCO-001.
- **What it does:** User overrides are saved on the device and conflicts are shown before they cause a wrong action.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/lib/shortcut-overrides.ts`: overrides live in `localStorage` under the key `lh:shortcut-overrides`, per device, with no server column; every read is validated by `shortcutOverridesSchema` (a record of id strings up to 80 characters to combo strings up to 40) and a corrupt value returns an empty object; a storage error on save is swallowed and the overrides stay for the session.
  2. Verified: `clearShortcutOverride(id)` deletes one id and saves; there is no 'reset all' function.
  3. Verified in `detectConflicts`: it compares effective combos across ALL bindings and ignores `surface`, so a global binding and a task-list binding on the same combo are flagged even though they cannot both be live at once; it returns the ids flat, without saying which combo clashes.
  4. Verified: `effectiveShortcuts` silently keeps the default when an override is invalid, so the user gets no sign that their entry was ignored (the ctrl+enter case).
  5. Rule: the settings row shows an inline error for an invalid combo ('That key combination is not supported') and never saves it.
  6. Rule: a conflict is shown on both rows with the combo and the other action's label; saving a conflicting override is allowed only after the user confirms, and the later binding in the list loses (proposal).
  7. Rule: private mode or full storage shows a one line notice that changes last for this session only.
  8. Rule: add Reset all (proposal) with a confirm step.
- **Data:** localStorage key `lh:shortcut-overrides` with `{ [bindingId]: combo }`.
- **API and events:** Functions `loadShortcutOverrides`, `saveShortcutOverrides`, `clearShortcutOverride` (exist).
- **UI:** A settings list: label, key caps, Edit, Reset; conflict text under both rows; notice for storage failure.
- **Repo placement:** `packages/core/src/apps/web/src/lib/shortcut-overrides.ts, apps/web/src/components/settings/ShortcutsSection.tsx (exist).ts` (new), tests `packages/core/tests/ShortcutsSection.tsx (exist).test.ts` (new)
- **Dependencies:** SCO-001
- **Acceptance:**
  - [ ] A corrupt stored value loads as empty.
  - [ ] An invalid combo shows an inline error and is not stored.
  - [ ] Two rows with the same combo both show the conflict.
  - [ ] A global and a task-list binding on the same combo is allowed when surfaces never overlap (proposal) or flagged with the surface named.
  - [ ] Storage failure shows the session notice.
  - [ ] Reset all returns all seven defaults.
- **Test plan:** Tests (new, in `apps/web/src/lib/shortcut-overrides.test.ts`): `corrupt_json_loads_empty`, `schema_rejects_array`, `save_error_swallowed_and_noticed`, `clear_one_override`, `reset_all_defaults`, `invalid_combo_inline_error`, `conflict_names_both_rows`, `conflict_ignores_surface_today` (documents current behavior). Existing: 'flags two bindings on the same combo', 'no conflicts in the shipped defaults', 'schema rejects non-record overrides at the boundary' (`packages/core/tests/tasks-shortcuts.test.ts`, read).
- **Sources:** `packages/core/src/tasks/shortcuts.ts`, `packages/core/tests/tasks-shortcuts.test.ts` and `apps/web/src/lib/shortcut-overrides.ts` (read).
- **Baseline:** `[~]` per device storage, validation and conflict detection exist (verified); inline errors, surface aware conflicts, reset all and the storage notice are `[ ]`.
- **Arabic and RTL:** Key cap labels use Latin key names with Arabic descriptions.

### SCO-003 Global shortcuts on top of the map
- **Parent / sub-features:** SCO-001, SCO-002, GLB-003.
- **What it does:** The global capture shortcut of 16.62 should be one more binding in this map, not a second system.
- **Rules and edge cases:**
  1. Rule: add bindings `capture.quick` (default ctrl+alt+n, proposal), `search.open` and `app.palette` with surface `global`; they appear in the same cheat sheet and settings list.
  2. Verified gap: the desktop shell registers no global (system wide) shortcut; the file list of `apps/native/src-tauri/src` is focus.rs, idle.rs, lib.rs, lock_watchdog.rs, lock_win.rs, loopback_http.rs, main.rs, update.rs, so a tray level shortcut needs new native code and a plugin choice (unverified, no paid components).
  3. Rule: in the web app a global binding works only while the page has focus; a system wide one exists only in the desktop shell, and the settings row says which.
  4. Rule: a system wide combo must include ctrl or alt so it cannot clash with typing; the grammar rejects a bare letter for system wide bindings.
  5. Rule: if the OS refuses the registration (another app owns it) the row shows 'Taken by another app' and the binding stays off until changed.
  6. Rule: the override store is shared: desktop and web read the same ids, but system wide registration state is not stored in it.
- **Data:** Binding rows add `scope: 'page' | 'system'` (proposal).
- **API and events:** Native command `register_global_shortcut(combo)` returning `{ok, reason?}` (new).
- **UI:** Settings row with a scope label and a taken notice.
- **Repo placement:** `packages/core/src/packages/core/src/tasks/shortcuts.ts (extend), apps/native/src-tauri/src (new module).ts` (new), tests `packages/core/tests/src (new module).test.ts` (new)
- **Dependencies:** SCO-001, SCO-002, GLB-003
- **Acceptance:**
  - [ ] The new bindings appear in the cheat sheet.
  - [ ] A bare letter is rejected for system scope.
  - [ ] A refused registration shows the taken notice and the binding is off.
  - [ ] The palette lists each binding with its combo.
- **Test plan:** Tests (new): `global_bindings_in_cheat_sheet`, `system_scope_rejects_bare_letter`, `registration_refused_shows_taken`, `palette_lists_combo`, `override_ids_shared_web_desktop`. Rust test for the register command with a fake registrar.
- **Sources:** Read file list of `apps/native/src-tauri/src` and `packages/core/src/tasks/shortcuts.ts`; our design.
- **Baseline:** `[ ]` no global binding or native registration exists (verified); the map they extend exists.
- **Arabic and RTL:** Same as SCO-001: key code fallback for Arabic layouts.
