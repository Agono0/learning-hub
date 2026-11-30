# 55.5 The highlights page

Header: repo checked at commit ada9df660bd5523b1b1ab20bf23e788acc38651b of `main` (the spec branch tip is 192ce38cd3b77dec2de552a7c3e86206d047998e). Template: `../00-entry-template.md`. Grounded in `apps/web/app/reading/highlights/page.tsx` (19 lines, read in full), `apps/web/src/components/reading/HighlightList.tsx` (461 lines, read in full) and the five routes under `apps/web/src/server/handlers/highlights/` (route 19, bulk 50, cards 35, export 38, search 23 lines, all read in full). Folder 18 owns the annotation model and the ANN entries; this file records the shipped page and where the ANN-005 and ANN-009 records no longer match the code.

Baseline note for the integrator (UNVERIFIED, from reading two files, not reviewed by the folder 18 owner): `18-reading-annotation-ink/03-annotations-and-highlights.md` marks ANN-005 `[ ]` "no highlight list exists" and places it at `apps/web/src/components/HighlightList.tsx` (new), and marks ANN-009 `[ ]` "no annotation export exists". Both ship: the list is `apps/web/src/components/reading/HighlightList.tsx` with the page at `apps/web/app/reading/highlights/page.tsx`, and the export runs through `GET /api/highlights/export` with three formats. ANN-005's rule 4 cap of 50 drafts is enforced twice, in core (`draftCardsFromAnnotations`) and in the cards route (`MAX_CARDS_FROM_HIGHLIGHTS = 50`).

### HLST-101 The page, the list load and the filter bar

- **Parent / sub-features:** area 55 as-built web pages. Children HLST-102 (selection and bulk), HLST-103 (drafts, cards and export), HLST-104 (search mode and windowing).
- **What it does:** `/reading/highlights` is the one place every highlight is listed, with state, card-link and date filters, per-filter counts, selection and bulk actions.
- **Rules and edge cases:**
  1. The page is a thin shell: a link back to `/reading`, an `h1` reading "Highlights", and `<HighlightList />` inside `max-w-4xl`. All behavior lives in the component.
  2. The filters are three state chips (new, kept, discarded, multi-select through `aria-pressed`), two card chips (linked, unlinked, single-select toggling to empty), and a `from` and `to` date pair. There is no colour filter and no source filter, although `GET /api/highlights` accepts `sourceId`.
  3. The query string is built once by `filterQuery` as `states=<csv>&card=&from=&to=` with empty values omitted, and the same string is reused for the list call and for every export link, so the export always matches the filter that produced it.
  4. The list call is `GET /api/highlights` with those params. The route reads every annotation from the db, filters in core, and answers `{ highlights, counts, total }`, where `counts` carries a count per state and per card filter and `total` is the unfiltered count.
  5. Each load is guarded by a sequence number: a response from an older query is discarded, so fast chip toggling cannot paint a stale list.
  6. After a successful load the selection is pruned to the ids still visible, so a filter change never keeps an id the user can no longer see.
  7. The header line reads `<counts.total> of <data.total>` next to the dates, which is the filtered count against the whole set.
  8. A load failure sets the single page error, rendered as `role="alert"`. The previous rows stay on screen, so a failed refresh looks like a successful one plus a red line.
  9. An empty result renders "No highlights match." under the list container rather than an empty-state block with an icon.
  10. Every chip and field carries `min-h-11`, the 44 pixel touch target the accessibility rules ask for.
- **Data:** `ListResponse { highlights: AnnotationRecord[], counts: AnnotationCounts, total: number }`; the filter state is `states`, `card`, `from`, `to`.
- **API and events:** `GET /api/highlights?states&card&from&to&sourceId`. Read only, no events.
- **UI:** the panel labelled "All highlights", the search input (HLST-104), the chip group `aria-label="State filter"`, the date inputs, the count line, the action row, the export links and the row list.
- **Repo placement:** `apps/web/app/reading/highlights/page.tsx`; `apps/web/src/components/reading/HighlightList.tsx` (`HighlightList`, `filterQuery`, `load`); `apps/web/src/server/handlers/highlights/route.ts` and `highlights/query.ts` (`filterFromUrl`).
- **Dependencies:** ANN-001, ANN-005, ANN-006, `listAnnotations`, `filterAnnotations`, `countAnnotations`.
- **Acceptance:**
  - [ ] Chips combine and each shows its count.
  - [ ] The date pair narrows the list and the count line agrees with the rows.
  - [ ] A filter change drops ids that left the list from the selection.
  - [ ] A stale response never replaces a newer one.
