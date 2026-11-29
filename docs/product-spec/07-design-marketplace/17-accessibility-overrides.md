# 07.17 Design marketplace: accessibility settings over any theme

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts` (`contrastRatio`, `assertAA`, OKLab conversion), `apps/web/app/globals.css` (token families) and the theme update rules in MKT-702. Everything below is our design unless a Sources line says otherwise.

### MKT-1600 Why overrides exist

- **Parent / sub-features:** child of MKT-004, children MKT-1600.1 (purpose), MKT-1600.2 (layering), MKT-1600.3 (precedence)
- **What it does:** A user can apply accessibility overrides on top of any theme, so a theme they like does not have to be abandoned because one contrast pair fails for them.
- **Rules and edge cases:**
  - 1. Overrides are a separate layer applied after the theme, never written into the theme or its package.
  - 2. Precedence: user overrides beat the theme, the theme beats the neutral default.
  - 3. Overrides are per user and sync across devices; they are never shared with a space unless the user shares them as a theme of their own.
  - 4. An override can be turned off in one click, returning to the theme's own values.
  - 5. The settings screen shows which overrides are active and what each changes.
  - 6. Overrides never affect other users of the same theme or page.
  - 7. The app states plainly that overrides are a personal accessibility setting, not a theme review.
- **Data:** `accessibilityOverrides` document.
- **API and events:** none.
- **UI:** an overrides section in appearance settings.
- **Repo placement:** settings screen, token resolution layer.
- **Dependencies:** MKT-004, MKT-1001.
- **Acceptance:**
  - [ ] Never written into the theme package.
  - [ ] Precedence is as stated.
  - [ ] One click off.
  - [ ] Never affects others.
- **Test plan:** unit (precedence resolution), UI (toggle off), handler (sync across devices).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/design-tokens/index.ts` parses CSS custom properties, which is the layer overrides apply to; an override model does not exist.
- **Arabic and RTL:** Overrides are script neutral; the settings section is translated and mirrors.

### MKT-1601 Contrast boost

- **Parent / sub-features:** child of MKT-1600, children MKT-1601.1 (levels), MKT-1601.2 (what changes), MKT-1601.3 (limits)
- **What it does:** A single setting raises text contrast across the app by darkening text and strengthening borders, without changing hues.
- **Rules and edge cases:**
  - 1. Levels: off, medium (targets 7:1 for body), high (targets 10:1 for body).
  - 2. Only text and border tokens change; backgrounds, accents and images stay as the theme sets them.
  - 3. The boost is computed in OKLab by reducing lightness on text and increasing it on borders, in 2 percent steps until the target is met.
  - 4. A token that cannot reach the target without changing hue is reported and left at the highest passing value.
  - 5. The boost applies to muted text as well, which is where most failures are.
  - 6. In dark themes the direction reverses, lightening text rather than darkening it.
  - 7. The setting shows a sample paragraph and a button so the effect is visible before applying.
- **Data:** boost level.
- **API and events:** none.
- **UI:** a three option control with a live sample.
- **Repo placement:** token resolution layer, settings screen.
- **Dependencies:** MKT-1600.
- **Acceptance:**
  - [ ] Targets met where possible and reported where not.
  - [ ] Hues unchanged.
  - [ ] Muted text included.
  - [ ] Reversed in dark themes.
- **Test plan:** unit (boost across the six palettes), visual (sample paragraph light and dark).
- **Sources:** our design.
- **Baseline:** `[x]` `contrastRatio` and OKLab conversion exist to compute this; the boost does not.
- **Arabic and RTL:** The sample paragraph is shown in the user's language with Arabic text in Arabic; the control mirrors.

### MKT-1602 Motion and transparency overrides

