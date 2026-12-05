# 07.02 Design marketplace: token registry, derivation and contrast

**Status:** reachable - `apps/web/app/layout.tsx` exists and the import graph reaches it; `packages/core/tests/design-systems-derive.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/globals.css` (six palettes and the token families `--color-hub-*`, `--ac-*`, `--clay-*`, `--bento-*`), `packages/core/src/design-tokens/index.ts` (sRGB and OKLab conversion, `mixOklab`, `parseColor`, `relativeLuminance`, `contrastRatio`, `assertAA`, `parseCssCustomProperties`, `collectVars`) and `apps/web/src/components/ThemeSync.tsx`. Entries below are our design unless a Sources line says otherwise.

## Registry

### MKT-100 Token name registry and drift test

- **Parent / sub-features:** child of MKT-001, children MKT-100.1 (registry file), MKT-100.2 (drift test), MKT-100.3 (deprecated names)
- **What it does:** One generated list names every CSS custom property a design system may set, with its type and bounds. A token added to `globals.css` without a registry entry fails CI, so the allowlist cannot silently fall behind the stylesheet.
- **Rules and edge cases:**
  - 1. The registry entry is `{ name, type: 'color'|'length'|'number'|'keyword', min?, max?, keywords?, deprecated? }`.
  - 2. The drift test parses `globals.css` with `parseCssCustomProperties`, compares the property set with the registry and fails on any addition or removal.
  - 3. A token may be marked deprecated with a replacement name; designs that use it still apply, and the editor offers a one click migration.
  - 4. Registry names are stable identifiers; renaming is a deprecation plus a new name, never an in place rename.
  - 5. Only tokens in the `--hub-*`, `--ac-*`, `--clay-*` and `--bento-*` families are themeable; layout tokens such as grid gaps are not.
  - 6. The registry is exported from the core package so the worker validates with the same list.
- **Data:** registry as a typed constant in `packages/core/src/design-systems/registry.ts`; no table.
- **API and events:** none; the worker imports the registry for publish validation.
- **UI:** the editor groups controls by registry family and shows a deprecated badge where relevant.
- **Repo placement:** core `packages/core/src/design-systems/registry.ts` (new), test `packages/core/tests/design-systems-registry.test.ts` (new, includes the drift check against `apps/web/app/globals.css`).
- **Dependencies:** MKT-001, MKT-002.
- **Acceptance:**
  - [ ] The drift test fails when a themeable property is added to `globals.css`.
  - [ ] Every registry entry has a type and, for colors, no bounds.
  - [ ] Deprecated names still apply and are labelled.
  - [ ] Worker and client validate with one shared list.
- **Test plan:** unit (drift test against a mutated CSS fixture), handler (publish with an unknown token), UI (deprecated badge).
- **Sources:** our design; existing color helpers in `packages/core/src/design-tokens/index.ts`.
- **Baseline:** `[~]` tokens exist in `globals.css`; there is no registry or drift test.
- **Arabic and RTL:** The registry is direction neutral; the editor renders token names LTR and their descriptions in the interface language.

### MKT-101 Seed inputs and derivation contract

- **Parent / sub-features:** child of MKT-002, children MKT-101.1 (seed set), MKT-101.2 (derivation order), MKT-101.3 (determinism)
- **What it does:** An author sets a small number of seeds (background, surface, text, accent, accent2, success, warning, danger) per mode, and a documented derivation produces every other token in a fixed order.
- **Rules and edge cases:**
  - 1. Seeds are required for background, surface, text and accent; the status seeds default from the accent hue when omitted.
  - 2. Derivation order is fixed: surfaces, borders, text levels, accent steps, status colors, focus ring, selection, mark tokens; a later step may read earlier results but never the reverse.
  - 3. Every derived token is a pure function of seeds and the derivation version, so the same input gives byte identical output across platforms.
  - 4. Seeds are stored in OKLCH so hue changes do not shift perceived lightness.
  - 5. A seed pair that cannot reach the contrast table is reported with the failing pair and the closest passing lightness, not silently corrected.
  - 6. Derivation version is stored with the design; a version bump re-derives on open and shows the diff before applying.
