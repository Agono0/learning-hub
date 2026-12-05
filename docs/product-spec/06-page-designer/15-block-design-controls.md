# 06.15 Page designer: block level design controls

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts` (spacing and radius token families), `apps/web/app/globals.css` (token families `--color-hub-*`, `--ac-*`, `--clay-*`, `--bento-*`) and the block types described in DSG-020. Everything below is our design unless a Sources line says otherwise.

### DSG-1500 Spacing scale

- **Parent / sub-features:** child of DSG-020, children DSG-1500.1 (scale), DSG-1500.2 (application), DSG-1500.3 (custom)
- **What it does:** Block spacing uses one scale of eight steps, so padding and gaps stay consistent across pages without hand tuned pixel values.
- **Rules and edge cases:**
  - 1. Scale: 0, 2, 4, 8, 12, 16, 24, 32 in logical pixels, named `space-0` to `space-7`.
  - 2. Controls offer the eight steps only; there is no free number field for spacing.
  - 3. Padding and margin are set per side or as one value, and a per side value shows which step it uses.
  - 4. Nested blocks inherit the parent's gap unless overridden, and the override is shown as an exception in the panel.
  - 5. Spacing values are logical, so a mirrored layout uses the same numbers.
  - 6. Print uses the same scale but caps at 24 to avoid wasted paper.
  - 7. A page that mixes more than three gap values in one section shows a lint warning, not an error.
- **Data:** block `spacing` with step ids.
- **API and events:** none.
- **UI:** a step picker with a visual scale and a per side toggle.
- **Repo placement:** block style panel, core `packages/core/src/pages/spacing.ts` (new).
- **Dependencies:** DSG-020, DSG-901.
- **Acceptance:**
  - [ ] Only the eight steps are selectable.
  - [ ] Per side values show their step.
  - [ ] Inherited gaps are distinguished from overrides.
  - [ ] Print cap applied.
- **Test plan:** unit (inheritance resolution), UI (per side toggle), visual (mixed gaps warning).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/design-tokens/index.ts` defines spacing tokens; block level spacing controls are not confirmed.
- **Arabic and RTL:** Logical values mean the same numbers in both directions; the panel mirrors.

### DSG-1501 Radius and corner controls

- **Parent / sub-features:** child of DSG-1500, children DSG-1501.1 (scale), DSG-1501.2 (per corner), DSG-1501.3 (clipping)
- **What it does:** Corners use a four step radius scale, can be set per corner, and never clip content or focus rings.
- **Rules and edge cases:**
  - 1. Scale: none, small (4), medium (8), large (16), plus a pill option for full rounding.
  - 2. Per corner control is available and shows which corners differ from the uniform value.
  - 3. A radius larger than half the shorter side is clamped and the panel says so.
  - 4. Content inside a rounded block is clipped only when the block sets overflow hidden; images are clipped, text is not.
  - 5. Focus rings inside a rounded block follow the radius and stay visible.
  - 6. Radius is capped at 16 for print so a rounded corner does not look broken on paper.
  - 7. A nested block's radius never exceeds its parent's by more than one step, to avoid a spiky look; the panel warns.
- **Data:** block `radius` with uniform and per corner values.
- **API and events:** none.
- **UI:** a corner control with four inputs and a uniform toggle.
- **Repo placement:** block style panel.
- **Dependencies:** DSG-1500.
- **Acceptance:**
  - [ ] Clamping is applied and explained.
  - [ ] Text is never clipped by a radius.
  - [ ] Focus rings stay visible.
  - [ ] Print cap applied.
- **Test plan:** visual (nested radii, focus ring inside), unit (clamping).
- **Sources:** our design.
- **Baseline:** `[ ]` no radius controls.
- **Arabic and RTL:** Corners are physical, so they do not mirror; the panel mirrors its labels only.

### DSG-1502 Borders and dividers

