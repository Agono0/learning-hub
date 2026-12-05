# 06.401 Page designer: the read but never tested widget and cards that do not clear it

**Status:** reachable - `apps/web/src/components/CardMinerSheet.tsx` exists and the import graph reaches it; `packages/core/tests/retrieval.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The widget is `UntestedMaterialWidget` in `apps/web/src/components/dashboard/widgets.tsx` (registry id `untested`, title "Read but never tested", half width). Its data comes from `listUntestedMaterial` in `packages/db/src/repos/retrieval.ts` and `rankUntestedMaterial` in `packages/core/src/retrieval.ts`, and its action opens `CardMinerSheet`. The route `GET /api/insights/untested` is specified in the 26 lane and in LSI-602 and is not re-specified here. This file covers the widget face and the loop it promises.

### DSG-40100 A list that does not shrink after the person mines cards

- **Parent / sub-features:** child of DSG-010 (learning widgets), children DSG-40100.1 (the filter), DSG-40100.2 (the link), DSG-40100.3 (the refresh)
- **What it does:** Records that "Mine cards" from a row creates cards the list's own filter cannot see, so the row stays, and sets what a mined card must carry to clear it.
- **Rules and edge cases:**
  - 1. A source leaves the list only when a card has `source = 'sq3r:' || id` or a highlight of that source has a card id. A note leaves only with a card whose `note_id` equals it or a bullet with a card id.
  - 2. The sheet saves each card with `source: 'mined'` and a deck id, and sends no source id, note id or highlight. A card made this way matches none of the four tests.
  - 3. The row therefore stays after a full successful mine. The person can mine the same excerpt again and get duplicate cards.
  - 4. After saving, the sheet refreshes the decks and the `cards` queries but not `insights-untested`, which has a 60 second stale time. Even a fixed filter would show the old list for up to a minute.
  - 5. The widget passes only the excerpt to the sheet, so the sheet cannot know which row it came from. The sheet takes an optional origin `{kind, id}` and writes the matching link.
  - 6. A row that has cards but only from the mined path is counted as tested once the link exists.
  - 7. The empty state says "no fluency illusions here" only when the list is empty, and it stays honest only if rule 2 is fixed.
- **Data:** `cards.source`, `cards.note_id`, `highlights.card_id`, `note_bullets.card_id` (the existing link columns).
- **API and events:** `POST /api/cards/from-text`, `POST /api/cards`; the query key `insights-untested`.
- **UI:** each row's "Mine cards" button and the sheet; states: row, row after mining.
- **Repo placement:** `apps/web/src/components/CardMinerSheet.tsx`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-010, LSI-602.
- **Acceptance:**
  - [ ] A mined card carries its origin.
  - [ ] The row leaves the list after a mine.
  - [ ] The list refetches on sheet close.
  - [ ] A second mine of the same row is warned about.
  - [ ] The empty state is true.
- **Test plan:** integration (mine from a note, read the untested list), component test (the sheet invalidates the key).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/components/CardMinerSheet.tsx`, `packages/db/src/repos/retrieval.ts`.
- **Baseline:** `[x]` the filter tests and the saved card fields are as described in this reading of the code; `[ ]` the origin link and the refresh; whether another code path adds the link after save was not found (unverified).
- **Arabic and RTL:** Row text follows its own direction. The "opened" date uses the person's locale.

### DSG-40101 An excerpt that is only the first two thousand characters

- **Parent / sub-features:** child of DSG-40100, children DSG-40101.1 (the cut), DSG-40101.2 (the whole text), DSG-40101.3 (the notice)
- **What it does:** Sets what "Mine cards" works from, since the repo slices the first 2000 characters of the content.
- **Rules and edge cases:**
  - 1. The repo selects `substr(content, 1, 2001)` and the row builder trims and slices to 2000. Mining sees the start of a long source and never its end.
  - 2. A book chapter that fills many screens gets cards about its opening only, and the row then reads as handled once the link of DSG-40100 is fixed.
  - 3. The widget does not say that the text is cut. The sheet holds the text in state seeded from the excerpt (a reading of its props, the box itself was not read), so where it came from is not shown.
  - 4. The cut can end in the middle of a word or a sentence.
  - 5. A row whose content is only whitespace never appears, because the filter drops it with `trim`.
  - 6. The sheet shows a line such as "first 2000 characters" when the sample was cut, and a way to load the next part.
  - 7. A title that is blank is replaced by "Untitled source" or "Untitled note" in the repo, so the boundary schema does not fail.
- **Data:** `excerpt` (up to 2000 characters).
- **API and events:** none new.
- **UI:** the sheet's text box; states: whole text, cut text.
- **Repo placement:** `packages/db/src/repos/retrieval.ts`, `apps/web/src/components/CardMinerSheet.tsx`.
- **Dependencies:** DSG-40100.
- **Acceptance:**
  - [ ] A cut sample is labeled.
  - [ ] The next part can be loaded.
  - [ ] A cut does not end inside a word.
  - [ ] Blank content is never listed.
  - [ ] A blank title has a name.
