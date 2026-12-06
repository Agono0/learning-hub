# 13.83 Keyboard settings depth 2 (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KBD-004, KBD-005, KBD-006, KBD-007, KBD-008. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KBD-004 Custom key binding editor

- **Parent / sub-features:** KBD-001.
- **What it does:** every bindable action lists in an editor where the learner reassigns keys, with conflict detection.
- **Rules and edge cases:**
  1. A conflicting assignment shows the action currently holding the key and offers swap or reassign.
  2. Reserved system and accessibility keys refuse binding with the reason.
  3. Bindings group by surface (review, editor, navigation, exams) and search by action name.
  4. Reset restores defaults per surface or globally.
  5. Bindings sync per account; platform-specific bindings mark as such.
- **Data:** Binding map in settings store.
- **API and events:** Local.
- **UI:** Binding editor.
- **Repo placement:** Settings; keyboard.
- **Dependencies:** ARE-324, KBD-001.
- **Acceptance:**
  - [ ] Conflict shows holder (UI test).
  - [ ] Reserved keys refuse (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Physical keys are layout-independent (QCK-003 rule), stated in the editor.

### KBD-005 Shortcut cheat sheet

- **Parent / sub-features:** KBD-001.
- **What it does:** one overlay lists active bindings per screen, opened with one key, reflecting custom bindings (KBD-004) live.
- **Rules and edge cases:**
  1. The overlay filters to the current screen first, with a global tab.
  2. The list prints or exports as text for reference.
  3. The overlay works offline and in both locales.
  4. Exam screens show the exam-specific set (ARE-324) first.
  5. The overlay never blocks underlying keyboard input for more than its open duration.
- **Data:** Generated from binding map.
- **API and events:** Local.
- **UI:** Cheat sheet overlay.
- **Repo placement:** Global.
- **Dependencies:** ARE-324, KBD-004.
- **Acceptance:**
  - [ ] Overlay reflects custom bindings (UI test).
  - [ ] Export matches bindings (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Overlay localizes fully.

### KBD-006 Key repeat and hold behavior

- **Parent / sub-features:** KBD-001.
- **What it does:** hold-to-repeat for navigation keys (next card, scroll) toggles with a repeat-rate choice following the OS by default.
- **Rules and edge cases:**
  1. Rating keys never repeat; a held rating key registers once, stated on screen.
  2. The OS repeat rate applies unless the learner sets an app override.
  3. The setting lives in accessibility settings too, same value (ACC block).
  4. The behavior applies identically in RTL.
  5. Repeat behavior logs nothing; it is local only.
- **Data:** Repeat prefs in settings store.
- **API and events:** Local.
- **UI:** Repeat settings.
- **Repo placement:** Settings; keyboard; accessibility.
- **Dependencies:** ACC-001, KBD-004.
- **Acceptance:**
  - [ ] Rating keys single-fire (unit test).
  - [ ] Override applies (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction-independent.

### KBD-007 Text expansion shortcuts

- **Parent / sub-features:** EDP-002.
- **What it does:** the learner defines text expansions (short trigger to long text) that fire in editors.
- **Rules and edge cases:**
  1. Expansions fire on a delimiter, never mid-word, shown in the editor help.
  2. Expansions support Arabic text both directions; triggers are case-insensitive for Latin only.
  3. The list imports and exports as JSON for backup (DTA block).
  4. An expansion never fires inside code spans (TYP-005 contexts).
  5. Expansions sync per account.
- **Data:** Expansion rows.
- **API and events:** Editor module.
- **UI:** Expansion list.
- **Repo placement:** Settings; keyboard; editors.
- **Dependencies:** DTA-001, EDP-002, KBD-004, TYP-005.
- **Acceptance:**
  - [ ] No mid-word fire (unit test).
  - [ ] Import-export round-trips (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic expansions work fully.

### KBD-008 External keyboard discovery

- **Parent / sub-features:** KBD-001.
- **What it does:** connecting a hardware keyboard triggers a one-time card pointing at the cheat sheet (KBD-005) and custom bindings.
- **Rules and edge cases:**
  1. The card shows once per device, dismissible.
  2. The card never appears on-screen-keyboard-only devices.
  3. The card respects reduced motion (no animation) per ARE-323.
  4. The card links the KBD settings directly.
  5. Dismissal state stays on the device.
- **Data:** Shown flag on device.
- **API and events:** Platform bridge.
- **UI:** Discovery card.
- **Repo placement:** Global.
- **Dependencies:** ARE-323, KBD-004, KBD-005.
- **Acceptance:**
  - [ ] Shows once per device (UI test).
  - [ ] Links open KBD settings (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Card in both locales.
