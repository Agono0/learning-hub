# 05.18 Canvas templates and starters

Starting a canvas from a layout: built in starters, saving a canvas as a template, placeholders, and how a template applies. KNW-020 to 034 own the canvas surface and boards. This file owns templates for canvases.

Research: `../research/obsidian-inventory-02-canvas.md` (canvas files), `../research/miro-inventory-03.md` (board templates), `../research/tldraw-inventory-02.md` (shape templates). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/db/src/schema.ts` has `canvases` (line 1323). There is no template flag or template table for canvases.

### KNW-320 [ ] Built in canvas starters

- **Parent / sub-features:** parent KNW-320. Children .1 list, .2 content, .3 language.
- **What it does:** A short fixed list of starters gives a first layout.
- **Rules and edge cases:**
  1. Starters are blank, concept map, cause and effect, timeline, kanban, and cornell notes layout.
  2. A starter is data in the repo as JSON, never generated at run time.
  3. Each starter holds at most 40 nodes and shows labels as placeholders in light text.
  4. Placeholder text is replaced when the person types, and untouched placeholders are removed on export with a prompt.
  5. Each starter has a name, a one line description and a preview image generated from its data.
  6. Starters are available in English and Arabic, with the layout mirrored for Arabic.
  7. Starter data is versioned by a number in the file.
  8. A starter never uses licensed artwork.
- **Data:** starters in `packages/core/src/canvas/starters/*.json` (new); no table.
- **API and events:** none.
- **UI:** a starter picker with previews.
- **Repo placement:** `packages/core/src/canvas/starters/` (new).
- **Dependencies:** KNW-020.
- **Acceptance:**
  - [ ] Starters are static JSON.
  - [ ] Untouched placeholders prompt on export.
  - [ ] Arabic starters mirror.
- **Test plan:** schema validation of each starter; node count test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic starters are separate data files with right to left layout and Arabic labels.

### KNW-321 [ ] Save a canvas as a template

- **Parent / sub-features:** parent KNW-320. Children .1 copy, .2 drops, .3 name.
- **What it does:** A canvas can be saved as a reusable template.
- **Rules and edge cases:**
  1. Save copies nodes, edges, groups and styles.
  2. Embedded pages stay as links, and live embeds become placeholders marked replace me.
  3. Comments, history and sharing are not copied.
  4. The template stores the canvas viewport so it opens at the same view.
  5. Name defaults to the canvas name plus Template, with a numeric suffix on clash.
  6. A template over 500 nodes is refused with the limit stated.
  7. Templates live in the same list as page templates with a Canvas filter.
  8. The save is one action with a toast and no change to the source canvas.
- **Data:** uses `templates` with `kind` canvas (see PGS-261). New migration, number assigned at implementation.
- **API and events:** `POST /api/templates` with `{canvasId, kind:'canvas'}`; emits `template.created`.
- **UI:** a save action in the canvas menu.
- **Repo placement:** `apps/web/src/components/canvas/SaveCanvasTemplate.tsx` (new).
- **Dependencies:** KNW-320, PGS-261.
- **Acceptance:**
  - [ ] Live embeds become placeholders.
  - [ ] History is not copied.
  - [ ] Over 500 nodes is refused.
- **Test plan:** copy fidelity test; limit test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Names keep script.

### KNW-322 [ ] Apply a canvas template

- **Parent / sub-features:** parent KNW-320. Children .1 new, .2 merge, .3 position.
- **What it does:** A template starts a new canvas or is merged into an open one.
- **Rules and edge cases:**
  1. New canvas opens with the template at its saved viewport.
  2. Merge places the template nodes at the viewport center, selected, as one undo step.
  3. Ids of template nodes are regenerated on apply, so nothing clashes.
  4. Edges between merged nodes are kept; edges to nodes outside are not in a template.
  5. A merge that would place nodes beyond the canvas size limit is refused with the limit.
  6. Replace me placeholders are highlighted until filled, and a count shows in the toolbar.
  7. Applying never changes the template.
  8. An apply on a read only canvas is refused with the reason.
- **Data:** none new.
- **API and events:** `POST /api/canvases/[id]/apply-template`; emits `canvas.template.applied`.
- **UI:** a picker and a placeholder count.
- **Repo placement:** `apps/web/src/components/canvas/ApplyCanvasTemplate.tsx` (new).
- **Dependencies:** KNW-320, KNW-321.
- **Acceptance:**
  - [ ] Merge is one undo step.
  - [ ] Ids are regenerated.
  - [ ] Placeholders are counted.
- **Test plan:** id regeneration test; undo test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Merge places at the viewport center regardless of direction.

### KNW-323 [ ] Grid, snap and alignment in templates

- **Parent / sub-features:** parent KNW-320. Children .1 grid, .2 snap, .3 spacing.
- **What it does:** Templates carry layout rules so new nodes line up.
- **Rules and edge cases:**
  1. A template can set grid size from 8 to 64 px in steps of 8 and snap on or off.
  2. Node positions in starters are multiples of the grid size.
  3. A template can define a spacing token among tight, normal and loose with fixed pixel values.
  4. Auto layout of new nodes uses the spacing token.
  5. Changing the grid on a canvas does not move existing nodes.
  6. An align and distribute action is available for selections of 2 or more nodes.
  7. Snap threshold is 6 px and shows a guide line.
  8. Guides are hidden when reduced motion is set, replaced by a quick outline.
- **Data:** `canvases.grid_size`, `snap`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/canvases/[id]`.
- **UI:** grid and snap controls.
- **Repo placement:** `packages/core/src/canvas/layout.ts` (new).
- **Dependencies:** KNW-320.
- **Acceptance:**
  - [ ] Grid sizes are multiples of 8.
  - [ ] Existing nodes do not move.
  - [ ] Snap is 6 px.
- **Test plan:** snap test; align test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Alignment actions named by position, left and right swap labels to leading and trailing.

### KNW-324 [ ] Template sharing and import

- **Parent / sub-features:** parent KNW-320. Children .1 export, .2 import, .3 validate.
- **What it does:** A canvas template can be exported as a file and imported elsewhere.
- **Rules and edge cases:**
  1. Export writes a JSON file with a schema version, nodes, edges, styles and a checksum.
  2. Import validates the schema version and the checksum and refuses unknown versions.
  3. Import refuses files over 5 MB and templates over 500 nodes.
  4. Embedded content is never fetched at import; it is a placeholder.
  5. Imported templates are personal until promoted.
  6. An imported file with script text in labels shows the text only, since labels are plain text.
  7. Import lists any dropped fields.
  8. The file name uses the template name with a safe ASCII fallback.
- **Data:** none new.
- **API and events:** `POST /api/templates/import`; emits `template.imported`.
- **UI:** an import dialog.
- **Repo placement:** `packages/core/src/canvas/template-io.ts` (new).
- **Dependencies:** KNW-320.
- **Acceptance:**
  - [ ] Checksum is verified.
  - [ ] Files over 5 MB are refused.
  - [ ] Dropped fields are listed.
- **Test plan:** schema test; checksum test; size test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** JSON is UTF-8; labels keep script.

### KNW-325 [ ] Canvas starter accessibility

- **Parent / sub-features:** parent KNW-320. Children .1 order, .2 labels, .3 keyboard.
- **What it does:** A starter is usable without a pointer and readable by assistive technology.
- **Rules and edge cases:**
  1. Every starter defines a reading order of its nodes.
  2. Each node has an accessible name from its label or placeholder text.
  3. Edges are exposed as a list of connections: from, to, and the edge label.
  4. Keyboard Tab visits nodes in the reading order and arrow keys move a selected node by the grid.
  5. Enter edits the label of the focused node.
  6. A text outline view lists the canvas as nested list items.
  7. Color is never the only cue: group types use a label and a pattern.
  8. The outline view is available for every canvas, not only starters.
- **Data:** none.
- **API and events:** none.
- **UI:** an outline view toggle.
- **Repo placement:** `apps/web/src/components/canvas/CanvasOutline.tsx` (new).
- **Dependencies:** KNW-320.
- **Acceptance:**
  - [ ] Reading order exists in every starter.
  - [ ] Edges are listed.
  - [ ] Outline view works.
- **Test plan:** a11y tree test; keyboard test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Reading order of Arabic starters runs right to left and top to bottom.
