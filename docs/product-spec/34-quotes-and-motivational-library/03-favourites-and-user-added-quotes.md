# Favourites and user-added quotes

**Status:** reachable - `apps/web/app/quotes/page.tsx` exists and the import graph reaches it; `packages/db/tests/quotes-source-rotation.test.ts` imports it; not driven in a browser.

Folder 34 owns the quote library. Folder 19 (PLN-244 rewards, PLN-245 motivation dip) does not cover it.

Covers what the user owns inside the library: starring quotes and adding their own.

### QTS-301 Favourite toggle

- **Parent / sub-features:** QTS-101 child; related QTS-401
- **What it does:** The user stars a quote on the library card with a star button, and a "favorites" toggle in the filter bar shows only starred quotes. The state is stored on the quote row, so it survives reloads and re-seeding. There is one flag per quote, not per user, because the product is single-user.
- **Rules and edge cases:**
  1. `PATCH /api/quotes` takes `{id, favorite}` and writes the flag through `updateQuote`. Request validation edge cases are QTS-304.
  2. The page sends `!q.favorite` computed from its cached copy. Two tabs toggling the same quote can overwrite each other, since the PATCH sets a value instead of flipping.
  3. The star button has the fixed label "favorite" and carries no pressed state of its own, so a screen reader cannot tell a starred quote from an unstarred one. The filter toggle does set `aria-pressed`.
  4. The favourites toggle is a client-side filter on the already loaded list. It combines with tag and search filters, and an empty combination shows the "Nothing matches" state.
  5. A starred quote that is later deleted leaves nothing behind, since the flag lives on the same row. Goal pins are separate (QTS-401).
- **Data:** Column `quotes.favorite` boolean default false. No migration.
- **API and events:** `PATCH /api/quotes {id, favorite}` returns `{quote}` or 404. No events.
- **UI:** Star `IconButton` with label "favorite", filled amber when set; `aria-pressed` toggle "favorites" in the filter bar. Failure state: not built.
- **Repo placement:** `apps/web/src/server/handlers/quotes/route.ts` PATCH; `packages/db/src/repos/quotes.ts` `updateQuote`; `apps/web/app/quotes/page.tsx` `toggleFavorite`.
- **Dependencies:** QTS-101, QTS-103.
- **Acceptance:**
  - [ ] Starring a quote and reloading keeps it starred.
  - [ ] The favourites toggle with tag "focus" shows only starred focus quotes.
  - [ ] A PATCH without `favorite` is rejected with a validation error instead of clearing the star (after the fix).
- **Test plan:** Handler tests for set, clear, unknown id; UI test for the toggle and for an error toast once added.
- **Sources:** `apps/web/src/server/handlers/quotes/route.ts` (read); `apps/web/app/quotes/page.tsx` (read); `packages/db/src/repos/quotes.ts` (read).
- **Baseline:** [x] `apps/web/src/server/handlers/quotes/route.ts` PATCH stores the flag; error feedback and strict validation are not built.
- **Arabic and RTL:** The star icon is a symbol button, so it needs no mirroring beyond the page layout; its label is English only. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-302 Add your own quote

- **Parent / sub-features:** QTS-101 child; related QTS-201, QTS-202
- **What it does:** An "Add your own" panel on the library page takes a quote, an author, an optional context and comma-separated tags. Saving creates a row flagged as user-added, and the card then shows "(yours)" after the author. The save button stays disabled until the text has at least three characters and the author at least two.
- **Rules and edge cases:**
  1. The server schema trims and requires text of 3 or more and author of 2 or more characters, matching the button rule. A failure returns the message "Quote text and author are required." for either field.
  2. At most six tags are accepted. A seventh makes the whole request fail (feedback is QTS-305).
  3. No duplicate check: adding a quote identical to an existing one creates a second row, and it can then be picked as the daily quote.
  4. A new row is the newest, so it moves to the front of the list. The side effect on the daily pick is QTS-505.
  5. On success the form resets and the quotes queries are invalidated. A failed request leaves the form filled in.
