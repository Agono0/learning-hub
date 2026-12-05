# 06.332 Page designer: a page the user turns into a picture

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A picture a reader opens larger is DSG-29400, a page that keeps its own text readable is DSG-9300, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-33200 A page the user turns into a picture

- **Parent / sub-features:** child of DSG-29400, children DSG-33200.1 (the picture), DSG-33200.2 (the reader), DSG-33200.3 (limits)
- **What it does:** Turns the page as a reader sees it into one picture the user can send, and never changes the page itself.
- **Rules and edge cases:**
  - 1. A user turns the page into one picture, on the rule in DSG-29400.
  - 2. The app never changes the page for the picture, on the rule in DSG-33204.
  - 3. A user who makes it sees the picture before they send it, on the rule in DSG-33200.
  - 4. The app never adds a reader's own notes or ticks to the picture, on the rule in DSG-33200.
  - 5. A person who gets the picture sees the page's own words as they are, on the rule in DSG-33202.
  - 6. The app never counts a picture as a shared page, on the rule in DSG-33204.
  - 7. A user who makes it again after an edit sees the new words, on the rule in DSG-33201.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page menu; states: picture made.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-29400.
- **Acceptance:**
  - [ ] One picture.
  - [ ] Page kept.
  - [ ] Preview shown.
  - [ ] No reader data.
  - [ ] Second picture current.
- **Test plan:** unit (picture path), manual script (turn a page with pictures and a table into a picture).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own blocks at commit 37105ab and no rule covers turning a page into a picture.
- **Arabic and RTL:** The picture keeps each block's own direction.

### DSG-33201 A page too long for one picture

- **Parent / sub-features:** child of DSG-33200, children DSG-33201.1 (the length), DSG-33201.2 (the reader), DSG-33201.3 (limits)
- **What it does:** Splits a long page into pictures at block edges, and never cuts a block's own words in two.
- **Rules and edge cases:**
  - 1. A long page becomes more than one picture, on the rule in DSG-29400.
  - 2. The app never cuts a block's own words between pictures, on the rule in DSG-33204.
  - 3. A user who makes them sees how many pictures the page needs, on the rule in DSG-33201.
  - 4. The app never shrinks a block's own text to fit one picture, on the rule in DSG-33201.
  - 5. A person who reads them sees the blocks in the page's own order, on the rule in DSG-33200.
  - 6. The app never counts the pictures as separate pages, on the rule in DSG-33204.
  - 7. A user who shortens the page sees one picture again, on the rule in DSG-33201.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page menu; states: several pictures.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33200.
- **Acceptance:**
  - [ ] Split at block edges.
  - [ ] Nothing cut.
  - [ ] Count shown.
  - [ ] Text not shrunk.
  - [ ] Order kept.
- **Test plan:** unit (long page path), manual script (make pictures from a page of twenty blocks).
- **Sources:** our design.
- **Baseline:** no rule covers a page too long for one picture at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-33202 A picture of a page a reader could not read

- **Parent / sub-features:** child of DSG-33200, children DSG-33202.1 (the unreadable picture), DSG-33202.2 (the reader), DSG-33202.3 (limits)
- **What it does:** Says plainly when a picture's own words are too small to read, and never treats a picture as a way to share a page with someone who needs larger text.
- **Rules and edge cases:**
  - 1. A picture whose words are too small says so in one plain line, on the rule in DSG-29400.
  - 2. The app never presents a picture as a page a reader can enlarge the text of, on the rule in DSG-33204.
  - 3. A user who sees the line sees one plain way to share the page itself, on the rule in DSG-33202.
  - 4. The app never changes a block's own text to make a picture readable, on the rule in DSG-33202.
  - 5. A person who gets the picture can open it larger, on the rule in `packages/core/src/a11y.ts`.
  - 6. The app never counts a small picture as a broken one, on the rule in DSG-33204.
  - 7. A user who shares the page itself instead sees the reader's own text size used, on the rule in DSG-33202.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page menu; states: words too small.
- **Repo placement:** `packages/core/src/a11y.ts` for a reader's own text size.
- **Dependencies:** DSG-33200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing claimed.
  - [ ] Page sharing offered.
  - [ ] Text kept.
  - [ ] Picture opens larger.
- **Test plan:** unit (small text path), manual script (make a picture from a page of long text).
- **Sources:** our design.
- **Baseline:** no rule covers a picture of a page a reader could not read at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-33203 A picture that holds a link

- **Parent / sub-features:** child of DSG-33200, children DSG-33203.1 (the link), DSG-33203.2 (the reader), DSG-33203.3 (limits)
- **What it does:** Says plainly that a page's own links do not work in a picture, and never pretends they do.
- **Rules and edge cases:**
  - 1. A picture of a page with links says in one plain line that they do not open, on the rule in DSG-29400.
  - 2. The app never pretends a link in a picture works, on the rule in DSG-33204.
  - 3. A user who sees the line sees which blocks held links, on the rule in DSG-33203.
  - 4. The app never changes a link's own address for a picture, on the rule in DSG-33203.
  - 5. A person who gets the picture can still read the words around the link, on the rule in DSG-33200.
  - 6. The app never counts a link as lost, on the rule in DSG-33204.
  - 7. A user who shares the page itself sees the links work, on the rule in DSG-33203.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page menu; states: links in a picture.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing pretended.
  - [ ] Blocks listed.
  - [ ] Addresses kept.
  - [ ] Page share keeps links.
- **Test plan:** unit (link path), manual script (make a picture from a page with links).
- **Sources:** our design.
- **Baseline:** no rule covers a picture that holds a link at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-33204 What a picture of a page never changes

- **Parent / sub-features:** child of DSG-33200, children DSG-33204.1 (the limits), DSG-33204.2 (the reader), DSG-33204.3 (limits)
- **What it does:** Keeps a picture a copy of how a page looks, and never a change to the page, its readers or a reader's own view.
- **Rules and edge cases:**
  - 1. A picture never changes the page's own blocks, on the rule in DSG-33204.
  - 2. A picture never changes who can read the page, on the rule in DSG-33204.
  - 3. A picture never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 4. A picture never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A picture never changes a reader's own notes or ticks, on the rule in DSG-33204.
  - 6. A picture never changes another page the user owns, on the rule in DSG-33204.
  - 7. A picture never changes what the app stores about a reader, on the rule in DSG-33204.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any picture.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33200.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Readers kept.
  - [ ] Style kept.
  - [ ] Search kept.
  - [ ] Other pages kept.
- **Test plan:** unit (no stored change), manual script (make a picture and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a picture of a page never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
