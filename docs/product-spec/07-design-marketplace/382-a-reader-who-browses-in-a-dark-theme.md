# 07.382 Design marketplace: a reader who browses in a dark theme

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader on a weak connection is MKT-36900, a listing that loads slowly is MKT-16400, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-38200 A reader who browses in a dark theme

- **Parent / sub-features:** child of MKT-36900, children MKT-38200.1 (the theme), MKT-38200.2 (the reader), MKT-38200.3 (limits)
- **What it does:** Shows the marketplace pages in the reader's dark theme, and never flashes a bright page while they load.
- **Rules and edge cases:**
  - 1. A reader with a dark theme sees dark marketplace pages, on the rule in MKT-36900.
  - 2. The app never flashes a bright page while loading, on the rule in MKT-38204.
  - 3. A reader who opens a listing sees the same theme as the rest of the app, on the rule in MKT-38200.
  - 4. The app never changes a publisher's own screenshots to fit, on the rule in MKT-38200.
  - 5. A reader who reads the price sees it at the same contrast, on the rule in MKT-38202.
  - 6. The app never uses a separate theme setting for the marketplace, on the rule in MKT-38204.
  - 7. A reader who switches theme sees the page follow, on the rule in MKT-38201.
- **Data:** the app's own theme setting.
- **API and events:** none.
- **UI:** the marketplace pages; states: dark theme.
- **Repo placement:** `apps/web/app/globals.css` for page styles.
- **Dependencies:** MKT-36900.
- **Acceptance:**
  - [ ] Dark pages.
  - [ ] No flash.
  - [ ] Same theme.
  - [ ] Screenshots kept.
  - [ ] Follows a switch.
- **Test plan:** unit (theme path), manual script (open a listing with a dark theme on a slow link).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds page styles at commit 37105ab and no rule covers marketplace pages in a dark theme.
- **Arabic and RTL:** Direction independent.

### MKT-38201 A publisher screenshot with a white background

- **Parent / sub-features:** child of MKT-38200, children MKT-38201.1 (the frame), MKT-38201.2 (the reader), MKT-38201.3 (limits)
- **What it does:** Puts a thin frame around a bright screenshot in a dark page, and never darkens the screenshot itself.
- **Rules and edge cases:**
  - 1. A bright screenshot gets a thin frame on a dark page, on the rule in MKT-36900.
  - 2. The app never darkens the screenshot itself, on the rule in MKT-38204.
  - 3. A reader who looks sees where the screenshot ends, on the rule in MKT-38201.
  - 4. The app never adds a frame to a dark screenshot, on the rule in MKT-38201.
  - 5. A reader who opens it full size sees no frame, on the rule in MKT-38202.
  - 6. The app never changes the publisher's file, on the rule in MKT-38204.
  - 7. A reader who switches to a light theme sees no frame, on the rule in MKT-38200.
- **Data:** the screenshot's own colours.
- **API and events:** none.
- **UI:** the listing page; states: framed screenshot.
- **Repo placement:** `apps/web/app/globals.css` for page styles.
- **Dependencies:** MKT-38200.
- **Acceptance:**
  - [ ] Frame shown.
  - [ ] Screenshot kept.
  - [ ] Edge visible.
  - [ ] Dark ones unframed.
  - [ ] Light theme clean.
- **Test plan:** unit (frame path), manual script (open a bright screenshot in a dark theme).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds page styles at commit 37105ab and no rule covers a frame for a bright screenshot.
- **Arabic and RTL:** Direction independent.

### MKT-38202 A listing preview that follows the theme