- **Parent / sub-features:** child of MKT-1600, children MKT-1602.1 (motion), MKT-1602.2 (transparency), MKT-1602.3 (blur)
- **What it does:** A user can force reduce motion and remove transparency and blur regardless of what the theme or the system asks for.
- **Rules and edge cases:**
  - 1. Motion override: off, follow system, force reduce; force reduce wins over the system setting.
  - 2. Transparency override replaces translucent surfaces with solid tokens at the same hue.
  - 3. Blur override removes backdrop blur and shadow blur, keeping a border so hierarchy remains.
  - 4. Overrides apply to the app, the ambient screen and printed documents where relevant (print has no motion).
  - 5. A theme that depends on transparency for contrast gets the solid replacement computed from the surface token, never a guessed gray.
  - 6. The overrides are respected by third party plugin widgets through the same tokens; a widget that hardcodes a blur is reported in the plugin's own settings.
  - 7. Turning an override off restores the theme's values immediately without a reload.
- **Data:** three override settings.
- **API and events:** none.
- **UI:** three toggles with short explanations.
- **Repo placement:** token resolution layer, CSS.
- **Dependencies:** MKT-1600.
- **Acceptance:**
  - [ ] Force reduce wins over the system.
  - [ ] Solid replacement derived from the surface token.
  - [ ] Applies to plugin widgets via tokens.
  - [ ] Immediate restore.
- **Test plan:** visual (translucent theme with transparency off), unit (solid derivation).
- **Sources:** our design.
- **Baseline:** `[ ]` no transparency or blur overrides.
- **Arabic and RTL:** Neutral; the toggles are translated.

### MKT-1603 Readable font override

- **Parent / sub-features:** child of MKT-1600, children MKT-1603.1 (stacks), MKT-1603.2 (spacing), MKT-1603.3 (limits)
- **What it does:** A user can switch to a more readable font stack and increase letter and line spacing, which helps with dyslexia and low vision without changing the theme's colors.
- **Rules and edge cases:**
  - 1. Stacks offered: the theme's stack, a high legibility Latin stack, and an Arabic stack tuned for legibility, all bundled and free (MKT-605 rules apply).
  - 2. Spacing options: normal, relaxed (letter spacing 0.02em, line height 1.6), and loose (0.04em, 1.8).
  - 3. Spacing is capped so a loose setting never causes clipping in fixed height components; a component that would clip switches to auto height.
  - 4. The override never changes font sizes, which belong to the user's browser setting.
  - 5. Code blocks keep a monospace stack regardless of the override.
  - 6. The override applies to the theme editor preview too, so a publisher can see their theme under it.
  - 7. A theme cannot override these settings.
- **Data:** stack choice and spacing level.
- **API and events:** none.
- **UI:** two pickers with a sample paragraph.
- **Repo placement:** token resolution layer, bundled fonts.
- **Dependencies:** MKT-1600, MKT-605.
- **Acceptance:**
  - [ ] Only bundled free stacks.
  - [ ] No clipping at loose spacing.
  - [ ] Font sizes untouched.
  - [ ] Code blocks stay monospace.
- **Test plan:** visual (three stacks, three spacings, Arabic and Latin), unit (clipping check on fixed height components).
- **Sources:** our design.
- **Baseline:** `[~]` the app ships fonts under `apps/web/public`; a readable stack override is not defined.
- **Arabic and RTL:** The Arabic legibility stack is offered first for Arabic users; letter spacing for Arabic is applied carefully, since connecting scripts can break with spacing.

### MKT-1604 Focus and target size overrides

- **Parent / sub-features:** child of MKT-1600, children MKT-1604.1 (focus), MKT-1604.2 (target size), MKT-1604.3 (cursor)
- **What it does:** A user can strengthen focus rings and enlarge small targets, which helps keyboard and motor impaired users regardless of the theme.
- **Rules and edge cases:**
  - 1. Focus ring override: thicker (3 px) and offset so it never overlaps text.
  - 2. Target size override raises the minimum interactive target to 44 by 44 px, adding padding rather than scaling icons.
  - 3. Cursor override offers a larger text cursor for text fields.
  - 4. Target size padding never pushes a control out of its container; a too narrow container wraps instead.
  - 5. The overrides apply to the theme editor, the marketplace and the ambient screen controls.
  - 6. A theme's own focus ring color is kept; only thickness and offset change.
  - 7. Every override is reversible without a reload.
