# 07.11 Design marketplace: compatibility and forward rules

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/online-theme-package.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts` (token families and CSS custom property parsing), `apps/web/app/globals.css` (palette families) and `packages/core/src/online/index.ts` (`communityItemSchema`). Everything below is our design unless a Sources line says otherwise.

### MKT-1000 Which surfaces a theme covers

- **Parent / sub-features:** child of MKT-002, children MKT-1000.1 (surface list), MKT-1000.2 (partial), MKT-1000.3 (labels)
- **What it does:** A theme declares which surfaces it styles, and the marketplace shows that coverage so a user knows a theme covers pages but not the ambient screen.
- **Rules and edge cases:**
  - 1. Surfaces: app shell, pages and blocks, designer chrome, marketplace, ambient screen, printed documents.
  - 2. A theme declares a subset; an undeclared surface uses the neutral default, which is visible in the app.
  - 3. Coverage is shown as a small labelled list on the detail page, not as a score or percentage.
  - 4. A theme must declare the app shell surface; a theme covering only the ambient screen is refused, because it would look broken everywhere else.
  - 5. Partial coverage is stated in the theme's own description, and the field cannot be left empty.
  - 6. Coverage is validated at publish against the known surface list; an unknown surface name is a validation error.
  - 7. Adding a new surface to the app marks every theme as not covering it until the publisher updates, which is honest rather than implied.
- **Data:** `surfaces: SurfaceId[]` in the manifest.
- **API and events:** events `theme.package.rejected` with `unknownSurface`.
- **UI:** coverage list on the detail page and a surface picker in the theme editor.
- **Repo placement:** core `packages/core/src/online/theme-package.ts` (new), theme detail page.
- **Dependencies:** MKT-700, MKT-100.
- **Acceptance:**
  - [ ] Unknown surfaces rejected.
  - [ ] App shell required.
  - [ ] Undeclared surfaces fall back to neutral and look correct.
  - [ ] Coverage is shown as labels, not a score.
- **Test plan:** unit (surface validation), visual (theme with pages only, check the ambient screen), UI (coverage list).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/design-tokens/index.ts` and `apps/web/app/globals.css` define the token families a theme targets; a surface declaration does not exist.
- **Arabic and RTL:** Coverage labels are translated; the list mirrors.

### MKT-1001 Token forward compatibility

- **Parent / sub-features:** child of MKT-1000, children MKT-1001.1 (unknown tokens), MKT-1001.2 (missing tokens), MKT-1001.3 (defaults)
- **What it does:** An older theme keeps working when the app adds new tokens, and a newer theme does not break an older app: unknown tokens are ignored, missing ones fall back.
- **Rules and edge cases:**
  - 1. A token the app does not know is ignored at load and recorded in a compatibility note the publisher can see after install on that app version.
  - 2. A token the theme does not provide falls back to the neutral default for that role, never to an arbitrary value.
  - 3. The theme detail page lists which app versions it is compatible with, derived from the token families it uses.
  - 4. Installing a theme on an older app version than its declared minimum shows a warning with the missing families, and allows the install.
  - 5. The app never fails to render because of a theme; the worst case is neutral tokens for the affected role.
  - 6. Compatibility is computed from token names only, never from the theme's version string.
  - 7. The neutral defaults are versioned and never change value within a major app version.
- **Data:** token family list with first supported app version.
- **API and events:** events `theme.compat.warning`.
- **UI:** a compatibility line on the detail page and a warning at install.
- **Repo placement:** core `packages/core/src/design-tokens/compat.ts` (new).
- **Dependencies:** MKT-1000, MKT-706.
- **Acceptance:**
  - [ ] Unknown tokens never break rendering.
  - [ ] Missing tokens fall back to neutral.
  - [ ] Compatibility is name based.
  - [ ] Neutral defaults are stable within a major version.
- **Test plan:** unit (theme with unknown and missing tokens), visual (render both cases), handler (install on an older version).
- **Sources:** our design.
- **Baseline:** `[ ]` no compatibility layer.
- **Arabic and RTL:** Fallback defaults include the Arabic font stack; compatibility notes are translated.

### MKT-1002 Color space and gamut limits