- **Test plan:** component test with a mocked transport for chip combinations, the stale-response guard and the selection pruning; core tests for `filterAnnotations` and `countAnnotations` already exist.
- **Sources:** repo verified at ada9df66: `apps/web/src/components/reading/HighlightList.tsx` (lines 30 to 118 and 250 to 300), `apps/web/src/server/handlers/highlights/route.ts` (read in full).
- **Baseline:** `[x]` implemented: the page, the filters and the counts ship. `[ ]` for the colour and source filters.
- **Arabic and RTL:** chip labels and date labels are English literals; highlight text and source titles render with `dir="auto"`; the chip row and the action row are flex-wrap and mirror through logical flow.

### HLST-102 Selection, bulk keep and discard, and the exact undo

- **Parent / sub-features:** HLST-101. Children: none.
- **What it does:** Rows are selectable, and the selection can be kept, discarded, turned into card drafts or copied. A keep or discard is undoable from the notice with the previous state of every changed row.
- **Rules and edge cases:**
  1. Selection lives in a `Set<number>`; each row is a checkbox labelled `Select highlight <id>`. Select all takes the visible rows only, and Invert flips against the visible rows.
  2. The four selection actions are disabled while nothing is selected; the selected count sits at the end of the row.
  3. Keep and discard both post `{ action, ids }` to `POST /api/highlights/bulk`, with the route capping the id list at `MAX_BULK_IDS` (1000).
  4. Discard is a triage state, not a delete: the route header records that highlights have no trash column and this slice adds no migration, so the change is reversible and the previous states come back for an exact undo.
  5. The response is `{ changed: [{ id, previous }], missing }`. The page keeps `changed` in an undo slot and shows the notice "<n> highlights kept" or "discarded" with an Undo button.
  6. Undo posts `{ action: 'undo', undoOf, changed }` and the route answers `{ restored }`; the notice becomes "Restored <n>." and the undo slot is cleared. A failed undo keeps the slot, so it can be retried.
  7. `missing` ids are never reported to the user: a row that vanished between load and action disappears from the notice count silently.
  8. The undo slot is single: a second bulk action replaces it, and a reload does not clear it, so Undo can be pressed after the list has been refreshed and still restores the earlier states.
  9. Every bulk action reloads the list, which re-applies the active filters; a discarded highlight therefore leaves the New and Kept views immediately.
- **Data:** `selected: Set<number>`; `undo: { action, changed } | null`.
- **API and events:** `POST /api/highlights/bulk` with `keep`, `discard` or `undo`. No events.
- **UI:** Select all, Invert, Keep, Discard, To card drafts and Copy buttons, the checkbox column, the notice line with its Undo button.
- **Repo placement:** `apps/web/src/components/reading/HighlightList.tsx` (`toggleId`, `run`, `undoLast`); `apps/web/src/server/handlers/highlights/bulk/route.ts`; `packages/db/src/repos/annotations.ts` (`bulkTriageAnnotations`, `undoBulkTriage`, `MAX_BULK_IDS`).
- **Dependencies:** HLST-101, ANN-005, ANN-006.
- **Acceptance:**
  - [ ] Keep and discard change only the selected rows.
  - [ ] Undo restores every changed row to its previous state.
  - [ ] A failed undo leaves the Undo button in place.
  - [ ] More than 1000 ids is refused by the route.