- **Test plan:** unit (the repo with a 5000 character source), component test (the label).
- **Sources:** `packages/db/src/repos/retrieval.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Baseline:** `[x]` the 2000 character slice, the whitespace filter and the untitled names; `[ ]` the label, the next part and the word boundary cut.
- **Arabic and RTL:** A cut counts code points, not bytes, so Arabic text is not split inside a letter (spec rule, not checked in code).

### DSG-40102 An Open link that goes to a list, not to the item

- **Parent / sub-features:** child of DSG-40100, children DSG-40102.1 (the target), DSG-40102.2 (the kind icon), DSG-40102.3 (the date)
- **What it does:** Sets where "Open" goes, since the repo sets the link by kind alone.
- **Rules and edge cases:**
  - 1. `hrefFor` returns `/reading` for a source and `/notes` for a note, with no id. The person lands on the page and must find the item again.
  - 2. The row shows a book icon for a source and a file icon for a note, and the title is cut with an ellipsis, so two similar titles look alike.
  - 3. The "opened" date is the last read time for a source (or the date it was added) and the last update for a note (or the date it was created). A note edited yesterday reads "opened" yesterday even if nobody opened it.
  - 4. A row with no date shows no date text. It sorts after every dated row.
  - 5. The link carries the item id as a query value, and the target page opens that item (spec rule).
  - 6. The label for a note says "edited", and for a source says "opened".
  - 7. Dates use the person's locale with the month as short text, as the code does.
- **Data:** `href`, `lastOpenedAt`.
- **API and events:** none new.
- **UI:** the row with the title, the icon, the date and two buttons.
- **Repo placement:** `packages/db/src/repos/retrieval.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40100.
- **Acceptance:**
  - [ ] Open lands on the item.
  - [ ] The note label says edited.
  - [ ] Equal titles can be told apart.
  - [ ] An undated row shows no date.
  - [ ] The date follows the locale.
- **Test plan:** component test (a note and a source row), manual script (click Open on the third row).
- **Sources:** `packages/db/src/repos/retrieval.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Baseline:** `[x]` the two fixed targets, the two icons, the date text and the nulls-last sort; `[ ]` an item id in the link and a separate note label. Whether `/reading` and `/notes` read a query id was not checked.
- **Arabic and RTL:** The title uses `dir="auto"`. The ellipsis cuts on the end side.

### DSG-40103 Five rows shown of twenty, and a count that cannot reach past twenty

- **Parent / sub-features:** child of DSG-40100, children DSG-40103.1 (the cap), DSG-40103.2 (the header count), DSG-40103.3 (the rest)
- **What it does:** Sets what the widget tells the person about how much is left.
- **Rules and edge cases:**
  - 1. The repo returns at most 20 rows. The widget shows 5 (`UNTESTED_MAX_ROWS`) and writes "and N more read-but-untested items" for the rest.
  - 2. The header count shows the length of what came back, so it never passes 20. A person with 140 untested items sees 20 and "and 15 more".
  - 3. The "more" line is plain text with no link, so the other 15 cannot be reached from the dashboard.
  - 4. Ranking is newest first, so the old material that has gone longest untested is the last to show.
  - 5. The count in the header and the text are labeled "20 or more" when the repo hit its cap.
  - 6. The "more" line links to a page that lists all of them (see DSG-40102 for the target).
  - 7. A loading state shows "Checking what you never tested". An error shows the empty text, because the widget reads only `data` and `isLoading`.
- **Data:** the cap 20 and the visible rows 5.
- **API and events:** `GET /api/insights/untested`.
- **UI:** the header count and the "more" line; states: loading, empty, list, list over five, failed fetch.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`, `packages/db/src/repos/retrieval.ts`.
- **Dependencies:** DSG-40102, DSG-40100.
- **Acceptance:**
  - [ ] The count says "or more" at the cap.
  - [ ] The "more" line is a link.
  - [ ] A failed fetch is not shown as the empty state.
  - [ ] Order choice is stated.
  - [ ] Five rows show at most.
- **Test plan:** component test (4, 5, 20 rows, an error), unit (the repo cap).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/retrieval.ts`, `packages/db/src/repos/retrieval.ts`.
- **Baseline:** `[x]` the cap of 20, the five rows, the plain "more" text, newest first and the failure falling to the empty text; `[ ]` the "or more" label, the link and a failure state.
- **Arabic and RTL:** Numbers follow the locale digits. The "more" line reads right to left.

### DSG-40104 Limits of the read but never tested widget

- **Parent / sub-features:** child of DSG-40103, children DSG-40104.1 (the claim), DSG-40104.2 (the scope), DSG-40104.3 (the settings)
- **What it does:** Holds the limits of what the widget can say about a person's study.
- **Rules and edge cases:**
  - 1. The widget finds material with zero cards. It does not find material with too few cards, or cards that were never reviewed.
  - 2. The title says "never tested" while a card may exist and have never been answered. The text is a claim about cards, and the spec says so.
  - 3. The widget has no settings. It has a half width slot, a registry id and no options (see DSG-006 for the contract).
  - 4. It does not show other kinds of reading, such as a web clip or a highlight with no source row. Which kinds exist in `sources` was not read in this pass.
  - 5. The empty text praises the person ("no fluency illusions here"), which the filter cannot prove (DSG-40100 rule 7).
  - 6. The list is read only. No button removes a row, snoozes it or marks it as not worth testing.
  - 7. A snooze is a spec idea and needs its own column. It is not in the schema.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the widget.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40103, DSG-006.
- **Acceptance:**
  - [ ] The title and text match what is measured.
  - [ ] The empty text makes no claim of fluency.
  - [ ] A row can be put aside.
  - [ ] The kinds counted are listed.
  - [ ] Settings are stated as none.
- **Test plan:** unit (the filter with an unreviewed card), manual script (put a row aside after the fix).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `packages/db/src/repos/retrieval.ts`.
- **Baseline:** `[x]` the widget is registered with id `untested`, takes no props and offers no snooze or remove; `[ ]` a settings contract, a snooze, and a measure of reviewed cards.
- **Arabic and RTL:** No new direction rule.