- **Parent / sub-features:** child of DSG-1500, children DSG-1502.1 (widths), DSG-1502.2 (colors), DSG-1502.3 (dividers)
- **What it does:** Borders use three widths and theme border tokens, and dividers between blocks are a separate control rather than a border on one block.
- **Rules and edge cases:**
  - 1. Widths: hairline (1), medium (2), heavy (4); no other values.
  - 2. Colors come from border tokens only, so contrast is guaranteed by the theme (MKT-004).
  - 3. Per side control is available; a divider between two blocks belongs to the section, not to either block.
  - 4. A hairline border stays 1 device pixel on high density screens and never disappears.
  - 5. Borders count toward the block's box size and never shift content when toggled, because the space is reserved.
  - 6. In print, heavy borders are allowed but a block with borders on all four sides inside another bordered block warns about a box in a box.
  - 7. Dashed and dotted styles are not offered, because they read as placeholders.
- **Data:** block `border` with width token, color token, sides.
- **API and events:** none.
- **UI:** width and color pickers plus a side control.
- **Repo placement:** block style panel, section divider control.
- **Dependencies:** DSG-1500, MKT-004.
- **Acceptance:**
  - [ ] Only three widths.
  - [ ] Colors limited to border tokens.
  - [ ] No layout shift when toggling.
  - [ ] No dashed or dotted options.
- **Test plan:** visual (hairline on high density), UI (toggle borders without shift), print preview.
- **Sources:** our design.
- **Baseline:** `[ ]` no border controls.
- **Arabic and RTL:** Sides are logical (start and end) so they mirror; the panel uses start and end labels.

### DSG-1503 Elevation and shadow

- **Parent / sub-features:** child of DSG-1500, children DSG-1503.1 (levels), DSG-1503.2 (theme), DSG-1503.3 (performance)
- **What it does:** Blocks choose from three elevation levels whose shadows come from the theme, so depth looks consistent and stays cheap to render.
- **Rules and edge cases:**
  - 1. Levels: flat, raised (1 layer), floating (2 layers); no custom shadow input.
  - 2. Shadow values come from theme tokens, so a dark theme uses its own shadow treatment instead of a gray blur.
  - 3. A floating block inside a floating block is a lint warning, because depth becomes ambiguous.
  - 4. Elevation never changes on hover unless the block is interactive, and then only by one level.
  - 5. Shadows are removed in print and the block gets a hairline border instead, so the hierarchy survives on paper.
  - 6. At most 2 shadow layers per block (MKT-1005); a third is impossible through the UI.
  - 7. Reduced rendering mode (DSG-1406) drops shadows and keeps the border.
- **Data:** block `elevation` level.
- **API and events:** none.
- **UI:** a three option elevation picker with a preview.
- **Repo placement:** block style panel, token definitions.
- **Dependencies:** DSG-1500, MKT-1005.
- **Acceptance:**
  - [ ] Three levels only.
  - [ ] Shadows come from tokens.
  - [ ] Print replaces shadow with a border.
  - [ ] Nested floating warns.
- **Test plan:** visual (three levels in light and dark), print preview, performance (many floating blocks).
- **Sources:** our design.
- **Baseline:** `[ ]` no elevation controls.
- **Arabic and RTL:** Elevation is direction neutral; the picker mirrors.

### DSG-1504 Background and surface fills

- **Parent / sub-features:** child of DSG-1500, children DSG-1504.1 (fills), DSG-1504.2 (contrast), DSG-1504.3 (images)
- **What it does:** A block can take a surface fill, an accent tint or an image, with a contrast check on the text inside it.
- **Rules and edge cases:**
  - 1. Fills: surface, surface raised, accent tint at three strengths, and an image with a scrim.
  - 2. Accent tints are computed from the theme accent at fixed alpha steps, never a free color.
  - 3. Text contrast inside the block is checked against the effective fill and a failure blocks the save with the pair named.
  - 4. An image fill requires a scrim; the scrim opacity is derived from the image luminance as in AMB-1104.
  - 5. Image fills are capped at 2 MB and are stored with the page, not linked externally.
  - 6. A block with an image fill in print either prints the image at 200 dpi or drops to the surface fill, and the export dialog says which.
  - 7. Nested blocks inherit no fill; each block sets its own, so a tint never compounds.