- **Parent / sub-features:** child of MKT-1000, children MKT-1002.1 (space), MKT-1002.2 (out of gamut), MKT-1002.3 (fallback)
- **What it does:** Themes declare colors in OKLab so they render consistently across screens, and colors outside a display's gamut are mapped predictably instead of clipped at random.
- **Rules and edge cases:**
  - 1. Stored colors use OKLab components plus an sRGB fallback computed at publish.
  - 2. A color outside sRGB keeps its OKLab value and is rendered with the sRGB fallback on standard displays, with the wide gamut value used only when the display reports support.
  - 3. Gamut mapping reduces chroma while preserving lightness and hue, never clipping a channel.
  - 4. Contrast checks (MKT-004) run against the sRGB fallback, because that is what most users see.
  - 5. A theme that relies on wide gamut for its contrast must also pass with the fallback, or it fails validation.
  - 6. The publish dialog shows how many colors are outside sRGB and previews them side by side.
  - 7. Conversion code is shared with the screen renderer so the two never disagree.
- **Data:** token color objects with `oklab` and `srgb` fields.
- **API and events:** none.
- **UI:** an out of gamut count and a two column preview at publish.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` (extended with gamut mapping).
- **Dependencies:** MKT-1001, MKT-004.
- **Acceptance:**
  - [ ] Contrast is checked on the sRGB fallback.
  - [ ] Mapping preserves hue and lightness.
  - [ ] Out of gamut colors are counted and previewed.
  - [ ] One conversion implementation only.
- **Test plan:** unit (gamut mapping fixtures), visual (wide gamut and sRGB previews), handler (publish a theme failing only on fallback).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/design-tokens/index.ts` has OKLab conversion and `contrastRatio`; gamut mapping does not exist.
- **Arabic and RTL:** Colors are script neutral; the preview labels are translated.

### MKT-1003 Dark and light parity

- **Parent / sub-features:** child of MKT-1000, children MKT-1003.1 (pairs), MKT-1003.2 (missing mode), MKT-1003.3 (checks)
- **What it does:** A theme either ships both a light and a dark variant or states that it ships one, and the app respects that instead of inventing an inverted variant.
- **Rules and edge cases:**
  - 1. A theme declares `modes: ['light']`, `['dark']` or both.
  - 2. A single mode theme used in the other system mode shows a small notice the first time and keeps its own mode, rather than a generated inversion.
  - 3. Every declared mode must pass contrast checks independently.
  - 4. Print tokens are derived once per theme, from the light variant when both exist.
  - 5. A theme may declare the same palette for both modes, which is allowed and shown as such.
  - 6. Switching system mode switches theme variant within one frame with no flash of the wrong background.
  - 7. A missing mode never produces a half inverted UI; the whole app uses the theme's declared mode.
- **Data:** `modes` in the manifest, per mode token sets.
- **API and events:** none.
- **UI:** mode badges on the detail page and a first use notice.
- **Repo placement:** theme package module, theme store.
- **Dependencies:** MKT-1002, MKT-600.
- **Acceptance:**
  - [ ] No generated inversion anywhere.
  - [ ] Each mode passes contrast.
  - [ ] No flash when the system mode changes.
  - [ ] Print set derived once from light.
- **Test plan:** visual (system mode switch with a single mode theme), unit (print derivation source).
- **Sources:** our design.
- **Baseline:** `[x]` `apps/web/app/globals.css` defines light and dark palette families; theme mode declarations do not exist.
- **Arabic and RTL:** Mode notices are translated; both variants keep the same direction handling.

### MKT-1004 Deprecating a token role

- **Parent / sub-features:** child of MKT-1001, children MKT-1004.1 (deprecation), MKT-1004.2 (mapping), MKT-1004.3 (removal)
- **What it does:** When the app retires a token role, installed themes keep working through a mapping to the replacement role, and publishers get a clear deadline.
- **Rules and edge cases:**
  - 1. A retired role is marked deprecated with a replacement role and an app version where the mapping stops.
  - 2. The app maps deprecated roles to their replacement at load, so an unmaintained theme still renders correctly.
  - 3. A theme using a deprecated role shows a note in the publisher's own view only, never to users.
  - 4. After the mapping stops, the role falls back to neutral, and the theme is marked as needing an update.
  - 5. Deprecation is announced in the theme editor with the replacement and the version, and the editor offers a one click replace.
  - 6. Replacement is a rename in the token file plus a version bump; the diff check (MKT-701) treats it as a patch.
  - 7. Removing a role entirely is only allowed once no installed theme uses it unmapped for two app versions.
