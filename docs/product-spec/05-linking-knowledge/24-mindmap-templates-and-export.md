# 05.24 Mind map templates and export

Mind maps built from a page outline: layouts, templates, branch styles, folding, and export. KNW-060 to 071 own the mind map and constellation base. This file owns templates, layout rules and export.

Research: `../research/obsidian-inventory-02-canvas.md` (node layouts), `../research/tldraw-inventory-02.md` (connectors and layout), `../research/audit-learning-ink.md` (mind maps in study). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No mind map code exists at this baseline. Canvas nodes and edges are the base objects.

### KNW-380 [ ] Map from outline

- **Parent / sub-features:** parent KNW-380. Children .1 build, .2 sync, .3 limits.
- **What it does:** A page outline becomes a mind map, and the two can stay in step.
- **Rules and edge cases:**
  1. Headings and list items become branches; the page title is the root.
  2. Depth is limited to 8 levels and deeper items are folded into the level 8 branch text.
  3. Sync mode keeps the map and the outline in step; edits in one show in the other within 1 second.
  4. Without sync the map is a one time copy.
  5. A branch label is limited to 120 characters; longer text is cut and the full text stays in the outline.
  6. A map holds up to 1000 branches.
  7. Links in outline items stay links in branch labels.
  8. Turning sync off asks confirmation and keeps both.
- **Data:** `mindmaps(id, page_id, root_block_id, sync, layout, template_id)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/mindmap`; emits `mindmap.created`.
- **UI:** a map view toggle.
- **Repo placement:** `apps/web/src/components/mindmap/MindMap.tsx` (new).
- **Dependencies:** KNW-060.
- **Acceptance:**
  - [ ] Depth is limited to 8.
  - [ ] Sync is within 1 second.
  - [ ] Max 1000 branches.
- **Test plan:** outline fixture; sync test.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our layout rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The root sits on the right in RTL maps with branches growing leftwards.

### KNW-381 [ ] Layouts

- **Parent / sub-features:** parent KNW-380. Children .1 radial, .2 tree, .3 logic.
- **What it does:** Three layouts arrange branches.
- **Rules and edge cases:**
  1. Radial places children around the root evenly, with a minimum angle of 8 degrees.
  2. Tree grows to one side, left to right or right to left by the direction setting.
  3. Logic places branches on both sides of the root, balanced by count.
  4. Layout is deterministic for the same input and seed.
  5. Manual moves of a branch are kept as offsets and survive relayout, with a reset action.
  6. Switching layout keeps offsets only for the tree and logic layouts.
  7. Layout runs in a worker above 300 branches.
  8. Spacing follows the canvas spacing token.
