# 07.05 Design marketplace: editor accessibility and localization

**Status:** reachable - `apps/web/app/settings/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/a11y/wcag.ts`, `apps/web/src/lib/useReducedMotion.ts`, `apps/web/app/settings/page.tsx` (palette list) and `apps/web/app/globals.css` (six palettes). Entries below are our design unless a Sources line says otherwise.

## Editing with assistive technology

### MKT-400 Theme editor keyboard model

- **Parent / sub-features:** child of MKT-010, children MKT-400.1 (order), MKT-400.2 (controls), MKT-400.3 (announcements)
- **What it does:** The whole editor can be used with a keyboard: every seed, scale, shape and motion control is reachable in a predictable order, adjustable with arrows, and its effect announced.
- **Rules and edge cases:**
  - 1. Tab order follows the visual layout: light seeds, dark seeds, type, shape, motion, preview, contrast panel.
  - 2. Sliders respond to arrows in fixed steps (1 percent for lightness, 2 degrees for hue) and to Page Up and Page Down in large steps.
  - 3. A color value can be typed as hex or OKLCH in a text field, and an invalid value is refused with the accepted formats.
  - 4. Every change announces the token and its new value once, without announcing every intermediate frame while an arrow is held.
  - 5. The contrast panel is a table with row and column headers, so a screen reader can read a pair and its ratio.
  - 6. Focus never moves because a preview re-rendered; the preview is not focusable.
  - 7. A "use this theme" confirmation is reachable without leaving the editor and states whether any pair fails.
- **Data:** none.
- **API and events:** none.
- **UI:** labelled controls with visible focus, and a keyboard hint line in the editor footer.
- **Repo placement:** `apps/web/src/components/design/ThemeEditor.tsx` (new), `apps/web/src/components/design/ContrastTable.tsx` (new), tests `apps/web/tests/theme-editor-a11y.test.tsx` (new).
- **Dependencies:** MKT-010, MKT-102, DSG-300.
- **Acceptance:**
  - [ ] Full editing by keyboard.
  - [ ] Arrow steps match the spec.
  - [ ] Changes are announced once, not per frame.
  - [ ] The contrast panel reads as a table.
- **Test plan:** keyboard only script, screen reader walk, accessibility audit.
- **Sources:** our design.
- **Baseline:** `[ ]` there is no theme editor; the palette list in settings is a simple radio list.
- **Arabic and RTL:** The editor mirrors, hex and OKLCH values stay LTR, and announcements are translated with locale digits.

### MKT-401 Color is never the only signal

- **Parent / sub-features:** child of MKT-010, children MKT-401.1 (status pairs), MKT-401.2 (charts), MKT-401.3 (theme preview)
- **What it does:** Wherever a design system uses color to carry meaning (status, marks, charts), the interface also carries a shape, label or pattern, and the editor warns an author who relies on color alone.
- **Rules and edge cases:**
  - 1. Status tokens come with a required icon or label slot in the component set, so a success or danger state always has a word or a shape.
  - 2. Chart series in previews use distinct patterns as well as colors, and a design cannot remove the patterns.
  - 3. The editor shows a grayscale preview toggle so an author can check that meaning survives without hue.
  - 4. Mark tokens (text highlight) include a non color emphasis option, such as underline or weight, and the editor offers it when a mark color fails against text.
  - 5. A design that sets two status colors closer than a stated perceptual distance shows an advisory, not a block.
  - 6. The grayscale check is included in the publish preflight as an advisory line in the contrast report.
  - 7. Every warning links to the affected token pair.
- **Data:** `contrast_report` extended with an advisory `grayscale` list.
- **API and events:** none.
- **UI:** a grayscale toggle beside the preview and an advisory section in the contrast panel.
- **Repo placement:** core `packages/core/src/design-systems/grayscale.ts` (new), component `apps/web/src/components/design/GrayscaleToggle.tsx` (new).
- **Dependencies:** MKT-102, MKT-010.
- **Acceptance:**
  - [ ] Status components require a label or icon slot.
  - [ ] Charts keep patterns.
  - [ ] Grayscale preview is available and advisory only.
  - [ ] Advisories link to the pair.
- **Test plan:** unit (perceptual distance check), UI (grayscale preview), visual (status set in grayscale).
- **Sources:** our design; WCAG use of color guidance as the external rule.
- **Baseline:** `[ ]` no status component slots or grayscale check.
- **Arabic and RTL:** Labels and icons mirror with the layout; the advisory text is translated.

### MKT-402 Arabic preview fidelity

