# 06.326 Page designer: a page whose own links point nowhere

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that takes a reader somewhere is DSG-6600, a page the user takes back from readers is DSG-29900, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-32600 A page whose own links point nowhere

- **Parent / sub-features:** child of DSG-6600, children DSG-32600.1 (the check), DSG-32600.2 (the reader), DSG-32600.3 (limits)
- **What it does:** Shows the user which of their page's own links no longer open, and never changes an address they typed.
- **Rules and edge cases:**
  - 1. A user sees which of their page's own links no longer open, on the rule in DSG-6600.
  - 2. The app never changes an address the user typed, on the rule in DSG-32604.
  - 3. A user who sees a broken link sees it marked in one plain line, on the rule in DSG-32600.
  - 4. The app never marks a link broken on one slow answer, on the rule in DSG-32600.
  - 5. A reader who taps a broken link sees one plain line and the page kept, on the rule in DSG-32602.
  - 6. The app never counts a broken link as a broken page, on the rule in DSG-32604.
  - 7. A user who fixes an address sees the mark go, on the rule in DSG-32601.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the page; states: link checked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own links.
- **Dependencies:** DSG-6600.
- **Acceptance:**
  - [ ] Broken links marked.
  - [ ] Addresses kept.
  - [ ] Line shown.
  - [ ] One slow answer is not a mark.
  - [ ] Fix clears the mark.
- **Test plan:** unit (check path), manual script (add a link to a page that does not exist).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own links at commit 37105ab and no rule covers a link that points nowhere.
- **Arabic and RTL:** The mark reads in the user's own direction.

### DSG-32601 A link the user fixes

- **Parent / sub-features:** child of DSG-32600, children DSG-32601.1 (the fix), DSG-32601.2 (the reader), DSG-32601.3 (limits)
- **What it does:** Applies a corrected address to the link the user picked, and never to other links on the page.
- **Rules and edge cases:**
  - 1. A corrected address applies to the one link the user picked, on the rule in DSG-6600.
  - 2. The app never changes another link on the page, on the rule in DSG-32604.
  - 3. A user who fixes a link sees the page keep its own words around it, on the rule in DSG-32601.
  - 4. The app never keeps the old address in the page, on the rule in DSG-32601.
  - 5. A reader who taps the fixed link goes where it now points, on the rule in DSG-32600.
  - 6. The app never counts a fix as a new block, on the rule in DSG-32604.
  - 7. A user who fixes it back sees the mark return, on the rule in DSG-32601.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the page; states: link fixed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own links.
- **Dependencies:** DSG-32600.
- **Acceptance:**
  - [ ] One link changed.
  - [ ] Others kept.
  - [ ] Words kept.
  - [ ] Old address gone.
  - [ ] Mark returns on a fix back.
- **Test plan:** unit (fix path), manual script (fix a broken link and tap it as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a link the user fixes at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-32602 A reader who taps a link that no longer opens

- **Parent / sub-features:** child of DSG-32600, children DSG-32602.1 (the tap), DSG-32602.2 (the reader), DSG-32602.3 (limits)
- **What it does:** Tells a reader plainly that the address no longer opens, and never sends them to a different page instead.
- **Rules and edge cases:**
  - 1. A reader who taps a broken link sees one plain line, on the rule in DSG-6600.
  - 2. The app never sends a reader to a different page instead, on the rule in DSG-32604.
  - 3. A reader who sees the line keeps the page where it was, on the rule in DSG-32602.
  - 4. The app never shows a reader an error page from another site, on the rule in DSG-32602.
  - 5. A user who reads the same page as a reader sees the same line, on the rule in DSG-32600.
  - 6. The app never counts a tap on a broken link as a visit, on the rule in DSG-32604.
  - 7. A reader who taps after a fix goes where the link points, on the rule in DSG-32602.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the page; states: link tapped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own links.
- **Dependencies:** DSG-32600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing substituted.
  - [ ] Page kept.
  - [ ] No other site's error.
  - [ ] Works after a fix.
- **Test plan:** unit (tap path), manual script (tap a broken link as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who taps a link that no longer opens at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-32603 A page whose links the user cannot check

- **Parent / sub-features:** child of DSG-32600, children DSG-32603.1 (no check), DSG-32603.2 (the reader), DSG-32603.3 (limits)
- **What it does:** Says plainly when the app cannot check the page's own links, and never marks a link broken because it could not look.
- **Rules and edge cases:**
  - 1. When the app cannot check a link it says so in one plain line, on the rule in DSG-6600.
  - 2. The app never marks a link broken because it could not look, on the rule in DSG-32604.
  - 3. A user who sees the line sees which links were not checked, on the rule in DSG-32603.
  - 4. The app never hides an unchecked link as a working one, on the rule in DSG-32603.
  - 5. A reader taps an unchecked link as any other, on the rule in DSG-32600.
  - 6. The app never counts an unchecked link as a fix, on the rule in DSG-32604.
  - 7. A user who checks again sees the links answered, on the rule in DSG-32603.
- **Data:** the page's own links.
- **API and events:** none.
- **UI:** the page; states: not checked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own links.
- **Dependencies:** DSG-32600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing marked wrongly.
  - [ ] Unchecked listed.
  - [ ] Not shown as working.
  - [ ] Second check works.
- **Test plan:** unit (no-check path), manual script (check links with the network off).
- **Sources:** our design.
- **Baseline:** no rule covers a page whose links cannot be checked at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-32604 What a link check never changes

- **Parent / sub-features:** child of DSG-32600, children DSG-32604.1 (the limits), DSG-32604.2 (the reader), DSG-32604.3 (limits)
- **What it does:** Keeps a link check a look at addresses, and never a change to the page's own words, its readers or another site.
- **Rules and edge cases:**
  - 1. A check never changes an address the user typed, on the rule in DSG-32604.
  - 2. A check never changes the page's own words around a link, on the rule in DSG-6600.
  - 3. A check never changes who can read the page, on the rule in DSG-29900.
  - 4. A check never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A check never sends anything to a reader about a link, on the rule in DSG-32604.
  - 6. A check never changes another site's own page, on the rule in DSG-32604.
  - 7. A check never changes what the app stores about a reader, on the rule in DSG-32604.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any check.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own links.
- **Dependencies:** DSG-32600.
- **Acceptance:**
  - [ ] Addresses kept.
  - [ ] Words kept.
  - [ ] Readers kept.
  - [ ] Search kept.
  - [ ] Nothing sent.
- **Test plan:** unit (no stored change), manual script (check links twice and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a link check never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
