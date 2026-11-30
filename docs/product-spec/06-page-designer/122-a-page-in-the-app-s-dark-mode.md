# 06.122 Page designer: a page in the app's dark mode

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/design-tokens/index.ts` carries mode scoped text tokens, with a comment at line 22 stating the mode scoping. Text contrast is DSG-1200 and block appearance is DSG-1100.

### DSG-12300 A page shown in the app's dark mode

- **Parent / sub-features:** child of DSG-1100, children DSG-12300.1 (the colours), DSG-12300.2 (the contrast), DSG-12300.3 (limits)
- **What it does:** Shows a page in the mode the user chose, using the app's own tokens rather than a second set.
- **Rules and edge cases:**
  - 1. A page in dark mode draws its text and its surfaces from the mode scoped tokens and the app never keeps a separate dark page style.
  - 2. Text keeps its contrast in both modes, on the rule in DSG-1200, and the app never lightens text to fit a dark surface.
  - 3. The app never flips a colour by inverting it and never turns a light page into a dark one by a filter.
  - 4. A user's chosen mode follows them across pages and the app never keeps a mode per page.
  - 5. The app never changes a block's stored colour value when the mode changes.
  - 6. An image keeps its own colours in either mode and the app never darkens one.
  - 7. A page printed from dark mode prints on the paper's own light surface, on the rule in DSG-6400.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** tokens.
- **Dependencies:** DSG-1100.
- **Acceptance:**
  - [ ] Mode scoped tokens used.
  - [ ] Contrast kept.
  - [ ] No inversion filter.
  - [ ] One mode for all pages.
  - [ ] Print stays light.
- **Test plan:** visual check of a page in both modes, contrast check on the text pairs.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` carries mode scoped text tokens at commit 37105ab, noted in its comment at line 22.
- **Arabic and RTL:** Direction is unaffected by the mode.

### DSG-12301 A user who has chosen neither mode

- **Parent / sub-features:** child of DSG-12300, children DSG-12301.1 (the default), DSG-12301.2 (the change), DSG-12301.3 (limits)
- **What it does:** Follows the device's own setting when a user has not chosen, and stops following it once they do.
- **Rules and edge cases:**
  - 1. A user with no choice of their own sees the page in the mode their device reports.
  - 2. A change to the device's mode changes the page while the app is open and the app never waits for a reload.
  - 3. A user who chooses a mode keeps it whatever the device reports, on the rule in DSG-12300.
  - 4. The app never asks a user to pick a mode and never shows a first run question about one.
  - 5. The app never tells the user which mode the device reported.
  - 6. A page never shows a mix of the two modes in one view.
  - 7. The app never keeps the device's mode as a choice of the user's own.
- **Data:** settings.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** tokens.
- **Dependencies:** DSG-12300.
- **Acceptance:**
  - [ ] Device mode followed.
  - [ ] Change applies at once.
  - [ ] A choice wins.
  - [ ] No question asked.
  - [ ] No mixed view.
- **Test plan:** unit (mode resolution), visual check after a device mode change.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` scopes text tokens by mode at commit 37105ab and nothing records a user's own choice.
- **Arabic and RTL:** Direction independent.

### DSG-12302 A block whose own colour fights the mode

- **Parent / sub-features:** child of DSG-12300, children DSG-12302.1 (the block), DSG-12302.2 (the text), DSG-12302.3 (limits)
- **What it does:** Keeps a block that sets its own colour readable in either mode.
- **Rules and edge cases:**
  - 1. A block with its own surface colour keeps it and the app never replaces it with the mode's surface.
  - 2. The block's text takes the token that reads on its own surface and the app never takes the page's default text colour.
  - 3. A pair that fails the contrast rule shows the app's own pair instead, on the rule in DSG-1200.
  - 4. The app never darkens a block's own colour to fit the mode.
  - 5. The app never shows a warning on the page about a colour.
  - 6. A block with no colour of its own takes the mode's surface.
  - 7. The app never changes a block's stored colour when the mode changes, on the rule in DSG-12300.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** tokens.
- **Dependencies:** DSG-12300.
- **Acceptance:**
  - [ ] Own colour kept.
  - [ ] Text reads on it.
  - [ ] App's pair used when it fails.
  - [ ] No darkening.
  - [ ] No warning.
- **Test plan:** unit (text token for a block's own surface), visual check in both modes.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` carries mode scoped text tokens at commit 37105ab and no block level pair rule.
- **Arabic and RTL:** Direction independent.

### DSG-12303 A page's cover in dark mode

- **Parent / sub-features:** child of DSG-12300, children DSG-12303.1 (the picture), DSG-12303.2 (the name), DSG-12303.3 (limits)
- **What it does:** Keeps a cover's own colours and the page's name readable over it in either mode.
- **Rules and edge cases:**
  - 1. A cover keeps its own colours in both modes and the app never darkens it.
  - 2. The page's name over a cover keeps its contrast in both modes, on the rule in DSG-11900.
  - 3. The app never adds a dark overlay to a cover to make a name read.
  - 4. The app never changes the cover's stored file when the mode changes.
  - 5. A page with no cover shows the mode's own surface at the top.
  - 6. The app never shows a cover in one mode and not the other.
  - 7. The app never shows a mode mark on a cover.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** tokens.
- **Dependencies:** DSG-12300.
- **Acceptance:**
  - [ ] Cover colours kept.
  - [ ] Name readable.
  - [ ] No overlay.
  - [ ] File unchanged.
  - [ ] Cover in both modes.
- **Test plan:** visual check of a cover in both modes.
- **Sources:** our design.
- **Baseline:** `[ ]` no cover exists for a page at commit 37105ab.
- **Arabic and RTL:** The name follows the page's direction.

### DSG-12304 What the mode never changes

- **Parent / sub-features:** child of DSG-12300, children DSG-12304.1 (no content), DSG-12304.2 (no sharing), DSG-12304.3 (limits)
- **What it does:** Keeps the mode a way of showing a page and not a property of what it says.
- **Rules and edge cases:**
  - 1. The mode never changes a page's text, its blocks or its order.
  - 2. The app never sends a user's mode with a shared page and never forces a reader's mode.
  - 3. A reader sees a shared page in their own mode, on the rule in DSG-5100.
  - 4. The app never stores a mode with a page's own values.
  - 5. The app never counts which mode users pick.
  - 6. The app never shows a mode setting inside a page's properties.
  - 7. The help states in one sentence that the app follows the mode the user chose.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-12300.
- **Acceptance:**
  - [ ] Content unchanged.
  - [ ] Mode never sent.
  - [ ] Reader's own mode.
  - [ ] Not stored with a page.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check a shared page's payload.
- **Sources:** our design.
- **Baseline:** `[ ]` no mode value is stored with a page at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