- **Data:** block `fill` with type, token or image reference, scrim value.
- **API and events:** none.
- **UI:** a fill picker with a contrast readout and a scrim slider.
- **Repo placement:** block style panel, core contrast check.
- **Dependencies:** DSG-1500, MKT-004, AMB-1104.
- **Acceptance:**
  - [ ] No free color input.
  - [ ] Contrast failure blocks the save with the pair named.
  - [ ] Scrim is derived, not guessed.
  - [ ] Nested fills never compound.
- **Test plan:** unit (contrast over tint, scrim derivation), visual (nested blocks), print preview.
- **Sources:** our design.
- **Baseline:** `[ ]` no fill controls.
- **Arabic and RTL:** Image fills respect the block direction; scrim sampling covers the text area, which mirrors.

### DSG-1505 Typography controls per block

- **Parent / sub-features:** child of DSG-1500, children DSG-1505.1 (scale), DSG-1505.2 (weight), DSG-1505.3 (limits)
- **What it does:** A block can pick a text size step, a weight from the theme's two weights, and an alignment, and nothing else.
- **Rules and edge cases:**
  - 1. Size steps: 12, 14, 16, 18, 20, 24, 30, 36, 48; no free size input.
  - 2. Weights: regular and bold only, because themes ship two weights (MKT-605).
  - 3. Alignment: start, center, end; justified is not offered for short text and is allowed only on a block with more than 200 characters.
  - 4. Line height is derived from the size step and is not editable.
  - 5. A block cannot go below 12 px, and body text below 14 px triggers a lint warning.
  - 6. Arabic text gets a 10 percent larger line height automatically and the panel shows the adjusted value.
  - 7. Typography never changes the semantic level; a heading block keeps its heading level regardless of the size step.
- **Data:** block `type` with size step, weight, align.
- **API and events:** none.
- **UI:** three compact pickers with a live sample.
- **Repo placement:** block style panel.
- **Dependencies:** DSG-1500, DSG-200.
- **Acceptance:**
  - [ ] Fixed size steps.
  - [ ] Two weights only.
  - [ ] Justified gated by length.
  - [ ] Semantic level unchanged by size.
- **Test plan:** visual (all steps, Arabic line height), unit (alignment gating).
- **Sources:** our design.
- **Baseline:** `[~]` page level typography exists in `03-page-style-and-typography.md`; per block controls are not defined.
- **Arabic and RTL:** Alignment uses start and end so it mirrors; Arabic line height adjustment is automatic and shown.

### DSG-1506 Copying style between blocks

- **Parent / sub-features:** child of DSG-1500, children DSG-1506.1 (copy), DSG-1506.2 (paste), DSG-1506.3 (scope)
- **What it does:** A user can copy the design settings of one block and paste them onto others, without copying content or bindings.
- **Rules and edge cases:**
  - 1. Copy takes spacing, radius, border, elevation, fill and typography only.
  - 2. Paste never copies content, widget bindings, or the block type.
  - 3. Paste applies only settings the target block supports; unsupported ones are listed as skipped.
  - 4. Multi select paste applies to every selected block in one action, undoable as one step.
  - 5. Copy is available from the block menu and a keyboard shortcut; the copied style persists until replaced or the page is closed.
  - 6. Pasting a style that would fail contrast on the target block's fill is refused with the failing pair.
  - 7. Style copying works across pages in the same session, and the panel says the source page name.
- **Data:** clipboard style object in memory.
- **API and events:** none.
- **UI:** copy and paste style entries in the block menu.
- **Repo placement:** block menu, style application module.
- **Dependencies:** DSG-1500, DSG-1504.
- **Acceptance:**
  - [ ] Content and bindings never copied.
  - [ ] Unsupported settings skipped and listed.
  - [ ] Multi paste is one undo step.
  - [ ] Contrast failure refused.
- **Test plan:** unit (supported setting matrix), UI (multi paste and undo).
- **Sources:** our design.
- **Baseline:** `[ ]` no style copying.
- **Arabic and RTL:** Copied styles are logical values, so they apply correctly in both directions.
