# 06.93 Page designer: keeping a block's text readable

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts` and `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. Block appearance is DSG-9200s and text formatting is DSG-8700; this covers text that could end up hard to read.

### DSG-9300 Text on each of the three surfaces

- **Parent / sub-features:** child of DSG-9200, children DSG-9300.1 (pairs), DSG-9300.2 (mode), DSG-9300.3 (limits)
- **What it does:** Pairs each of the three block surfaces with the one text token that is readable on it, instead of letting a block mix them.
- **Rules and edge cases:**
  - 1. The three surfaces (page, raised, quiet) each name exactly one body text token and one muted text token in `design-tokens/index.ts`, and a block draws text only from its surface's pair.
  - 2. The muted pair is for secondary lines such as a caption or a timestamp, and a block never uses the muted token for the text a user typed.
  - 3. Each pair is defined per mode, so light and dark each carry their own values and a block resolves the pair for the mode in use.
  - 4. The app never lets a block pair the page surface with the raised surface's text token, even where the two look close.
  - 5. The token file's own contrast check covers every surface and text pair in both modes, and a pair that fails it cannot ship.
  - 6. A block whose surface is unset uses the page pair, which is the same pair the page's own body text uses.
  - 7. Where a token change would leave a pair below the file's contrast threshold, the build fails rather than the page rendering faintly.
- **Data:** design tokens, block settings.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** design tokens, block rendering.
- **Dependencies:** DSG-9200.
- **Acceptance:**
  - [ ] One text pair per surface.
  - [ ] Muted reserved for secondary lines.
  - [ ] Per mode values.
  - [ ] Pairs never mixed across surfaces.
  - [ ] Contrast check gates a release.
- **Test plan:** token contrast check across three surfaces in both modes, plus a render check of a block on each surface.
- **Sources:** our design.
- **Baseline:** `[ ]` the token file already holds mode scoped text tokens checked against their real surfaces in both modes (comment at line 22 of `packages/core/src/design-tokens/index.ts`); no block surface pair exists.
- **Arabic and RTL:** Pairs are direction independent; the layout around them mirrors.

### DSG-9301 A block a user gave a surface

- **Parent / sub-features:** child of DSG-9300, children DSG-9301.1 (switch), DSG-9301.2 (typed text), DSG-9301.3 (limits)
- **What it does:** Switches the text pair when a user changes a block's surface, so a page never ends up with dark text on a dark block.
- **Rules and edge cases:**
  - 1. Changing a block's surface changes its text pair in the same action, and the text the user typed keeps its words and only changes colour.
  - 2. Text the user made bold, italic, a list or a heading keeps that formatting across the surface change.
  - 3. A surface change is one undo step, and undo restores both the surface and the pair together.
  - 4. The app never keeps the old pair for a block that moved to a new surface, and it never asks the user to pick a text colour.
  - 5. A heading inside a block uses the heading token for its surface, which is heavier than the body token and never the muted one.
  - 6. Where a block holds two surfaces, such as a raised card inside a page surface block, each part uses its own pair and neither borrows the other's.
  - 7. A block with an empty surface and typed text still resolves the page pair, so the text is never drawn without a colour.
- **Data:** block settings, design tokens.
- **API and events:** none.
- **UI:** the block settings panel and the page grid.
- **Repo placement:** block settings, block rendering.
- **Dependencies:** DSG-9300.
- **Acceptance:**
  - [ ] Pair follows the surface.
  - [ ] Formatting survives.
  - [ ] One undo step.
  - [ ] Headings use the heading token.
  - [ ] Nested surfaces keep their own pairs.
- **Test plan:** unit (surface change), visual check of a nested card in both modes.
- **Sources:** our design.
- **Baseline:** `[ ]` no surface setting on a block, so no pair switch exists.
- **Arabic and RTL:** The switch is direction independent.

### DSG-9302 The share view of a page with blocks

