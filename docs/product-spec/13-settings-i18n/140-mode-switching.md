# 13.140 Mode switching home (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MDE-001, MDE-002, MDE-003, MDE-004, MDE-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MDE block: how app-level modes (study, manage, compact focus) are chosen, persisted and exposed. Related: focus surfaces (`focus.ts`), layouts (TBL block). Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MDE-001 Mode model definition

- **Parent / sub-features:** Parent surface: Settings -> General -> Modes.
- **What it does:** the app defines its modes (study, manage, compact) with documented scope: what each shows, hides and reorders.
- **Rules and edge cases:**
  1. The mode list and scope table document in settings help (HLP block).
  2. Modes never delete or hide data; they reorder and simplify surfaces, stated.
  3. The current mode marks in the interface chrome where modes apply.
  4. Mode switching is available from the app menu at all times, not only settings.
  5. The model is versioned; mode changes across versions migrate with documented mapping.
- **Data:** Mode definitions.
- **API and events:** Local state; no server component.
- **UI:** Mode chooser.
- **Repo placement:** Settings -> General -> Modes; app menu.
- **Dependencies:** HLP-003, TBL-001.
- **Acceptance:**
  - [ ] No data hiding (code review check).
  - [ ] Menu availability (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mode names localize.

### MDE-002 Mode persistence and sync

- **Parent / sub-features:** Parent surface: Settings -> General -> Modes.
- **What it does:** the learner's current mode persists per device; a separate choice allows syncing the mode across devices.
- **Rules and edge cases:**
  1. The default is per-device persistence, no sync.
  2. Sync, when enabled, carries only the mode id; per-device layout details never sync (WND block).
  3. Sync conflicts resolve last-write-wins with no merge, documented.
  4. The sync choice lives under Sync settings with a pointer from Modes.
  5. Turning sync off keeps each device's current mode.
- **Data:** Mode flag; sync choice.
- **API and events:** Local persistence; sync envelope per crypto-sync.ts when enabled.
- **UI:** Sync toggle.
- **Repo placement:** Settings -> General -> Modes; Settings -> Sync.
- **Dependencies:** MDE-001, SYN-001, WND-001.
- **Acceptance:**
  - [ ] No sync by default (unit test).
  - [ ] Conflict behavior (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MDE-003 Compact mode density

- **Parent / sub-features:** Parent surface: Settings -> General -> Modes.
- **What it does:** compact mode's density level is adjustable within documented bounds (spacing and list row heights).
- **Rules and edge cases:**
  1. Density offers three stops, documented, never freeform values.
  2. Density never reduces touch targets below accessibility minimums (ACC-005).
  3. The choice persists per device.
  4. Density applies to list and card surfaces; reading surfaces follow type settings (TYP block).
  5. The choice takes effect immediately.
- **Data:** Per-device density flag.
- **API and events:** Local persistence.
- **UI:** Density chooser.
- **Repo placement:** Settings -> General -> Modes.
- **Dependencies:** ACC-005, MDE-001, TYP-001.
- **Acceptance:**
  - [ ] Minimum targets (UI test).
  - [ ] Immediate effect (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MDE-004 Per-surface mode overrides

- **Parent / sub-features:** Parent surface: Settings -> General -> Modes.
- **What it does:** individual surfaces can pin a mode different from the global mode (for example, always full manage mode for deck editing).
- **Rules and edge cases:**
  1. Overrides list per surface with a reset-to-global action.
  2. Overrides persist per device.
  3. The override list documents which surfaces support pinning.
  4. Overrides never affect other devices.
  5. The global mode change does not clear overrides, stated.
- **Data:** Per-surface override flags.
- **API and events:** Local persistence.
- **UI:** Override list.
- **Repo placement:** Settings -> General -> Modes.
- **Dependencies:** MDE-001, MDE-002.
- **Acceptance:**
  - [ ] Override persistence (unit test).
  - [ ] Global change preserves overrides (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MDE-005 Mode and focus interaction

- **Parent / sub-features:** Parent surface: Settings -> General -> Modes.
- **What it does:** focus sessions (focus-timer.ts) suggest compact mode; the learner chooses whether the suggestion appears and whether switching is automatic.
- **Rules and edge cases:**
  1. The default is suggestion only; automatic switching requires an explicit opt-in.
  2. Automatic switching restores the prior mode at session end, recorded.
  3. The suggestion respects focus mode suppression (FCS block).
  4. The interaction documents in both Modes and Focus settings.
  5. The choice persists per device.
- **Data:** Interaction choice flags.
- **API and events:** Reads focus-timer state; local persistence.
- **UI:** Interaction chooser.
- **Repo placement:** Settings -> General -> Modes; Settings -> Focus.
- **Dependencies:** FCS-001, MDE-001, MDE-002.
- **Acceptance:**
  - [ ] Opt-in default off (unit test).
  - [ ] Restore on end (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