- **Test plan:** component test with a mocked bulk response for keep, discard and undo, including a rejected undo; repo test that `undoBulkTriage` restores mixed previous states.
- **Sources:** repo verified at ada9df66: `apps/web/src/components/reading/HighlightList.tsx` (lines 119 to 165, 300 to 320), `apps/web/src/server/handlers/highlights/bulk/route.ts` (read in full), `packages/db/src/repos/annotations.ts` (`MAX_BULK_IDS`, line 15).
- **Baseline:** `[x]` implemented: selection, both bulk states and the exact undo ship.
- **Arabic and RTL:** the action labels are English literals; the row checkbox is first in the flex row and mirrors with the list; the notice text is English.

### HLST-103 Card drafts, card creation, copy and the three export formats

- **Parent / sub-features:** HLST-101. Children: none.
- **What it does:** A selection can become a draft list of cards, each with a front the learner writes and the quote as its back, and any selection or filter can be exported as Markdown, CSV or a citation list.
- **Rules and edge cases:**
  1. "To card drafts" posts `{ action: 'cards', ids }` and renders the response `{ drafts, skippedLinked, skippedOverCap }` in a panel titled "Card drafts (<n>)". The bulk route builds drafts only and creates no card.
  2. The panel explains the skips in one line: how many already have a card, how many were left out because the cap is 50 drafts per action, and that the quote becomes the back.
  3. Each draft is a quote plus a front input labelled `Front for highlight <id>`; a front is sent only when trimmed non-empty. With no front at all the page sets "Write a front for at least one draft." and sends nothing.
  4. The deck list is fetched lazily on the first open (`GET /api/decks`), and Create cards stays disabled until a deck is chosen. The request is `{ deckId, items }` to `POST /api/highlights/cards`, capped at `MAX_CARDS_FROM_HIGHLIGHTS` (50) items, front at 2000 characters and an optional back at 4000.
  5. The cards route links each new card to its highlight, so a highlight never gets a second card; the response carries `created`, `skippedLinked` and `skippedInvalid`, and an unknown deck answers 404 "deck not found".
  6. On success the page reports "Created <n> cards.", clears the drafts, the fronts and the selection, and reloads.
  7. Copy joins the selected rows' text with a blank line and writes it to the clipboard; a blocked clipboard sets "Copy is blocked in this browser." and copies nothing.
  8. Export is three plain links to `GET /api/highlights/export` with `format=markdown|csv|citations`, the current filters, and `ids=` only when a selection exists. The label reads "Export selected:" or "Export filtered:" to match.
  9. The export route answers the file with `content-disposition: attachment; filename="highlights-<format>.<ext>"` and `cache-control: no-store`, and refuses an unknown format with 400 and more than 5000 ids with 400.
  10. Copy takes only the rows on the current page of the list, while export takes the whole selection, so a selection spanning more than the loaded rows copies less than it exports. The list has no paging today (HLST-104), so the two agree in practice. `[unverified]` as a defect claim.
- **Data:** `drafts`, `decks`, `deckId`, `fronts`.
- **API and events:** `POST /api/highlights/bulk` with `action: 'cards'`; `POST /api/highlights/cards`; `GET /api/highlights/export`. No events.
- **UI:** the drafts panel with its quote lines, front inputs, deck select and two buttons; the copy button; the three export links.
- **Repo placement:** `apps/web/src/components/reading/HighlightList.tsx` (`openDrafts`, `createCards`, `copySelected`, `exportHref`); `apps/web/src/server/handlers/highlights/cards/route.ts` and `highlights/export/route.ts`; `packages/core` `draftCardsFromAnnotations`, `exportAnnotations`, `ANNOTATION_EXPORT_TYPES`; `packages/db` `createCardsFromHighlights`.
- **Dependencies:** HLST-101, ANN-005, ANN-009, CLP-012.
- **Acceptance:**
  - [ ] Drafts list the quote and take a front per card.
  - [ ] A highlight that already has a card is skipped and counted.
  - [ ] A selection above 50 drafts is trimmed by the route and the count says so.
  - [ ] Export honours the filters and the selection, in all three formats.