- **Data:** `mindmaps.layout`, offsets in `mindmap_offsets`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/mindmaps/[id]`.
- **UI:** a layout menu.
- **Repo placement:** `packages/core/src/mindmap/layout.ts` (new).
- **Dependencies:** KNW-380.
- **Acceptance:**
  - [ ] Layout is deterministic.
  - [ ] Offsets survive relayout.
  - [ ] Worker over 300.
- **Test plan:** layout fixtures per layout; offset test.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our layout rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Tree direction defaults to right to left in RTL interface language.

### KNW-382 [ ] Mind map templates

- **Parent / sub-features:** parent KNW-380. Children .1 built in, .2 own, .3 apply.
- **What it does:** Templates set layout, branch styles and a starter structure.
- **Rules and edge cases:**
  1. Built in templates are brainstorm, study topic, project plan and decision map.
  2. A template sets layout, color scheme, branch style and the first level of branches.
  3. A person saves their own template from a map as in KNW-321.
  4. Applying a template to a map with content keeps the content and changes only the styles.
  5. Applying to an empty page also inserts the starter branches.
  6. A template lists the style tokens it sets so a person sees what changes.
  7. Templates are available in English and Arabic.
  8. A template never changes the outline text.
- **Data:** uses `templates` with `kind` mindmap.
- **API and events:** `POST /api/mindmaps/[id]/apply-template`.
- **UI:** a template picker.
- **Repo placement:** `packages/core/src/mindmap/templates/` (new).
- **Dependencies:** KNW-380, KNW-321.
- **Acceptance:**
  - [ ] Applying keeps content.
  - [ ] Own templates save.
  - [ ] Text is unchanged.
- **Test plan:** apply test; style token test.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our layout rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic templates have Arabic starter labels.

### KNW-383 [ ] Branch styles

- **Parent / sub-features:** parent KNW-380. Children .1 shape, .2 color, .3 line.
- **What it does:** Branches have a small set of styles.
- **Rules and edge cases:**
  1. Shapes are pill, box, underline and none.
  2. Color comes from the 10 named colors, and a child inherits the parent unless set.
  3. Line styles are curve, elbow and straight, with widths 1 to 4 px.
  4. Text color is chosen to give at least 4.5 to 1 contrast on the branch fill.
  5. A branch can carry an icon from the built in set or one emoji.
  6. A branch can carry a note up to 500 characters shown on hover or focus.
  7. A branch can carry a link to a page.
  8. Style changes apply to a selection of branches at once.
- **Data:** `mindmap_nodes.style_json`.
- **API and events:** part of node patch.
- **UI:** a style bar.
- **Repo placement:** `apps/web/src/components/mindmap/BranchStyle.tsx` (new).
- **Dependencies:** KNW-380.
- **Acceptance:**
  - [ ] Contrast is at least 4.5 to 1.
  - [ ] Children inherit color.
  - [ ] Bulk styling works.
- **Test plan:** contrast test; inherit test.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our layout rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Icons sit at the leading side.

### KNW-384 [ ] Folding and focus

- **Parent / sub-features:** parent KNW-380. Children .1 fold, .2 focus, .3 keys.
- **What it does:** Branches can be folded and a branch can be shown alone.
- **Rules and edge cases:**
  1. A fold control on a branch hides its descendants and shows their count.
  2. Fold state is stored per person.
  3. Focus shows one branch and its descendants and fades the rest, with a Back action.
  4. A fold all and unfold all action exist for a level.
  5. Keyboard: Enter edits, Tab adds a child, Shift Tab adds a sibling, and Space folds.
  6. Arrow keys move between branches by structure, not by screen position.
  7. Fold changes announce the count.
  8. Search highlights matching branches and unfolds the path to them.
- **Data:** `mindmap_fold(user_id, node_id)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/mindmaps/[id]/fold`.
- **UI:** fold controls.
- **Repo placement:** `apps/web/src/components/mindmap/Fold.tsx` (new).
- **Dependencies:** KNW-380.
- **Acceptance:**
  - [ ] Fold is per person.
  - [ ] Arrows move by structure.
  - [ ] Search unfolds the path.
- **Test plan:** keyboard test; search test.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our layout rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arrow keys follow structure with left and right swapping in RTL.

### KNW-385 [ ] Mind map export

- **Parent / sub-features:** parent KNW-380. Children .1 image, .2 outline, .3 file.
- **What it does:** A map exports to image, outline text or an OPML file.
- **Rules and edge cases:**
  1. Image export writes PNG or SVG with a transparent or solid background.
  2. Outline export writes Markdown with one list level per depth.
  3. OPML export writes outline elements with text attributes and notes as a note attribute.
  4. Folded branches are included unless the person chooses visible only.
  5. Images and icons in branches are embedded or dropped with a note.
  6. The export dialog shows the branch count and file size estimate.
  7. Export runs in a worker above 500 branches.
  8. File names use the page title with a safe fallback.
- **Data:** none.
- **API and events:** `POST /api/mindmaps/[id]/export`; emits `mindmap.exported`.
- **UI:** an export dialog.
- **Repo placement:** `packages/core/src/mindmap/export.ts` (new).
- **Dependencies:** KNW-380.
- **Acceptance:**
  - [ ] OPML round trips.
  - [ ] Folded branches included by default.
  - [ ] Worker over 500.
- **Test plan:** OPML round trip; SVG test.
- **Sources:** `../research/audit-learning-ink.md` (behavior only); our layout rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** SVG embeds an Arabic capable font as outlines or a font reference with a fallback.
