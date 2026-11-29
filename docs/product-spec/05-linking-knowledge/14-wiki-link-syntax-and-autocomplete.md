# 05.14 Wiki link syntax and autocomplete

The typed form of a link in text and the helper that completes it: the bracket syntax, aliases in links, heading and block targets, escaping, the autocomplete popup and its ranking. KNW-001 owns the page link index and KNW-180 the link types. This file owns the grammar and the typing experience.

Research: `../research/obsidian-inventory-01-links.md` (link forms), `../research/roam-inventory-01-core-model.md` (page and block reference typing), `../research/logseq-inventory-01-outliner-block-references.md` (reference typing). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/db/src/schema.ts` has `noteLinks` (line 61). The editor creates links from a picker, with no typed bracket syntax and no autocomplete popup.
- `packages/core/src/types.ts` defines `NoteLinkType` (line 206), used when a link is stored.

### KNW-280 [ ] Bracket link grammar

- **Parent / sub-features:** parent KNW-001. Children .1 forms, .2 alias, .3 targets.
- **What it does:** A closed grammar defines every typed link form so a parser and a test can check it.
- **Rules and edge cases:**
  1. The forms are `[[Title]]`, `[[Title|alias]]`, `[[Title#Heading]]`, `[[Title#^blockid]]` and `[[#Heading]]` for the same page.
  2. A target cannot contain `[`, `]`, `|` or a line break; a `#` splits the target into page and section and the first `#` after the title wins.
  3. Leading and trailing spaces in a target are trimmed; inner runs of spaces are kept as typed and compared by the normalized form.
  4. The alias is plain text up to 120 characters and never changes the stored target.
  5. An empty target `[[]]` is not a link and stays as typed text.
  6. Nested brackets inside a link make it not a link, and the text is left unchanged.
  7. The parser runs on typing after the closing brackets and converts the text to a link node in one undo step.
  8. Typing a closing bracket in a code span or code block never converts.
- **Data:** none new; parser is pure code.
- **API and events:** none.
- **UI:** a link chip in the text with the alias or the title.
- **Repo placement:** `packages/core/src/links/wiki-grammar.ts` (new), tests `packages/core/tests/wiki-grammar.test.ts` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] All five forms parse.
  - [ ] Empty targets stay text.
  - [ ] Code spans never convert.
- **Test plan:** grammar table tests with positive and negative cases; undo test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Targets in Arabic compare by the normalized form; the grammar characters stay ASCII and are shown left to right inside RTL text.

### KNW-281 [ ] Autocomplete popup

- **Parent / sub-features:** parent KNW-001. Children .1 trigger, .2 list, .3 pick.
- **What it does:** Typing the opening brackets shows a list of matching pages to complete the link.
- **Rules and edge cases:**
  1. The popup opens after `[[` and filters as the person types, with at most 8 rows.
  2. Rows show the page icon, title, and a one line path of at most 2 parent titles.
  3. An alias match shows the alias with the real title after an arrow.
  4. Up and down move the selection, Enter picks, Tab completes the text without closing, and Escape closes and keeps the typed text.
  5. If no row matches, the first row is Create page with the typed name, and picking it creates an empty page and links it.
  6. The popup positions below the caret and flips above when there is no room, and never covers the caret.
  7. The popup closes when the caret leaves the brackets or a `]` is typed.
  8. A screen reader hears the count of results and the selected row, with the popup as a listbox attached to the editor by aria-controls.
- **Data:** none new.
- **API and events:** `GET /api/pages/suggest?q=` limited to 8 results.
- **UI:** a floating listbox with icon rows.
- **Repo placement:** `apps/web/src/components/editor/LinkAutocomplete.tsx` (new).
- **Dependencies:** KNW-280.
- **Acceptance:**
  - [ ] Create page appears when no row matches.
  - [ ] Escape keeps the typed text.
  - [ ] The count is announced.
- **Test plan:** keyboard test; flip test; live region test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The listbox mirrors in RTL; arrows follow the visual direction for horizontal menus only; list keys stay up and down.

### KNW-282 [ ] Autocomplete ranking

- **Parent / sub-features:** parent KNW-001. Children .1 score, .2 ties, .3 recency.
- **What it does:** A fixed scoring rule orders suggestions so results are repeatable.
- **Rules and edge cases:**
  1. An exact normalized title match scores 100, a prefix match 80, a word prefix match 60 and a substring match 40.
  2. An alias match uses the same scale minus 5.
  3. A page opened in the last 24 hours adds 10 and a favorite adds 5.
  4. A page in the current space adds 8.
  5. Ties break by most recent open time, then by title in code point order.
  6. Trashed and archived pages are never suggested.
  7. Pages the person cannot read are never suggested and do not affect counts.
  8. A query of one character suggests only exact and prefix matches.
- **Data:** none.
- **API and events:** part of suggest.
- **UI:** none.
- **Repo placement:** `packages/core/src/links/suggest-rank.ts` (new).
- **Dependencies:** KNW-281.
- **Acceptance:**
  - [ ] Scores follow the scale.
  - [ ] Ties are deterministic.
  - [ ] Unreadable pages are absent.
- **Test plan:** rank table tests; tie tests.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Scoring uses the normalized form from PGS-361 so letter forms and diacritics do not block a match.

### KNW-283 [ ] Heading and block targets in links

- **Parent / sub-features:** parent KNW-001. Children .1 pick heading, .2 block id, .3 repair.
- **What it does:** After the page part, a second step suggests headings or blocks of the target page.
- **Rules and edge cases:**
  1. Typing `#` after a title lists the headings of that page in order, with their level shown by indentation.
  2. Typing `#^` lists blocks by their first 60 characters of text.
  3. Picking a block without an id assigns one of 6 lowercase letters and digits that is unique in the page.
  4. A block id is stored on the block and never shown in reading mode.
  5. If the heading is renamed later, links to it repair on the next index run by matching the heading id, and show the new text.
  6. If the heading is deleted, the link stays and shows a broken mark with the old text.
  7. A link to a heading in a page the person cannot read renders as the page link only.
  8. Block ids survive copy within the page and are regenerated on copy to another page.
- **Data:** `blocks.link_id` text. New migration, number assigned at implementation.
- **API and events:** `GET /api/pages/[id]/targets?kind=heading|block`.
- **UI:** a second listbox step.
- **Repo placement:** `apps/web/src/components/editor/LinkTargets.tsx` (new).
- **Dependencies:** KNW-280, KNW-281.
- **Acceptance:**
  - [ ] Block ids are unique per page.
  - [ ] Renamed headings repair.
  - [ ] Deleted headings show broken.
- **Test plan:** id uniqueness test; rename repair test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Heading lists keep the heading direction; block previews isolate bidi.

### KNW-284 [ ] Link display and hover

- **Parent / sub-features:** parent KNW-001. Children .1 chip, .2 hover, .3 state.
- **What it does:** A link shows as a chip with a clear state and a hover card.
- **Rules and edge cases:**
  1. A link shows the alias or the page title; if the title changes the chip updates without editing the text.
  2. A broken link shows a dashed underline and the word broken to assistive technology, never color alone.
  3. A link to a page in trash shows a trash mark and opens the trash view of that page.
  4. The hover card is the peek of PGS-283 and does not open for broken links.
  5. A link to the same page shows a here mark.
  6. A link to an external address shows an external mark and opens in a new tab with noopener.
  7. The chip never shows the stored target text if an alias exists.
  8. A link's accessible name is the display text plus its state.
- **Data:** none.
- **API and events:** none.
- **UI:** link chips with state marks.
- **Repo placement:** `apps/web/src/components/editor/LinkChip.tsx` (new).
- **Dependencies:** KNW-280.
- **Acceptance:**
  - [ ] Broken links are announced.
  - [ ] External links use noopener.
  - [ ] Titles update without text edits.
- **Test plan:** state render tests; a11y name test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Marks sit at the inline end and mirror.

### KNW-285 [ ] Escaping and literal brackets

- **Parent / sub-features:** parent KNW-001. Children .1 escape, .2 paste, .3 export.
- **What it does:** A person can write brackets as text without making a link.
- **Rules and edge cases:**
  1. A backslash before the first bracket makes the pair literal and the backslash is hidden in the editor.
  2. Pasting plain text containing `[[x]]` converts to a link only if the person pastes with link conversion on, which is on by default.
  3. A paste of text with brackets in a code block never converts.
  4. Export to Markdown writes links in the same bracket form and escapes literal brackets with a backslash.
  5. A page title that contains brackets is stored as typed and written in links with the bracket characters percent coded in the address form only.
  6. A title cannot be created that is empty or only spaces.
  7. A title longer than 200 characters is refused with the limit stated.
  8. Control characters in titles are removed on save.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/links/escape.ts` (new).
- **Dependencies:** KNW-280.
- **Acceptance:**
  - [ ] Escaped brackets stay text.
  - [ ] Export round trips links.
  - [ ] 200 character titles are the limit.
- **Test plan:** round trip test; paste test; limit test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Bracket escapes work in RTL text; the visual order is not used for parsing.

### KNW-286 [ ] Create on link and orphan pages

- **Parent / sub-features:** parent KNW-001. Children .1 create, .2 location, .3 cleanup.
- **What it does:** Linking to a page that does not exist can create it.
- **Rules and edge cases:**
  1. A link to a missing title is kept as a pending link until the person opens it or picks Create.
  2. Open on a pending link creates the page in the same space as the source page under the parent set in the space settings, default the space root.
  3. A pending link shows a dashed chip and says not created yet to assistive technology.
  4. A page created this way records the source page in a property called Created from.
  5. A pending title that matches an existing page after normalization links to that page instead of creating a new one.
  6. A page with no content and no incoming links for 30 days is listed in the empty page cleanup list and never deleted automatically.
  7. Creating from a link in a page the person can only comment on is refused.
  8. Create is one undo step that removes the page if it is still empty.
- **Data:** `pages.created_from_page_id`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages` with `{title, createdFrom}`; emits `page.created`.
- **UI:** a pending chip.
- **Repo placement:** `apps/web/src/lib/link-create.ts` (new).
- **Dependencies:** KNW-280, KNW-001.
- **Acceptance:**
  - [ ] Matching titles link, not create.
  - [ ] Commenters cannot create.
  - [ ] Cleanup never auto deletes.
- **Test plan:** normalization match test; role test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Normalization applies the Arabic folding rules before matching.

### KNW-287 [ ] Link insertion by paste and drop

- **Parent / sub-features:** parent KNW-001. Children .1 paste url, .2 drop page, .3 convert.
- **What it does:** Pasting an address or dropping a page from the tree inserts the right kind of link.
- **Rules and edge cases:**
  1. Pasting an address of a page in this workspace inserts a page link, not an external one.
  2. Pasting an external address inserts a plain link, and a choice chip offers bookmark, embed or plain text for 5 seconds.
  3. Dropping a page from the sidebar onto text inserts a page link at the drop point.
  4. Dropping a page onto an empty line inserts a link block that shows the page card.
  5. Pasting several addresses on separate lines inserts a list of links.
  6. A paste over selected text makes the selection the alias.
  7. An address with tracking parameters is kept as typed, and a setting can strip known tracking parameters, off by default.
  8. Each insertion is one undo step.
- **Data:** none.
- **API and events:** none.
- **UI:** a small choice chip.
- **Repo placement:** `apps/web/src/components/editor/PasteLink.tsx` (new).
- **Dependencies:** KNW-280.
- **Acceptance:**
  - [ ] Workspace addresses become page links.
  - [ ] The choice chip lasts 5 seconds.
  - [ ] Paste over selection sets the alias.
- **Test plan:** paste fixtures; drop test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (behavior only); our grammar.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dropped text keeps its direction; the choice chip mirrors.
