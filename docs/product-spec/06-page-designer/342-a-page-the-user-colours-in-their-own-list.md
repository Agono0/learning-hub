# 06.342 Page designer: a page the user colours in their own list

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose own style the user takes from another page is DSG-28200, a page the user takes back from readers is DSG-29900, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-34200 A page the user colours in their own list

- **Parent / sub-features:** child of DSG-28200, children DSG-34200.1 (the colour), DSG-34200.2 (the reader), DSG-34200.3 (limits)
- **What it does:** Gives a page a colour in the user's own list of pages, and never changes the page itself for a reader.
- **Rules and edge cases:**
  - 1. A user gives a page a colour in their own list, on the rule in DSG-28200.
  - 2. The app never changes the page for a reader with that colour, on the rule in DSG-34204.
  - 3. A user who picks one sees the colour on the page in their own list, on the rule in DSG-34200.
  - 4. The app never changes a page's own style for a list colour, on the rule in DSG-34200.
  - 5. A reader who opens the page sees it as it is, on the rule in DSG-34202.
  - 6. The app never counts a colour as a category, on the rule in DSG-34204.
  - 7. A user who clears it sees the page plain in the list, on the rule in DSG-34201.
- **Data:** the user's own page list.
- **API and events:** none.
- **UI:** the page list; states: coloured.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-28200.
- **Acceptance:**
  - [ ] Colour in the list.
  - [ ] Page unchanged.
  - [ ] Shown in the list.
  - [ ] Style kept.
  - [ ] Clearing works.
- **Test plan:** unit (colour path), manual script (colour two pages and read one as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds page data at commit 37105ab and no rule covers a colour in the page list.
- **Arabic and RTL:** Direction independent.

### DSG-34201 A colour another person in the page's list sees

- **Parent / sub-features:** child of DSG-34200, children DSG-34201.1 (the other person), DSG-34201.2 (the reader), DSG-34201.3 (limits)
- **What it does:** Keeps each person's own colours to themselves, and never shows one person another's colour on a shared page.
- **Rules and edge cases:**
  - 1. A colour stays with the person who picked it, on the rule in DSG-28200.
  - 2. The app never shows one person another's own colour, on the rule in DSG-34204.
  - 3. A person who shares a page sees their own colour and not the other's, on the rule in DSG-34201.
  - 4. The app never changes another person's own colour for a share, on the rule in DSG-34201.
  - 5. A reader who opens the page sees no colour at all, on the rule in DSG-34200.
  - 6. The app never counts a colour as a label everyone sees, on the rule in DSG-34204.
  - 7. A person who picks a colour sees it in their own list only, on the rule in DSG-34201.
- **Data:** each person's own page list.
- **API and events:** none.
- **UI:** the page list; states: two colours.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-34200.
- **Acceptance:**
  - [ ] Colour private.
  - [ ] Nothing shown across people.
  - [ ] Own colour kept.
  - [ ] Reader sees none.
  - [ ] Own list only.
- **Test plan:** unit (share path), manual script (two people colour the same page).
- **Sources:** our design.
- **Baseline:** no rule covers a colour two people see differently at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-34202 A colour a reader who cannot tell colours apart needs

- **Parent / sub-features:** child of DSG-34200, children DSG-34202.1 (the pairs), DSG-34202.2 (the reader), DSG-34202.3 (limits)
- **What it does:** Pairs every colour in the list with a word or a shape, and never relies on colour alone to tell pages apart.
- **Rules and edge cases:**
  - 1. Every colour in the list carries a word or shape too, on the rule in DSG-28200.
  - 2. The app never tells pages apart by colour alone, on the rule in DSG-34204.
  - 3. A user who picks a colour sees its own word in the list, on the rule in DSG-34202.
  - 4. The app never changes a page's own title for a colour word, on the rule in DSG-34202.
  - 5. A reader who cannot tell colours apart sees the same list, on the rule in `packages/core/src/a11y.ts`.
  - 6. The app never counts a colour word as a page title, on the rule in DSG-34204.
  - 7. A user who picks another colour sees its own word instead, on the rule in DSG-34202.
- **Data:** the user's own page list.
- **API and events:** none.
- **UI:** the page list; states: colour and word.
- **Repo placement:** `packages/core/src/a11y.ts` for what a reader can tell apart.
- **Dependencies:** DSG-34200.
- **Acceptance:**
  - [ ] Word with each colour.
  - [ ] Never colour alone.
  - [ ] Word shown.
  - [ ] Title kept.
  - [ ] Other colour works.
- **Test plan:** unit (a11y path), manual script (read the list with colours turned off).
- **Sources:** our design.
- **Baseline:** no rule covers a colour a reader cannot tell apart at commit 37105ab.
- **Arabic and RTL:** The word reads in the user's own direction.

### DSG-34203 A colour on a page the user no longer owns

- **Parent / sub-features:** child of DSG-34200, children DSG-34203.1 (the old page), DSG-34203.2 (the reader), DSG-34203.3 (limits)
- **What it does:** Keeps a colour on a page the user no longer owns, and says plainly when they cannot open it.
- **Rules and edge cases:**
  - 1. A colour stays on a page the user no longer owns, on the rule in DSG-28200.
  - 2. The app never opens a page taken back from the user, on the rule in DSG-34204.
  - 3. A user who looks sees the colour and one plain line about the page, on the rule in DSG-34203.
  - 4. The app never keeps the page's own words visible after a take back, on the rule in DSG-34203.
  - 5. A reader of the page sees nothing of the user's own list, on the rule in DSG-34200.
  - 6. The app never counts a taken back page as a deleted one, on the rule in DSG-34204.
  - 7. A user who removes it from their list sees the colour go, on the rule in DSG-34203.
- **Data:** the user's own page list.
- **API and events:** none.
- **UI:** the page list; states: page not the user's.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-34200.
- **Acceptance:**
  - [ ] Colour kept.
  - [ ] Page not opened.
  - [ ] Line shown.
  - [ ] Words hidden.
  - [ ] Removing works.
- **Test plan:** unit (ownership path), manual script (colour a page the user is removed from).
- **Sources:** our design.
- **Baseline:** no rule covers a colour on a page the user no longer owns at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-34204 What a list colour never changes

- **Parent / sub-features:** child of DSG-34200, children DSG-34204.1 (the limits), DSG-34204.2 (the reader), DSG-34204.3 (limits)
- **What it does:** Keeps a colour a mark in the user's own list, and never a change to the page, its readers or their own view.
- **Rules and edge cases:**
  - 1. A colour never changes the page's own blocks, on the rule in DSG-34204.
  - 2. A colour never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 3. A colour never changes who can read the page, on the rule in DSG-29900.
  - 4. A colour never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A colour never changes another person's own list, on the rule in DSG-34204.
  - 6. A colour never changes a reader's own notes or ticks, on the rule in DSG-34204.
  - 7. A colour never changes what the app stores about a reader, on the rule in DSG-34204.
- **Data:** none.
- **API and events:** none.
- **UI:** the page list; states: any colour.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-34200.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Style kept.
  - [ ] Readers kept.
  - [ ] Search kept.
  - [ ] Others' lists kept.
- **Test plan:** unit (no stored change), manual script (colour a page and compare it as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers what a list colour never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
