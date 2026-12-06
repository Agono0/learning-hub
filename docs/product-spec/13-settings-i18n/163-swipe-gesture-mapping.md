# 13.163 Swipe gesture mapping (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SWM-001, SWM-002, SWM-003, SWM-004, SWM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SWM block: swipe actions on list rows and cards (archive, pin, flag, delete), their mapping and thresholds on touch platforms. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SWM-001 Swipe action mapping

- **Parent / sub-features:** Parent surface: Settings -> Gestures.
- **What it does:** the learner maps leading and trailing swipes to actions per list type (decks, notes, inbox-style surfaces); mappings are per list type.
- **Rules and edge cases:**
  1. Available actions list per list type from a documented catalog; destructive actions require the confirm setting (SWM-003).
  2. Defaults follow platform convention and state in the chooser.
  3. Mappings persist per device with a sync opt-in.
  4. The mapping surface previews each action with its icon and label.
  5. Unmapped swipes do nothing, stated.
- **Data:** Per-device mapping rows.
- **API and events:** Local persistence; sync envelope when enabled.
- **UI:** Mapping editor.
- **Repo placement:** Settings -> Gestures.
- **Dependencies:** ICN-001, SYN-001.
- **Acceptance:**
  - [ ] Catalog scoping (unit test).
  - [ ] Preview accuracy (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Leading and trailing flip per ARE-033; the editor labels sides by direction name, not left and right, where the locale is RTL.

### SWM-002 Swipe thresholds and feedback

- **Parent / sub-features:** Parent surface: Settings -> Gestures.
- **What it does:** the learner chooses swipe sensitivity (short or full swipe to trigger) and whether haptic confirmation fires on trigger.
- **Rules and edge cases:**
  1. Sensitivity choices: short, standard, full; default standard.
  2. Full-swipe mode triggers without release at the end of travel, documented.
  3. Haptic confirmation follows HTS settings; this toggle only adds the event to the haptic set.
  4. Visual feedback (action reveal) always renders regardless of sensitivity, per ACC rules.
  5. The choice persists per device.
- **Data:** Per-device sensitivity flags.
- **API and events:** Local persistence.
- **UI:** Sensitivity chooser.
- **Repo placement:** Settings -> Gestures.
- **Dependencies:** ACC-001, HTS-002, SWM-001.
- **Acceptance:**
  - [ ] Threshold behavior (UI test with gesture simulation).
  - [ ] Visual feedback invariant (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SWM-003 Destructive swipe confirmation

- **Parent / sub-features:** Parent surface: Settings -> Gestures.
- **What it does:** destructive swipe actions (delete) require confirmation by default; the learner can switch to undo-only per list type.
- **Rules and edge cases:**
  1. The default is confirm; undo-only shows an undo affordance for 5 seconds per DTA rules.
  2. The choice is per list type, stated with the risk it carries.
  3. Bulk destructive swipes (select-all then swipe) always confirm regardless, documented.
  4. The confirmation states the item count and name (DLG rules).
  5. The choice persists per device.
- **Data:** Per-device confirm flags.
- **API and events:** Local persistence.
- **UI:** Confirm chooser.
- **Repo placement:** Settings -> Gestures.
- **Dependencies:** DLG-002, DTA-003, SWM-001.
- **Acceptance:**
  - [ ] Bulk always confirms (unit test).
  - [ ] Undo window (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SWM-004 Swipe in RTL layouts

- **Parent / sub-features:** Parent surface: Settings -> Gestures.
- **What it does:** swipe mappings follow layout direction: actions map to leading and trailing edges, flipping with RTL; the settings surface previews in the current locale direction.
- **Rules and edge cases:**
  1. The mapping stores actions by edge name (leading, trailing), never left and right, enforced in the data model.
  2. The preview renders per the active locale so the learner sees the real direction.
  3. Direction flip needs no remapping; it follows the layout automatically, documented.
  4. The docs note platform gestures (back swipe) are unaffected.
  5. A UI test asserts the flip behavior in both locales.
- **Data:** Edge-keyed mapping rows.
- **API and events:** Local persistence.
- **UI:** Directional preview.
- **Repo placement:** Settings -> Gestures.
- **Dependencies:** ARE-033, SWM-001.
- **Acceptance:**
  - [ ] Edge-keyed model (code review check).
  - [ ] Flip test both locales (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL flip behavior is the core of this entry.

### SWM-005 Gesture conflicts and accessibility

- **Parent / sub-features:** Parent surface: Settings -> Gestures.
- **What it does:** where swipes conflict with platform gestures or accessibility tools, the app degrades gracefully: conflicting mappings warn and offer alternatives.
- **Rules and edge cases:**
  1. The mapping surface warns when a mapping collides with a known platform gesture on the current platform, documented list.
  2. With screen readers active, swipe-mapped actions also exist as menu actions, always (ACC rules); the surface states this.
  3. Switch Control and similar tools get documented alternatives per action.
  4. The learner can disable all swipe actions with one toggle; menu actions remain.
  5. The conflict list updates with platform changes, documented as maintained data.
- **Data:** Per-device master toggle.
- **API and events:** Local persistence.
- **UI:** Conflict warnings; master toggle.
- **Repo placement:** Settings -> Gestures.
- **Dependencies:** ACC-002, MNU-002, SWM-001.
- **Acceptance:**
  - [ ] Menu-action parity (manual scripted pass).
  - [ ] Master toggle (unit test).
- **Test plan:** Manual; unit.
- **Sources:** WCAG knowledge; platform conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
