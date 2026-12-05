# 17.75 Quotes: daily and milestone

**Status:** reachable - `apps/web/src/server/handlers/quotes/route.ts` exists and the import graph reaches it; `packages/core/tests/math.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the quote of the day, the milestone quote pick and the quote library routes. Core outputs were observed by running a copy of the module, not the repo test runner; the db layer and routes were read. Observed defects: the daily quote changes when a quote is added, the day is a UTC day, a milestone kind always shows one quote, and the list total ignores filters.

### QTD-001 The quote of the day changes when a quote is added

- **Parent / sub-features:** QTD-000 daily and milestone quotes. Children QTD-002, QTD-003.
- **What it does:** How the quote of the day is picked, why it is not stable through the day, and the learner's own timezone problem.
- **Rules and edge cases:**
  1. Verified: the pick is `list[hash(day) mod length]`, where the hash is FNV-1a of the text `YYYY-MM-DD` and the list is whatever the caller passes; the repo comment promises a stable pick within one day.
  2. Observed with 10 quotes: `2026-11-30` hashes to 1487828, mod 10 is 8, so the pick is the 9th item of the list; two calls give the same answer.
  3. Observed defect: the list the database passes is ordered newest first (`listQuotes` orders by `created_at` descending), so adding one quote shifts every position: with 10 quotes the pick for the day was item id 9; after adding a newest quote (11 items, index now 1 of the new list) it is id 1. A learner who adds a quote at noon sees the quote of the day change under them; deleting one does the same. The mod also changes with the length, so the pick moves even when the added quote is at the end.
  4. Observed defect: the day is a UTC day: a date given as text uses its first 10 characters, a `Date` uses the UTC date; for a Cairo learner (UTC+2) 01:30 local on Nov 30 is still Nov 29 UTC and returns the Nov 29 quote (id 3), while 23:30 local on Nov 30 returns the Nov 30 quote (id 9). The route `GET /api/quotes?mode=daily` takes no date from the caller and uses the server's UTC day, so the quote changes at 02:00 local time and not at midnight.
  5. Observed: a text that is not a date (`xx`, or an empty text) is accepted and gives a valid pick (index 2); an invalid `Date` throws `RangeError: Invalid time value`; an empty list throws `dailyQuote: no quotes available`, which the db layer turns into a null quote.
  6. Observed: over a 365 day year, 10 quotes were chosen 31 to 43 times each (expected 36.5): a fair spread, but in a 14 day run `17 Nov` to `30 Nov` the picks were 8, 3, 2, 8, 9, 10, 1, 2, 3, 4, 1, 2, 3, 9, so 7 of the 14 days repeated an earlier quote in the window and the same quote came on Nov 17 and Nov 20; there is no rule against showing the same quote two days in a row (not observed in this run, but nothing prevents it).
  7. Verified: when a tag or search filter matches nothing, the db falls back to the whole library; when it matches, the pick is made from the filtered list, so the quote of the day depends on the filter used by each screen.
  8. Rule: the pick is made from a fixed order that never changes when quotes are added: sort by `id` ascending, and the day's pick is stored (`quote_of_day(day, quote_id)`) the first time it is read, so it stays fixed for that local day whatever happens to the list.
  9. Rule: if the stored quote was deleted, a replacement is chosen by the same hash over the remaining quotes and stored; the screen shows no gap.
  10. Rule: the day is the learner's local day, sent by the client as `date` (`YYYY-MM-DD`) and checked against the pattern; an invalid value is a 400, never a quote.
  11. Rule: no repeat within 30 days when the library has more than 30 quotes (a rule of the proposal, the pool excludes the last 30 stored picks); with fewer, the oldest pick is allowed again.
  12. Rule: filters do not change the stored daily quote; a filtered view shows its own pick and says so.
- **Data:** Proposed table `quote_of_day` (migration 091 placeholder): `day` text primary key (`YYYY-MM-DD`), `quote_id` integer not null, `picked_at` text.
- **API and events:** Existing `GET /api/quotes?mode=daily&tag=&q=`; proposed `date=YYYY-MM-DD` and a 400 for a bad date; the answer already carries `date`.
- **UI:** A quote card on the home screen with the text, author and context; stays the same all day; a null state when there are no quotes.
- **Repo placement:** packages/core/src/quotes.ts and packages/db/src/repos/quotes.ts (exist)
- **Dependencies:** QTD-002, QTD-003
- **Acceptance:**
  - [ ] Adding a quote at noon does not change the day's quote.
  - [ ] At 01:30 on Nov 30 in Cairo the quote is the Nov 30 quote.
  - [ ] `date=xx` returns 400.
  - [ ] With 40 quotes no quote repeats inside 30 days.
  - [ ] Deleting the day's quote replaces it once and the replacement stays.
  - [ ] `2026-11-30` with the 10 quotes of the test library gives index 8 under the current hash.
- **Test plan:** Tests (core and db; the repo tests were not read): `hash_2026_11_30_mod_10_is_8`, `same_day_same_pick_today`, `pick_shifts_after_adding_newest_today` (documents), `pick_stable_after_adding_a_quote` (fails today), `utc_day_in_cairo_after_midnight_today` (documents), `local_day_pick_in_cairo` (fails today), `bad_date_text_accepted_today` (documents), `bad_date_rejected` (fails today), `invalid_date_object_throws_range_error`, `empty_list_throws_and_db_returns_null`, `fourteen_day_window_has_repeats_today` (documents), `no_repeat_within_30_days` (fails today), `year_spread_31_to_43_for_10_quotes`, `filter_no_match_falls_back_to_all`, `deleted_pick_replaced_once`.
- **Sources:** `packages/core/src/quotes.ts` (48 lines), `packages/core/src/math.ts` (`hashString`, a 32 bit FNV-1a hash), `packages/core/src/streaks.ts` (`dateKeyOf`, a UTC day), `packages/db/src/repos/quotes.ts` (`listQuotes`, `getDailyQuote`, `getRandomQuote`, `createQuote`), `packages/db/src/schema.ts` (`quotes`, line 693) and `apps/web/src/server/handlers/quotes/route.ts` (GET, POST and PATCH); core outputs quoted here were observed by running a copy (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner); the db and route facts are by reading, not run.
- **Baseline:** `[~]` a deterministic day hash pick, a null state and a filter fallback exist (read and run); a stored pick, an id order, the local day parameter, date checks and a repeat rule are `[ ]`; observed defects: the pick moves when a quote is added or deleted, the day is UTC.
- **Arabic and RTL:** Arabic quotes use the same pick; the day text is built with Western digits for the key even when the screen shows Arabic Indic digits (the key `٢٠٢٦-١١-٣٠` would hash differently, observed index 8 against the same 8 only by chance).

### QTD-002 Quotes for level ups and streaks: which tags and what the pick does

- **Parent / sub-features:** QTD-001, QTD-003.
- **What it does:** The milestone pick for a level up, a streak record, an achievement and a comeback.
- **Rules and edge cases:**
  1. Verified: four kinds have tag lists: level-up (mastery, discipline), streak (persistence, discipline), achievement (mastery, persistence), comeback (persistence, learning); any other kind, including an empty text, uses (discipline, persistence).
  2. Verified: the pool is the quotes that have any of those tags; with no such quote the pool is the whole library; the pick is `pool[hash('milestone:' + kind) mod pool size]`, so for one library the same kind always gives the same quote, for every learner and every occasion.
  3. Observed on the 10 quote test library (tags: ids 1, 4, 7, 10 mastery; ids 2, 5, 8 persistence; the rest none): level-up gives id 4, streak gives id 5, achievement gives id 8, comeback gives id 2, and an unknown kind and an empty kind both give id 2; two different occasions of a streak record therefore show the same quote every time, and the repo comment 'deterministic per kind so re-renders agree' is the cause.
  4. Observed: a quote with `tags: null` or no tags is treated as untagged; a library with no tagged quote falls back to all and gives id 8 for a streak.
  5. Observed: with only one quote tagged for a kind, that quote is always shown for that kind (library of 2, one tagged mastery: level-up gives it every time).
  6. Verified: the tag `learning` is in the comeback list but nothing in the db layer was read that gives quotes that tag; the seed data was not read (unverified), so the comeback list may be one tag short.
  7. Verified: there is no check that the library has tagged quotes and no way for a learner to see why a quote appeared.
  8. Rule: the milestone pick also uses an occasion key (the level number, the streak length or the achievement id) so repeat occasions vary: `hash('milestone:' + kind + ':' + key)`; the same occasion shown again (a re render) gives the same quote.
  9. Rule: the last 5 milestone quotes shown are remembered and excluded when the pool has more than 5 quotes.
  10. Rule: an unknown kind is an error in development and the discipline and persistence default in production, logged once.
  11. Rule: the learner can turn milestone quotes off in settings (`quotes.milestones`, default on), and a quote that was marked favorite is preferred inside the pool.
  12. Rule: the seed library has at least 3 quotes for each tag in the four lists (12 tags checked by a test over the seed file), so the fallback to the whole library is rare.
- **Data:** Proposed settings keys `quotes.milestones` (boolean) and a short memory of the last 5 milestone quote ids (a settings key `quotes.recentMilestones`, array of integers).
- **API and events:** `milestoneQuote(quotes, kind)` (exists in core); proposed `milestoneQuote(quotes, kind, occasionKey, recentIds)`. No route for milestone quotes was found in the files read (unverified).
- **UI:** A quote line in the level up and streak celebration screens; nothing when the setting is off.
- **Repo placement:** packages/core/src/quotes.ts (exists)
- **Dependencies:** QTD-001, QTD-003
- **Acceptance:**
  - [ ] The streaks at 7 days and 30 days can show different quotes.
  - [ ] The same occasion shown twice shows the same quote.
  - [ ] The last 5 shown are not shown again with a pool of 8.
  - [ ] With the setting off, no quote is shown.
  - [ ] An unknown kind logs once and uses the default tags.
  - [ ] Every tag in the four lists has at least 3 seed quotes.
- **Test plan:** Tests (core; the repo test file was not read): `level_up_streak_achievement_comeback_ids_4_5_8_2`, `unknown_and_empty_kind_use_default_tags_id_2`, `no_tagged_quotes_falls_back_to_all`, `null_tags_treated_as_untagged`, `single_tagged_quote_always_chosen`, `same_kind_always_same_quote_today` (documents), `occasion_key_varies_quote` (fails today), `same_occasion_same_quote`, `recent_five_excluded_when_pool_over_five`, `setting_off_hides_quote`, `favorite_preferred_in_pool`, `seed_has_three_quotes_per_tag`, `empty_list_throws`.
- **Sources:** `packages/core/src/quotes.ts` (48 lines), `packages/core/src/math.ts` (`hashString`, a 32 bit FNV-1a hash), `packages/core/src/streaks.ts` (`dateKeyOf`, a UTC day), `packages/db/src/repos/quotes.ts` (`listQuotes`, `getDailyQuote`, `getRandomQuote`, `createQuote`), `packages/db/src/schema.ts` (`quotes`, line 693) and `apps/web/src/server/handlers/quotes/route.ts` (GET, POST and PATCH); core outputs quoted here were observed by running a copy (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner); the db and route facts are by reading, not run.
- **Baseline:** `[x]` the tag lists, the pool and the deterministic pick exist (read and run); occasion keys, a recent memory, the setting, favorite preference and seed coverage are `[ ]`; observed defect: a kind always shows one quote.
- **Arabic and RTL:** Arabic milestone quotes need Arabic tags; the tag names are stored as written, so the four lists would not match an Arabic tagged library; the lists need a tag id or an alias table.

### QTD-003 Adding and finding quotes: limits and what the list does

- **Parent / sub-features:** QTD-001, QTD-002.
- **What it does:** The quote library routes and the list and search behavior.
- **Rules and edge cases:**
  1. Verified: adding needs a text of at least 3 characters and an author of at least 2 after trimming, a context of any length, and at most 6 tags (each tag any string); there is no maximum for the text, the author or a tag, and the route body cap of 1 MiB applies.
  2. Verified: the favorite route changes only `favorite` (true only when the body says true; any other value, or none, sets false); text, author and tags cannot be edited through the route although the repo function accepts them; an unknown id gives 404; the id is coerced from text to a number.
  3. Verified: the list reads every row, orders by creation time newest first and filters in memory: a tag must match exactly (case sensitive, `Learning` is not `learning`), a search is a lowercase substring on the text and the author together (not on the context or the tags); the `limit` is applied after filtering and the `total` is the count of all rows, not of the matches, so a screen that shows 'N of total' shows a wrong total when filtering.
  4. Verified: the random pick uses `Math.random` over the filtered list, with no memory, so the same quote can come twice in a row; nothing was found for deleting a quote in the route read (the repo imports a tombstone for sync, so the repo likely has a delete; the route has none, unverified).
  5. Verified: duplicates are allowed: the same text and author can be added any number of times.
  6. Verified: `isUserAdded` defaults to true on create, so a seed import must pass false.
  7. Rule: add trims and collapses inner white space, compares the new text and author with the existing ones in lower case with Arabic marks removed, and answers 409 with the existing quote when it is a duplicate.
  8. Rule: limits: text 600 characters, author 100, context 500, tag 30 characters, 6 tags (the 6 exists; the others are proposals from the quote card width).
  9. Rule: tags match without case, and the tag chips come from a distinct tag list route (`GET /api/quotes/tags` with counts).
  10. Rule: search also covers context and tags, and `total` is returned in two numbers, `matched` and `all`.
  11. Rule: edit and delete exist for user added quotes only; the seed quotes can be hidden but not deleted; deleting the quote of the day follows QTD-001.
  12. Rule: random never returns the same quote twice in a row when more than one matches.
- **Data:** Existing `quotes` columns: id, text, author, context, tags (json array of strings), is_user_added, favorite, created_at. Proposed: `hidden` boolean for seed quotes (migration 091 placeholder).
- **API and events:** Existing `GET /api/quotes?mode=daily|random|all&tag=&q=`, `POST /api/quotes`, `PATCH /api/quotes {id, favorite}`; proposed `PUT` and `DELETE` for user quotes and `GET /api/quotes/tags`.
- **UI:** A library list with tag chips, a search box, a favorite toggle on each row, an add form with a counter for the text, and a 409 message showing the existing quote.
- **Repo placement:** packages/db/src/repos/quotes.ts and apps/web/src/server/handlers/quotes/route.ts (exist)
- **Dependencies:** QTD-001, QTD-002
- **Acceptance:**
  - [ ] A 2 character text is refused with the route's message.
  - [ ] The same text added twice returns 409.
  - [ ] `Learning` finds quotes tagged `learning`.
  - [ ] A search for a context word finds the quote.
  - [ ] Filtering 100 quotes to 5 shows `5 of 100` correctly.
  - [ ] Random never returns the same quote twice in a row with 2 or more matches.
- **Test plan:** Tests (db and web; the repo tests were not read): `create_text_min_3_author_min_2`, `create_seven_tags_rejected`, `create_no_max_length_today` (documents), `create_duplicate_allowed_today` (documents), `create_duplicate_409` (fails today), `favorite_only_true_sets_true`, `favorite_unknown_id_404`, `list_order_newest_first`, `list_tag_case_sensitive_today` (documents), `list_tag_case_insensitive` (fails today), `list_search_text_and_author_only_today` (documents), `list_search_context_and_tags` (fails today), `list_total_counts_all_rows_today` (documents), `list_limit_after_filter`, `random_can_repeat_today` (documents), `random_no_immediate_repeat` (fails today), `edit_route_missing_today` (documents).
- **Sources:** `packages/core/src/quotes.ts` (48 lines), `packages/core/src/math.ts` (`hashString`, a 32 bit FNV-1a hash), `packages/core/src/streaks.ts` (`dateKeyOf`, a UTC day), `packages/db/src/repos/quotes.ts` (`listQuotes`, `getDailyQuote`, `getRandomQuote`, `createQuote`), `packages/db/src/schema.ts` (`quotes`, line 693) and `apps/web/src/server/handlers/quotes/route.ts` (GET, POST and PATCH); core outputs quoted here were observed by running a copy (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner); the db and route facts are by reading, not run.
- **Baseline:** `[~]` add, favorite, list, search and random exist (read); duplicate check, length limits, case blind tags, wider search, matched count, edit, delete and tag listing are `[ ]`; observed defects by reading: `total` ignores the filter, tags are case sensitive, random can repeat.
- **Arabic and RTL:** Search must remove Arabic marks and fold letter variants on both sides (the same fold as the rest of the library); the lowercase substring search does nothing for Arabic case but also does not fold marks.
