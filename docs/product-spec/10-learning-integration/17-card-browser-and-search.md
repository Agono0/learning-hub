# 10.17 Card browser and search

**Status:** reachable - `packages/core/src/browser/bulk.ts` exists and the import graph reaches it; `packages/core/tests/browser-bulk.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `67bb4ebe` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the surface that three other entries already point at: the card browser. `04-review-session-and-card-state.md` rule 8 refers to bulk suspend from it, `02-scheduling-comparison.md` SCH-007.4 wants a leech filter in it, and SCH-010 wants a link to its filter from the deck screen. None of them define it, so this file does.

Read in the tree before writing:

- `cards` in `packages/db/src/schema.ts` carries what a browser needs to filter on: `id`, `deckId`, `skillId`, `sourceKey` (unique), `state` (0 new, 1 learning, 2 review, 3 relearning), `stability`, `difficulty`, `scheduledDays`, `learningStep`, `reps`, `lapses`, `suspended`, `buryUntil`.
- `revlog` is the review log and `revlog_undos` holds undo records, so a browser can filter on real history rather than on a cached counter.
- `packages/db/src/limits.ts` holds `MAX_ROW_LIMIT = 10_000` and `rowLimit(limit, fallback, max)`, which exists because SQLite treats `LIMIT -1` as no limit and a forwarded unvalidated value could turn a bounded list into a full-table read. The browser is exactly that risk.
- `decks` holds the deck tree, and `images` and `card_attempt_images` hold media, which the browser shows as a thumbnail rather than loading every image.
- `../research/anki-inventory-03-templates-addons-sync.md` covers a mature browser as a comparison only; no query syntax from it is adopted.

### CBR-001 Search is a small stated syntax over named fields

- **Parent / sub-features:** root of 10.17. Children CBR-002 (filters), CBR-003 (bulk actions).
- **What it does:** The browser has a text search with a small stated syntax: plain words match card text, and a `field:value` term matches one named field, with the field list shown next to the box.
- **Rules and edge cases:**
  - 1. The fields are `deck`, `tag`, `state`, `skill`, `lapses`, `reps`, `due`, `added` and `source`, and each has one meaning stated in the help.
  - 2. Plain words match the card's front and back text, and a quoted phrase matches exactly that phrase.
  - 3. A negation is one prefix character and applies to one term, not to the whole query.
  - 4. A comparison on a numeric field is one operator per term, and a malformed term is reported with the position rather than ignored.
  - 5. An unknown field name is refused with the nearest known field, never treated as a plain word, because silently searching the wrong thing is worse than an error.
  - 6. Arabic text is matched with the module's own normalization, and a search without diacritics finds a word with them (the same rule as NAV-002 rule 6, stated separately here because the index differs).
  - 7. The syntax is documented in one place and the help text is generated from the same field list the parser uses.
  - 8. A query is stored in the URL, so a browser view can be shared with a colleague and reopened identically.
  - 9. A test parses one query per field, a negation, a malformed term and an unknown field, and asserts each result and error.
  - 10. No query language feature is added without a help line and a test, so the syntax cannot grow silently.
- **Data:** reads `cards`, `revlog`, `decks`.
- **API and events:** `GET /api/cards/search?q=` (`new`). Events none.
- **UI:** the browser with the query box and the field help.
- **Repo placement:** core `packages/core/src/browser/query.ts` (`new`), tests (`new`).
- **Dependencies:** STC-001, DKC-001, NAV-002.
- **Acceptance:**
  - [ ] Every field has one stated meaning.
  - [ ] An unknown field is refused with the nearest known one.
  - [ ] A malformed term reports its position.
  - [ ] Arabic diacritics do not prevent a match.
  - [ ] The help text is generated from the parser's field list.
- **Test plan:** a per-field parse test; a negation test; a malformed-term test; an Arabic matching test.
- **Sources:** our design; the filterable columns are read in `schema.ts`.
- **Baseline:** `[ ]` no browser or query syntax exists.
- **Arabic and RTL:** The query box is left to right because the syntax is Latin, while results show card text in its own direction.

### CBR-002 Every list is bounded, and the bound is visible

- **Parent / sub-features:** CBR-001. Children CBR-002.1 (cap), CBR-002.2 (count).
- **What it does:** A search returns a bounded page with a stated size, the total match count is available separately, and a query that would scan everything is refused rather than allowed to read a whole table.
- **Rules and edge cases:**
  - 1. The page size goes through `rowLimit` with its `MAX_ROW_LIMIT` of 10,000, because the browser is exactly the forwarded-input path that guard exists for.
  - 2. The default page size is small and the maximum is stated, and a request above the maximum is clamped with a warning (the same rule as PAPI-006).
  - 3. The total count is a separate, bounded call, because counting on every page is expensive on a large deck.
  - 4. A query with no term and no filter is refused with a message pointing at the deck filter, so the empty query cannot be used as a table dump.
  - 5. Sorting is stable and ties break by card id, so paging cannot duplicate or skip a row.
  - 6. The result rows carry the fields the list shows and nothing heavy: no full card text beyond the front preview, and no image bytes, only a media id.
  - 7. A search over a large deck states how long it took and whether it used the index, so a slow path is visible to us and to the learner.
  - 8. A test requests a page size above the maximum and asserts the clamp, and requests an empty query and asserts the refusal.
  - 9. The count and the page agree: a page's rows are always a subset of the counted set for the same query.
  - 10. The bound and the clamp are part of the exported browser state (CBR-001 rule 8), so a shared URL cannot be used to ask for more than the maximum.
- **Data:** none new.
- **API and events:** `GET /api/cards/search` and `GET /api/cards/search/count` (`new`). Events none.
- **Repo placement:** core `packages/core/src/browser/page.ts` (`new`), tests (`new`).
- **Dependencies:** CBR-001, PAPI-006, STC-001.
- **Acceptance:**
  - [ ] Page size goes through `rowLimit`.
  - [ ] An oversize request is clamped and warned.
  - [ ] An empty query is refused.
  - [ ] Ties break by card id.
  - [ ] A page is always a subset of the counted set.
- **Test plan:** a clamp test; an empty-query test; a stable-paging test with inserts; a count-versus-page test.
- **Sources:** our design; `MAX_ROW_LIMIT` and `rowLimit` are read in `packages/db/src/limits.ts`.
- **Baseline:** `[~]` the guard exists and is used by repositories; no browser uses it yet.
- **Arabic and RTL:** No direction-specific behavior beyond result text.

### CBR-003 Bulk actions preview their count and run in one transaction

- **Parent / sub-features:** CBR-001. Children CBR-003.1 (preview), CBR-003.2 (undo).
- **What it does:** A bulk action on a search result states how many cards it will change before it runs, runs in one transaction, and can be undone from the same place.
- **Rules and edge cases:**
  - 1. The actions are suspend, unsuspend, bury, move deck, add tag, remove tag and delete, and each states its effect on scheduling in one line.
  - 2. The preview count is computed from the same query the action will run on, and the confirmation names the count, not "the selected items" (SES-004 rule 8 has the same rule for suspend).
  - 3. The action runs on the query, not on the rendered page, so a result set larger than one page is handled honestly and the confirmation says the total.
  - 4. A delete requires a typed confirmation and states that review history goes with the cards, and the backup rule from IMP-001 is offered before it.
  - 5. The transaction is one, so a failure changes nothing, and the report names the failure rather than a partial count.
  - 6. An undo is available for suspend, unsuspend, bury, move and tag changes, is stored with the action, and is offered until the next review of an affected card, after which it is refused with the reason.
  - 7. A delete is not undoable from the browser and the dialog says so; recovery is the backup.
  - 8. Bulk actions are audited with the query, the count and the actor, so a mass change has a record.
  - 9. A test previews a bulk suspend on a query matching more cards than one page, runs it, and asserts the total, the transaction and the undo.
  - 10. A test asserts a delete cannot run without the typed confirmation and the offered backup.
- **Data:** an `bulk_actions` record for undo and audit (`new`).
- **API and events:** `POST /api/cards/bulk` (`new`). Events `cards.bulk.changed`.
- **Repo placement:** core `packages/core/src/browser/bulk.ts` (`new`), tests (`new`).
- **Dependencies:** CBR-001, CBR-002, SES-004, IMP-001, PRM-040.
- **Acceptance:**
  - [ ] The confirmation names the total count.
  - [ ] The action runs on the query, not the page.
  - [ ] A delete needs a typed confirmation and offers a backup.
  - [ ] A failure changes nothing.
  - [ ] Undo works until the next review of an affected card.
- **Test plan:** a multi-page bulk test; a failure-atomicity test; an undo-window test; a delete-confirmation test.
- **Sources:** our design; the backup path is `backupAll` (IMP-001).
- **Baseline:** `[ ]` no bulk action exists.
- **Arabic and RTL:** The confirmation and the action names are translated; the typed confirmation is the action word in the reader's language, not an English word.

### CBR-004 A saved search is a name, a query and nothing that can go stale

- **Parent / sub-features:** CBR-001. Children CBR-004.1 (save), CBR-004.2 (stale).
- **What it does:** A learner can save a search under a name and reopen it, and a saved search that references a deleted deck or tag says which part no longer resolves instead of quietly returning different cards.
- **Rules and edge cases:**
  - 1. A saved search stores the query string and the name, not the resulting card ids, so it always reflects current data.
  - 2. A query term referencing a deleted deck, tag or skill is reported as unresolved when the search is opened, and the learner can remove it.
  - 3. Saved searches appear in the browser's sidebar and in the deck menu for a saved search scoped to that deck.
  - 4. A saved search is per user, not per workspace, because it is a way of working rather than shared content.
  - 5. A saved search that returns nothing is shown as empty with the query visible, not as an error.
  - 6. Renaming and deleting a saved search are one action each, and deleting does not touch any card.
  - 7. A saved search can be shared as a URL (CBR-001 rule 8) without saving it, which is the recommended way to hand a view to a colleague.
  - 8. The number of saved searches is bounded with a stated limit, and reaching it says so rather than failing silently.
  - 9. A test saves a search, deletes the deck it names, reopens it, and asserts the unresolved report.
  - 10. A test asserts a saved search is not visible to another member of the same workspace.
- **Data:** `saved_searches(id, user_id, name, query, created_at)` (`new`).
- **API and events:** `GET/POST /api/cards/saved-searches` (`new`). Events none.
- **UI:** the saved-search sidebar.
- **Repo placement:** core `packages/core/src/browser/saved.ts` (`new`), tests (`new`).
- **Dependencies:** CBR-001, PRM-005.
- **Acceptance:**
  - [ ] Only the query string is stored, not card ids.
  - [ ] A deleted reference is reported when reopened.
  - [ ] A saved search is per user and not visible to others.
  - [ ] An empty result shows the query, not an error.
  - [ ] The count limit is stated.
- **Test plan:** a stale-reference test; a cross-user visibility test; a limit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no saved search exists.
- **Arabic and RTL:** Names are the learner's own text and keep their direction; the list mirrors.

### CBR-005 The leech, suspended and buried views are filters, not separate screens

- **Parent / sub-features:** CBR-001, CBR-002. Children CBR-005.1 (views), CBR-005.2 (links).
- **What it does:** Leeches, suspended cards and buried cards are saved filters over the same browser, reachable from the deck screen, so there is one list implementation and three ways in.
- **Rules and edge cases:**
  - 1. Each view is a query: leeches by lapse threshold (SCH-007.2), suspended by the `suspended` column, buried by `buryUntil` in the future.
  - 2. The deck screen's counts link to these views with the deck filter already applied (SCH-010 rule 5).
  - 3. A buried view states when each card comes back, because a buried card with no date is indistinguishable from a suspended one to a reader.
  - 4. A leech view uses the deck's own threshold and says which threshold it used, because the threshold is per deck (SCH-007.2).
  - 5. These views support the bulk actions (CBR-003), which is the reason they are filters rather than bespoke screens.
  - 6. A view that is empty says so and offers the nearest non-empty view, the same rule the review panel uses (LRN-011 rule 3).
  - 7. The three views are available in the deck menu and in the browser's sidebar, and both lead to the same query.
  - 8. A test seeds a leech, a suspended card and a buried card and asserts each view's contents and the counts on the deck screen.
  - 9. A test asserts a buried card appears in the buried view only before its bury time and in the normal view after.
  - 10. No view here changes scheduling; the actions are the bulk actions, and they are audited.
- **Data:** none new.
- **API and events:** part of the search route. Events none.
- **UI:** the three views and the deck menu entries.
- **Repo placement:** core `packages/core/src/browser/views.ts` (`new`), tests (`new`).
- **Dependencies:** CBR-001, CBR-003, SCH-007, SCH-010.
- **Acceptance:**
  - [ ] Each view is a query over the same browser.
  - [ ] The deck counts link with the deck filter applied.
  - [ ] A buried view shows the return date.
  - [ ] A leech view names the threshold it used.
  - [ ] An empty view offers the nearest non-empty one.
- **Test plan:** a three-view seed test; a bury-time transition test; a threshold-naming test.
- **Sources:** our design; the three states are read in `schema.ts` and the leech threshold is SCH-007.2's.
- **Baseline:** `[ ]` no browser views exist.
- **Arabic and RTL:** Views mirror; dates use the reader's locale.
