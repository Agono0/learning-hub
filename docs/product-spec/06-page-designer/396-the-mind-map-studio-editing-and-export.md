# 06.396 Page designer: the mind map studio, editing and export

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The studio is `InteractiveMindmapStudio` in `apps/web/src/components/InteractiveMindmapStudio.tsx`, opened from `apps/web/app/mindmap/page.tsx`, over `parseMarkdownOutline` and `calculateRadialLayout` in `packages/core/src/visual/index.ts`. The free board is DSG-39400 to DSG-39404.

### DSG-39600 An Active Node field that edits nothing

- **Parent / sub-features:** child of DSG-39400, children DSG-39600.1 (the field), DSG-39600.2 (the outline), DSG-39600.3 (limits)
- **What it does:** Records that picking a node fills a text field kept in `editingText` and that nothing writes it back, and sets the rule that a change in the field changes the node.
- **Rules and edge cases:**
  - 1. A change in the Active Node field rewrites that node's line in the outline and the map redraws with the new words.
  - 2. The line keeps its indent and its list marker.
  - 3. The app never shows a field that changes nothing.
  - 4. A text with a line break is refused or made into one line, by one stated rule.
  - 5. The node stays selected after its words change.
  - 6. An empty text is refused and the old words come back on leave.
  - 7. A test types in the field and reads the outline text.
- **Data:** the outline text, which is the only source of the map.
- **API and events:** none; the save call carries the outline.
- **UI:** the Active Node panel; states: editing.
- **Repo placement:** `apps/web/src/components/InteractiveMindmapStudio.tsx`.
- **Dependencies:** DSG-39400.
- **Acceptance:**
  - [ ] Field changes the node.
  - [ ] Indent and marker kept.
  - [ ] No dead field.
  - [ ] Line breaks handled.
  - [ ] Selection kept.
- **Test plan:** component test (select a node, type, read the textarea), manual script (rename a branch from the panel).
- **Sources:** `apps/web/src/components/InteractiveMindmapStudio.tsx`.
- **Baseline:** `[ ]` the input is `value={editingText} onChange={(e) => setEditingText(e.target.value)}` and `setMarkdown` is not called from it; `editingText` is set only in `handleNodeClick`, at commit 37105ab.
- **Arabic and RTL:** The field takes the direction of the text typed.

### DSG-39601 Add Branch that ignores the chosen node

- **Parent / sub-features:** child of DSG-39600, children DSG-39601.1 (the place), DSG-39601.2 (the depth), DSG-39601.3 (limits)
- **What it does:** Records that `handleAddChild` checks a node is selected and then appends one fixed line at the end of the outline, and sets that the new branch goes under the selected node.
- **Rules and edge cases:**
  - 1. The new line goes after the last line of the selected node's own branch, one level deeper than the node.
  - 2. The new branch is selected after it is added, with its field ready.
  - 3. The app never adds a branch at a place other than under the selected node.
  - 4. A node picked on the root adds a top level branch.
  - 5. The new words are New Concept Node, translated, and are selected for typing over.
  - 6. The outline gains exactly one line, and a final newline is kept as it was.
  - 7. A test adds under a middle node and finds the line after that node's last child.
- **Data:** the outline text.
- **API and events:** none.
- **UI:** the Active Node panel; states: branch added.
- **Repo placement:** `apps/web/src/components/InteractiveMindmapStudio.tsx` for `handleAddChild`.
- **Dependencies:** DSG-39600.
- **Acceptance:**
  - [ ] Under the chosen node.
  - [ ] One level deeper.
  - [ ] New branch selected.
  - [ ] Root adds top level.
  - [ ] One line added.
- **Test plan:** component test (select the second top level node, add, read the outline), manual script (add under a deep node).
- **Sources:** `apps/web/src/components/InteractiveMindmapStudio.tsx`, `packages/core/src/visual/index.ts`.
- **Baseline:** `[ ]` `handleAddChild` returns when `selectedNodeId` is empty and otherwise sets the outline to the old text plus a newline and the line `  - New Concept Node`, so every branch lands at depth 2 after the last line, under whichever node came last, at commit 37105ab.
- **Arabic and RTL:** The new words are translated.

### DSG-39602 Indent that the outline reader counts in characters

- **Parent / sub-features:** child of DSG-39600, children DSG-39602.1 (the indent), DSG-39602.2 (the ids), DSG-39602.3 (limits)
- **What it does:** Records that `parseMarkdownOutline` takes depth as `floor(indent / 2) + 1` over the raw count of leading characters, and gives each item a fresh id `node_N` by position.
- **Rules and edge cases:**
  - 1. A tab counts as one level and a run of spaces counts two to a level, and the spec states both.
  - 2. A line indented by a tab is not flattened to the top level.
  - 3. A heading line sets the title, and a second heading replaces the first, which the spec states.
  - 4. A line that is neither a heading nor a list line is left out of the map, and the studio shows a count of lines left out.
  - 5. An id depends on the item's place, so adding a line above a selected node moves its id, and the selection follows the node, not the id.
  - 6. The numbers 1. and 2. count as list markers, as the pattern allows.
  - 7. A test reads one outline written with tabs and one with two spaces and finds the same tree.
