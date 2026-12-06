# 13.137 Chapter markers in notes (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CHP-001, CHP-002, CHP-003, CHP-004, CHP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CHP block: how chapter and heading markers behave in notes surfaces (display, navigation, collapse). Content lives in `notes.ts`; these entries govern marker presentation and interaction preferences. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CHP-001 Marker display density

- **Parent / sub-features:** Parent surface: Settings -> Notes.
- **What it does:** the learner chooses how heading markers render in notes: full size per level, or compact with reduced visual weight for deeper levels.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to full size.
  2. Compact mode keeps level-1 markers prominent and reduces deeper levels progressively, documented.
  3. The choice applies to reading surfaces, not the editor's structural view.
  4. Marker text content never changes; density is presentation-only.
  5. The toggle takes effect without restart.
- **Data:** A per-device display flag.
- **API and events:** Reads `notes.ts` content.
- **UI:** Density chooser.
- **Repo placement:** Settings -> Notes.
- **Dependencies:** NTE-001, TYP-001.
- **Acceptance:**
  - [ ] Editor unaffected (code review check).
  - [ ] Progressive reduction (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic headings follow TYP-004 rules.

### CHP-002 Marker navigation bar

- **Parent / sub-features:** Parent surface: Settings -> Notes.
- **What it does:** the learner chooses whether long notes show a heading navigation bar (jump list), and whether it collapses automatically on small screens.
- **Rules and edge cases:**
  1. The bar lists headings per level with indent reflecting depth.
  2. Auto-collapse on narrow viewports follows the layout rules (TBL-001).
  3. The bar state (open, collapsed) persists per device.
  4. The bar never appears on notes below a heading count threshold (default 3, documented).
  5. The bar is keyboard navigable per KBD-004.
- **Data:** Per-device bar state flag.
- **API and events:** Reads `notes.ts` content.
- **UI:** Navigation bar.
- **Repo placement:** Settings -> Notes; note surfaces.
- **Dependencies:** CHP-001, KBD-004, TBL-001.
- **Acceptance:**
  - [ ] Threshold behavior (UI test).
  - [ ] Keyboard navigation (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar indents flip per ARE-033.

### CHP-003 Collapsible sections

- **Parent / sub-features:** Parent surface: Settings -> Notes.
- **What it does:** the learner chooses whether heading sections collapse in reading surfaces, and whether collapse state persists per note.
- **Rules and edge cases:**
  1. Collapse applies in reading surfaces; the editor always shows full content.
  2. Persisted collapse state is per note per device.
  3. The default state for new notes (expanded or collapsed) is a separate toggle, defaulting to expanded.
  4. Print and export always render full content, stated.
  5. Collapse controls meet touch target rules (ACC-005).
- **Data:** Per-note collapse state.
- **API and events:** Reads and writes collapse state in local storage.
- **UI:** Collapse controls.
- **Repo placement:** Settings -> Notes; note surfaces.
- **Dependencies:** ACC-005, CHP-001, CHP-002.
- **Acceptance:**
  - [ ] Persistence per note (unit test).
  - [ ] Export full content (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### CHP-004 Heading numbering display

- **Parent / sub-features:** Parent surface: Settings -> Notes.
- **What it does:** the learner chooses whether headings show automatic numbering (1, 1.1, 1.1.1) in reading surfaces.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to off.
  2. Numbering computes from structure at render; no numbers write into content.
  3. Numbered display applies to navigation bar labels equally.
  4. Exports follow the export's own numbering option, documented separately.
  5. The toggle takes effect without restart.
- **Data:** A per-device display flag.
- **API and events:** Reads `notes.ts` content.
- **UI:** Numbering toggle.
- **Repo placement:** Settings -> Notes.
- **Dependencies:** CHP-001, CHP-002.
- **Acceptance:**
  - [ ] No content rewrite (code review check).
  - [ ] Bar label consistency (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbering digits follow SET-013.

### CHP-005 Marker anchor links

- **Parent / sub-features:** Parent surface: Settings -> Notes.
- **What it does:** the learner chooses whether headings expose anchor links for cross-reference within notes (NTE-004 linking).
- **Rules and edge cases:**
  1. Anchors render as a link affordance on hover or focus, never as permanent clutter, per the display density choice.
  2. Anchors copy a stable internal reference, documented as internal-only.
  3. The choice is per device, defaulting to on.
  4. Anchor references survive heading text edits by structural id, not text match, documented.
  5. Broken anchors (heading deleted) report in place, never silently drop.
- **Data:** Structural anchor ids.
- **API and events:** Reads `notes.ts` content.
- **UI:** Anchor affordances.
- **Repo placement:** Settings -> Notes; note surfaces.
- **Dependencies:** CHP-001, NTE-004.
- **Acceptance:**
  - [ ] Structural stability (unit test).
  - [ ] Broken-anchor reporting (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
