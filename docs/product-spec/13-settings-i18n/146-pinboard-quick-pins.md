# 13.146 Pinboard and quick pins (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PBX-001, PBX-002, PBX-003, PBX-004, PBX-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PBX block: learner-pinned records on the home pinboard and pin behavior across surfaces. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PBX-001 Pin model and limits

- **Parent / sub-features:** Parent surface: Settings -> Library -> Pinboard.
- **What it does:** learners pin records (decks, notes, exams, workspace items) to a pinboard; pins are references with a display order.
- **Rules and edge cases:**
  1. Pins cap at a documented count (default 24); the limit states on the pinboard.
  2. Pins are references; deleting the record leaves a broken pin that reports in place (CHP-005 pattern).
  3. Pinning is per learner; pins never show to other members on shared records (BMR-005 pattern).
  4. Pins sync per the library sync choice, ordered lists reconciling last-write-wins, documented.
  5. The pin affordance exists on every record surface with a stable id.
- **Data:** Pin rows with order index.
- **API and events:** Local persistence; sync envelope when enabled.
- **UI:** Pin affordances; pinboard surface.
- **Repo placement:** Settings -> Library -> Pinboard; home surface.
- **Dependencies:** BMR-001, CHP-005, SYN-001.
- **Acceptance:**
  - [ ] Cap enforcement (unit test).
  - [ ] Broken pin reporting (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PBX-002 Pinboard layout choices

- **Parent / sub-features:** Parent surface: Settings -> Library -> Pinboard.
- **What it does:** the pinboard renders as a grid or a list, with size stops for the grid; choices persist per device.
- **Rules and edge cases:**
  1. Grid size stops are small, medium, large; list shows one row per pin with note preview.
  2. The choice is per device; layout never syncs (WND pattern).
  3. Grid tiles render the record type icon and title, masked per LCK rules for locked records.
  4. Reorder uses drag with keyboard alternative (KBD-004).
  5. The choice takes effect immediately.
- **Data:** Per-device layout flags.
- **API and events:** Reads pin rows.
- **UI:** Layout chooser.
- **Repo placement:** Settings -> Library -> Pinboard; home surface.
- **Dependencies:** KBD-004, LCK-001, PBX-001.
- **Acceptance:**
  - [ ] Per-device persistence (unit test).
  - [ ] Locked masking (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Grid direction flips per ARE-033.

### PBX-003 Pinboard sections

- **Parent / sub-features:** Parent surface: Settings -> Library -> Pinboard.
- **What it does:** learners can group pins into named sections; sections collapse and reorder.
- **Rules and edge cases:**
  1. Sections are learner-named, plain text, private.
  2. A pin belongs to at most one section; unpinned-section pins list under a default group, documented.
  3. Section collapse state persists per device.
  4. Deleting a section moves its pins to the default group, never deletes pins, stated in the confirm.
  5. Sections sync with pins per the library sync choice.
- **Data:** Section rows; pin-to-section refs.
- **API and events:** Local persistence; sync envelope when enabled.
- **UI:** Section manager.
- **Repo placement:** Settings -> Library -> Pinboard; home surface.
- **Dependencies:** DLG-002, PBX-001, PBX-002.
- **Acceptance:**
  - [ ] Move-not-delete on section delete (unit test).
  - [ ] Collapse persistence (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Section names accept Arabic; direction auto-detects.

### PBX-004 Quick-pin gestures

- **Parent / sub-features:** Parent surface: Settings -> Library -> Pinboard.
- **What it does:** quick-pin gestures (long-press menu, swipe action, keyboard shortcut) pin or unpin from any list surface; each gesture toggles per device.
- **Rules and edge cases:**
  1. Each gesture toggles independently; defaults follow platform convention, documented.
  2. The pin action in menus states the current state (pin or unpin) before activation.
  3. Keyboard shortcut lists in KBD-004.
  4. Gestures never pin from excluded surfaces (RCL-005 list applies: exam player during attempts, private mode).
  5. Undo offers for 5 seconds after pinning from gesture surfaces, per DTA rules.
- **Data:** Per-device gesture flags.
- **API and events:** Local persistence.
- **UI:** Gesture toggles.
- **Repo placement:** Settings -> Library -> Pinboard; list surfaces.
- **Dependencies:** DTA-003, KBD-004, PBX-001, RCL-005.
- **Acceptance:**
  - [ ] State-aware labels (UI test).
  - [ ] Exclusion honored (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PBX-005 Pinboard and home composition

- **Parent / sub-features:** Parent surface: Settings -> Library -> Pinboard.
- **What it does:** the learner chooses where the pinboard sits on the home surface relative to recents and continue-studying, or hides it.
- **Rules and edge cases:**
  1. Position choices: top, after-continue, after-recents, or hidden; default after-continue.
  2. Hidden keeps pins accessible from the library surface, stated.
  3. Empty pinboard never renders a placeholder box on home; the section collapses.
  4. The position choice persists per device.
  5. The docs state home composition never affects the underlying lists.
- **Data:** Per-device position flag.
- **API and events:** Reads pin rows.
- **UI:** Position chooser.
- **Repo placement:** Settings -> Library -> Pinboard; home surface.
- **Dependencies:** PBX-002, RCL-003.
- **Acceptance:**
  - [ ] Empty collapse (UI test).
  - [ ] Hidden-but-accessible (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