- **Data:** Writes `quotes` with `is_user_added` true, `favorite` false and `created_at` now. No migration.
- **API and events:** `POST /api/quotes {text, author, context?, tags?}` returns 201 `{quote}`. No events. No MCP or CLI add command exists.
- **UI:** Panel with `SectionHeader` "Add your own", four inputs and a primary "Save quote" button. Error state: not built.
- **Repo placement:** `apps/web/src/server/handlers/quotes/route.ts` `createQuoteSchema` and POST; `packages/db/src/repos/quotes.ts` `createQuote`; `apps/web/app/quotes/page.tsx` `addQuote`.
- **Dependencies:** QTS-101, QTS-201, QTS-202, QTS-501.
- **Acceptance:**
  - [ ] A valid quote saves, appears first in the library and shows "(yours)".
  - [ ] Text shorter than three characters is rejected and the button is disabled.
  - [ ] A save error is shown to the user and the form keeps its values.
- **Test plan:** Handler tests for validation and 201; UI test for disabled button and reset; manual script adding a duplicate.
- **Sources:** `apps/web/src/server/handlers/quotes/route.ts` (read); `apps/web/app/quotes/page.tsx` (read); `packages/db/src/repos/quotes.ts` (read).
- **Baseline:** [~] `apps/web/src/server/handlers/quotes/route.ts` POST works; duplicate check and error display are not built.
- **Arabic and RTL:** The inputs accept Arabic text, but they carry no `dir="auto"`, so punctuation placement in an Arabic quote can look wrong. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-303 Edit and delete a user quote

- **Parent / sub-features:** QTS-101 child; related QTS-201
- **What it does:** The repo can update a quote text, author, context and tags and can delete a quote with a sync tombstone, but no web, MCP or CLI surface calls either. A user who mistypes a quote can only add a corrected one. This entry specifies the missing surfaces and the safety rules for them.
- **Rules and edge cases:**
  1. `updateQuote` accepts text, author, context and tags, trims them, and returns null for an unknown id. It does not check that text is at least three characters, so the validation must live in the handler.
  2. `deleteQuote` writes a pending tombstone for table "quotes" before deleting and commits it only if a row was removed. This is what lets sync propagate the deletion.
  3. Pin cleanup on delete is specified in QTS-403.
  4. Curated rows should be protected from deletion or at least restorable, because the seed would re-add a deleted curated quote on the next run and the user would see it return.
  5. An edit to the text of a curated row makes it differ from the seed tuple, so the seed inserts the original again (QTS-102 rule 1).
- **Data:** No new columns. Proposal: soft-hide flag for curated rows, migration 040 or later (proposal).
- **API and events:** Proposal: `PUT /api/quotes/:id` and `DELETE /api/quotes/:id` handlers, MCP tools `quote_update` and `quote_delete`. None exist today.
- **UI:** Proposal: edit and delete actions on user cards, confirm dialog on delete, denied state for curated rows.
- **Repo placement:** `packages/db/src/repos/quotes.ts` (`updateQuote`, `deleteQuote` exist); new handler under `apps/web/src/server/handlers/quotes/`; new tests in `packages/db/tests/`.
- **Dependencies:** QTS-101, QTS-401, QTS-601.
- **Acceptance:**
  - [ ] Deleting a user quote removes it from the library and records a sync tombstone.
  - [ ] Deleting a quote also removes its goal pins.
  - [ ] Editing a user quote persists text, author, context and tags.
- **Test plan:** Repo tests for tombstone and cascade; handler tests; UI confirm-dialog test.
- **Sources:** `packages/db/src/repos/quotes.ts` (read); `apps/web/src/server/handlers/quotes/route.ts` (read) (confirms only POST, PATCH and GET are exported).
- **Baseline:** [~] `packages/db/src/repos/quotes.ts` has `updateQuote` and `deleteQuote`; no caller exposes them.
- **Arabic and RTL:** No direction-specific behavior. Confirm dialog copy must use the page language once Arabic UI strings exist. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-304 Favourite request validation

