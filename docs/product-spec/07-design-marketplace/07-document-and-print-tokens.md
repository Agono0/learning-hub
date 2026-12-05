# 07.07 Design marketplace: tokens for documents and print

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/core/tests/print-check.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts` (OKLab palettes, `contrastRatio`, `assertAA`, CSS custom property parsing) and `apps/web/app/globals.css` (palette families `--color-hub-*`, `--ac-*`, `--clay-*`, `--bento-*`). Everything below is our design unless a Sources line says otherwise.

### MKT-600 Print token set

- **Parent / sub-features:** child of MKT-001, children MKT-600.1 (print roles), MKT-600.2 (derivation), MKT-600.3 (fallbacks)
- **What it does:** Every theme gains a print token set derived from its screen tokens, covering text, background, rule lines and accent, so a document exported from a themed page prints legibly on white paper.
- **Rules and edge cases:**
  - 1. Print tokens are a fixed role list: `print.text`, `print.muted`, `print.rule`, `print.accent`, `print.surface`, `print.code-bg`. Themes may not add roles.
  - 2. Derivation starts from the theme's screen tokens, converts to OKLab, clamps lightness into the print range (text 20 to 30 percent, muted 45 to 55 percent), and keeps hue.
  - 3. Every print pair must reach 4.5:1 against `print.surface` on white; failures are darkened one lightness step until they pass, and the step count is recorded.
  - 4. Accent is allowed to shift hue by at most 10 degrees during derivation, so a theme keeps its identity on paper.
  - 5. A theme with no print set inherits the neutral print set and says so in the export dialog.
  - 6. Print tokens are computed at theme install time and stored, not computed at print time.
  - 7. A theme update recomputes the print set and bumps a `printVersion` field.
- **Data:** `ThemeDoc.print` with the six roles, `printVersion`, `derivationSteps`.
- **API and events:** theme install route; events `theme.print.derived`.
- **UI:** theme detail shows a print swatch row beside the screen swatches.
- **Repo placement:** core `packages/core/src/design-tokens/print.ts` (new), registry `packages/core/src/design-tokens/index.ts` (extended).
- **Dependencies:** MKT-001, MKT-004.
- **Acceptance:**
  - [ ] Role list is closed and validated.
  - [ ] Derivation output passes 4.5:1 on white for all text roles.
  - [ ] Hue shift never exceeds 10 degrees.
  - [ ] Print tokens are stored, not computed at print time.
- **Test plan:** unit (derivation on all six palettes), property test (random colors never break contrast), handler (install writes print set).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/design-tokens/index.ts` has OKLab conversion, `contrastRatio` and `assertAA`; no print role set exists.
- **Arabic and RTL:** Print tokens are direction neutral; Arabic documents use the same set with the Arabic font stack from MKT-605.

### MKT-601 Document surface tokens

- **Parent / sub-features:** child of MKT-600, children MKT-601.1 (page), MKT-601.2 (headings), MKT-601.3 (tables)
- **What it does:** A small set of document surface tokens controls page margin, heading scale and table rules for exported documents, independent of the screen layout.
- **Rules and edge cases:**
  - 1. Page tokens: margin (narrow, normal, wide), page size (A4, Letter), orientation.
  - 2. Heading tokens scale 1.0 to 1.6 across levels 1 to 4 with a fixed ratio of 1.2 and a minimum body size of 10 pt.
  - 3. Table rules use `print.rule` at 0.5 pt and never zebra striping in print.
  - 4. Margins are stored in millimetres so A4 and Letter both round correctly.
  - 5. A document with a wide table switches to landscape for that section only, never the whole document.
  - 6. Line height for print is 1.4 and is not themable.
  - 7. The token set is applied at export, so changing it never reflows the on-screen document.
- **Data:** `ThemeDoc.print.page` and `ThemeDoc.print.typography`.
- **API and events:** theme save; no new events.
- **UI:** a print panel in the export dialog with page size, margin and orientation.
- **Repo placement:** core `packages/core/src/design-tokens/print.ts` (extended), export module in the files area.
- **Dependencies:** MKT-600.
- **Acceptance:**
  - [ ] Millimetre storage rounds correctly for both page sizes.
  - [ ] Body text never goes below 10 pt.
  - [ ] Section level landscape only.
  - [ ] Export does not change the screen document.
- **Test plan:** unit (rounding, heading scale), visual (printed A4 and Letter samples).
- **Sources:** our design.
- **Baseline:** `[ ]` no document surface tokens.
- **Arabic and RTL:** Margins mirror for RTL documents; heading scale uses the Arabic font stack; tables align start to the right.

### MKT-602 PDF export mapping

