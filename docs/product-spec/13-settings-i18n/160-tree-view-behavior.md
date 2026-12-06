# 13.160 Tree view behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TVW-001, TVW-002, TVW-003, TVW-004, TVW-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TVW block: tree views in the library (folder trees, tag hierarchies, deck groupings), their expansion memory and interaction preferences. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TVW-001 Expansion memory

- **Parent / sub-features:** Parent surface: Settings -> Library -> Trees.
- **What it does:** tree nodes remember their expanded state per tree per device; the learner chooses the default state for new nodes.
- **Rules and edge cases:**
  1. New-node default: collapsed or expanded; default collapsed.
  2. Expansion memory persists per device per tree, never synced.
  3. Deep trees auto-expand to reveal a record navigated to from search or a link, then keep that state, documented.
  4. A collapse-all and expand-all action exists per tree with keyboard equivalents (KBD-004).
  5. Memory survives restarts (WND pattern).
- **Data:** Per-device expansion state.
- **API and events:** Local persistence.
- **UI:** Tree expansion controls.
- **Repo placement:** Settings -> Library -> Trees; library surfaces.
- **Dependencies:** KBD-004, WND-005.
- **Acceptance:**
  - [ ] Reveal-on-navigate (UI test).
  - [ ] Persistence (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tree indentation flips per ARE-033.

### TVW-002 Node count badges

- **Parent / sub-features:** Parent surface: Settings -> Library -> Trees.
- **What it does:** tree nodes can show child counts; the learner chooses count style (direct children or total descendants) and visibility.
- **Rules and edge cases:**
  1. Style choice: direct, total, or hidden; default direct.
  2. Counts compute from the local library; empty nodes show no badge rather than zero, documented.
  3. Counts on locked subtrees show counts only, never titles (LCK rules), stated.
  4. The choice persists per device.
  5. Badges render numerals per SET-013.
- **Data:** Per-device badge flags.
- **API and events:** Local library reads.
- **UI:** Badge chooser.
- **Repo placement:** Settings -> Library -> Trees.
- **Dependencies:** LCK-001, SBR-003, SET-013, TVW-001.
- **Acceptance:**
  - [ ] Locked-subtree masking (UI test).
  - [ ] Empty-node behavior (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numerals follow SET-013.

### TVW-003 Drag reorganization rules

- **Parent / sub-features:** Parent surface: Settings -> Library -> Trees.
- **What it does:** reorganizing by drag follows documented rules (moves versus copies, cross-tree drags); the learner chooses drop confirmation for large moves.
- **Rules and edge cases:**
  1. Moves are the default; copy requires a modifier key, documented per platform.
  2. Cross-tree drags (folder to tag tree) create references, never moves, stated.
  3. Moves over a documented size threshold (default 50 records) confirm with counts, per the learner's toggle.
  4. Undo covers tree moves per DTA rules with a 5-second window.
  5. Keyboard move (cut and paste) exists per KBD-004.
- **Data:** Per-device confirmation toggle.
- **API and events:** Library mutations.
- **UI:** Drag behavior; confirmation toggle.
- **Repo placement:** Settings -> Library -> Trees; library surfaces.
- **Dependencies:** DTA-003, KBD-004, TVW-001.
- **Acceptance:**
  - [ ] Threshold confirmation (UI test).
  - [ ] Undo coverage (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TVW-004 Tree filtering and highlight

- **Parent / sub-features:** Parent surface: Settings -> Library -> Trees.
- **What it does:** filtering a tree shows matching nodes with ancestors; the learner chooses whether non-matching nodes hide or dim.
- **Rules and edge cases:**
  1. Mode choice: hide or dim; default hide.
  2. Match highlighting uses the search highlight rules (SRH block) with correct Arabic behavior.
  3. Clearing the filter restores expansion state exactly (TVW-001).
  4. Filter text is local-only; it never enters search history unless the learner runs it as a search (RCL-004 distinction documented).
  5. The mode choice persists per device.
- **Data:** Per-device filter mode.
- **API and events:** Local library reads.
- **UI:** Filter box; mode chooser.
- **Repo placement:** Settings -> Library -> Trees; library surfaces.
- **Dependencies:** RCL-004, SRH-003, TVW-001.
- **Acceptance:**
  - [ ] State restoration (UI test).
  - [ ] Local-only filter (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Highlight handles Arabic shaping correctly (ARE-018 pattern).

### TVW-005 Virtualized rendering contract

- **Parent / sub-features:** Parent surface: Settings -> Library -> Trees.
- **What it does:** large trees render virtualized with a documented performance contract; accessibility parity is required (full tree exposed to assistive tech).
- **Rules and edge cases:**
  1. The contract states rendering stays responsive to a documented tree size (10,000 nodes target `proposal`).
  2. Assistive technologies receive the full tree structure, not only rendered rows, per ACC-002; the technique documents.
  3. Expansion state survives virtualization scroll, tested.
  4. Count badges (TVW-002) compute from data, not rendered rows.
  5. The contract lists in help with the test method.
- **Data:** None.
- **API and events:** Local library reads.
- **UI:** Tree rendering.
- **Repo placement:** Library surfaces.
- **Dependencies:** ACC-002, TVW-001, TVW-002.
- **Acceptance:**
  - [ ] Performance target (performance test).
  - [ ] Assistive parity (manual scripted pass).
- **Test plan:** Performance; manual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