- **Data:** `deprecatedRoles` map with replacement and end version.
- **API and events:** events `theme.token.deprecated`.
- **UI:** a note in the theme editor with a replace action.
- **Repo placement:** core `packages/core/src/design-tokens/compat.ts` (extended).
- **Dependencies:** MKT-1001, MKT-701.
- **Acceptance:**
  - [ ] Mapping keeps old themes rendering.
  - [ ] Publishers see the note, users do not.
  - [ ] One click replace bumps as a patch.
  - [ ] Removal requires two versions without unmapped use.
- **Test plan:** unit (mapping and end version), handler (load an old theme after mapping stops).
- **Sources:** our design.
- **Baseline:** `[ ]` no token deprecation path.
- **Arabic and RTL:** Notes are translated; role names stay as code identifiers.

### MKT-1005 Theme performance budget

- **Parent / sub-features:** child of MKT-1000, children MKT-1005.1 (paint cost), MKT-1005.2 (measurement), MKT-1005.3 (limits)
- **What it does:** A theme must not make the app noticeably slower: the publish step measures paint and layout cost and refuses themes that exceed a small budget.
- **Rules and edge cases:**
  - 1. Budgets: token count under 400, no more than 3 background images per surface, no gradients with more than 2 stops on scrolling containers.
  - 2. Publish measures a synthetic page render with the theme applied and records the time to first paint against the neutral theme.
  - 3. A theme more than 15 percent slower than neutral on the reference device is refused with the measured numbers.
  - 4. Shadows and blurs are limited to 2 layers per component; a third layer is a validation error.
  - 5. Measurement runs on the worker with a fixed page fixture, so two themes are comparable.
  - 6. The numbers are stored with the package and shown to the publisher, not to users.
  - 7. A theme may be reinstalled locally for testing without passing the budget, marked as untested.
- **Data:** performance report per package.
- **API and events:** events `theme.package.rejected` with `perfBudget`.
- **UI:** measured numbers beside the publish button.
- **Repo placement:** worker measurement job, theme package module.
- **Dependencies:** MKT-1000, MKT-705.
- **Acceptance:**
  - [ ] Budgets enforced at publish.
  - [ ] Comparison is against the neutral theme on the same fixture.
  - [ ] Shadow and blur limits enforced.
  - [ ] Local test installs bypass with a mark.
- **Test plan:** performance (fixture render with three themes), unit (validation rules).
- **Sources:** our design.
- **Baseline:** `[ ]` no theme performance measurement.
- **Arabic and RTL:** Fixture page includes an Arabic paragraph so font and shaping cost are measured too.

### MKT-1006 Forward compatible plugin widgets

- **Parent / sub-features:** child of MKT-1000, children MKT-1006.1 (declared needs), MKT-1006.2 (unknown widget), MKT-1006.3 (degrade)
- **What it does:** A theme that styles a plugin widget declares that dependency, and a page using a widget the theme does not style still renders with neutral styling instead of breaking.
- **Rules and edge cases:**
  - 1. The manifest lists plugin widget ids the theme styles, using the same ids the plugin registry uses.
  - 2. A theme styling a widget id that is not installed shows the ids on the detail page as "styles widgets from plugins you do not have", and install still works.
  - 3. A page using an unstyled plugin widget renders it with neutral tokens and keeps full function.
  - 4. A plugin widget removed after the theme was published leaves the theme valid; the id is just unused.
  - 5. Declared ids are validated against the plugin registry at publish when the plugin is present, and stored as strings otherwise.
  - 6. A theme never ships code to style a plugin; it only provides tokens, so a plugin cannot be broken by a theme.
  - 7. The detail page lists styled plugin widgets with their names when installed, and by id when not.
- **Data:** `stylesWidgets: string[]`.
- **API and events:** none.
- **UI:** a plugin dependency list on the detail page.
- **Repo placement:** theme package module, plugin registry reference in `apps/web/src/lib/plugins.ts`.
- **Dependencies:** MKT-1000, MKT-700.
- **Acceptance:**
  - [ ] Unstyled plugin widgets keep working.
  - [ ] No code in a theme package.
  - [ ] Missing plugin ids are listed by id.
  - [ ] Removed plugin does not invalidate the theme.
- **Test plan:** unit (validation with and without the plugin), visual (unstyled widget under a theme), manual script (uninstall a plugin).
- **Sources:** our design.
- **Baseline:** `[x]` `apps/web/src/lib/plugins.ts` and `packages/core/src/plugin.ts` define plugin widgets; theme to plugin styling declarations do not exist.
- **Arabic and RTL:** Unstyled widgets inherit the page direction and locale; the dependency list is translated.
