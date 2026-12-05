# 06.131 Page designer: a page's own accent colour

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/design-tokens/index.ts` carries the app's own colour tokens. Text contrast is DSG-1200, block appearance is DSG-1100 and the app's mode is DSG-12300.

### DSG-13200 A page with one colour of its own

- **Parent / sub-features:** child of DSG-1100, children DSG-13200.1 (the colour), DSG-13200.2 (the blocks), DSG-13200.3 (limits)
- **What it does:** Lets a page carry one accent colour that its headings and links use.
- **Rules and edge cases:**
  - 1. A page's accent colours its headings and its links and the app never colours a paragraph's text with it.
  - 2. The app never uses a page's accent for a surface or a border.
  - 3. A block that sets its own colour keeps it and the app never replaces it with the page's accent.
  - 4. The accent keeps the contrast rule for text on the page's surface, on the rule in DSG-1200.
  - 5. The app never picks an accent for a page and never takes one from a block.
  - 6. The app never applies one page's accent to another page.
  - 7. The app never shows a colour picker with more than the app's own steps.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** tokens.
- **Dependencies:** DSG-1100.
- **Acceptance:**
  - [ ] Headings and links only.
  - [ ] Never a surface.
  - [ ] Block colours kept.
  - [ ] Contrast kept.
  - [ ] App's own steps only.
- **Test plan:** unit (accent applied to a page), visual check of headings and links.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` carries the app's own colour tokens at commit 37105ab and no page level accent.
- **Arabic and RTL:** Direction independent.

### DSG-13201 A page accent that fails contrast

- **Parent / sub-features:** child of DSG-13200, children DSG-13201.1 (the colour), DSG-13201.2 (the words), DSG-13201.3 (limits)
- **What it does:** Keeps a page readable when its accent does not read on its surface.
- **Rules and edge cases:**
  - 1. An accent that fails the contrast rule is shown in the app's own pair instead, on the rule in DSG-1200.
  - 2. The app never darkens a user's accent to make it pass and never shows a changed colour as theirs.
  - 3. The page's stored accent stays as the user chose it.
  - 4. The app never shows a warning on the page about the colour.
  - 5. A page that passes the rule uses the user's own accent.
  - 6. The app never blocks a page from opening for its colour.
  - 7. The app never counts pages that fail the rule.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** tokens.
- **Dependencies:** DSG-13200.
- **Acceptance:**
  - [ ] App's pair used when it fails.
  - [ ] Stored colour kept.
  - [ ] No warning.
  - [ ] Page still opens.
  - [ ] No counts.
- **Test plan:** unit (accent failing contrast), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no contrast check exists for a page level colour at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13202 A page accent in print

- **Parent / sub-features:** child of DSG-13200, children DSG-13202.1 (the colour), DSG-13202.2 (the paper), DSG-13202.3 (limits)
- **What it does:** Keeps a page's accent on the printed sheet in a form that reads.
- **Rules and edge cases:**
  - 1. A page's accent prints as it is and the app never drops it to save ink.
  - 2. The app never swaps an accent for black and never prints it lighter than the paper allows.
  - 3. A printed accent keeps the contrast rule against the paper's own surface.
  - 4. The app never prints an accent on a background and never prints a coloured page.
  - 5. The app never changes the accent between the screen and the sheet.
  - 6. The app never shows a print setting for a colour.
  - 7. The app never counts printed pages by colour.
- **Data:** pages.
- **API and events:** none.
- **UI:** print.
- **Repo placement:** tokens.
- **Dependencies:** DSG-13200.
- **Acceptance:**
  - [ ] Accent printed.
  - [ ] Not swapped for black.
  - [ ] Contrast on paper.
  - [ ] No coloured background.
  - [ ] No print setting.
- **Test plan:** print preview check with two accents.
- **Sources:** our design.
- **Baseline:** `[ ]` no print module exists in the repo at commit 37105ab, so no print rule is in code.
- **Arabic and RTL:** Print direction follows the page.

### DSG-13203 A page accent in the app's dark mode

- **Parent / sub-features:** child of DSG-13200, children DSG-13203.1 (the colour), DSG-13203.2 (the mode), DSG-13203.3 (limits)
- **What it does:** Keeps one accent working on both of the app's surfaces.
- **Rules and edge cases:**
  - 1. A page's accent is used in both modes and the app never keeps a second accent for the dark one.
  - 2. An accent that reads on one surface and not the other shows the app's own pair in the mode where it fails.
  - 3. The app never inverts an accent for a mode, on the rule in DSG-12300.
  - 4. The stored accent never changes when the mode changes.
  - 5. The app never shows a mode mark beside a colour.
  - 6. The app never asks the user to choose two accents.
  - 7. The app never counts how often an accent fails in a mode.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** tokens.
- **Dependencies:** DSG-13200.
- **Acceptance:**
  - [ ] One accent for both modes.
  - [ ] App's pair where it fails.
  - [ ] No inversion.
  - [ ] Stored value kept.
  - [ ] Nothing asked.
- **Test plan:** visual check of one accent in both modes.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` scopes text tokens by mode at commit 37105ab and carries no page level accent.
- **Arabic and RTL:** Direction independent.

### DSG-13204 What a page accent never does

- **Parent / sub-features:** child of DSG-13200, children DSG-13204.1 (no app change), DSG-13204.2 (no counts), DSG-13204.3 (limits)
- **What it does:** Keeps a page's colour inside the page and out of the app's own look.
- **Rules and edge cases:**
  - 1. A page's accent never changes the app's own tokens or its mode.
  - 2. The app never shows a page's accent on the app's own buttons.
  - 3. The app never counts how many pages carry an accent.
  - 4. The app never sends a page's accent with a shared page as a setting of the reader's own.
  - 5. A reader sees the page's accent as the page's own, on the rule in DSG-5100.
  - 6. The app never keeps an accent in the user's own settings.
  - 7. The help states in one sentence that a page may carry one colour for its headings and links.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-13200.
- **Acceptance:**
  - [ ] App tokens untouched.
  - [ ] Not on app buttons.
  - [ ] No counts.
  - [ ] Reader sees the page's own.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (app tokens after a page accent).
- **Sources:** our design.
- **Baseline:** `[ ]` no page level accent exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
