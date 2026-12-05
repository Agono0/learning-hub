# 06.190 Page designer: a page with tags

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A search field over the page is DSG-12000 and how many pages a board holds is DSG-4900. Tags are stored through `packages/db/src/repos/canvas.ts`.

### DSG-19000 A page with tags

- **Parent / sub-features:** child of DSG-12000, children DSG-19000.1 (the tags), DSG-19000.2 (the page), DSG-19000.3 (limits)
- **What it does:** Keeps a page's own tags as the user typed them and finds the page by them.
- **Rules and edge cases:**
  - 1. A page's tags are kept as the user typed them and the app never lowercases or trims them.
  - 2. The app finds the page from a tag search and the app never finds it from a tag it does not hold.
  - 3. The app keeps each tag's own place in the page's own list.
  - 4. The app never adds a tag the user did not type.
  - 5. The app never shows a line about a tag.
  - 6. The app keeps a page's tags when the page is renamed or moved, on the rule in DSG-18400.
  - 7. A page with no tags is found by its name alone and the app never shows an empty tag row.
- **Data:** the page's own tags.
- **API and events:** none.
- **UI:** the page header; states: tagged, no tags.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-12000, DSG-18400.
- **Acceptance:**
  - [ ] Tags kept as typed.
  - [ ] Found by a tag.
  - [ ] Not found by a missing tag.
  - [ ] No tag added.
  - [ ] Tags survive a move.
- **Test plan:** unit (tag storage), manual script (tag a page and search for the tag).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's fields at commit 37105ab and no rule covers tags.
- **Arabic and RTL:** A tag keeps its own direction and its own characters.

### DSG-19001 Two pages with one tag

- **Parent / sub-features:** child of DSG-19000, children DSG-19001.1 (the tag), DSG-19001.2 (the pages), DSG-19001.3 (limits)
- **What it does:** Keeps a tag shared by several pages finding all of them.
- **Rules and edge cases:**
  - 1. A tag two pages hold finds both and the app never shows only one.
  - 2. The app keeps each page's own place in the results, on the rule in DSG-12000.
  - 3. The app never merges two pages that share a tag.
  - 4. The app never counts a tag as a page's own name.
  - 5. The app never shows a line about a shared tag.
  - 6. The app keeps the results to pages the user may read, on the rule in DSG-4200.
  - 7. A tag no page holds finds nothing and the app never shows every page instead.
- **Data:** the pages' own tags.
- **API and events:** none.
- **UI:** the search results; states: one page, several.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19000, DSG-12000, DSG-4200.
- **Acceptance:**
  - [ ] Both pages found.
  - [ ] Order kept.
  - [ ] No merge.
  - [ ] Only readable pages.
  - [ ] Empty tag finds nothing.
- **Test plan:** unit (tag search), manual script (tag two pages and search the tag).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a tag on more than one page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19002 A tag a guest may see

- **Parent / sub-features:** child of DSG-19000, children DSG-19002.1 (the guest), DSG-19002.2 (the tags), DSG-19002.3 (limits)
- **What it does:** Keeps a page's tags from telling a guest more than the page does.
- **Rules and edge cases:**
  - 1. A guest reading a page sees its tags where the owner allows and the app never shows a tag the owner hid.
  - 2. The app never shows a guest the tags of a page they cannot read.
  - 3. The app keeps a guest's own tag search to pages they may read.
  - 4. The app never tells the owner which tags a guest searched.
  - 5. The app never shows a line about tags to a guest.
  - 6. The app keeps the page's own blocks as they were.
  - 7. A guest whose access ends cannot search by the page's tags.
- **Data:** none.
- **API and events:** none.
- **UI:** the guest page; states: tags shown, hidden.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19000, DSG-4200.
- **Acceptance:**
  - [ ] Only allowed tags shown.
  - [ ] No tags of unreadable pages.
  - [ ] Guest search scoped.
  - [ ] Owner not told.
  - [ ] No tags after access ends.
- **Test plan:** unit (guest tag scope), manual script (open a tagged page as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers tags and a guest at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19003 A tag the user removes

- **Parent / sub-features:** child of DSG-19000, children DSG-19003.1 (the removal), DSG-19003.2 (the page), DSG-19003.3 (limits)
- **What it does:** Keeps a removed tag from finding the page and from changing the page itself.
- **Rules and edge cases:**
  - 1. A removed tag stops finding the page and the app never keeps it in the page's own list.
  - 2. The app keeps the page's other tags as they were.
  - 3. The app never removes the page's blocks for a tag.
  - 4. The app records the removal in the page's history once, on the rule in DSG-2200.
  - 5. The app never shows a line after a removal.
  - 6. The app keeps the page's own name and its own address.
  - 7. A user who adds the same tag again finds the page by it on the next search.
- **Data:** the page's own tags.
- **API and events:** none.
- **UI:** the page header; states: tag removed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19000, DSG-2200.
- **Acceptance:**
  - [ ] Tag gone.
  - [ ] Other tags kept.
  - [ ] Blocks kept.
  - [ ] One history entry.
  - [ ] Re-added tag works.
- **Test plan:** unit (tag removal), manual script (remove a tag and search for it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a removed tag at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19004 What a tag never does

- **Parent / sub-features:** child of DSG-19000, children DSG-19004.1 (no sharing), DSG-19004.2 (no report), DSG-19004.3 (limits)
- **What it does:** Keeps a tag from sharing a page, counting it or reaching anyone else.
- **Rules and edge cases:**
  - 1. A tag never gives anyone access to a page and the app never treats it as a guest link, on the rule in DSG-2900.
  - 2. The app never shows a page's tags to someone who cannot read the page, on the rule in DSG-19002.
  - 3. The app never reports what tags a user keeps.
  - 4. The app never adds a tag from a page's own text on its own.
  - 5. The app never sorts a board's pages by tag without the user.
  - 6. The app never counts a tag as a page's own name in a search, on the rule in DSG-12000.
  - 7. The help states in one sentence that a tag finds a page and shares nothing.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-19000, DSG-2900, DSG-19002.
- **Acceptance:**
  - [ ] No access given.
  - [ ] Nothing reported.
  - [ ] No tag added.
  - [ ] No sorting by tag.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (tag a page and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a tag may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
