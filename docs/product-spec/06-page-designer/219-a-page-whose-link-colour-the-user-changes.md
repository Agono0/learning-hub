# 06.219 Page designer: a page whose link colour the user changes

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's own accent in print is DSG-13202, the app's colours live in `packages/core/src/design-tokens/index.ts`, and a link whose target was deleted is DSG-6602.

### DSG-21900 A page whose link colour the user changes

- **Parent / sub-features:** child of DSG-13202, children DSG-21900.1 (the colour), DSG-21900.2 (the reader), DSG-21900.3 (limits)
- **What it does:** Lets a page set its own colour for links, and never lets a reader lose a link in the page's own text.
- **Rules and edge cases:**
  - 1. A link colour the page sets applies to every link in it and the app never colours one link and leaves the next.
  - 2. The app never changes the page's own text colour with the link colour.
  - 3. The app never takes a colour that is too close to the page's own text and keeps the reader able to tell a link apart, on the rule in DSG-21901.
  - 4. The app never stores the colour as a style on each link and keeps it as the page's own setting.
  - 5. A link the page sets keeps its own line, on the rule in DSG-21801.
  - 6. The app never shows the colour to a reader as a change to the page's content, on the rule in DSG-21903.
  - 7. The app never applies the page's link colour to the app's own controls.
- **Data:** the page's own link colour.
- **API and events:** none.
- **UI:** the page; states: app colour, page colour.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the app's colours; `packages/db/src/repos/canvas.ts` for the page's own setting.
- **Dependencies:** DSG-13202.
- **Acceptance:**
  - [ ] Every link coloured.
  - [ ] Text colour kept.
  - [ ] Links still told apart.
  - [ ] Stored as a setting.
  - [ ] Controls unaffected.