- **Parent / sub-features:** child of DSG-9300, children DSG-9302.1 (reader mode), DSG-9302.2 (same pairs), DSG-9302.3 (limits)
- **What it does:** Draws a shared page in the reader's mode, with the same pairs, so a page the owner checked in dark is readable for a reader in light.
- **Rules and edge cases:**
  - 1. A shared page resolves tokens for the reader's mode and never for the owner's, since the reader's device decides what is readable.
  - 2. The page keeps the owner's surfaces and block positions, so the reader sees the same layout in their own colours.
  - 3. A block that looked right to the owner in dark mode draws with the light pair for a reader in light mode, and the words are unchanged.
  - 4. The app never stores a mode with a page and never pins a shared page to the owner's mode.
  - 5. Where a reader's device reports no mode, the page draws in the light pair, which is the app's default.
  - 6. A visitor sees no control to change the page's mode, since the device already decides it.
  - 7. A page with a block whose surface is quiet draws that block's pair in the reader's mode, not the owner's.
- **Data:** design tokens, page.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route, block rendering.
- **Dependencies:** DSG-9300.
- **Acceptance:**
  - [ ] Reader's mode used.
  - [ ] Layout unchanged.
  - [ ] No stored mode.
  - [ ] Light default when unknown.
  - [ ] No mode control for visitors.
- **Test plan:** render a shared page in both modes and compare the block pairs; unit check that no mode is stored.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route reads tokens for a reader's mode today.
- **Arabic and RTL:** Both modes mirror the layout.

### DSG-9303 A page checked in the wrong mode

- **Parent / sub-features:** child of DSG-9300, children DSG-9303.1 (no warning), DSG-9303.2 (preview), DSG-9303.3 (limits)
- **What it does:** Gives the owner a way to look at a page in the other mode without the app warning them about their own work.
- **Rules and edge cases:**
  - 1. The page header offers one control that switches the preview between light and dark, and it changes nothing about the page.
  - 2. The preview mode is not saved with the page and is not shared with a reader.
  - 3. The app never tells the owner a page looks bad in a mode, and it never counts how many blocks look faint.
  - 4. A block that fails the contrast check is a build failure rather than a page warning, since a page cannot fix a token pair.
  - 5. Switching the preview is not an undo step, and it never marks the page unsaved.
  - 6. The control is labelled with the two mode names and never with a check or a tick, since the app is not grading the page.
  - 7. A page opened in a preview mode and then edited keeps the preview for the visit and returns to the device's mode on a fresh open.
- **Data:** preview mode.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-9300.
- **Acceptance:**
  - [ ] Preview control in the header.
  - [ ] Nothing saved or shared.
  - [ ] No warnings about the owner's page.
  - [ ] Not an undo step.
  - [ ] Device mode on a fresh open.
- **Test plan:** unit (preview state), visual check of both modes on one page.
- **Sources:** our design.
- **Baseline:** `[ ]` no preview control on a page.
- **Arabic and RTL:** The control is translated and mirrors.

### DSG-9304 What the contrast rules do not promise

- **Parent / sub-features:** child of DSG-9300, children DSG-9304.1 (no checker), DSG-9304.2 (wording), DSG-9304.3 (limits)
- **What it does:** Keeps the app from offering a contrast checker or an accessibility score for a page, since the token set already carries that work.
- **Rules and edge cases:**
  - 1. A page offers no contrast checker, no colour picker, no opacity control and no accessibility score.
  - 2. No copy calls a page accessible, compliant or checked, since a page's readability rests on the token pairs and not on a page level audit.
  - 3. A user cannot override a text token, and the settings expose only the three surfaces from DSG-9201.
  - 4. The app never darkens or lightens a user's typed text to raise contrast on its own.
  - 5. Where a block's content comes from an image or an embed, the contrast rules say nothing about it, since the app does not draw those pixels.
  - 6. No copy promises that a page will read well on every device, since a device may apply its own colour filters.
  - 7. The help states that block text colour comes from the app's tokens, in one sentence.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-9300.
- **Acceptance:**
  - [ ] No checker or score.
  - [ ] No accessibility claim.
  - [ ] No token override.
  - [ ] No automatic text colour change.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit check that no override or checker path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
