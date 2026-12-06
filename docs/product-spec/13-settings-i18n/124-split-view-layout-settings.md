# 13.124 Split-view layout settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SPL-001, SPL-002, SPL-003, SPL-004, SPL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SPL-001 Split-view availability by surface

- **Parent / sub-features:** NVG-001.
- **What it does:** on wide layouts, listed surface pairs (browser plus editor, notes plus cards) split view; the supported pairs list in settings.
- **Rules and edge cases:**
  1. The pair registry drives the UI; unsupported pairs state why (for example exam player never splits during attempts).
  2. Split ratios adjust per pair and persist per device.
  3. Each pane keeps its own navigation context (NVG-004 headers).
  4. The feature hides on narrow layouts with the reason stated (DEV-005).
  5. RTL layouts split with the same ratios, direction applied within panes.
- **Data:** Split prefs per pair on device.
- **API and events:** Layout system.
- **UI:** Split controls.
- **Repo placement:** Global; wide layouts.
- **Dependencies:** DEV-005, NVG-001, NVG-004, RTL-001.
- **Acceptance:**
  - [ ] Registry honored (UI test).
  - [ ] Ratio persistence (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL split tested.

### SPL-002 Cross-pane drag and drop

- **Parent / sub-features:** SPL-001.
- **What it does:** where meaningful (drag a card into a note, drag media into the editor), cross-pane drops work with clear affordances.
- **Rules and edge cases:**
  1. Valid drop targets highlight during drag; invalid ones state the rejection reason on attempt.
  2. Every drop action has a non-drag alternative (button or shortcut), listed in KBD-004.
  3. Drops confirm with undo available (EDT-001).
  4. Drop behavior between workspaces respects scope rules (ARE-289).
  5. The affordances render in both locales.
- **Data:** None.
- **API and events:** Layout system; content modules.
- **UI:** Drag affordances.
- **Repo placement:** Global; wide layouts.
- **Dependencies:** ARE-289, EDT-001, KBD-004, SPL-001.
- **Acceptance:**
  - [ ] Reject reasons shown (UI test).
  - [ ] Undo available (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### SPL-003 Focus handoff between panes

- **Parent / sub-features:** SPL-001.
- **What it does:** keyboard focus moves between panes by a documented shortcut; screen readers announce pane switches.
- **Rules and edge cases:**
  1. The pane-switch shortcut lists in KBD-004.
  2. Focus order within a pane stays independent of the other pane.
  3. Pane switches announce the pane's identity (ACC-002).
  4. Visual focus indicator passes contrast rules in all themes.
  5. Closing a pane returns focus to the remaining pane's logical position.
- **Data:** None.
- **API and events:** Layout system.
- **UI:** Focus behavior.
- **Repo placement:** Global; wide layouts.
- **Dependencies:** ACC-002, KBD-004, SPL-001, THM-001.
- **Acceptance:**
  - [ ] Announcements correct (manual pass).
  - [ ] Focus return logical (UI test).
- **Test plan:** Manual; UI.
- **Sources:** WCAG knowledge; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize.

### SPL-004 Split-view memory per workflow

- **Parent / sub-features:** SPL-001.
- **What it does:** reopening a workflow restores its last split state (pair, ratio, active pane) per device.
- **Rules and edge cases:**
  1. Restore happens only within the same form factor; rotation or resize re-evaluates, stated.
  2. The restore never reopens content that was closed; layout restores, content selection resets to defaults, stated.
  3. A reset-layouts action in settings clears all stored splits.
  4. Exam and secure surfaces never restore split state (ARE-534 boundary).
  5. The behavior lists in the settings info text.
- **Data:** Split state per workflow on device.
- **API and events:** Layout system.
- **UI:** Layout restore.
- **Repo placement:** Global; wide layouts.
- **Dependencies:** ARE-534, NVG-005, SPL-001.
- **Acceptance:**
  - [ ] Form-factor gating (UI test).
  - [ ] Secure-surface exclusion (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SPL-005 Platform windowing integration

- **Parent / sub-features:** SPL-001.
- **What it does:** on platforms with OS windowing (tablet freeform, desktop windows), the app states what it honors and where its own split ends.
- **Rules and edge cases:**
  1. OS window management stays with the OS; the app never fights it, stated.
  2. Minimum usable sizes list per platform; below them the app collapses panes gracefully.
  3. Multi-window instances share account state with sync, stated with its timing honesty (SLP-001).
  4. The DEV-005 matrix marks platform support levels.
  5. The settings screen links platform documentation.
- **Data:** None.
- **API and events:** OS windowing APIs.
- **UI:** Windowing notes.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DEV-005, SLP-001, SPL-001, SYN-001.
- **Acceptance:**
  - [ ] Graceful collapse (UI test where supported).
  - [ ] Matrix accuracy (manual pass).
- **Test plan:** UI; manual.
- **Sources:** OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