- **Data:** `DesignSystem.seeds` per mode plus `derivationVersion`; no table.
- **API and events:** none at derivation time.
- **UI:** eight seed pickers per mode with a hex and OKLCH input, and a "re-derive" action that previews the diff.
- **Repo placement:** core `packages/core/src/design-systems/derive.ts` (new), tests `packages/core/tests/design-systems-derive.test.ts` (new).
- **Dependencies:** MKT-001, MKT-002.
- **Acceptance:**
  - [ ] Derivation is deterministic across runs and platforms.
  - [ ] Missing status seeds derive from the accent hue.
  - [ ] Failing seeds report the failing pair.
  - [ ] A derivation version change shows a diff before applying.
- **Test plan:** unit (golden outputs for 20 seed sets), property test (5,000 random seeds), UI (re-derive diff).
- **Sources:** our design.
- **Baseline:** `[ ]` palettes are hand written blocks in `globals.css`; there is no derivation.
- **Arabic and RTL:** Seeds are direction neutral; the diff view lists token names LTR and descriptions in the interface language.

### MKT-102 Contrast pair table and gate

- **Parent / sub-features:** child of MKT-002, children MKT-102.1 (required pairs), MKT-102.2 (thresholds), MKT-102.3 (gate points)
- **What it does:** A fixed table names every foreground and background pair that must meet a ratio. The table is the single source for the editor badge, the publish gate and the runtime warning.
- **Rules and edge cases:**
  - 1. Body text and secondary text require 4.5:1; large text (24 px or 19 px bold and above) requires 3:1.
  - 2. UI component boundaries and the focus ring require 3:1 against both adjacent surfaces.
  - 3. Status colors used as text require 4.5:1; the same colors used as fills require 3:1 against the text drawn on them.
  - 4. The gate runs at three points: editor preview, publish (worker) and install (client), with identical code.
  - 5. A design that fails any required pair cannot be marked ready, published or installed as active; it can still be saved as a draft locally.
  - 6. The table is data, so adding a pair is a code change with a test, not a configuration option.
  - 7. Ratios are computed with `contrastRatio` from `packages/core/src/design-tokens`, not a second implementation.
- **Data:** pair table in `packages/core/src/design-systems/pairs.ts`.
- **API and events:** publish returns `contrast_report` with per pair results; install refuses an active apply on failure.
- **UI:** a contrast panel listing every pair with ratio and pass or fail, sortable by worst first.
- **Repo placement:** core `packages/core/src/design-systems/pairs.ts` (new), tests `packages/core/tests/design-systems-pairs.test.ts` (new), existing `tests/design-token-contrast.test.ts` extended to read the table.
- **Dependencies:** MKT-002, MKT-020, DSG-306.
- **Acceptance:**
  - [ ] Every pair in the table has a test fixture.
  - [ ] The same code runs in editor, worker and client.
  - [ ] Failing designs cannot be activated.
  - [ ] Worst first sorting matches the computed ratios.
- **Test plan:** unit (table coverage), handler (publish with a failing pair), UI (panel with a failing design).
- **Sources:** our design; WCAG 2.2 contrast minimums as the external rule.
- **Baseline:** `[~]` contrast tests exist for the built-in palettes only; there is no pair table for user designs.
- **Arabic and RTL:** The panel labels are translated; token names stay LTR, and Arabic sample text is used in the preview so shaping does not change the measured ratio.

## Tokens beyond color

### MKT-103 Radius, density and elevation tokens

