# 06.264 Page designer: a block whose own words the user keeps in two languages

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block's own text is DSG-9200, its own formatting is DSG-8700, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-26400 A block whose own words the user keeps in two languages

- **Parent / sub-features:** child of DSG-9200, children DSG-26400.1 (the pair), DSG-26400.2 (the user), DSG-26400.3 (limits)
- **What it does:** Lets a user keep a block's own words in a second language beside the first, and never replaces the first with it.
- **Rules and edge cases:**
  - 1. A block holds its own words in two languages, on the rule in DSG-9200.
  - 2. The app never replaces the first language when a second is added, on the rule in DSG-26404.
  - 3. A user who adds a second language sees both in the editor, on the rule in DSG-26400.
  - 4. The app never counts a second language as a second block, on the rule in DSG-16104.
  - 5. A block with two languages keeps its own place in the page's own order, on the rule in DSG-21101.
  - 6. The app never changes the block's own kind through a second language, on the rule in DSG-8700.
  - 7. A user who reads the page sees one language at a time, on the rule in DSG-26401.
- **Data:** the block's own words in two languages.
- **API and events:** none.
- **UI:** the page; states: two languages.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own words.
- **Dependencies:** DSG-9200.
- **Acceptance:**
  - [ ] Both kept.
  - [ ] First kept.
  - [ ] One block.
  - [ ] Place kept.
  - [ ] One language shown.
- **Test plan:** unit (two languages stored), manual script (add a second language to a block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own words at commit 37105ab and no rule covers a second language.
- **Arabic and RTL:** Each language keeps its own direction inside the page.

### DSG-26401 A block whose own second language the reader picks

- **Parent / sub-features:** child of DSG-26400, children DSG-26401.1 (the pick), DSG-26401.2 (the user), DSG-26401.3 (limits)
- **What it does:** Lets a reader pick which of a block's own languages to read and never shows both at once unless they ask.
- **Rules and edge cases:**
  - 1. A reader picks a language and the page shows that one, on the rule in DSG-26400.
  - 2. The app never shows a block's own two languages one after the other without the reader asking, on the rule in DSG-26404.
  - 3. A reader who picks a language keeps it for the page, on the rule in DSG-26401.
  - 4. The app never changes the block's own first language because a reader picked the second, on the rule in DSG-9200.
  - 5. A block with one language shows the same words whichever language is picked, on the rule in DSG-26400.
  - 6. The app never hides a block because its own second language is missing, on the rule in DSG-26403.
  - 7. A reader who picks a language finds it kept when they come back, on the rule in DSG-26401.
- **Data:** the block's own words in two languages.
- **API and events:** none.
- **UI:** the page; states: language picked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own words.
- **Dependencies:** DSG-26400.
- **Acceptance:**
  - [ ] Picked language shown.
  - [ ] Nothing doubled.
  - [ ] Pick kept.
  - [ ] First language untouched.
  - [ ] Missing not hidden.
- **Test plan:** unit (pick path), manual script (read a page in each language).
- **Sources:** our design.
- **Baseline:** no rule covers a reader picking a second language at commit 37105ab.
- **Arabic and RTL:** Direction follows the language read.

### DSG-26402 A second language a guest reads

- **Parent / sub-features:** child of DSG-26400, children DSG-26402.1 (the guest), DSG-26402.2 (the user), DSG-26402.3 (limits)
- **What it does:** Shows a guest whichever language the page offers them and never one the user kept private.
- **Rules and edge cases:**
  - 1. A guest reads the language the page offers, on the rule in DSG-21503.
  - 2. The app never shows a guest a second language the user did not share, on the rule in DSG-26404.
  - 3. A user who shares a page with two languages sees both in the preview, on the rule in DSG-21304.
  - 4. The app never drops a block from a guest's view because its second language is missing, on the rule in DSG-26401.
  - 5. A guest who prints a page prints the language they picked, on the rule in DSG-20104.
  - 6. The app never tells a guest which language the user wrote first.
  - 7. A guest link that expired shows no language at all, on the rule in DSG-18100.
- **Data:** the block's own words in two languages.
- **API and events:** none.
- **UI:** the page; states: guest.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own words.
- **Dependencies:** DSG-26400.
- **Acceptance:**
  - [ ] Offered language shown.
  - [ ] Private one hidden.
  - [ ] Preview shows both.
  - [ ] Nothing dropped.
  - [ ] Print matches the pick.
- **Test plan:** unit (guest path), manual script (open a shared page in both languages).
- **Sources:** our design.
- **Baseline:** no rule covers a second language a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction follows the language read.

### DSG-26403 A second language the user removes

- **Parent / sub-features:** child of DSG-26400, children DSG-26403.1 (the removal), DSG-26403.2 (the user), DSG-26403.3 (limits)
- **What it does:** Takes a second language off a block and keeps the first, and never leaves the page half translated.
- **Rules and edge cases:**
  - 1. Removing a second language leaves the first in the block, on the rule in DSG-26400.
  - 2. The app never leaves some blocks translated and some not after a removal, on the rule in DSG-26404.
  - 3. A user who removes a second language sees the page in the first at once, on the rule in DSG-26401.
  - 4. The app never counts a removal as a new block, on the rule in DSG-16104.
  - 5. A reader who had picked the removed language sees the first one, on the rule in DSG-26401.
  - 6. The app never tells a reader the page changed language.
  - 7. A removed second language leaves the page's own count of words as the first language has it, on the rule in DSG-16104.
- **Data:** the block's own words in two languages.
- **API and events:** none.
- **UI:** the page; states: second language removed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own words.
- **Dependencies:** DSG-26400.
- **Acceptance:**
  - [ ] First kept.
  - [ ] Nothing half translated.
  - [ ] Shown at once.
  - [ ] Reader falls back.
  - [ ] Count honest.
- **Test plan:** unit (removal path), manual script (remove a second language and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers a second language the user removes at commit 37105ab.
- **Arabic and RTL:** Direction follows the language read.

### DSG-26404 What a second language never changes

- **Parent / sub-features:** child of DSG-26400, children DSG-26404.1 (the limits), DSG-26404.2 (the user), DSG-26404.3 (limits)
- **What it does:** Keeps a second language a second set of a block's own words, and never a change to the first, the page's own order, or what a reader gets.
- **Rules and edge cases:**
  - 1. A second language never changes the block's own first words, on the rule in DSG-9200.
  - 2. A second language never changes the block's own place in the order, on the rule in DSG-21101.
  - 3. A second language never changes the page's own count of blocks, on the rule in DSG-16104.
  - 4. A second language never changes a block's own formatting, on the rule in DSG-8700.
  - 5. A second language never changes what a guest may read, on the rule in DSG-26402.
  - 6. A second language never changes what a search inside the page finds in the first, on the rule in DSG-3300.
  - 7. A second language never changes the page's own history beyond its own entry, on the rule in DSG-4300.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any second language.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own words.
- **Dependencies:** DSG-26400.
- **Acceptance:**
  - [ ] First untouched.
  - [ ] Order kept.
  - [ ] Count unchanged.
  - [ ] Formatting kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change to the first), manual script (add a second language and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a second language never changes at commit 37105ab.
- **Arabic and RTL:** Direction follows the language read.