- **Data:** three override settings.
- **API and events:** none.
- **UI:** toggles with a live example.
- **Repo placement:** CSS layer, settings screen.
- **Dependencies:** MKT-1600.
- **Acceptance:**
  - [ ] 44 px minimum target with padding.
  - [ ] No overflow from padding.
  - [ ] Theme color kept.
  - [ ] Immediate restore.
- **Test plan:** a11y (keyboard pass with overrides), visual (narrow containers).
- **Sources:** our design.
- **Baseline:** `[ ]` no focus or target overrides.
- **Arabic and RTL:** Focus offset is logical so it mirrors; the toggles are translated.

### MKT-1605 Overrides and printed documents

- **Parent / sub-features:** child of MKT-1600, children MKT-1605.1 (print), MKT-1605.2 (limits), MKT-1605.3 (sharing)
- **What it does:** Contrast and font overrides carry into printed documents, so a user who needs higher contrast gets it on paper too, within the print rules.
- **Rules and edge cases:**
  - 1. Contrast boost applies to print tokens before the print contrast check (MKT-604), so the check sees the final values.
  - 2. Font stack and spacing overrides apply to printed documents, with the loose spacing capped to keep page counts sane.
  - 3. Motion and transparency overrides have no print effect and are not listed in the print dialog.
  - 4. A document printed by a user with overrides is never saved with those overrides for other people.
  - 5. The print preview shows the overridden values, so what is seen is what prints.
  - 6. An override that would break a print layout (for example loose spacing on a dense table) is reported with the affected pages.
  - 7. Overrides never change the document's own theme reference.
- **Data:** none new.
- **API and events:** none.
- **UI:** a note in the print dialog when overrides are active.
- **Repo placement:** print module, token resolution layer.
- **Dependencies:** MKT-1601, MKT-604.
- **Acceptance:**
  - [ ] Print check sees boosted values.
  - [ ] No override leaks into a shared document.
  - [ ] Preview matches print.
  - [ ] Layout breaks reported.
- **Test plan:** visual (print with boost on), unit (token resolution in the print path).
- **Sources:** our design.
- **Baseline:** `[ ]` overrides do not reach the print path.
- **Arabic and RTL:** Arabic print uses the overridden Arabic stack; the note is translated.

### MKT-1606 Telling the difference between a theme and an override

- **Parent / sub-features:** child of MKT-1600, children MKT-1606.1 (labels), MKT-1606.2 (diagnosis), MKT-1606.3 (report)
- **What it does:** When a user reports that a theme looks wrong, the app can tell whether an override is responsible and says so plainly before anyone blames the theme.
- **Rules and edge cases:**
  - 1. The theme detail page shows a small line when overrides are active, so a user knows the preview differs from the theme.
  - 2. The theme editor preview can be toggled to show the theme without overrides, marked clearly.
  - 3. A report filed while overrides are active includes a flag that an override was on, without naming which one unless the user agrees.
  - 4. The reviewer sees the flag and can ask the reporter to retry with overrides off before opening a submission issue.
  - 5. The app never turns overrides off automatically to make a report.
  - 6. Support copy explains the difference in two sentences, without jargon.
  - 7. The flag is included in the theme report payload (MKT-805) and shown in the triage view.
- **Data:** report flag `overridesActive`.
- **API and events:** events `theme.reported` with the flag.
- **UI:** a line on the theme page and a toggle in the editor preview.
- **Repo placement:** theme detail page, report flow.
- **Dependencies:** MKT-1600, MKT-805.
- **Acceptance:**
  - [ ] Overrides are visible where a theme is previewed.
  - [ ] Reports carry the flag.
  - [ ] Never turned off automatically.
  - [ ] Support copy is plain.
- **Test plan:** UI (report with overrides on), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no override awareness in reporting.
- **Arabic and RTL:** The line and the copy are translated; the editor toggle mirrors.
