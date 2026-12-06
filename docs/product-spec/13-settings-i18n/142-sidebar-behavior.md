# 13.142 Sidebar behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SBR-001, SBR-002, SBR-003, SBR-004, SBR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SBR block: behavior of the primary navigation sidebar on wide layouts (pinning, sections, badges). Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SBR-001 Pin and collapse model

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Sidebar.
- **What it does:** the learner chooses whether the sidebar stays pinned, collapses to icons, or hides until summoned, per device.
- **Rules and edge cases:**
  1. Choices are pinned, icon-collapsed, or auto-hide; default follows layout width (TBL rules).
  2. Icon-collapsed keeps labels accessible via tooltip and screen reader name, per ACC rules.
  3. Auto-hide summons by edge hover, edge swipe or shortcut (KBD-004), documented.
  4. The choice persists per device and survives restarts.
  5. The current choice states in the sidebar's own footer menu for discoverability.
- **Data:** Per-device sidebar state.
- **API and events:** Local persistence.
- **UI:** Sidebar state chooser.
- **Repo placement:** Settings -> Appearance -> Sidebar; sidebar footer.
- **Dependencies:** ACC-002, KBD-004, TBL-001.
- **Acceptance:**
  - [ ] Summon paths work (UI tests).
  - [ ] Accessible names in icon mode (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sidebar docks on the trailing edge per ARE-033.

### SBR-002 Section ordering and visibility

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Sidebar.
- **What it does:** the learner reorders sidebar sections (decks, notes, review, workspaces, stats) and hides sections they do not use.
- **Rules and edge cases:**
  1. Reorder uses drag with a keyboard alternative, per KBD-004.
  2. Hidden sections remain reachable from the app menu; hiding never removes functionality, stated.
  3. The order and hidden set persist per device; a sync opt-in exists under Sync settings.
  4. Reset to default order exists.
  5. The docs state hidden sections still receive their notifications in the notification center.
- **Data:** Per-device section order and hidden set.
- **API and events:** Local persistence; optional sync envelope.
- **UI:** Section editor.
- **Repo placement:** Settings -> Appearance -> Sidebar.
- **Dependencies:** MDE-004, NCH-002, SYN-001.
- **Acceptance:**
  - [ ] Keyboard reorder (manual scripted pass).
  - [ ] Hidden-not-removed (code review check).
- **Test plan:** Manual; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Section labels localize.

### SBR-003 Badge and count display

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Sidebar.
- **What it does:** the learner chooses which sections show count badges (due cards, unread workspace items, pending imports) and their style.
- **Rules and edge cases:**
  1. Badges toggle per section; due-card counts read the FSRS due queue, documented.
  2. Style choices are dot or number; numbers cap at 99-plus, documented.
  3. Badges never show on hidden sections; their counts aggregate into the app-menu entry instead, documented.
  4. Badge counts compute locally; no badge data leaves the device.
  5. The choice persists per device.
- **Data:** Per-device badge flags.
- **API and events:** Reads local due queue and item counts.
- **UI:** Badge choosers.
- **Repo placement:** Settings -> Appearance -> Sidebar.
- **Dependencies:** RDR-005, SBR-002.
- **Acceptance:**
  - [ ] Cap rendering (UI test).
  - [ ] Local computation (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numerals follow SET-013.

### SBR-004 Recent items section

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Sidebar.
- **What it does:** the sidebar can carry a recent-items section; the learner chooses its presence, length and grouping.
- **Rules and edge cases:**
  1. Length choices are 3, 5 or 8 items; default 5.
  2. Grouping choices are flat-by-time or grouped-by-type, documented.
  3. Recent items respect record-level privacy: locked records show type only, never titles.
  4. Clearing history (per privacy settings) empties the section immediately.
  5. The section exists only when the sidebar is pinned or icon-collapsed; auto-hide surfaces it inside the summoned panel.
- **Data:** Recent-items list, local only.
- **API and events:** Reads navigation history.
- **UI:** Recent section choosers.
- **Repo placement:** Settings -> Appearance -> Sidebar.
- **Dependencies:** LCK-001, RCL-001, SBR-001.
- **Acceptance:**
  - [ ] Locked-record masking (UI test).
  - [ ] Clear-on-history-clear (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SBR-005 Sidebar and compact mode interaction

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Sidebar.
- **What it does:** in compact mode (MDE block) the sidebar follows its own density rules; the learner chooses whether compact mode forces icon-collapse.
- **Rules and edge cases:**
  1. The default is that compact mode keeps the learner's sidebar choice; forcing icon-collapse is opt-in.
  2. When forced, expanding is still possible per session; the session choice resets on exit from compact.
  3. The interaction documents in both Sidebar and Modes settings.
  4. Density in icon mode follows MDE-003 stops.
  5. The choice persists per device.
- **Data:** Per-device interaction flag.
- **API and events:** Local state.
- **UI:** Interaction toggle.
- **Repo placement:** Settings -> Appearance -> Sidebar; Settings -> General -> Modes.
- **Dependencies:** MDE-001, MDE-003, SBR-001.
- **Acceptance:**
  - [ ] Opt-in default (unit test).
  - [ ] Session expand resets (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