- **Parent / sub-features:** child of MKT-010, children MKT-402.1 (sample text), MKT-402.2 (shaping), MKT-402.3 (numerals)
- **What it does:** The preview can render a realistic Arabic sample, so an author sees shaping, line height and numerals before publishing, not only Latin text.
- **Rules and edge cases:**
  - 1. The preview has a language switch (Arabic, English) and a direction switch, independent of the app language.
  - 2. The Arabic sample includes a title, two body lines, a number, a date and a mixed Latin word, so bidi and shaping are visible.
  - 3. Line height in the Arabic sample uses the pairing's Arabic metrics, not the Latin ones.
  - 4. A design whose Arabic font is missing shows the fallback and a note naming the missing family.
  - 5. Numerals follow the preview's digit choice, so an author can see both systems.
  - 6. The Arabic sample is part of the stored preview image so the marketplace shows it to Arabic readers.
  - 7. Switching the preview language never changes the design document.
- **Data:** preview image set with one Arabic and one Latin variant.
- **API and events:** none.
- **UI:** language and direction switches above the preview frame.
- **Repo placement:** `apps/web/src/components/design/PreviewSamples.tsx` (new), strings in the i18n bundle.
- **Dependencies:** MKT-104, MKT-105.
- **Acceptance:**
  - [ ] Arabic sample covers title, body, number, date and a Latin word.
  - [ ] Arabic metrics are used for line height.
  - [ ] Missing Arabic font is named.
  - [ ] Two preview images are stored.
- **Test plan:** visual (Arabic preview in three pairings), UI (switches), manual script (publish and check the marketplace preview).
- **Sources:** our design; `../research/cldr-arabic-numbers-dates-bidi-04.md` (bidi and numerals).
- **Baseline:** `[ ]` no preview exists.
- **Arabic and RTL:** This entry defines Arabic preview behavior; the sample is written by Arabic speaking reviewers, not machine translated.

### MKT-403 Localized item content rules

- **Parent / sub-features:** child of MKT-020, children MKT-403.1 (fields), MKT-403.2 (fallback), MKT-403.3 (search)
- **What it does:** Item name, description and tags can carry an Arabic and an English variant, the marketplace shows the reader's language when present, and search matches both.
- **Rules and edge cases:**
  - 1. Each text field stores an optional map of language to text; at least one language is required at publish.
  - 2. Display picks the reader's language, then the item's declared default, then any available language, and marks a machine translation if one is used (none is offered in v1).
  - 3. Search indexes every language variant, so an Arabic query finds an item with an English name and an Arabic description.
  - 4. Tags are stored per language but matched across languages through a shared canonical tag list.
  - 5. A field over 200 characters for the name or 2,000 for the description is refused with the limit shown.
  - 6. Editing one language never overwrites another.
  - 7. The item page shows both variants when the reader's language differs from the author's default, behind a "show original" control.
- **Data:** `library_items.name json`, `description json`, `tags json`.
- **API and events:** publish payload accepts the maps; event `library.localized`.
- **UI:** two tabs in the publish form, Arabic and English, with a completeness indicator.
- **Repo placement:** core `packages/core/src/online/localize.ts` (new), worker search index change.
- **Dependencies:** MKT-021, MKT-300.
- **Acceptance:**
  - [ ] At least one language is required.
  - [ ] Display fallback order is applied.
  - [ ] Search matches any variant.
  - [ ] Limits are enforced per field.
- **Test plan:** unit (fallback and indexing), handler (publish with one language), UI (two tab form).
- **Sources:** our design.
- **Baseline:** `[ ]` library items have single language text.
- **Arabic and RTL:** Arabic variants render right to left on the item page even when the interface is English, and the show original control keeps each text in its own direction.

### MKT-404 Theme and collection names in both languages

- **Parent / sub-features:** child of MKT-022, children MKT-404.1 (built-in names), MKT-404.2 (user names), MKT-404.3 (sorting)
- **What it does:** Built-in themes and collections have Arabic and English names, user designs keep the name the author typed, and lists sort sensibly in both scripts.
- **Rules and edge cases:**
  - 1. Built-in palettes get translated names, and the code keeps the stable id.
  - 2. A user design shows the name as typed, without transliteration or translation.
  - 3. Sorting by name uses locale collation, so Arabic names sort in Arabic order and mixed lists group by script rather than interleaving randomly.
  - 4. A name over 60 characters is truncated in cards with a tooltip, and the full name shows on the detail page.
  - 5. Duplicate display names are allowed; the id disambiguates and the detail page shows the author.
  - 6. Search matches a name in either script, including an Arabic name typed with Latin letters when the user adds that spelling as a tag.
