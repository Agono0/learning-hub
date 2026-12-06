# 13.152 Panel management (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PNL-001, PNL-002, PNL-003, PNL-004, PNL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PNL block: secondary panels (inspector, preview, related items) on wide layouts, their docking and persistence. Related: window state (WND block), layouts (TBL block). Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PNL-001 Panel dock model

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Panels.
- **What it does:** secondary panels dock trailing or float; the learner chooses per panel type, per device.
- **Rules and edge cases:**
  1. Dock side follows layout direction: trailing edge in both LTR and RTL, stated (ARE-033).
  2. Floating panels remember position per surface type (WND-003 pattern).
  3. The dock choice is per panel type (inspector, preview, related), not per record.
  4. The choice persists per device and never syncs.
  5. Narrow layouts ignore dock choices and use sheets, documented (TBL rules).
- **Data:** Per-device dock flags.
- **API and events:** Local persistence.
- **UI:** Dock choosers.
- **Repo placement:** Settings -> Appearance -> Panels.
- **Dependencies:** ARE-033, TBL-001, WND-003.
- **Acceptance:**
  - [ ] Per-type scoping (unit test).
  - [ ] Narrow-layout fallback (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Trailing-edge rule holds in RTL.

### PNL-002 Panel content rules per surface

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Panels.
- **What it does:** each panel type documents what it shows per surface (inspector: record metadata; preview: content peek; related: linked records), with learner toggles for sections.
- **Rules and edge cases:**
  1. Section toggles per panel type persist per device.
  2. The inspector never shows data the surface itself hides (locked, permissions), enforced.
  3. The preview panel renders read-only; edits always open the editor, stated.
  4. Related-items lists respect record privacy (LCK rules).
  5. The content rules document in help with per-surface tables.
- **Data:** Per-device section flags.
- **API and events:** Reads record data under surface permissions.
- **UI:** Panel section toggles.
- **Repo placement:** Settings -> Appearance -> Panels; detail surfaces.
- **Dependencies:** HLP-003, LCK-001, PNL-001.
- **Acceptance:**
  - [ ] Permission mirroring (handler test).
  - [ ] Read-only preview (code review check).
- **Test plan:** Handler; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PNL-003 Panel sizing and memory

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Panels.
- **What it does:** panel sizes persist per panel type per device, with minimums enforced and a reset action.
- **Rules and edge cases:**
  1. Sizes persist on change, not on close, documented.
  2. Minimum sizes enforce accessibility (readable content width), per ACC rules.
  3. Reset restores documented defaults per panel type.
  4. Sizes never sync (display hardware differs).
  5. Oversized stored values clamp to the current viewport on restore (WND-001 pattern).
- **Data:** Per-device size records.
- **API and events:** Local persistence.
- **UI:** Resize handles; reset action.
- **Repo placement:** Settings -> Appearance -> Panels; panel chrome.
- **Dependencies:** ACC-001, PNL-001, WND-001.
- **Acceptance:**
  - [ ] Clamp on restore (unit test).
  - [ ] Reset behavior (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PNL-004 Panel keyboard and focus flow

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Panels.
- **What it does:** panels participate in the focus order with documented shortcuts: open, close, cycle between panel and main surface.
- **Rules and edge cases:**
  1. Focus moves into an opened panel; closing returns focus to the invoking control (DLG-002 pattern).
  2. Shortcuts list in KBD-004 and in the panel's own header menu.
  3. Screen readers announce panel open, close and title.
  4. Focus never traps; an escape path exists at all times, tested.
  5. The flow documents in help.
- **Data:** None.
- **API and events:** None beyond local state.
- **UI:** Panel chrome; shortcuts.
- **Repo placement:** Panel surfaces.
- **Dependencies:** ACC-002, DLG-002, KBD-004.
- **Acceptance:**
  - [ ] Focus return (manual scripted pass).
  - [ ] No trap (manual scripted pass).
- **Test plan:** Manual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize.

### PNL-005 Panel performance budget

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Panels.
- **What it does:** panels load lazily and carry a documented render budget; heavy content (long previews) truncates with an expand action.
- **Rules and edge cases:**
  1. Panel content loads after the main surface renders, never blocking it.
  2. Long previews truncate at documented limits with an expand-in-place action.
  3. The budget states in help: panels must not add perceptible delay to surface switches.
  4. Panel errors render in place and never blank the main surface (BRD-004 pattern).
  5. The rules hold on all platforms (DEV-005).
- **Data:** None.
- **API and events:** Reads record data.
- **UI:** Panel loading states.
- **Repo placement:** Panel surfaces.
- **Dependencies:** BRD-004, DEV-005, PNL-002.
- **Acceptance:**
  - [ ] Lazy loading (performance test).
  - [ ] Truncation behavior (UI test).
- **Test plan:** Performance; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
