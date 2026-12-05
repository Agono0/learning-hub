# 06.03 Page designer: page style, typography and covers

**Status:** reachable - `apps/web/app/layout.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/globals.css` (six palettes: calm, forest, ocean, sunset, blossom, midnight, plus token families `--color-hub-*`, `--ac-*`, `--clay-*`), `apps/web/app/layout.tsx` (single font stack) and `apps/web/app/settings/page.tsx` (palette list). Entries below are our design unless a Sources line says otherwise.

## Page level style

### DSG-200 Page width and reading measure

- **Parent / sub-features:** child of DSG-020, children DSG-200.1 (width presets), DSG-200.2 (custom measure), DSG-200.3 (per block override)
- **What it does:** Each page picks a content width: narrow (about 45 characters), normal (about 65), wide (about 90) or full. The measure is expressed in characters, not pixels, so the same setting reads the same at every font size.
- **Rules and edge cases:**
  - 1. Width is stored as a preset key plus an optional custom character count between 40 and 140.
  - 2. The measure is computed from the current body font size and average character width for the active font, recomputed when either changes.
  - 3. Full width applies to the block area only; the page margin keeps a minimum of 16 px on phones and 32 px above 720 px.
  - 4. Tables, boards and galleries can opt out of the measure with a per block "wider than text" switch, capped at the viewport width.
  - 5. Code blocks and equations keep a horizontal scroll instead of wrapping below 60 characters.
  - 6. Width changes never reflow content into a different block order and never move a caret out of the block being edited.
  - 7. A page without an explicit width inherits the workspace default (DSG-206).
- **Data:** `pages.style json` with `{ width: 'narrow'|'normal'|'wide'|'full'|'custom', measure?: number }`, migration `040` (page style column), no new table.
- **API and events:** `PATCH /api/pages/:id/style` with the style patch; event `page.style.changed` with the changed keys.
- **UI:** Page menu, "Layout and width" with four previews and a slider for custom; the previews render real text, not lorem.
- **Repo placement:** core `packages/core/src/pages/style.ts` (new), handler `apps/web/src/server/handlers/pages/[id]/style/route.ts` (new), component `apps/web/src/components/pages/PageStyleMenu.tsx` (new), test `packages/core/tests/pages-style.test.ts` (new).
- **Dependencies:** BLK-001, DSG-206.
- **Acceptance:**
  - [ ] Measure is computed in characters and holds when font size changes.
  - [ ] Full width keeps the minimum page margin at every breakpoint.
  - [ ] A width change never alters block order.
  - [ ] Tables can opt out without exceeding viewport width.
- **Test plan:** unit (measure math per font and size), UI (four presets at three breakpoints), visual (screenshots of the same page at 320, 768 and 1440 px).
- **Sources:** our design; `../research/appflowy-inventory-11-settings.md` (document width setting exists there, idea input only).
- **Baseline:** `[ ]` notes pages render at one fixed width today.
- **Arabic and RTL:** The measure counts Arabic characters the same way; the block area aligns to the right in RTL and the minimum margin mirrors.

### DSG-201 Font pairing and type scale per page

- **Parent / sub-features:** child of DSG-020, children DSG-201.1 (pairing picker), DSG-201.2 (scale steps), DSG-201.3 (per block family)
- **What it does:** A page can choose a display font for headings and a body font, plus a type scale, without changing the app chrome. Choices come from the bundled font registry (MKT-004), never from a remote URL.
- **Rules and edge cases:**
  - 1. Pairings are listed as named sets (for example "Serif display with humanist sans") and each set guarantees an Arabic family for both roles.
  - 2. The scale is one of 1.125, 1.2 or 1.25 and produces heading sizes from the body size, so changing body size rescales headings.
  - 3. Body size ranges from 14 to 22 px in 1 px steps; below 16 px the app warns once that small text hurts reading on phones.
  - 4. A block may override its family (mono for code, serif for quotes) but not its size scale.
  - 5. Unknown font keys in stored data fall back to the default pairing and keep the unknown key on save, the same rule as BLK-001.
  - 6. Fonts load only the weights used on the page, and a page with no headings does not load the display face.
  - 7. Switching pairing never changes line count by more than the font metrics require; the caret and scroll position are preserved.
