# 16.115 Shortcut map observed behavior

**Status:** reachable - `apps/web/src/components/settings/ShortcutsSection.tsx` exists and the import graph reaches it; `packages/core/tests/tasks-shortcuts.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record observed behavior of the configurable shortcut map (shortcuts.ts, run as a copy). Observed defects: the shipped shift plus enter default is itself not a valid combo, a bare modifier is accepted, Arabic and accented letters never match, the space bar never matches, nothing can be turned off, conflicts are checked across surfaces and resolve silently to the first binding.

### SCQ-001 The combo grammar: what can be typed as a shortcut and what silently cannot

- **Parent / sub-features:** SCQ-000 shortcut map. Children SCQ-002, SCQ-003.
- **What it does:** The rules that turn a typed combo into the stored form, checked on 36 inputs.
- **Rules and edge cases:**
  1. Observed (accepted): a single letter or key name in any case becomes lower case (`J` gives `j`, `Enter` gives `enter`, `tab`, `space`, `f1`, `arrowdown`); modifiers are put in the order ctrl, alt, shift (`shift+ctrl+j` gives `ctrl+shift+j`, three modifiers give `ctrl+alt+shift+j`); a symbol final key works with modifiers (`ctrl+[`, `ctrl+shift+/`).
  2. Observed defect: a key NAME cannot be combined with a modifier: `shift+enter`, `ctrl+enter`, `shift+tab`, `ctrl+f1` and `ctrl+space` all return nothing (invalid), because with a modifier the final key must be one character. Yet the shipped default for 'complete the row' is `shift+enter`: the default is used as stored and never goes through this check, so the default works but a learner cannot choose `shift+enter` for any other action, and the grammar's own default would be refused as an override.
  3. Observed defect: a lone modifier is accepted as a shortcut: `ctrl+` gives `ctrl`, `ctrl++` gives `ctrl` and `ctrl+ ` (a trailing space) gives `ctrl`; such a combo can never be produced by a key event as a final key (an event for the control key alone gives `ctrl+control`), so the binding is stored and can never fire.
  4. Observed defect: the plus key cannot be bound (`+` and `++` are refused), and meta, cmd, option and win modifiers are refused (`meta+j`, `cmd+j` give nothing), so Mac users cannot use the command key at all.
  5. Observed: a single character without a modifier skips the character check: `é` and the Arabic letter alef are accepted as stored combos (and then never fire, see SCQ-002); `ctrl+é` and `ctrl+` followed by an Arabic letter are refused.
  6. Observed: empty and blank input give nothing; the result is a normalized string or null, never an error.
  7. Rule: key names are a fixed list (enter, escape, tab, space, backspace, delete, home, end, pageup, pagedown, arrowup, arrowdown, arrowleft, arrowright, f1 to f12) and combine with any modifiers; a single final key can be any printable character, written as the key's code name (see SCQ-002), including the plus sign as `plus`.
  8. Rule: a bare modifier is refused; the modifiers are ctrl, alt, shift and meta (shown as the Command key on Mac and the Windows key elsewhere).
  9. Rule: the default combos pass through the same normalizer in a test, so a default that the grammar refuses fails the build.
  10. Rule: the capture button in settings shows 'Not allowed: reason' for a refused combo instead of silently keeping the default.
- **Data:** Stored override: binding id (1 to 80 characters) to combo (1 to 40 characters); both limits exist in the overrides schema (observed: 41 and 81 characters are refused). No new field.
- **API and events:** `normalizeCombo`, `effectiveShortcuts` (exist in core).
- **UI:** The settings capture button with an inline reason for a refused combo; key names shown as symbols and words.
- **Repo placement:** packages/core/src/tasks/shortcuts.ts (exists)
- **Dependencies:** SCQ-002, SCQ-003
- **Acceptance:**
  - [ ] `shift+enter`, `ctrl+enter`, `shift+tab` and `ctrl+f1` normalize to themselves.
  - [ ] `ctrl+` is refused with a reason.
  - [ ] `meta+j` is accepted and shown as the Command key on Mac.
  - [ ] Every default combo normalizes to itself.
  - [ ] The plus key can be bound as `plus`.
  - [ ] A refused combo shows the reason in settings.
- **Test plan:** Tests (core): `letter_lowercased`, `modifiers_ordered_ctrl_alt_shift`, `symbol_with_modifier_ok`, `shift_enter_refused_today` (documents), `shift_enter_accepted` (fails today), `ctrl_f1_refused_today` (documents), `ctrl_f1_accepted` (fails today), `ctrl_space_refused_today` (documents), `lone_modifier_ctrl_accepted_today` (documents), `lone_modifier_refused` (fails today), `plus_key_unbindable_today` (documents), `meta_refused_today` (documents), `meta_accepted` (fails today), `every_default_normalizes_to_itself` (fails today: shift+enter), `blank_input_null`, `override_length_limits_40_and_80`.
- **Sources:** `packages/core/src/tasks/shortcuts.ts` (read in full: the seven defaults, `normalizeCombo`, `effectiveShortcuts`, `detectConflicts`, `comboFromEvent`, `resolveShortcut`, the overrides schema) and the header of `apps/web/src/components/settings/ShortcutsSection.tsx`; outputs were observed by running a copy of the module (Node 22, type stripping, zod linked, not the repo test runner); the settings screen is by reading only. Files 19/53 and 25/111 mention the shortcut map in general terms; these entries add only observed edge behavior.
- **Baseline:** `[x]` lower casing, modifier ordering, symbol finals, blank refusal and the override length limits exist (read, run); key names with modifiers, a bare modifier refusal, the plus key, the meta modifier, a default self check and a refusal reason are `[ ]`; observed defects: `shift+enter` default is itself not valid, `ctrl+` is accepted.
- **Arabic and RTL:** Key names in settings are translated and shown with their symbol; the combo is stored in the neutral form regardless of language.

### SCQ-002 From a key press to a binding: layouts, Arabic keys, space and the shift digits

- **Parent / sub-features:** SCQ-001.
- **What it does:** How a keyboard event is turned into a combo, and which presses can never match.
- **Rules and edge cases:**
  1. Observed: `j`, `J` (caps lock), Enter, shift+Enter and Escape resolve to the defaults (`task.cursor-down`, `task.cursor-down`, `task.open`, `task.complete`, `app.cancel`); `?` with shift and the slash with shift both resolve to the cheat sheet.
  2. Observed defect: the match uses the character the key produced, so an Arabic keyboard layout breaks every letter shortcut: the keys for the Arabic letters jeem and others give no combo at all, so `j`, `k` and `x` do nothing while the Arabic layout is active; the same happens for accented letters (`é`, `É`) and any non Latin letter. An override to such a letter is accepted by SCQ-001 and can never fire.
  3. Observed defect: the space bar never matches: the event for a single space gives no combo, so `space` (which the normalizer accepts) can be stored but not triggered; shift plus a digit or a symbol key other than the question mark (`shift+1`, `shift+!`) gives no binding; a held modifier key alone gives `shift+shift`, which matches nothing.
  4. Observed: extra modifiers fall through: `ctrl+j` and `alt+x` resolve to nothing today (no binding), so they do not trigger `j` or `x`, which is correct; shift plus a letter gives `shift+j`, no binding.
  5. Observed: after an override of the cheat sheet to `h`, the question mark no longer opens it and `h` does; with an override of `shift+/` the question mark still opens it.
  6. Rule: events are matched on the physical key (`event.code`, for example `KeyJ`) for letters and digits, and on the produced character only for symbols and the question mark, so a letter shortcut works on any layout (Arabic, French, Dvorak); the settings capture button records the code and shows the key as the learner's layout draws it.
  7. Rule: the space bar, the arrow keys and the function keys match by their names; shift plus digit matches as `shift+1`, not as the symbol produced.
  8. Rule: the page ignores events with `isComposing` true (an input method editor is composing text) and events from any text field, text area or editable area, and from a focused select.
  9. Rule: key repeat (`event.repeat`) fires the cursor keys only, never select, complete or cancel.
- **Data:** No stored field; the stored combo uses the code names for letters (the normalizer maps `KeyJ` to `j`).
- **API and events:** `comboFromEvent`, `resolveShortcut` (exist in core); the event shape gains a `code` string and `repeat` and `isComposing` flags.
- **UI:** The capture button shows the recorded key as the layout draws it, with its code name in small text for support.
- **Repo placement:** packages/core/src/tasks/shortcuts.ts (exists)
- **Dependencies:** SCQ-001
- **Acceptance:**
  - [ ] With the Arabic layout active, the key in the J position moves the task cursor down.
  - [ ] The space bar can be bound and fires.
  - [ ] `shift+1` can be bound and fires.
  - [ ] Typing in a text field never fires a shortcut.
  - [ ] Holding the select key does not toggle repeatedly.
  - [ ] An IME composition never fires a shortcut.
- **Test plan:** Tests (core and web): `j_and_caps_j_resolve_to_cursor_down`, `shift_enter_resolves_to_complete`, `question_mark_both_shapes_resolve_to_cheat_sheet`, `arabic_layout_jeem_no_match_today` (documents), `arabic_layout_physical_key_matches` (fails today), `accented_letter_no_match_today` (documents), `space_never_matches_today` (documents), `space_matches_by_name` (fails today), `shift_digit_no_binding_today` (documents), `shift_digit_matches` (fails today), `lone_shift_event_is_shift_shift_today` (documents), `override_cheat_sheet_to_h_moves_it`, `ime_composition_ignored` (fails today), `text_field_events_ignored`, `repeat_fires_cursor_only` (fails today).
- **Sources:** `packages/core/src/tasks/shortcuts.ts` (read in full: the seven defaults, `normalizeCombo`, `effectiveShortcuts`, `detectConflicts`, `comboFromEvent`, `resolveShortcut`, the overrides schema) and the header of `apps/web/src/components/settings/ShortcutsSection.tsx`; outputs were observed by running a copy of the module (Node 22, type stripping, zod linked, not the repo test runner); the settings screen is by reading only. Files 19/53 and 25/111 mention the shortcut map in general terms; these entries add only observed edge behavior.
- **Baseline:** `[x]` event to combo conversion for letters, enter, escape and the question mark, and the effective map with overrides exist (read, run); physical key matching, the space bar, shift digits, composition and repeat handling are `[ ]`; observed defects: Arabic and accented letters never match, the space bar never matches.
- **Arabic and RTL:** Letter shortcuts must work with the Arabic layout through physical keys; the settings screen shows the key as the Arabic layout draws it; this is the central Arabic requirement for this module.

### SCQ-003 Overrides and conflicts: what a learner can break and what the check misses

- **Parent / sub-features:** SCQ-001.
- **What it does:** How per device overrides are merged and how conflicts are reported.
- **Rules and edge cases:**
  1. Observed: an invalid override keeps the default silently (`meta+j` for the cursor key leaves `j`); an unknown binding id is ignored (the map keeps its 7 entries); an empty override string keeps the default, so a shortcut cannot be turned off.
  2. Observed: two bindings set to the same combo are both listed as conflicts (cursor down set to `k` lists cursor down and cursor up); the check is case blind (`K` conflicts with `k`); a default and an invalid override do not conflict (select set to `meta+x` keeps `x` and then conflicts with nothing, but with 'open' also set to `x` the check lists select and open, so the learner sees a conflict for a combo they did not set).
  3. Observed defect: the conflict check compares across surfaces: setting the global cancel to `enter` is flagged against the task list's open binding, correct only because both are active on the tasks page; a future reader surface binding the same key would be flagged although the two never run together (SCQ-001 of 18/07 RAX-001 adds such bindings).
  4. Observed: conflicts are only reported, not prevented: the resolver takes the first binding in the map order when two share a combo, so a conflicting pair resolves to the first one silently if the learner ignores the flag.
  5. Verified (by reading the settings header): overrides are stored per device (no account sync), each row can be reset alone, and the screen flags conflicting rows; a learner on two devices has two maps.
  6. Rule: the conflict check groups bindings by surface: a binding conflicts with another binding of the same surface or with a global one.
  7. Rule: saving a conflicting override asks 'This key is used for X. Swap, or cancel?' and a swap exchanges the two combos; nothing is saved while a conflict is open.
  8. Rule: an empty override means 'unassigned' (a stored empty value that the resolver treats as no key), shown as 'None' with a reset action, so a learner can turn a shortcut off.
  9. Rule: an invalid override is shown on its row as 'Not valid, using the default' and is removed on reset.
  10. Rule: an export and import of the overrides is part of the capture settings file (17/07 CST-010) so a second device can copy them; a sync of the map is not promised.
- **Data:** Stored overrides (existing): binding id to combo, device local. Proposed: the empty string as the 'None' value, and the optional export in the settings file.
- **API and events:** `detectConflicts`, `effectiveShortcuts`, `shortcutOverridesSchema` (exist in core).
- **UI:** Settings rows with an effective combo, a conflict mark with the other action named, a Swap or Cancel prompt, a 'None' state and a per row reset.
- **Repo placement:** packages/core/src/tasks/shortcuts.ts and apps/web/src/components/settings/ShortcutsSection.tsx (exist)
- **Dependencies:** SCQ-001
- **Acceptance:**
  - [ ] Setting a combo used by another action asks Swap or Cancel and saves nothing until answered.
  - [ ] An empty override unassigns the shortcut and the key does nothing.
  - [ ] Two reader and task list bindings on the same key do not conflict.
  - [ ] An invalid override shows 'Not valid, using the default'.
  - [ ] The conflict line names the other action.
  - [ ] Export includes the overrides.
- **Test plan:** Tests (core and web): `invalid_override_keeps_default`, `unknown_id_ignored`, `empty_override_keeps_default_today` (documents), `empty_override_unassigns` (fails today), `conflict_lists_both_bindings`, `conflict_case_blind`, `cross_surface_conflict_flagged_today` (documents), `same_surface_only_conflict` (fails today), `conflict_resolves_to_first_binding_today` (documents), `conflict_save_asks_swap` (fails today), `swap_exchanges_combos`, `per_row_reset`, `export_contains_overrides` (fails today), `row_names_other_action_in_conflict` (fails today).
- **Sources:** `packages/core/src/tasks/shortcuts.ts` (read in full: the seven defaults, `normalizeCombo`, `effectiveShortcuts`, `detectConflicts`, `comboFromEvent`, `resolveShortcut`, the overrides schema) and the header of `apps/web/src/components/settings/ShortcutsSection.tsx`; outputs were observed by running a copy of the module (Node 22, type stripping, zod linked, not the repo test runner); the settings screen is by reading only. Files 19/53 and 25/111 mention the shortcut map in general terms; these entries add only observed edge behavior.
- **Baseline:** `[x]` merging with defaults, ignoring unknown ids, a case blind conflict list and per device overrides with a per row reset exist (read, run; screen header read); per surface conflicts, a swap prompt, an unassigned state, a validity note and an export are `[ ]`; observed defects: an empty value keeps the default so nothing can be turned off, conflicts across surfaces, silent first match.
- **Arabic and RTL:** Row labels and prompts are translated; the settings rows mirror in right to left while the combo keys stay left to right.