- **Parent / sub-features:** QTS-301 child
- **What it does:** The favourite request is checked by a small schema that wants an integer `id` and an optional boolean `favorite`. The optional boolean is the weak point: a call that sends only an id is valid, and the handler turns the missing value into false. The call then clears a star the caller never meant to touch.
- **Rules and edge cases:**
  1. The handler writes `favorite === true`, so an omitted, null-like or non-boolean-coerced value all become false. Only an explicit true stars a quote.
  2. `id` is coerced with `z.coerce.number().int()`, so the string "7" is accepted and 7.5 is rejected with the message "id is required", which is the wrong message for a non-integer.
  3. An id with no matching row returns 404 `{error: "Quote not found"}` from the repo returning null. A valid id for a deleted quote behaves the same.
  4. The same PATCH route could carry text, author, context and tags, since `updateQuote` supports them, but the schema strips everything except `id` and `favorite`.
- **Data:** No data change. Proposal: make `favorite` required in the schema.
- **API and events:** `PATCH /api/quotes` 200 `{quote}`, 404 `{error}`, validation failure through `withRoute`. No events.
- **UI:** No change on screen; the page always sends a boolean.
- **Repo placement:** `apps/web/src/server/handlers/quotes/route.ts` `favoriteQuoteSchema` and PATCH; test file new under `apps/web/tests/`.
- **Dependencies:** QTS-301.
- **Acceptance:**
  - [ ] A PATCH with only an id returns a validation error and leaves the star unchanged.
  - [ ] A PATCH with a fractional id returns an error that names the id rule.
- **Test plan:** Handler tests for the omitted, true, false, fractional and unknown-id cases.
- **Sources:** `apps/web/src/server/handlers/quotes/route.ts` (read); `packages/db/src/repos/quotes.ts` (read).
- **Baseline:** [~] `apps/web/src/server/handlers/quotes/route.ts` PATCH works for the page; strict validation is not built.
- **Arabic and RTL:** No direction-specific behavior. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-305 Failure feedback on quote mutations

- **Parent / sub-features:** QTS-301 and QTS-302 sibling
- **What it does:** The add and favourite actions on the library page are TanStack mutations with only a success handler. When a request fails, nothing tells the user. The form keeps its values and the star stays as it was, so the page looks frozen rather than failed. The load error on the grid does have a callout, so the page is inconsistent.
- **Rules and edge cases:**
  1. `addQuote` and `toggleFavorite` define `onSuccess` and no `onError`. A 400, 404 or network error is dropped.
  2. The Save button is disabled only by `isPending` and the length rules, so after a failure the user can click again and repeat the same bad request.
  3. The grid query error shows a danger callout titled "Couldn't load your quote library". The daily hero has no error branch: a failed daily query shows the empty-library text, which is wrong while the library is full.
  4. Offline use is not handled. A star tapped without a connection is lost silently.
- **Data:** No data change.
- **API and events:** Uses the existing routes. No events.
- **UI:** Proposal: inline danger callout under the form for add errors, toast for star errors, error branch in the hero.
- **Repo placement:** `apps/web/app/quotes/page.tsx`; shared components `Callout` from `@/ui`.
- **Dependencies:** QTS-301, QTS-302, QTS-103.
- **Acceptance:**
  - [ ] A rejected add shows the server message under the form.
  - [ ] A failed star toggle shows an error and the star returns to its prior state.
  - [ ] A failed daily query shows an error, not the empty-library text.
- **Test plan:** UI tests with a mocked failing `apiSend` and `apiGet`.
- **Sources:** `apps/web/app/quotes/page.tsx` (read).
- **Baseline:** [ ] Not built: `apps/web/app/quotes/page.tsx` has no `onError` on either mutation.
- **Arabic and RTL:** Error messages are English only. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.