- **Data:** `pages.style` with `{ pairing: FontPairKey, scale: 1.125|1.2|1.25, bodySize: number }`.
- **API and events:** same style route as DSG-200; event `page.style.changed`.
- **UI:** a pairing list with a live sample of the page title and two lines of body text, in the page's current direction.
- **Repo placement:** core `packages/core/src/pages/typography.ts` (new), registry `packages/core/src/fonts/registry.ts` (new, shared with MKT-004), component `apps/web/src/components/pages/TypePairingPicker.tsx` (new), test `packages/core/tests/pages-typography.test.ts` (new).
- **Dependencies:** DSG-200, MKT-004.
- **Acceptance:**
  - [ ] Every pairing has an Arabic family for display and body.
  - [ ] Headings rescale when body size changes.
  - [ ] Only used weights load.
  - [ ] Unknown keys fall back without losing data.
- **Test plan:** unit (scale math, fallback), UI (pairing switch mid edit), visual (Arabic and Latin samples side by side).
- **Sources:** our design.
- **Baseline:** `[~]` one font stack in `apps/web/app/layout.tsx`; no per page typography.
- **Arabic and RTL:** Each pairing names an Arabic face explicitly, the sample renders in the page direction, and Arabic-Indic digits follow the locale rather than the font.

### DSG-202 Spacing, line height and paragraph rhythm

- **Parent / sub-features:** child of DSG-020, children DSG-202.1 (line height), DSG-202.2 (paragraph spacing), DSG-202.3 (list indentation)
- **What it does:** Line height, paragraph spacing, first line indent and list indentation are page options that apply to body text and can be reset to the workspace default.
- **Rules and edge cases:**
  - 1. Line height ranges from 1.2 to 2.0 in 0.05 steps; the default is 1.6.
  - 2. Paragraph spacing ranges from 0 to 1.5 times the body size; a value of 0 removes the gap and relies on indent instead.
  - 3. First line indent applies only when paragraph spacing is below 0.5 times the body size, so the two never fight.
  - 4. List indentation is 1.5 times the body size per level, capped at six levels.
  - 5. Headings keep a fixed ratio to body line height so a heading never sits tighter than the text below it.
  - 6. These values never apply inside code blocks, tables or the page title field.
  - 7. Changing line height keeps the reading position: the block under the viewport center stays under it.
- **Data:** `pages.style` with `{ lineHeight, paraSpacing, firstLineIndent: boolean, listIndent }`.
- **API and events:** style route as DSG-200.
- **UI:** sliders with numeric readouts and a reset link per row; the preview is the page itself in edit mode.
- **Repo placement:** core `packages/core/src/pages/spacing.ts` (new), component `apps/web/src/components/pages/SpacingControls.tsx` (new), test `packages/core/tests/pages-spacing.test.ts` (new).
- **Dependencies:** DSG-201.
- **Acceptance:**
  - [ ] Bounds are enforced in the schema and the controls.
  - [ ] Indent is ignored while paragraph spacing is large.
  - [ ] Code, tables and the title are unaffected.
  - [ ] Reading position is preserved on change.
- **Test plan:** unit (bounds and interaction of indent with spacing), UI (each control), visual (three combinations).
- **Sources:** our design.
- **Baseline:** `[ ]` none.
- **Arabic and RTL:** First line indent starts from the right in RTL, list markers sit on the right, and mixed direction paragraphs keep their own start edge.

### DSG-203 Cover images, icons and header style

- **Parent / sub-features:** child of DSG-020, children DSG-203.1 (cover picker), DSG-203.2 (reposition), DSG-203.3 (header styles), DSG-203.4 (removal and fallbacks)
- **What it does:** A page can have a cover from a bundled set, a gradient, or an image the user uploads, with a draggable focal point, plus an icon and one of three header styles (full cover, banner strip, none).
- **Rules and edge cases:**
  - 1. Cover height is fixed per header style (180, 96 or 0 px at normal density) so the layout above the title is stable.
  - 2. Reposition stores a focal point as two percentages, not a pixel offset, so the framing survives resizing.
  - 3. Uploads are re-encoded to WebP, capped at 2560 px on the long edge and 1.5 MB after encoding; larger files are refused with the size shown.
  - 4. Covers from the bundled set are original or CC0 and recorded in a credits file checked in CI.
  - 5. Removing a cover restores the previous header height and keeps the icon.
  - 6. A missing cover file falls back to a gradient derived from the page accent, never a broken image icon.
  - 7. Covers are decorative: they are skipped by screen readers and never carry required text.