- **Data:** built-in names in the i18n bundle; user names as typed.
- **API and events:** none.
- **UI:** name column with truncation and tooltip; sort control offers Name A to Z using locale collation.
- **Repo placement:** i18n bundle, `apps/web/src/lib/collation.ts` (new), test `apps/web/tests/collation.test.ts` (new).
- **Dependencies:** MKT-300, 13 settings and i18n area.
- **Acceptance:**
  - [ ] Built-in names exist in both languages.
  - [ ] Sorting uses locale collation.
  - [ ] Truncation never hides the full name on the detail page.
  - [ ] Duplicate names are allowed and disambiguated.
- **Test plan:** unit (collation fixtures for Arabic and Latin), UI (mixed list), visual (cards with long names).
- **Sources:** our design.
- **Baseline:** `[ ]` palette names are English only in `apps/web/app/settings/page.tsx`.
- **Arabic and RTL:** Arabic names render right to left inside mirrored cards, and truncation adds the ellipsis on the reading side.

### MKT-405 Reduced motion and density in previews

- **Parent / sub-features:** child of MKT-105, children MKT-405.1 (motion), MKT-405.2 (density), MKT-405.3 (preview controls)
- **What it does:** Previews honor the reader's reduced motion preference and show the design at the density it will use, with a control to preview each density.
- **Rules and edge cases:**
  - 1. Previews never autoplay animation when reduced motion is set; they show the static state.
  - 2. A design that declares motion tokens shows a "preview motion" button, which runs the animation once on request.
  - 3. The density switch in the preview changes only the preview, not the stored design.
  - 4. The contrast report is computed at the previewed density, because spacing changes can move text over different backgrounds.
  - 5. A preview never plays audio, even for a design that ships an ambient suggestion.
  - 6. Preview frames are capped at 30 fps and stop when scrolled out of view.
  - 7. The reduced motion state is read from the operating system, with a manual override in the preview controls.
- **Data:** none.
- **API and events:** none.
- **UI:** preview controls for direction, digits, density and motion, with the current values shown as text.
- **Repo placement:** `apps/web/src/components/design/PreviewControls.tsx` (new), test `apps/web/tests/preview-controls.test.tsx` (new).
- **Dependencies:** MKT-105, DSG-205, DSG-303.
- **Acceptance:**
  - [ ] No autoplay under reduced motion.
  - [ ] Motion can be run once on request.
  - [ ] Density affects only the preview.
  - [ ] Previews stop rendering off screen.
- **Test plan:** UI (each control), visual (three densities), performance (scrolled out preview).
- **Sources:** our design.
- **Baseline:** `[ ]` no preview.
- **Arabic and RTL:** Controls are labelled in the interface language, and the preview keeps its own direction independent of the chrome.

### MKT-406 Documentation page generated from the registry

- **Parent / sub-features:** child of MKT-001, children MKT-406.1 (generation), MKT-406.2 (per token), MKT-406.3 (examples)
- **What it does:** A documentation page lists every themeable token with its type, bounds, default value per mode and a short example, generated from the registry so it cannot drift.
- **Rules and edge cases:**
  - 1. The page is generated at build time from the registry and the current palettes; a token without documentation fails the build.
  - 2. Each row shows the token name, family, type, allowed range or keywords, and the value in each built-in palette.
  - 3. Examples show the token applied to a small sample, not only a swatch.
  - 4. The page states which tokens are safe to change for contrast and which affect layout.
  - 5. A deprecated token row shows its replacement.
  - 6. The page is available offline with the app and links from the editor help.
  - 7. The page never lists tokens that the registry does not allow.
- **Data:** registry plus palettes.
- **API and events:** none.
- **UI:** a searchable table with a family filter and a copy control per token name.
- **Repo placement:** build script `packages/core/scripts/gen-token-docs.ts` (new), page `apps/web/app/docs/tokens/page.tsx` (new).
- **Dependencies:** MKT-100, MKT-103, MKT-104.
- **Acceptance:**
  - [ ] Missing documentation fails the build.
  - [ ] Every row shows values per palette.
  - [ ] Deprecated rows show replacements.
  - [ ] The page works offline.
- **Test plan:** build check, UI (search and filter), manual script (add a token and confirm the build fails without docs).
- **Sources:** our design.
- **Baseline:** `[ ]` no token documentation.
- **Arabic and RTL:** Descriptions are translated; token names and values stay LTR, and the table scrolls horizontally on narrow screens.