- **Parent / sub-features:** child of MKT-600, children MKT-602.1 (color handling), MKT-602.2 (links), MKT-602.3 (metadata)
- **What it does:** PDF export maps theme print tokens to a document with embedded fonts, working internal links and document metadata, and never falls back to a screenshot of the page.
- **Rules and edge cases:**
  - 1. Export is generated from the document tree, not from a rendered bitmap, so text stays selectable.
  - 2. Fonts are subset and embedded; if a font cannot be embedded, the export fails with a clear message rather than substituting silently.
  - 3. Internal links become document anchors, external links become clickable URLs, and a link whose target was removed is dropped with a warning count.
  - 4. Metadata carries title, author from the profile display name, locale and the app version.
  - 5. Images over 4 MB are downsampled to 200 dpi for print and the original stays in the source document.
  - 6. Export runs locally in the browser when the document is under 20 MB and in a worker above that.
  - 7. The exported file name follows `title--YYYY-MM-DD.pdf` with unsafe characters removed.
- **Data:** export options object; no stored theme change.
- **API and events:** events `document.export.pdf` with page count and byte size.
- **UI:** export dialog with a preview of the first page.
- **Repo placement:** component and worker in the files area, print tokens from `packages/core/src/design-tokens/print.ts`.
- **Dependencies:** MKT-600, MKT-601.
- **Acceptance:**
  - [ ] Text in the PDF is selectable.
  - [ ] Font embedding failure is an error, not a substitution.
  - [ ] Removed link targets are reported.
  - [ ] File name follows the pattern.
- **Test plan:** unit (file name sanitizing, metadata), manual script (export with a missing font, with a broken link, with a 6 MB image).
- **Sources:** our design.
- **Baseline:** `[ ]` no PDF export path in the repo.
- **Arabic and RTL:** Arabic text exports with the Arabic stack and correct shaping; RTL paragraphs carry the right direction in the PDF text layer.

### MKT-603 Certificate and report layout tokens

- **Parent / sub-features:** child of MKT-600, children MKT-603.1 (certificate), MKT-603.2 (report), MKT-603.3 (branding slot)
- **What it does:** Two fixed document layouts, certificate and study report, take theme tokens and one branding slot so a marketplace theme can style a completion certificate or a weekly report without new layout code.
- **Rules and edge cases:**
  - 1. Certificate layout: title, recipient name, course or track name, date, one signature line and a verification code area.
  - 2. Report layout: header, summary numbers, one chart slot, a table and a footer with the date range.
  - 3. Both layouts accept only theme tokens and a single image in the branding slot, limited to 1 MB and PNG or SVG.
  - 4. The verification code area holds a short code and the issuing date; it is text, never an image, so it stays searchable.
  - 5. Certificate text never renders below 11 pt and the recipient name is the largest element after the title.
  - 6. A theme that fails print contrast falls back to neutral for these layouts only.
  - 7. Both layouts are generated on demand and never stored as files unless the user downloads them.
- **Data:** `DocumentLayout = 'certificate'|'report'`, branding image reference.
- **API and events:** events `document.export.pdf` with `layout` field.
- **UI:** a certificate or report entry point on the course and stats screens.
- **Repo placement:** component in the files area, tokens from MKT-600.
- **Dependencies:** MKT-600, MKT-602.
- **Acceptance:**
  - [ ] Only tokens and one image are accepted.
  - [ ] Verification code is text.
  - [ ] Minimum sizes hold.
  - [ ] Contrast fallback is limited to these layouts.
- **Test plan:** visual (certificate and report at A4 and Letter), unit (branding image validation).
- **Sources:** our design.
- **Baseline:** `[ ]` neither layout exists.
- **Arabic and RTL:** Both layouts have a mirrored variant; the verification code stays left to right inside its box.

### MKT-604 Print contrast and ink safety

- **Parent / sub-features:** child of MKT-600, children MKT-604.1 (checks), MKT-604.2 (dark themes), MKT-604.3 (ink load)
- **What it does:** A print check runs before export and blocks or warns on low contrast, very dark theme backgrounds and heavy ink coverage.
- **Rules and edge cases:**
  - 1. Contrast below 4.5:1 for body or 3:1 for large text blocks the export with a fix suggestion.
  - 2. A dark theme (surface lightness under 30 percent) is exported with the neutral print surface and a notice, unless the user chose "print as seen".
  - 3. Ink coverage is estimated as the fraction of non white pixels on a rendered sample page; above 40 percent the export warns about ink use.
  - 4. "Print as seen" requires an explicit toggle per export and is never the default.
  - 5. Warnings are listed before the export button, not after.
  - 6. The check uses the same `contrastRatio` function as the screen, so screen and print agree.
  - 7. A blocked export can still be produced after the user acknowledges, and the acknowledgement is not remembered.