- **Data:** `pages.cover json` with `{ kind: 'none'|'color'|'gradient'|'image', ref?, focal?: {x,y}, style: 'full'|'banner'|'none' }`, `pages.icon text`; assets stored by hash in the asset table used by BLK-056.
- **API and events:** `POST /api/pages/:id/cover` (upload), `PATCH /api/pages/:id/style` (choice and focal point); events `page.cover.changed`.
- **UI:** cover picker with tabs (Bundled, Gradient, Upload), drag to reposition, Remove and Change cover in the page menu.
- **Repo placement:** core `packages/core/src/pages/cover.ts` (new), handler `apps/web/src/server/handlers/pages/[id]/cover/route.ts` (new), component `apps/web/src/components/pages/PageCover.tsx` (new).
- **Dependencies:** BLK-056, DSG-020.
- **Acceptance:**
  - [ ] Focal point is stored as percentages.
  - [ ] Uploads respect the size and dimension caps with a clear refusal.
  - [ ] A missing asset falls back to a gradient.
  - [ ] Header height is stable for each style.
- **Test plan:** unit (focal point math and caps), handler (oversize upload returns 413 with limits), UI (reposition and removal), visual (three header styles at two densities).
- **Sources:** our design; `../research/appflowy-inventory-11-settings.md` (cover and icon exist there, idea input only).
- **Baseline:** `[ ]` no covers in notes pages.
- **Arabic and RTL:** The cover is direction neutral, the icon sits on the reading side of the title, and the reposition drag is not mirrored because it acts on the image, not on text.

### DSG-204 Properties panel placement

- **Parent / sub-features:** child of DSG-020, children DSG-204.1 (top), DSG-204.2 (side), DSG-204.3 (hidden), DSG-204.4 (inline chips)
- **What it does:** For pages that carry properties (a page inside a database), the properties block sits at the top, in a side column, hidden behind a button, or as inline chips under the title.
- **Rules and edge cases:**
  - 1. The default is top for pages with up to six visible properties and side for pages with more.
  - 2. Side placement requires a viewport of at least 900 px; below that the panel moves to the top without changing the stored setting.
  - 3. Hidden placement still allows editing through the properties button and shows a count badge of filled properties.
  - 4. Inline chips show only the properties the user pins and truncate values after 40 characters with a title tooltip.
  - 5. A property removed from the database disappears from every placement without an error.
  - 6. Placement is per page and overrides the database view default.
- **Data:** `pages.style` with `{ properties: 'top'|'side'|'hidden'|'chips', pinnedProperties: string[] }`.
- **API and events:** style route as DSG-200; event `page.style.changed`.
- **UI:** a segmented control in the page menu with four small diagrams; the side panel is resizable between 240 and 360 px.
- **Repo placement:** component `apps/web/src/components/pages/PropertiesPanel.tsx` (new), core `packages/core/src/pages/properties.ts` (new), test `packages/core/tests/pages-properties.test.ts` (new).
- **Dependencies:** DBS-003, DSG-020.
- **Acceptance:**
  - [ ] Narrow viewports never break the layout.
  - [ ] Hidden placement keeps editing reachable.
  - [ ] Removed properties vanish cleanly.
  - [ ] Pin order is preserved.
- **Test plan:** unit (placement resolution by width), UI (each placement, property removal), visual (side panel at 900 and 1440 px).
- **Sources:** our design.
- **Baseline:** `[ ]` no properties panel on notes pages.
- **Arabic and RTL:** The side panel sits on the left in RTL, property names align to the reading side, and chips wrap from the right.

### DSG-205 Density for designed surfaces

- **Parent / sub-features:** child of DSG-050, children DSG-205.1 (density values), DSG-205.2 (per surface override), DSG-205.3 (interaction with touch)
- **What it does:** A layout or page header can set density (compact, comfortable, spacious) that changes row height, gaps and padding without changing font size.
- **Rules and edge cases:**
  - 1. Density maps to fixed multipliers: 0.8, 1.0 and 1.25 applied to spacing tokens only.
  - 2. Font size is never scaled by density, so text stays legible at every setting.
  - 3. On coarse pointers density is forced to comfortable, with a note explaining why.
  - 4. Density applies through scoped variables on the surface root (DSG-050) and leaves the app chrome alone.
  - 5. A widget that declares a fixed pixel height ignores density and says so in its settings panel.
  - 6. Density changes do not alter stored grid positions, only rendered heights.
- **Data:** `layouts.density text` and `pages.style.density`, allowlisted values only.
- **API and events:** layout save route; event `layout.density.changed`.
- **UI:** three radio cards with previews of a widget row at each density.
- **Repo placement:** core `packages/core/src/designer/density.ts` (new), component `apps/web/src/components/designer/DensityControl.tsx` (new).
- **Dependencies:** DSG-050, DSG-002.
- **Acceptance:**
  - [ ] Density never changes font size.
  - [ ] Touch devices render comfortable regardless of stored value.
  - [ ] Grid positions are unchanged by density.
  - [ ] Fixed height widgets are exempt and labelled.
