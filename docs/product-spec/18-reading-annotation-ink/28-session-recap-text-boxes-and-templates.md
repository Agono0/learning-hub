# 18.28 Session recap, text boxes and templates

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover recaps, next steps, color sets, text boxes, stamps, page templates and merge. Core annotation is 18.3.

### TRK-001 Reading session recap
- **Parent / sub-features:** TRK-000 session recap. Children TRK-002 to TRK-008.
- **What it does:** At the end of a reading session a short recap lists what was read, marked and left open.
- **Rules and edge cases:**
  1. Recap shows pages read, highlights made and notes added.
  2. It is a card, not a modal.
  3. It is skippable and can be turned off.
  4. Numbers are local.
  5. No streak or comparison language.
  6. Open items link to the list.
- **Data:** derived.
- **API and events:** none.
- **UI:** a recap card.
- **Repo placement:** `packages/core/src/reading/recap.ts` (new), tests `packages/core/tests/recap.test.ts` (new)
- **Dependencies:** ['BMK-004', 'ARV-001']
- **Acceptance:**
  - [ ] Counts shown.
  - [ ] Skippable.
  - [ ] No streak text.
  - [ ] Links to open items.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRK-002 Next step suggestions
- **Parent / sub-features:** TRK-001.
- **What it does:** After a session the app offers one next step: turn highlights into prompts, or continue.
- **Rules and edge cases:**
  1. Suggestions are rules, not a model.
  2. At most one suggestion.
  3. Dismiss is remembered for the document.
  4. The suggestion states why.
  5. It never creates items by itself.
  6. Rules are listed in the spec.
- **Data:** none.
- **API and events:** event `reading.suggestion_shown`.
- **UI:** a suggestion line.
- **Repo placement:** `packages/core/src/reading/next-step.ts` (new), tests `packages/core/tests/next-step.test.ts` (new)
- **Dependencies:** ['RPI-001']
- **Acceptance:**
  - [ ] One suggestion.
  - [ ] Reason stated.
  - [ ] Dismiss remembered.
  - [ ] No auto create.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRK-003 Annotation color and tag sets
- **Parent / sub-features:** TRK-001.
- **What it does:** Users define a small set of highlight colors with names and meanings.
- **Rules and edge cases:**
  1. Up to 6 colors.
  2. Each has a name and short meaning.
  3. Defaults are provided with names.
  4. Changing a name updates the list.
  5. Deleting a color asks what to do with marks.
  6. Names are used in export.
- **Data:** `color_sets`, migration `073` (placeholder).
- **API and events:** none.
- **UI:** a color manager.
- **Repo placement:** `packages/core/src/reading/color-sets.ts` (new), tests `packages/core/tests/color-sets.test.ts` (new)
- **Dependencies:** ['ARV-002']
- **Acceptance:**
  - [ ] Max 6.
  - [ ] Names required.
  - [ ] Delete asks.
  - [ ] Export uses names.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** default names exist in both languages.

### TRK-004 Typed text boxes on pages
- **Parent / sub-features:** TRK-001.
- **What it does:** Text boxes can be placed on PDFs and ink pages with font size, color and alignment.
- **Rules and edge cases:**
  1. Boxes sit above ink in the stack (LYR-001).
  2. Fonts are system fonts only.
  3. Resize by handle or numeric fields.
  4. Text is real text and searchable.
  5. Edit by double tap or Enter.
  6. Boxes export as text in PDF overlays.
- **Data:** object rows.
- **API and events:** event `ink.textbox_added`.
- **UI:** a text tool.
- **Repo placement:** `packages/core/src/reading/textbox.ts` (new), tests `packages/core/tests/textbox.test.ts` (new)
- **Dependencies:** ['LYR-001', 'INX-002']
- **Acceptance:**
  - [ ] Above ink.
  - [ ] Searchable text.
  - [ ] Numeric resize.
  - [ ] Exports as text.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** text boxes take the paragraph direction; alignment start follows direction.

### TRK-005 Stamps and stickers
- **Parent / sub-features:** TRK-001.
- **What it does:** A small set of stamps (check, question, star, arrow) can be placed on pages.
- **Rules and edge cases:**
  1. Stamps are vector shapes shipped with the app.
  2. Each has a name for screen readers.
  3. Size and color change like shapes.
  4. Stamps are objects in the stack.
  5. No third party sticker packs.
  6. Export draws them in vector.
- **Data:** object rows.
- **API and events:** none.
- **UI:** a stamp palette.
- **Repo placement:** `packages/core/src/reading/stamps.ts` (new), tests `packages/core/tests/stamps.test.ts` (new)
- **Dependencies:** ['LYR-001']
- **Acceptance:**
  - [ ] Four stamps.
  - [ ] Named.
  - [ ] Vector export.
  - [ ] No packs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRK-006 Page templates for notes
- **Parent / sub-features:** TRK-001.
- **What it does:** Ink pages choose from blank, ruled, grid, dotted and Cornell layouts.
- **Rules and edge cases:**
  1. Templates are vector.
  2. Spacing options: 5, 7 and 10 mm (proposal).
  3. Template is the bottom layer and locked.
  4. Changing a template never moves ink.
  5. Template shows in export optionally.
  6. Arabic ruled pages start lines from the right edge.
- **Data:** page row.
- **API and events:** none.
- **UI:** a template picker.
- **Repo placement:** `packages/core/src/reading/page-templates.ts` (new), tests `packages/core/tests/page-templates.test.ts` (new)
- **Dependencies:** ['LYR-001']
- **Acceptance:**
  - [ ] Five templates.
  - [ ] Locked layer.
  - [ ] Ink unmoved.
  - [ ] Export option.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** margin lines for Cornell mirror on RTL pages.

### TRK-007 Annotation shortcuts for fast marking
- **Parent / sub-features:** TRK-001.
- **What it does:** Keys apply the last used color and kind to the selection in one action.
- **Rules and edge cases:**
  1. Key repeats the last highlight style.
  2. Number keys pick colors 1 to 6.
  3. Shortcuts come from the registry.
  4. Selection toolbar mirrors them.
  5. Undo is one step.
  6. Works with external keyboards on tablets.
- **Data:** none.
- **API and events:** none.
- **UI:** a toolbar.
- **Repo placement:** `packages/core/src/reading/fast-marking.ts` (new), tests `packages/core/tests/fast-marking.test.ts` (new)
- **Dependencies:** ['PSG-001', 'TRK-003']
- **Acceptance:**
  - [ ] Repeat key.
  - [ ] Number keys.
  - [ ] One undo.
  - [ ] Toolbar mirrors.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRK-008 Annotation conflicts across devices
- **Parent / sub-features:** TRK-001.
- **What it does:** Two devices annotating the same text merge both, and duplicates are flagged for cleanup.
- **Rules and edge cases:**
  1. Both marks are kept.
  2. Same range same color becomes one with a note.
  3. Edits conflicts keep both versions.
  4. Merge never loses ink.
  5. The list shows a conflict mark.
  6. Tests simulate two devices.
- **Data:** conflict rows.
- **API and events:** event `reading.annotation_conflict`.
- **UI:** a conflict mark.
- **Repo placement:** `packages/core/src/reading/annotation-conflicts.ts` (new), tests `packages/core/tests/annotation-conflicts.test.ts` (new)
- **Dependencies:** ['HND-004', 'ARV-007']
- **Acceptance:**
  - [ ] Both kept.
  - [ ] Duplicates flagged.
  - [ ] Ink never lost.
  - [ ] Tests exist.
- **Test plan:** two device test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