- **Data:** export options `printAsSeen`, `acknowledgedWarnings`.
- **API and events:** events `document.export.blocked` with reason codes.
- **UI:** a warning list with a fix link that opens the theme editor at the failing token.
- **Repo placement:** core `packages/core/src/design-tokens/print-check.ts` (new).
- **Dependencies:** MKT-600, MKT-602.
- **Acceptance:**
  - [ ] Contrast thresholds match the screen function.
  - [ ] Dark themes never print dark by default.
  - [ ] Ink estimate is computed on a rendered sample.
  - [ ] Acknowledgement is not persisted.
- **Test plan:** unit (thresholds, coverage estimate), manual script (export a midnight theme, then a heavy image page).
- **Sources:** our design.
- **Baseline:** `[x]` `contrastRatio` and `assertAA` exist in `packages/core/src/design-tokens/index.ts`; print checks do not.
- **Arabic and RTL:** Checks are script neutral; the warning list is translated and mirrored.

### MKT-605 Fonts available for print

- **Parent / sub-features:** child of MKT-600, children MKT-605.1 (stacks), MKT-605.2 (licensing), MKT-605.3 (fallbacks)
- **What it does:** Defines which font stacks a theme may use for print, restricted to fonts the app already ships or free fonts, so an exported PDF never depends on a paid font licence.
- **Rules and edge cases:**
  - 1. The print stack list is closed: a Latin stack, an Arabic stack and a monospace stack, all from fonts already bundled or free and redistributable.
  - 2. A theme may choose a stack and a weight pair (regular, bold), not an arbitrary font family.
  - 3. A theme that references a font outside the list fails install with the name of the offending family.
  - 4. The Arabic stack covers Arabic and Latin so mixed text keeps one visual voice.
  - 5. If a glyph is missing, the fallback order is the stack order, and the export reports the fallback count.
  - 6. No font is downloaded at export time; all print fonts are bundled with the app.
  - 7. Font files count toward the theme package size limit.
- **Data:** `ThemeDoc.print.fontStack` enum and weight pair.
- **API and events:** theme install validation.
- **UI:** a font picker with two options per script, showing a print sample.
- **Repo placement:** core `packages/core/src/design-tokens/print.ts` (extended), font assets in `apps/web/public/fonts`.
- **Dependencies:** MKT-600, MKT-602.
- **Acceptance:**
  - [ ] Closed stack list enforced at install.
  - [ ] No paid font can be referenced.
  - [ ] No network font fetch at export.
  - [ ] Fallback count is reported.
- **Test plan:** unit (install validation), manual script (export mixed Arabic and Latin text and check glyphs).
- **Sources:** our design.
- **Baseline:** `[~]` the web app ships fonts under `apps/web/public`; a print stack policy is not defined.
- **Arabic and RTL:** The Arabic stack is the default for RTL documents; Latin numbers inside Arabic text stay in the Arabic stack.

### MKT-606 Print preview fidelity

- **Parent / sub-features:** child of MKT-600, children MKT-606.1 (preview), MKT-606.2 (page breaks), MKT-606.3 (differences)
- **What it does:** The preview before export shows the exact page geometry, page breaks and print tokens the PDF will use, and lists anything the preview cannot show.
- **Rules and edge cases:**
  - 1. Preview renders at the chosen page size and margin with page break markers.
  - 2. Page breaks never split a table row, a code block or a heading from its first paragraph.
  - 3. The preview states what it cannot show: printer margins, paper tint and printer color profile.
  - 4. Preview uses the same renderer as export, so a difference between them is a bug, not a setting.
  - 5. A document over 40 pages previews the first 10 with a notice and a jump to any page number.
  - 6. Changing page size or margin in the preview re-renders within 500 ms for documents under 10 pages.
  - 7. The preview is keyboard navigable and each page is announced with its number.
- **Data:** preview options mirroring export options.
- **API and events:** none.
- **UI:** a page-by-page preview with a page number field and a break marker toggle.
- **Repo placement:** component in the files area sharing the export renderer.
- **Dependencies:** MKT-601, MKT-602.
- **Acceptance:**
  - [ ] Preview and export share one renderer.
  - [ ] No orphan headings or split rows.
  - [ ] Limitations are listed in the preview.
  - [ ] Keyboard navigation works per page.
- **Test plan:** visual (compare preview and PDF page by page), UI (page size change timing), manual script (40 page document).
- **Sources:** our design.
- **Baseline:** `[ ]` no print preview.
- **Arabic and RTL:** Preview mirrors page content for RTL and keeps the page number field left to right.
