# 10.40 Locale-aware sorting and search in the browser

**Status:** reachable - `packages/core/src/cards/collation.ts` exists and the import graph reaches it; `packages/core/tests/collation.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `76314cea` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns ordering and matching text the way the reader's language expects: Arabic and Latin sorting in the card browser, case and diacritic folding in search, and stable orders that survive sync. The browser is `17-card-browser-and-search.md` (CBR-001, CBR-002); tags compare case-folded per DKC-009; mixed-script rendering follows the app's i18n.

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` holds `content` JSON and `tags`; ordering is done by queries and in code, and no collation setting exists, so the rules here are `[ ]` new with a migration placeholder where a stored key is needed.
- CBR-001 and CBR-002 own the browser's filters and columns; this file owns how text sorts and matches inside them, and it changes no filter's meaning.
- DKC-009's case-folding rule for tags is the existing precedent; this file states the same family of rules for sorting and search and says where it matches and where it must differ.

### LCL-001 Sorting follows the reader's language, with a stable tie-break that never shuffles

- **Parent / sub-features:** root of 10.40. Children LCL-002 (search folding), LCL-003 (mixed scripts and numbers).
- **What it does:** Text columns in the browser sort by the reader's locale rules, with a stated tie-break on the card id, so the same list renders in the same order on every device.
- **Rules and edge cases:**
  - 1. The sort uses the workspace's stated collation for its primary language, with Arabic sorting by Arabic letter order and Latin by the locale's alphabet, and the rule in force is stated in the browser's column header tooltip, because an invisible ordering rule reads as a bug.
  - 2. The comparison folds case and ignores tatweel and diacritic marks for ordering, per the same family as DKC-009's tag rule, and the folding used is stated once in the entry.
  - 3. Equal-text rows tie-break on the card id, ascending, so pagination never repeats or drops a card between pages, whatever the database returns.
  - 4. The order is computed with a stored sort key per card where the query volume needs it, refreshed when the content changes, and the key's existence is an implementation detail never shown as a column.
  - 5. Sorting is per column direction as the browser already offers (CBR-002); this file changes the comparison, not the controls.
  - 6. A test sorts a mixed Arabic and Latin list and asserts the stated order and the tooltip's rule.
  - 7. A test paginates a list with equal texts and asserts no repeats or drops.
  - 8. A test edits a card's text and asserts its sort position updates.
- **Data:** `cards.sort_key` (`new` column, maintained), migration number placeholder.
- **API and events:** the browser list route. No new events.
- **UI:** the column headers with their rule tooltip.
- **Repo placement:** core `packages/core/src/cards/collation.ts` (`new`), tests (`new`).
- **Dependencies:** CBR-001, CBR-002, DKC-009.
- **Acceptance:**
  - [ ] The workspace language's collation rules apply and are stated.
  - [ ] Case, tatweel and diacritics fold for ordering, stated.
  - [ ] Ties break on the card id; pagination is stable.
  - [ ] The sort key is maintained and invisible.
- **Test plan:** a mixed-list test; a pagination test; an edit test.
- **Sources:** `packages/db/src/schema.ts` read for `cards.content`; DKC-009 read for the folding precedent.
- **Baseline:** `[ ]` no collation rule exists.
- **Arabic and RTL:** This entry exists largely for this: Arabic letter order, tatweel and diacritic folding, and tooltips translated.

### LCL-002 Search folds case and marks, matches whole prefixes, and says what it did

- **Parent / sub-features:** LCL-001. Children LCL-002.1 (the folding), LCL-002.2 (the honesty).
- **What it does:** Browser search matches text with case and diacritic folding in both Arabic and Latin, and when a query could match more than it did, the result header says what the search ignored.
- **Rules and edge cases:**
  - 1. Search folds case, tatweel, and diacritics on both sides, so a query without marks finds text with them; the folding is the same family as sorting (LCL-001), stated once and applied to both.
  - 2. A query matches word prefixes, so a partial word finds its completions, and the match is highlighted in the result, so the reason for a hit is visible.
  - 3. A query in Arabic digits finds Latin-digit text and the reverse, because the same number appears in both scripts across a mixed deck, and the header notes when digit folding happened.
  - 4. When the folding changed what matched, the result header carries one line saying what was ignored, such as marks or digit forms, so a careful searcher is never misled about the net they cast.
  - 5. Search performance stays indexed: folding happens at index and query time, never as a full-table scan, and the index shape is stated.
  - 6. A test searches without marks and asserts the marked text matches with the highlight.
  - 7. A test searches in Arabic digits and asserts the Latin-digit match with the header note.
  - 8. A test asserts the ignored-features line appears exactly when folding changed the result.
- **Data:** the search index's folded forms (`new`), migration number placeholder.
- **API and events:** the browser search route. No new events.
- **UI:** the highlights and the header note.
- **Repo placement:** core `packages/core/src/cards/collation.ts` (`new`), tests (`new`).
- **Dependencies:** LCL-001, CBR-002.
- **Acceptance:**
  - [ ] Case, tatweel and diacritic folding on both sides.
  - [ ] Word-prefix matching with visible highlights.
  - [ ] Arabic and Latin digits cross-match with a note.
  - [ ] The ignored-features line is present exactly when true.
  - [ ] Indexed, never a scan.
- **Test plan:** a folding test; a digit test; a header-note test; an index-shape test.
- **Sources:** our design.
- **Baseline:** `[ ]` no folding search exists.
- **Arabic and RTL:** The header note is translated; highlights follow each match's direction.

### LCL-003 Mixed-script lists keep one readable order, and numbers sort as numbers

- **Parent / sub-features:** LCL-001. Children LCL-003.1 (mixed order), LCL-003.2 (numeric text).
- **What it does:** A list mixing Arabic and Latin text sorts in one stated, readable order, and text that is a number sorts by value, not by spelling.
- **Rules and edge cases:**
  - 1. Mixed lists group by script in a stated order, primary-language script first, then the rest in the collation's order, so a mostly-Arabic deck does not interleave scripts into noise; the grouping rule is in the tooltip (LCL-001).
  - 2. Text that parses as a number sorts numerically inside its group, so chapter 2 sits before chapter 10, and a test asserts it.
  - 3. A card starting with a numeral in either digit script joins the number run in its group, with Arabic- and Latin-digit forms equal (LCL-002).
  - 4. The order is deterministic across devices and syncs, per the tie-break rule (LCL-001); two devices rendering the same list show the same rows in the same places.
  - 5. A test sorts a mixed-script, mixed-number list and asserts the grouping and the numeric order.
  - 6. A test renders the same list on two clients and asserts identical order.
- **Data:** the sort key (LCL-001).
- **API and events:** part of the list route. No new events.
- **UI:** the sorted list.
- **Repo placement:** core `packages/core/src/cards/collation.ts` (`new`), tests (`new`).
- **Dependencies:** LCL-001, LCL-002.
- **Acceptance:**
  - [ ] One stated script grouping, primary first.
  - [ ] Numbers sort by value in both digit scripts.
  - [ ] The order is identical across devices.
- **Test plan:** a grouping test; a numeric test; a determinism test.
- **Sources:** our design.
- **Baseline:** `[ ]` no mixed-script rule exists.
- **Arabic and RTL:** This entry exists largely for this: the grouping rule keeps a mostly-Arabic list readable.