- **Test plan:** component test with mocked draft, card and deck responses, including the empty-front refusal; handler tests for the 50 cap, the 404 deck and the export content types; a file comparison test for each format.
- **Sources:** repo verified at ada9df66: `apps/web/src/components/reading/HighlightList.tsx` (lines 166 to 220, 320 to 345, 380 to 440), `apps/web/src/server/handlers/highlights/cards/route.ts` and `highlights/export/route.ts` (read in full), `packages/db/src/repos/annotations.ts` (`MAX_CARDS_FROM_HIGHLIGHTS`, line 103).
- **Baseline:** `[x]` implemented: drafts, card creation, copy and the three exports ship. `[ ]` for a copy that covers the whole selection.
- **Arabic and RTL:** quotes and fronts use `dir="auto"`; the citation export keeps the source's own script; the panel labels are English literals.

### HLST-104 Search mode and the windowed list above 200 rows

- **Parent / sub-features:** HLST-101. Children: none.
- **What it does:** Typing in the search box replaces the filter bar and the list with server-side search results, and a list above 200 rows renders only the visible slice.
- **Rules and edge cases:**
  1. The search input is `type="search"`, labelled "Search highlights", placeholder "Search quotes, notes and titles", and `dir="auto"`.
  2. The query is debounced by 250 ms; an empty or whitespace query clears the hits and returns to the filter view.
  3. Search calls `GET /api/highlights/search?q=` (q at most 200 characters) and renders `{ hits }` as a list labelled "Search results", each hit showing the source title, the matched field and the snippet with `<mark>` over the returned ranges.
  4. Search runs on the server over quote, note and source title with the shared Arabic and Latin folding, and answers up to 50 hits by default (100 at most).
  5. While hits are shown, the state chips, the date pair, the selection actions, the export links and the list are not rendered at all, so a selection cannot be changed during a search and the selection survives the search unchanged.
  6. "No matches." is shown inside the results list when the query returns nothing; a failed search sets the page error and leaves the previous hits in place.
  7. The list is windowed only above `VIRTUALIZE_ABOVE` (200) rows: with 200 or fewer every row is in the DOM. Above that, the container gets a fixed height of 480 pixels, the list gets the full row height, and only the rows from `floor(scrollTop / 72) - 6` to that plus 14 are rendered, absolutely positioned.
  8. `ROW_HEIGHT` is a constant 72, so a row whose text wraps past the fixed height is clipped rather than measured; the text is also clamped to two lines. `[unverified]` until a long Arabic quote is scrolled in a windowed list.
  9. There is no paging: `GET /api/highlights` returns every matching annotation in one response, so windowing reduces DOM nodes only, not the payload.
  10. The windowing state is component state keyed off the scroll event; there is no keyboard scroll affordance beyond the browser's own.
- **Data:** `q`, `hits`, `scrollTop`.
- **API and events:** `GET /api/highlights/search`.
- **UI:** the search field, the results list with marked snippets, the fixed-height scroll container (`data-testid="highlight-scroll"`).
- **Repo placement:** `apps/web/src/components/reading/HighlightList.tsx` (search effect, `Marked`, `windowed`, `start`, `end`, the scroll handler); `apps/web/src/server/handlers/highlights/search/route.ts`; `packages/core` `searchAnnotations`.
- **Dependencies:** HLST-101, ANN-011, ANN-005 rule 5.
- **Acceptance:**
  - [ ] An empty query returns to the filter view.
  - [ ] Hits mark the matched ranges and name the field.
  - [ ] 201 rows render only the window; 200 render all.
  - [ ] A failed search keeps the previous hits and shows the error.
- **Test plan:** component test with a mocked search route for the debounce, the empty query and a failure; a 201-row case asserting the rendered row count; a manual scroll check.
- **Sources:** repo verified at ada9df66: `apps/web/src/components/reading/HighlightList.tsx` (lines 12 to 16, 108 to 118, 228 to 250, 340 to 380), `apps/web/src/server/handlers/highlights/search/route.ts` (read in full).
- **Baseline:** `[x]` implemented: search and the windowed list ship. `[ ]` for row measurement and for any paging of the list payload.
- **Arabic and RTL:** the search field and every snippet are `dir="auto"`, and the server folds Arabic and Latin together, so an Arabic query matches diacritic variants; the results list mirrors through the panel's own direction.
