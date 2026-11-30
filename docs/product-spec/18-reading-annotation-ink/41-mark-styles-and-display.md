# 18.41 Mark styles and display

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover mark styles, presets, overlaps, snapping, margin notes, visibility, restyling and print styling. Core annotation is 18.3.

### STY-001 Highlight and mark styles

- **Parent / sub-features:** STY-000 mark styles. Children STY-002 to STY-008.
- **What it does:** Marks come in highlight, underline, strikethrough, squiggle and box, each with a name.
- **Rules and edge cases:**
  1. Five styles with names.
  2. Style plus color give a mark.
  3. Styles are distinguishable without color.
  4. Default style is highlight.
  5. Style stored in the annotation.
  6. Export keeps style.
- **Data:** style field.
- **API and events:** none.
- **UI:** a style menu.
- **Repo placement:** `packages/core/src/reading/mark-styles.ts` (new), tests `packages/core/tests/mark-styles.test.ts` (new)
- **Dependencies:** ANN-001, TRK-003
- **Acceptance:**
  - [ ] Five styles.
  - [ ] Not color only.
  - [ ] Stored.
  - [ ] Export keeps.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STY-002 Style presets per purpose

- **Parent / sub-features:** STY-001.
- **What it does:** Presets bind style and color to meaning, such as definition, question and key point.
- **Rules and edge cases:**
  1. Up to 6 presets.
  2. Names and meanings are text.
  3. Default presets in both languages.
  4. Changing a preset updates labels.
  5. Presets sync.
  6. Keyboard picks by number.
- **Data:** presets.
- **API and events:** none.
- **UI:** a preset bar.
- **Repo placement:** `packages/core/src/reading/style-presets.ts` (new), tests `packages/core/tests/style-presets.test.ts` (new)
- **Dependencies:** TRK-003
- **Acceptance:**
  - [ ] Six presets.
  - [ ] Labels.
  - [ ] Both languages.
  - [ ] Keyboard.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STY-003 Overlapping marks

- **Parent / sub-features:** STY-001.
- **What it does:** Marks can overlap and the display shows layers clearly.
- **Rules and edge cases:**
  1. Overlaps draw in creation order.
  2. A tap picks from a list when several match.
  3. The list names each mark.
  4. Deleting one leaves others.
  5. Export keeps all.
  6. Density minimap counts overlaps.
- **Data:** none.
- **API and events:** none.
- **UI:** a pick list.
- **Repo placement:** `packages/core/src/reading/overlaps.ts` (new), tests `packages/core/tests/overlaps.test.ts` (new)
- **Dependencies:** ARV-001, PRG-007
- **Acceptance:**
  - [ ] Order.
  - [ ] Pick list.
  - [ ] Delete one.
  - [ ] Export keeps.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STY-004 Mark text snapping

- **Parent / sub-features:** STY-001.
- **What it does:** Selections snap to word boundaries and optionally to sentences.
- **Rules and edge cases:**
  1. Word snap default.
  2. Sentence snap option.
  3. Disable snap for exact ranges.
  4. Works in RTL and mixed text.
  5. Visible handles.
  6. Haptic optional.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a snap setting.
- **Repo placement:** `packages/core/src/reading/snap.ts` (new), tests `packages/core/tests/snap.test.ts` (new)
- **Dependencies:** VRT-002
- **Acceptance:**
  - [ ] Word snap.
  - [ ] Sentence option.
  - [ ] Exact option.
  - [ ] RTL tested.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** snapping follows Arabic word boundaries.

### STY-005 Margin notes display

- **Parent / sub-features:** STY-001.
- **What it does:** Notes can show in the margin, in a pane or as popovers, with a setting.
- **Rules and edge cases:**
  1. Three modes.
  2. Margin mode needs width, else falls back.
  3. Long notes truncate with expand.
  4. Order follows text.
  5. Keyboard access.
  6. Export shows margin or footnote style.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a notes display setting.
- **Repo placement:** `packages/core/src/reading/margin-notes.ts` (new), tests `packages/core/tests/margin-notes.test.ts` (new)
- **Dependencies:** BMK-008, TBF-001
- **Acceptance:**
  - [ ] Three modes.
  - [ ] Fallback.
  - [ ] Expand.
  - [ ] Keyboard.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** margin on the trailing side in RTL.

### STY-006 Annotation visibility rules

- **Parent / sub-features:** STY-001.
- **What it does:** Users can hide annotation types and authors at once from a menu with a visible state.
- **Rules and edge cases:**
  1. Types and authors toggles.
  2. State banner.
  3. Persist per document optional.
  4. Printing follows toggles.
  5. Selection ignores hidden.
  6. Announcement on change.
- **Data:** view prefs.
- **API and events:** none.
- **UI:** a visibility menu.
- **Repo placement:** `packages/core/src/reading/visibility.ts` (new), tests `packages/core/tests/visibility.test.ts` (new)
- **Dependencies:** LYR-005
- **Acceptance:**
  - [ ] Toggles.
  - [ ] Banner.
  - [ ] Print follows.
  - [ ] Announced.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STY-007 Bulk restyle

- **Parent / sub-features:** STY-001.
- **What it does:** Selected marks can change color or style together.
- **Rules and edge cases:**
  1. Select by filter.
  2. Preview count.
  3. One undo step.
  4. Locked marks skipped.
  5. Labels update.
  6. Keyboard path.
- **Data:** batch.
- **API and events:** none.
- **UI:** a restyle action.
- **Repo placement:** `packages/core/src/reading/restyle.ts` (new), tests `packages/core/tests/restyle.test.ts` (new)
- **Dependencies:** ARV-002, LYR-004
- **Acceptance:**
  - [ ] Filter selection.
  - [ ] Count.
  - [ ] One undo.
  - [ ] Locked skipped.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STY-008 Print and export styling

- **Parent / sub-features:** STY-001.
- **What it does:** Printed and exported marks keep style and add a legend of colors and styles.
- **Rules and edge cases:**
  1. Legend lists names.
  2. Patterns for grayscale printing.
  3. Option to omit marks.
  4. Margin notes as footnotes.
  5. Page labels kept.
  6. Legend in both languages.
- **Data:** none.
- **API and events:** none.
- **UI:** a print option.
- **Repo placement:** `packages/core/src/reading/print-style.ts` (new), tests `packages/core/tests/print-style.test.ts` (new)
- **Dependencies:** SYS-007
- **Acceptance:**
  - [ ] Legend.
  - [ ] Patterns.
  - [ ] Footnotes.
  - [ ] Both languages.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