- **Parent / sub-features:** child of MKT-001, children MKT-103.1 (radius scale), MKT-103.2 (density), MKT-103.3 (elevation)
- **What it does:** A design picks a radius scale, a density and an elevation style, and the derivation produces the corresponding `--clay-*` and surface shadow tokens within fixed bounds.
- **Rules and edge cases:**
  - 1. Radius is one of sharp (0), soft (6 px), round (12 px) or clay (16 px), scaled by a single multiplier so all radii stay proportional.
  - 2. Radius values are clamped to 0 to 24 px; a design cannot produce a fully rounded 100 px card that breaks layout.
  - 3. Density sets spacing multipliers of 0.8, 1.0 and 1.25 and never changes font size (DSG-205).
  - 4. Elevation is one of flat, subtle or layered, and produces at most three shadow tokens with a fixed alpha range.
  - 5. Shadows are expressed as full box-shadow values from tokens, never as arbitrary strings.
  - 6. Bounds are enforced in the schema and again in the CSS generator.
- **Data:** `DesignSystem.shape` and `DesignSystem.elevation`; allowlisted values.
- **API and events:** none.
- **UI:** four radius previews, three density previews and three elevation previews on a real card.
- **Repo placement:** core `packages/core/src/design-systems/shape.ts` (new), tests `packages/core/tests/design-systems-shape.test.ts` (new).
- **Dependencies:** MKT-001, DSG-205.
- **Acceptance:**
  - [ ] Radius is clamped and proportional.
  - [ ] Density never changes font size.
  - [ ] At most three shadow tokens are produced.
  - [ ] No arbitrary CSS strings pass validation.
- **Test plan:** unit (bounds and proportionality), visual (card at each radius and elevation).
- **Sources:** our design.
- **Baseline:** `[~]` `--clay-radius` and `--clay-shadow` tokens exist in `globals.css`; they are not themeable by users.
- **Arabic and RTL:** Shape tokens are direction neutral; preview cards mirror so the sample text starts on the reading side.

### MKT-104 Typography tokens and font keys

- **Parent / sub-features:** child of MKT-004, children MKT-104.1 (font keys), MKT-104.2 (scale tokens), MKT-104.3 (Arabic pairing)
- **What it does:** A design references font keys from the bundled registry and a scale, and the generator emits font family and size tokens. No design carries a font URL.
- **Rules and edge cases:**
  - 1. Font keys are stable ids; a design that names an unknown key fails validation with the key name.
  - 2. Every Latin pairing must declare an Arabic counterpart, and the generator emits both in the family stack.
  - 3. Scale steps are computed from the body size with one ratio; a design cannot set heading sizes individually.
  - 4. Font weights are limited to the four bundled weights (400, 500, 600, 700) so loading stays small.
  - 5. The generator emits `font-family` and `font-size` tokens only; line height stays a page setting (DSG-202).
  - 6. A design that requires a font the device has not cached renders with the fallback stack and loads the font in the background.
- **Data:** `DesignSystem.type` with `{ display, body, mono, arabicDisplay, arabicBody, scale, bodySize }`.
- **API and events:** none.
- **UI:** pairing picker with a live Latin and Arabic sample, and a weight check that shows which weights the pairing needs.
- **Repo placement:** core `packages/core/src/design-systems/type.ts` (new), registry shared with `packages/core/src/fonts/registry.ts` (new).
- **Dependencies:** MKT-001, DSG-201.
- **Acceptance:**
  - [ ] Unknown font keys fail validation with the key.
  - [ ] Arabic counterparts are required and emitted.
  - [ ] Only four weights are allowed.
  - [ ] Fallback renders before the font loads.
- **Test plan:** unit (validation and stack generation), visual (Arabic and Latin samples), performance (font loading on first paint).
- **Sources:** our design.
- **Baseline:** `[ ]` one font stack in `apps/web/app/layout.tsx`.
- **Arabic and RTL:** Arabic faces are first class in the pairing model, and the sample renders in the design's declared direction.

### MKT-105 Isolated preview and apply boundary

