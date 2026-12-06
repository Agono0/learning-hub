# 13.208 Text alignment defaults display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JFY-001, JFY-002, JFY-003, JFY-004, JFY-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JFY block: default paragraph alignment per locale (start-aligned by default), the learner's alignment choices in editors, and bidi correctness. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JFY-001 Alignment default contract

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Text alignment.
- **What it does:** paragraphs default to start-aligned (right in Arabic, left in English); justify is a per-paragraph choice, never a locale default.
- **Rules and edge cases:**
  1. The default is start-aligned in every locale; the docs state why (justify harms readability, especially in mixed-script text), documented.
  2. Alignment is a per-paragraph attribute with four choices: start, center, end, justify, tested.
  3. No global alignment setting exists; the default contract is the setting, stated.
  4. The toolbar shows the current paragraph's alignment state honestly (TLB rules), tested.
  5. Mixed-direction documents align each paragraph by its own base direction, tested.
- **Data:** Per-paragraph alignment attribute.
- **API and events:** Local persistence.
- **UI:** Alignment control.
- **Repo placement:** All rich editors.
- **Dependencies:** EDT-001, RTL-001, TLB-001.
- **Acceptance:**
  - [ ] Default behavior (UI tests, both locales).
  - [ ] Toolbar state (UI test).
- **Test plan:** UI.
- **Sources:** Typography and bidi knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic paragraphs default right-aligned; verified on device.

### JFY-002 Justify behavior and limits

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Text alignment.
- **What it does:** justify stretches lines using locale-correct rules; Arabic justification uses the platform's shaping, never inserted tatweel hacks by default.
- **Rules and edge cases:**
  1. Justify applies the platform text engine's justification, documented per platform.
  2. The app never inserts tatweel characters into the stored text to fake justification, enforced.
  3. Justify on the last line of a paragraph falls back to start alignment per standard rules, tested.
  4. Justified Arabic renders with the platform's kashida behavior; the docs note platform variance honestly.
  5. Narrow columns warn once that justify produces gaps at small widths, with a do-not-show-again choice, tested.
- **Data:** None beyond JFY-001.
- **API and events:** Local persistence.
- **UI:** Alignment rendering.
- **Repo placement:** All rich editors.
- **Dependencies:** JFY-001, RTL-001.
- **Acceptance:**
  - [ ] No stored tatweel (unit test).
  - [ ] Last-line behavior (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform text-engine knowledge; typography references.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic justification verified per platform; docs note variance.

### JFY-003 Alignment in lists and quotes

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Text alignment.
- **What it does:** list items and quote blocks follow their container's alignment; markers position by the container's base direction.
- **Rules and edge cases:**
  1. List markers sit at the start side of the container's direction, mirrored in RTL, tested.
  2. Nested lists keep marker alignment per nesting level, tested.
  3. Quote blocks show their side bar on the start side, mirrored in RTL, tested.
  4. Centered or end-aligned lists keep markers at the start side, not floating, tested.
  5. The behaviors list in the editor help article.
- **Data:** Block attributes.
- **API and events:** Local persistence.
- **UI:** Block rendering.
- **Repo placement:** All rich editors.
- **Dependencies:** JFY-001, LST-001, RTL-001.
- **Acceptance:**
  - [ ] Marker placement (UI tests, both directions).
  - [ ] Nested lists (UI test).
- **Test plan:** UI.
- **Sources:** Bidi knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL list rendering verified on device.

### JFY-004 Alignment in exports and print

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Text alignment.
- **What it does:** exports preserve paragraph alignment per format capability; formats without alignment fall back to start-aligned with no data loss claims.
- **Rules and edge cases:**
  1. PDF and print preserve alignment choices, tested in both directions.
  2. Markdown exports drop alignment (the format lacks it); the docs state this plainly.
  3. HTML exports carry alignment as start/center/end/justify classes, documented.
  4. Plain-text exports drop alignment silently, documented.
  5. The export help article lists per-format behavior.
- **Data:** Block attributes.
- **API and events:** Export routes.
- **UI:** Export previews.
- **Repo placement:** Export flows; print.
- **Dependencies:** JFY-001, JFY-002.
- **Acceptance:**
  - [ ] PDF fidelity (manual pass).
  - [ ] Format fallbacks (unit tests).
- **Test plan:** Manual; unit.
- **Sources:** Format specifications.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Exported Arabic keeps alignment and shaping.

### JFY-005 Alignment keyboard and accessibility

- **Parent / sub-features:** Parent surface: Settings -> Editors -> Text alignment.
- **What it does:** alignment changes by keyboard shortcuts and announces the new state; the control order mirrors per locale.
- **Rules and edge cases:**
  1. Shortcuts exist for each alignment (KBD rules), documented in the cheatsheet (KSW rules).
  2. Changing alignment announces the new state to assistive tech, tested.
  3. The toolbar's alignment control order mirrors in RTL locales, tested.
  4. Alignment state is part of the paragraph's announced attributes in reading mode, tested.
  5. The behaviors list in the accessibility help article.
- **Data:** None.
- **API and events:** None.
- **UI:** Toolbar; shortcuts.
- **Repo placement:** All rich editors.
- **Dependencies:** ACC-002, JFY-001, KBD-001, KSW-001.
- **Acceptance:**
  - [ ] Shortcut behavior (UI test).
  - [ ] Announcements (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize; mirrored control order verified.