- **Data:** the parsed tree.
- **API and events:** none.
- **UI:** the outline editor; states: lines left out.
- **Repo placement:** `packages/core/src/visual/index.ts` for `parseMarkdownOutline`.
- **Dependencies:** DSG-39600.
- **Acceptance:**
  - [ ] Tab and space rules stated.
  - [ ] Tabs not flattened.
  - [ ] Headings stated.
  - [ ] Left-out lines counted.
  - [ ] Selection follows the node.
- **Test plan:** unit (the same outline with tabs and with spaces), manual script (type a tab outline and a plain line in the editor).
- **Sources:** `packages/core/src/visual/index.ts`, `apps/web/src/components/InteractiveMindmapStudio.tsx`.
- **Baseline:** `[x]` the list pattern is `/^(\s*)(?:[-*+]|\d+\.)\s+(.*)$/`, ids are `node_${autoId++}`, and the parent comes from a depth stack; `[ ]` `indent = match[1]!.length` counts a tab as one character, so a tab outline reads at depth 1, and `selectedNodeId` is a raw id kept across edits, at commit 37105ab.
- **Arabic and RTL:** Right to left text in a line is kept in the node.

### DSG-39603 An exported map that carries the pan and a thin file name

- **Parent / sub-features:** child of DSG-39600, children DSG-39603.1 (the picture), DSG-39603.2 (the name), DSG-39603.3 (limits)
- **What it does:** Records that SVG export serializes the element with the id `mindmap-svg-root` as it stands on screen and names the file from the title, and sets what the file holds.
- **Rules and edge cases:**
  - 1. The exported map is drawn at zoom 1 and no pan, whatever the screen shows.
  - 2. The file's view box fits the whole map with an even margin.
  - 3. A title that is empty gives the file name `mindmap.svg`, not `-mindmap.svg`.
  - 4. Characters a file name cannot hold are removed, and a title in another script keeps its letters.
  - 5. Two studios on one page do not share the id, so export reads the right one.
  - 6. The file carries a title element with the map's title for readers of the file.
  - 7. The object address made for the download is released after the click, as the code does now.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the SVG button.
- **Repo placement:** `apps/web/src/components/InteractiveMindmapStudio.tsx` for `handleExportSvg`.
- **Dependencies:** DSG-39600.
- **Acceptance:**
  - [ ] Neutral zoom and pan.
  - [ ] Whole map fits.
  - [ ] Empty title handled.
  - [ ] Safe file name.
  - [ ] Right element read.
- **Test plan:** component test (zoom, pan, export, read the transform), manual script (export with an empty title).
- **Sources:** `apps/web/src/components/InteractiveMindmapStudio.tsx`.
- **Baseline:** `[x]` the code revokes the object URL after `link.click()`; `[ ]` it reads `document.getElementById('mindmap-svg-root')` and serializes the element whose style carries `translate(...) scale(...)` from state, and the name is `${title.toLowerCase().replace(/\s+/g, '-')}-mindmap.svg`, at commit 37105ab.
- **Arabic and RTL:** The map keeps right to left text, and the file name keeps its script.

### DSG-39604 Limits of the mind map studio

- **Parent / sub-features:** child of DSG-39600, children DSG-39604.1 (the limits), DSG-39604.2 (the person), DSG-39604.3 (checks)
- **What it does:** Holds the limits for the studio, and what it leaves out.
- **Rules and edge cases:**
  - 1. Zoom is held between 40 and 200 percent by the buttons, and there is no wheel zoom, which the spec leaves to the board's rule in DSG-39403.
  - 2. Pan works with the mouse only, and touch and pen pan are added by using pointer events.
  - 3. A parse failure shows an empty map today, and the studio instead shows a short line that the outline could not be read.
  - 4. The layout is a fixed radial one at a radius of 180 around a 500 by 400 center, and a map with many branches may overlap, which the spec records.
  - 5. Card Miner shows the cards the map would make, and nothing is saved until the person chooses.
  - 6. The Save button shows only when the page passes a save function.
  - 7. A reader who reports a blank map finds the outline text and the parse state.
- **Data:** none stored here.
- **API and events:** none.
- **UI:** the studio.
- **Repo placement:** `apps/web/src/components/InteractiveMindmapStudio.tsx`.
- **Dependencies:** DSG-39600.
- **Acceptance:**
  - [ ] Zoom bounds stated.
  - [ ] Pointer pan.
  - [ ] Parse failure shown.
  - [ ] Overlap recorded.
  - [ ] Nothing saved unasked.
- **Test plan:** component test (an outline that throws), manual script (touch pan on a tablet).
- **Sources:** `apps/web/src/components/InteractiveMindmapStudio.tsx`.
- **Baseline:** `[x]` zoom uses `Math.min(2.0, z + 0.15)` and `Math.max(0.4, z - 0.15)`, and the `useMemo` parse is wrapped in a `try` that returns `{ title, nodes: [] }`; `[ ]` pan uses `onMouseDown`, `onMouseMove` and `onMouseUp` only, at commit 37105ab.
- **Arabic and RTL:** The control labels are translated.