- **Test plan:** unit (multiplier math), UI (switch density with a running timer widget), visual (three densities).
- **Sources:** our design.
- **Baseline:** `[ ]` none.
- **Arabic and RTL:** Density is direction neutral; the preview cards mirror so the sample text starts on the reading side.

### DSG-206 Workspace style defaults and inheritance

- **Parent / sub-features:** child of DSG-020, children DSG-206.1 (defaults set), DSG-206.2 (inheritance resolution), DSG-206.3 (bulk reset)
- **What it does:** The workspace can define default page style (width, pairing, scale, spacing, properties placement, density). New pages start from those defaults, and existing pages that never set an option follow changes to it.
- **Rules and edge cases:**
  - 1. A page stores only the options it set explicitly; unset options resolve to the workspace default at read time.
  - 2. Changing a workspace default updates pages that never set that option and leaves explicit page choices alone.
  - 3. The page menu marks inherited values with an "inherited" note and offers "Use workspace value" to clear an override.
  - 4. Bulk reset restores every page in the workspace to inheritance after a confirmation that counts the affected pages.
  - 5. Defaults are validated with the same schema as page styles, so a bad default cannot be saved.
  - 6. Defaults are stored per workspace and synced; they are not a per device setting.
- **Data:** `workspaces.settings json` with `pageStyleDefaults`; no new table.
- **API and events:** `PATCH /api/workspace/settings`; event `workspace.settings.changed` with the changed keys.
- **UI:** Settings, Appearance, "Page defaults" with the same controls as the page menu plus a preview page.
- **Repo placement:** core `packages/core/src/pages/defaults.ts` (new), handler `apps/web/src/server/handlers/workspace/settings/route.ts` (new), page `apps/web/app/settings/page.tsx` (section added).
- **Dependencies:** DSG-200 to DSG-205, PRM-003.
- **Acceptance:**
  - [ ] Inheritance is resolved at read time, not copied at page creation.
  - [ ] Explicit page choices survive default changes.
  - [ ] Clearing an override restores the default immediately.
  - [ ] Bulk reset reports the page count before acting.
- **Test plan:** unit (resolution order), handler (validation of defaults), UI (change default with two pages, one overriding).
- **Sources:** our design.
- **Baseline:** `[ ]` no page style settings anywhere.
- **Arabic and RTL:** Defaults include the page direction preference; the settings preview mirrors with the selected direction.

### DSG-207 Style export and import for pages

- **Parent / sub-features:** child of DSG-060, children DSG-207.1 (style only export), DSG-207.2 (style in page template), DSG-207.3 (version migration)
- **What it does:** A page's style block can be exported as a small JSON fragment, imported onto another page, and carried inside a page template (DSG-021), with version checks and a preview.
- **Rules and edge cases:**
  - 1. Style export writes only allowlisted keys and never includes content, property values or assets.
  - 2. Import validates against the current schema, reports unknown keys, and applies nothing until the user confirms.
  - 3. A style from a newer schema version is accepted with unknown keys preserved on the page, the same rule as DSG-001.
  - 4. Cover references that point to assets not present are dropped with a note, and the page keeps its own cover.
  - 5. Importing onto a page inside a database keeps the properties placement compatible with the view default and warns when it conflicts.
  - 6. Style import is one history entry so it can be undone in edit mode.
- **Data:** fragment `{ v, style }` under 8 KB; no new table.
- **API and events:** client only, plus `POST /api/pages/:id/style/import` for server-side validation when the fragment arrives through a template.
- **UI:** "Copy style" and "Paste style" in the page menu, and an import dialog that lists the keys that will change.
- **Repo placement:** core `packages/core/src/pages/style-codec.ts` (new), test `packages/core/tests/pages-style-codec.test.ts` (new).
- **Dependencies:** DSG-001, DSG-021, DSG-060.
- **Acceptance:**
  - [ ] Export contains no content and no asset data.
  - [ ] Import is previewed and undoable.
  - [ ] Missing cover assets degrade cleanly.
  - [ ] Newer versions preserve unknown keys.
- **Test plan:** unit (round trip and version handling), UI (paste onto a database page), manual script (import a style from another workspace).
- **Sources:** our design.
- **Baseline:** `[ ]` none.
- **Arabic and RTL:** Exported fragments record the direction preference explicitly, and import asks before changing direction on a page with Arabic content.