- **Parent / sub-features:** child of MKT-003, children MKT-105.1 (preview root), MKT-105.2 (try mode), MKT-105.3 (apply and revert)
- **What it does:** A design is previewed inside a container that owns its own variables, so the app chrome never changes while the user is editing or trying a design.
- **Rules and edge cases:**
  - 1. The preview root sets variables on a scoped element, and every child reads them; nothing is written to `documentElement`.
  - 2. Try mode applies a design for 60 seconds with a countdown and a revert button, and never persists it.
  - 3. Applying writes one `<style id="lh-design">` element built from the allowlist and removes it on revert.
  - 4. A revert always restores the previous design id from local storage, even if the new design breaks rendering, through a `?theme=reset` escape.
  - 5. Two surfaces can preview different designs at once without leaking variables between them.
  - 6. First paint uses the last applied design from the init script, so there is no flash of the default palette.
- **Data:** active design id in local storage per device; preview state in component memory.
- **API and events:** client events `design.try.started`, `design.applied`, `design.reverted`.
- **UI:** a preview frame with a device width switch, and a Try bar with the countdown and Revert.
- **Repo placement:** `apps/web/src/components/design/PreviewRoot.tsx` (new), `apps/web/src/components/design/TryBar.tsx` (new), generator in `packages/core/src/design-systems/css.ts` (new).
- **Dependencies:** MKT-003, MKT-010.
- **Acceptance:**
  - [ ] Preview never writes to `documentElement`.
  - [ ] Try mode expires and reverts on its own.
  - [ ] Revert works even with a broken design.
  - [ ] No flash on first paint.
- **Test plan:** unit (CSS generation scope), UI (try and revert, two previews), visual (first paint capture).
- **Sources:** our design; existing `ThemeSync.tsx` switching behavior.
- **Baseline:** `[~]` `ThemeSync.tsx` switches palettes by theme attribute; there is no scoped preview.
- **Arabic and RTL:** The preview frame offers both directions and both digit systems, so an author sees the design as Arabic users will.

### MKT-106 Per-surface design override

- **Parent / sub-features:** child of DSG-050, children MKT-106.1 (scoped override), MKT-106.2 (contrast gate per surface), MKT-106.3 (override listing)
- **What it does:** A layout, a page header or an ambient scene can pin a design that differs from the app theme, applied only inside that surface.
- **Rules and edge cases:**
  - 1. The override sets variables on the surface root and inherits everything it does not set from the app theme.
  - 2. The contrast gate runs against the merged result, not the override alone, so an inherited pair cannot fail unnoticed.
  - 3. At most one override per surface; nested surfaces inherit the nearest override.
  - 4. Removing the override restores the app theme without a reload.
  - 5. The settings page lists every surface with an override and offers a one click clear.
  - 6. Overrides are stored by design id and version so a later design update does not change an approved surface silently.
- **Data:** `layouts.theme_ref`, `pages.style.theme_ref`, `scenes.theme_ref` with `{ id, version }`.
- **API and events:** layout and page save routes; event `surface.theme.changed`.
- **UI:** a "Theme" row in the surface settings with the current override and a Clear action.
- **Repo placement:** core `packages/core/src/design-systems/scope.ts` (new), component `apps/web/src/components/design/ThemeOverrideControl.tsx` (new).
- **Dependencies:** MKT-003, DSG-050, MKT-102.
- **Acceptance:**
  - [ ] Overrides never change the app chrome.
  - [ ] The gate checks the merged result.
  - [ ] Clearing needs no reload.
  - [ ] Pinned versions do not drift.
- **Test plan:** unit (merge and gate), UI (apply, clear, nested surfaces), visual (override inside a dark theme).
- **Sources:** our design.
- **Baseline:** `[ ]` no per surface theme.
- **Arabic and RTL:** An override may set direction aware tokens only through the shared tokens; the surface keeps its own direction setting.