- **Parent / sub-features:** child of MKT-38200, children MKT-38202.1 (the preview), MKT-38202.2 (the reader), MKT-38202.3 (limits)
- **What it does:** Renders a live preview in the reader's theme when the design supports it, and never forces the publisher's theme.
- **Rules and edge cases:**
  - 1. A live preview shows in the reader's theme when the design supports it, on the rule in MKT-36900.
  - 2. The app never forces the publisher's theme, on the rule in MKT-38204.
  - 3. A reader who opens it sees the theme named, on the rule in MKT-38202.
  - 4. The app never claims a design supports a theme it lacks, on the rule in MKT-38202.
  - 5. A reader who changes the preview theme keeps the page theme, on the rule in MKT-38203.
  - 6. The app never saves the preview theme as a setting, on the rule in MKT-38204.
  - 7. A reader of a one-theme design sees it as made, on the rule in MKT-38201.
- **Data:** the design's own theme list.
- **API and events:** none.
- **UI:** the listing page; states: preview in theme.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for theme tokens.
- **Dependencies:** MKT-38200.
- **Acceptance:**
  - [ ] Reader's theme.
  - [ ] Never forced.
  - [ ] Theme named.
  - [ ] No false claim.
  - [ ] One-theme designs kept.
- **Test plan:** unit (preview path), manual script (preview a two-theme design and a one-theme design).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds theme tokens at commit 37105ab and no rule covers a preview theme in the marketplace.
- **Arabic and RTL:** Direction independent.

### MKT-38203 A badge that must stay readable on a dark page

- **Parent / sub-features:** child of MKT-38200, children MKT-38203.1 (the badge), MKT-38203.2 (the reader), MKT-38203.3 (limits)
- **What it does:** Keeps price and state badges readable on a dark page, and never relies on colour alone to tell them apart.
- **Rules and edge cases:**
  - 1. A badge keeps its contrast on a dark page, on the rule in MKT-36900.
  - 2. The app never relies on colour alone, on the rule in MKT-38204.
  - 3. A reader who looks sees each badge named in words, on the rule in MKT-38203.
  - 4. The app never uses a badge colour the light theme lacks, on the rule in MKT-38203.
  - 5. A reader with low vision sees the badge at the larger text size, on the rule in MKT-38202.
  - 6. The app never shrinks a badge to fit, on the rule in MKT-38204.
  - 7. A reader who switches theme sees the same words, on the rule in MKT-38201.
- **Data:** the badge's own words.
- **API and events:** none.
- **UI:** the listing page; states: badge in dark theme.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for contrast math.
- **Dependencies:** MKT-38200.
- **Acceptance:**
  - [ ] Contrast kept.
  - [ ] Words used.
  - [ ] Named.
  - [ ] Same colours.
  - [ ] Large text works.
- **Test plan:** unit (contrast path), manual script (read each badge at the largest text size).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds `contrastRatio` and `assertAA` at commit 37105ab and no rule covers badges on a dark marketplace page.
- **Arabic and RTL:** Direction independent.

### MKT-38204 Limits of a dark theme in the marketplace

- **Parent / sub-features:** child of MKT-38200, children MKT-38204.1 (the limits), MKT-38204.2 (the reader), MKT-38204.3 (checks)
- **What it does:** Holds the limits for theme handling, and never lets one case change a publisher's work.
- **Rules and edge cases:**
  - 1. The dark theme follows the limits here, on the rule in MKT-36900.
  - 2. The app never edits a publisher's files for a theme, on the rule in MKT-38204.
  - 3. A reader who reads the limits finds them in plain words, on the rule in MKT-38204.
  - 4. The app never changes a limit for one page, on the rule in MKT-38200.
  - 5. A reader who hits a limit sees which one, on the rule in MKT-38201.
  - 6. The app never counts a limit hit as a fault, on the rule in MKT-38203.
  - 7. A reader who reports a limit finds it logged, on the rule in MKT-38202.
- **Data:** the theme's own limits.
- **API and events:** none.
- **UI:** the marketplace pages; states: limit shown.
- **Repo placement:** `apps/web/app/globals.css` for page styles.
- **Dependencies:** MKT-38200.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] Files untouched.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (open a design with no dark tokens).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds page styles at commit 37105ab and no rule covers dark theme limits.
- **Arabic and RTL:** Direction independent.