- **Test plan:** unit (link colour applied), manual script (set a page's link colour and read a page with links).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds the app's colours at commit 37105ab and no rule covers a page's own link colour.
- **Arabic and RTL:** Direction independent.

### DSG-21901 A link colour that is too close to the page's text

- **Parent / sub-features:** child of DSG-21900, children DSG-21901.1 (the colour), DSG-21901.2 (the reader), DSG-21901.3 (limits)
- **What it does:** Stops a page's link colour before a reader cannot tell a link from the text, and says so in one line.
- **Rules and edge cases:**
  - 1. The app refuses a colour that leaves too little difference from the page's own text and says so once.
  - 2. The app never stores a refused colour and never keeps it as the page's setting.
  - 3. The app never shows the reader a line about the refused colour.
  - 4. The app never changes the page's own text colour to make a close colour work.
  - 5. A page whose own background is dark is measured against its own text, on the rule in DSG-12303.
  - 6. The app never applies the refusal to the colour a link shows when a reader points at it.
  - 7. The line goes to the page's own owner and the app never shows it again after they read it.
- **Data:** the page's own link colour.
- **API and events:** none.
- **UI:** the page's settings; states: colour refused.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the app's colours; `packages/core/src/a11y.ts` for the contrast check.
- **Dependencies:** DSG-21900.
- **Acceptance:**
  - [ ] Refused.
  - [ ] Nothing stored.
  - [ ] Only the owner sees it.
  - [ ] Text colour kept.
  - [ ] Dark page measured.
- **Test plan:** unit (contrast refusal), manual script (pick a link colour close to the text colour).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` holds the contrast rules at commit 37105ab and no rule covers a page's link colour.
- **Arabic and RTL:** The line follows the owner's own direction.

### DSG-21902 A link colour and a reader who needs contrast

- **Parent / sub-features:** child of DSG-21900, children DSG-21902.1 (the reader), DSG-21902.2 (the page), DSG-21902.3 (limits)
- **What it does:** Keeps a page's links readable for a reader who needs more contrast, and never overrides the page's own colour for everyone.
- **Rules and edge cases:**
  - 1. A reader who asks for more contrast reads the page's links in the app's own high contrast colour and the app never shows that choice to the page's owner.
  - 2. The app never changes the page's own stored colour through the reader's choice.
  - 3. The app never keeps the choice for a page the reader opens next, on the rule in DSG-21303.
  - 4. The app never turns a link's own line off under the choice, on the rule in DSG-21802.
  - 5. A page whose own colour already meets the reader's need keeps it.
  - 6. The app never shows a link in a colour that meets the choice and its own line in one that does not.
  - 7. A guest sees the page's own colour, on the rule in DSG-21903.
- **Data:** the reader's own choice.
- **API and events:** none.
- **UI:** the page; states: page colour, reader's contrast.
- **Repo placement:** `packages/core/src/a11y.ts` for the reader's own setting; `packages/db/src/repos/canvas.ts` for the page's colour.
- **Dependencies:** DSG-21900.
- **Acceptance:**
  - [ ] Links readable.
  - [ ] Stored colour kept.
  - [ ] Nothing kept for the next page.
  - [ ] Line kept.
  - [ ] Guest unaffected.
- **Test plan:** unit (reader contrast applied), manual script (turn on more contrast on a page with a pale link colour).
- **Sources:** our design.
- **Baseline:** no rule covers a reader's own contrast need against a page's link colour at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-21903 A link colour in a guest view

- **Parent / sub-features:** child of DSG-21900, children DSG-21903.1 (the guest), DSG-21903.2 (the page), DSG-21903.3 (limits)
- **What it does:** Shows a guest the page's own link colour, and never shows a colour the page's owner did not set.
- **Rules and edge cases:**
  - 1. A guest sees the page's own link colour and the app never falls back to the app's colour.
  - 2. The app never shows a guest a colour the owner refused, on the rule in DSG-21901.
  - 3. A link in a guest view keeps its own line, on the rule in DSG-21801.
  - 4. The app never changes the guest view's own text colour with the page's link colour.
  - 5. A link a guest cannot follow shows the page's own colour and the app never greys it differently.
  - 6. The app never counts a guest's reading of a link as a change to the page.
  - 7. A page whose owner changes the colour while a guest reads shows the old colour until the guest reloads, on the rule in DSG-18100.
- **Data:** the page's own link colour.
- **API and events:** none.
- **UI:** the guest view; states: any colour.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's colour; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-21900.
- **Acceptance:**
  - [ ] Owner's colour.
  - [ ] Refused colour never shown.
  - [ ] Line kept.
  - [ ] Text colour kept.
  - [ ] Old colour until reload.
- **Test plan:** unit (guest colour), manual script (open a guest link to a page with its own link colour).
- **Sources:** our design.
- **Baseline:** no rule covers a link colour in a guest view at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-21904 What a link colour never changes

- **Parent / sub-features:** child of DSG-21900, children DSG-21904.1 (the limits), DSG-21904.2 (the page), DSG-21904.3 (limits)
- **What it does:** Keeps a page's link colour a look, and never a change to the page's own content or to what a link does.
- **Rules and edge cases:**
  - 1. A link colour never changes where a link leads or what it holds, on the rule in DSG-6602.
  - 2. A link colour never changes the page's own blocks, their order, or their text.
  - 3. A link colour never appears in the page's own history as a change of its own, on the rule in DSG-4300.
  - 4. A link colour never changes what a copy or a printout holds, on the rule in DSG-13202.
  - 5. A link colour never changes the app's own colours for other pages.
  - 6. A link colour never changes a page's own word count, on the rule in DSG-16104.
  - 7. A link colour never blocks a page from being shared, on the rule in DSG-18100.
- **Data:** the page's own link colour.
- **API and events:** none.
- **UI:** the page; states: any colour.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own setting.
- **Dependencies:** DSG-21900.
- **Acceptance:**
  - [ ] Targets unchanged.
  - [ ] Blocks untouched.
  - [ ] History clean.
  - [ ] Other pages default.
  - [ ] Sharing works.
- **Test plan:** unit (colour has no other effect), manual script (change a link colour and open a link).
- **Sources:** our design.
- **Baseline:** no rule covers what a link colour never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
