# 13.148 Study scene presets (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SCN-001, SCN-002, SCN-003, SCN-004, SCN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SCN block: named scene presets that bundle focus timer, soundscape, theme and notification settings into one switch. Anchors: focus-timer.ts, focus-soundscape.ts. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SCN-001 Scene model and contents

- **Parent / sub-features:** Parent surface: Settings -> Focus -> Scenes.
- **What it does:** a scene bundles: focus timer profile, soundscape choice, theme variant, notification suppression level; scenes switch with one action.
- **Rules and edge cases:**
  1. The scene's contents list on its detail view, each item linking to its owning settings surface.
  2. A scene stores references to settings values, not copies; changing a setting outside the scene updates the scene's effective behavior, documented.
  3. The app ships two example scenes (deep work, light review) marked as examples, editable and deletable.
  4. Scene switching applies immediately and reports what changed in a transient summary.
  5. Scenes are per learner; they sync per the focus sync choice (FCS block).
- **Data:** Scene rows with references.
- **API and events:** Local persistence; sync envelope when enabled.
- **UI:** Scene manager.
- **Repo placement:** Settings -> Focus -> Scenes.
- **Dependencies:** FCS-001, NTF-001, SND-001, THM-001.
- **Acceptance:**
  - [ ] Reference-not-copy (code review check).
  - [ ] Change summary rendering (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design; focus-timer.ts and focus-soundscape.ts anchors.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scene names accept Arabic.

### SCN-002 Scene scheduling

- **Parent / sub-features:** Parent surface: Settings -> Focus -> Scenes.
- **What it does:** scenes can activate on a weekly schedule (days and times); the schedule suggests, never forces, the switch.
- **Rules and edge cases:**
  1. At a scheduled time the app suggests the scene via a quiet banner; auto-activation is a separate opt-in per scene.
  2. Scheduled suggestions respect focus-mode suppression (FCS block) and quiet hours (NTF block).
  3. The schedule stores in the learner's timezone with the ARE-606 display contract.
  4. Missed suggestions (device off) do not fire late; they skip silently, documented.
  5. The schedule lists on the scene detail with next-fire times.
- **Data:** Scene schedule rows.
- **API and events:** Local scheduling; no server component.
- **UI:** Schedule editor.
- **Repo placement:** Settings -> Focus -> Scenes.
- **Dependencies:** ARE-606, FCS-002, NTF-004, SCN-001.
- **Acceptance:**
  - [ ] Opt-in auto-activation (unit test).
  - [ ] No late fire (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Day names localize per CAL rules.

### SCN-003 Scene quick-switch surface

- **Parent / sub-features:** Parent surface: Settings -> Focus -> Scenes.
- **What it does:** scenes switch from a quick surface (app menu, home card, lock-screen widget where supported); the learner chooses which surfaces carry the switcher.
- **Rules and edge cases:**
  1. Surface choices toggle independently; defaults are app menu and home card.
  2. The switcher lists scenes with their key attributes (timer length, soundscape) in one line.
  3. The active scene marks in the switcher and in the interface chrome (MDE-001 pattern).
  4. Switching from the lock-screen widget confirms on next unlock, never applies silently to an ongoing session, documented.
  5. The choice persists per device.
- **Data:** Per-device surface flags.
- **API and events:** Local state.
- **UI:** Switcher surface toggles.
- **Repo placement:** Settings -> Focus -> Scenes; app menu; home.
- **Dependencies:** MDE-001, SCN-001, WGT-002.
- **Acceptance:**
  - [ ] Per-surface toggling (unit test).
  - [ ] No silent switch mid-session (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SCN-004 Scene and session handoff

- **Parent / sub-features:** Parent surface: Settings -> Focus -> Scenes.
- **What it does:** switching scenes during an active focus session asks whether to apply now or at session end; the choice remembers per scene.
- **Rules and edge cases:**
  1. The default ask dialog offers apply-now, apply-at-end, cancel; a remember choice exists per scene.
  2. Apply-now restarts the timer only when the timer profile differs, stated before applying.
  3. Theme and suppression changes apply without interrupting the session.
  4. The handoff behavior documents in the scene detail.
  5. Session logs (focus.ts) record scene switches.
- **Data:** Per-scene handoff flags.
- **API and events:** Reads focus-timer state.
- **UI:** Handoff dialog.
- **Repo placement:** Focus surfaces.
- **Dependencies:** DLG-002, FCS-003, SCN-001.
- **Acceptance:**
  - [ ] Timer restart only on profile change (unit test).
  - [ ] Switch logging (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design; focus-timer.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SCN-005 Scene export and sharing

- **Parent / sub-features:** Parent surface: Settings -> Focus -> Scenes.
- **What it does:** scenes export as structured documents and share between the learner's own devices or with others as templates.
- **Rules and edge cases:**
  1. An exported scene carries values, not references to the learner's library, documented.
  2. Imported scenes map values to the importer's settings; unmappable values list in the import review.
  3. Shared scenes contain no usage data, stated.
  4. Scene documents version with the app.
  5. Import never overwrites an existing scene without an explicit replace choice.
- **Data:** Scene documents.
- **API and events:** Export and import paths.
- **UI:** Scene share and import.
- **Repo placement:** Settings -> Focus -> Scenes.
- **Dependencies:** DTA-001, SCN-001.
- **Acceptance:**
  - [ ] Import review listing (UI test).
  - [ ] No silent overwrite (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scene names export as UTF-8.
