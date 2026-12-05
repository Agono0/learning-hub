# Quote surfacing rules

**Status:** reachable - `apps/web/app/quotes/page.tsx` exists and the import graph reaches it; `packages/core/tests/math.test.ts` imports it; not driven in a browser.

Folder 34 owns the quote library. Folder 19 (PLN-244 rewards, PLN-245 motivation dip) does not cover it.

Covers how a quote is chosen to show: the daily quote, the dashboard quote, milestone quotes and the random quote.

### QTS-501 Daily quote of the day

- **Parent / sub-features:** Quotes surfacing; children QTS-502, QTS-503
- **What it does:** The quote of the day is a pure function of the date and the quote list. It takes the day key (YYYY-MM-DD), hashes it with FNV-1a 32-bit and uses the result modulo the list length as the index. The library hero shows it with the line "quote of the day" and "stable all day". The server and a cached client agree without sharing state, because they use the same list order.
- **Rules and edge cases:**
  1. The index is hash modulo list length, so a one-quote library always returns that quote and an empty one has no index. Mid-day change is its own entry, QTS-505.
  2. `dailyQuote` throws on an empty list. `getDailyQuote` catches the throw and returns `{quote: null, date}`, and the page shows the empty message.
  3. `getDailyQuote` casts the picked item to `QuoteRow` and returns the date it used, so callers can show which day the quote belongs to. Filter fallback is QTS-507 and the day key is QTS-506.
  4. The pure function is generic over `QuoteLike`, so any list with text and author works, which is what the core tests rely on.
- **Data:** No stored state. Input is the ordered quote rows and a day key; output a row. Proposal: store the chosen quote id per day if stability across edits is required (new table, migration 040 or later, proposal).
- **API and events:** `GET /api/quotes?mode=daily` returns `{quote, date}`. The route also accepts `tag` and `q`. No events.
- **UI:** Hero panel at the top of `/quotes` with skeleton, quote, author, context and caption; empty state message when no quotes exist.
- **Repo placement:** `packages/core/src/quotes.ts` `dailyQuote`; `packages/db/src/repos/quotes.ts` `getDailyQuote`; `packages/core/src/math.ts` `hashString`; `packages/core/src/streaks.ts` `dateKeyOf`.
- **Dependencies:** QTS-103, QTS-302.
- **Acceptance:**
  - [ ] Two calls with the same date and library return the same quote.
  - [ ] Adding a quote does not change today's quote (after the stored-pick fix), or the caption stops saying "stable all day".
  - [ ] An empty library returns `quote: null` and shows the empty message.
- **Test plan:** Core tests already cover determinism and rotation (`packages/core/tests/quotes.test.ts`); add a repo test for the empty-filter fallback and for the add-a-quote case.
- **Sources:** `packages/core/src/quotes.ts` (read); `packages/db/src/repos/quotes.ts` (read); `packages/core/src/math.ts` (read, `hashString`); `packages/core/src/streaks.ts` (read, `dateKeyOf`); `packages/core/tests/quotes.test.ts` (read).
- **Baseline:** [x] `packages/core/src/quotes.ts` `dailyQuote`; the mid-day stability gap is open.
- **Arabic and RTL:** Day keys are Gregorian ISO dates. No Hijri or Arabic-numeral behavior is built for the caption date. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-502 Dashboard quote

- **Parent / sub-features:** QTS-501 sibling
- **What it does:** The dashboard handler returns its own quote of the day inside the dashboard payload. It lists up to 500 quotes and picks index hash(today) modulo the list length. This is a second copy of the selection rule, written inline instead of calling `dailyQuote`, and it uses a different hash. The handler defines its own local `hashString` (multiply by 31, absolute value), not the FNV-1a `hashString` of `packages/core/src/math.ts` that `dailyQuote` uses. The dashboard quote and the `/quotes` hero quote therefore differ on most days.
- **Rules and edge cases:**
  1. The two paths hash the same day key over the same newest-first list but with different hash functions (local multiply-by-31 in the handler, FNV-1a in core), so the picks differ almost always. The 500-row limit on the dashboard list is a second, smaller divergence.
  2. The dashboard has no tag or search filter, so it never uses the fallback rule of QTS-501 rule 3.
  3. An empty library gives `quote: null` in the payload. The consumer must handle null.
  4. The handler uses its own `today` key, so any difference in how `today` is computed from the library hero's `dayKey(new Date())` would split the two quotes. The key source was not traced here.
  5. Both lists are re-read on each request, so a new quote changes the dashboard pick on the next load.
- **Data:** Payload field `quote: typeof quotes.$inferSelect | null` in the dashboard response type. No storage.
- **API and events:** Part of the dashboard route response in `apps/web/src/server/handlers/dashboard/route.ts`. No separate route.
- **UI:** Dashboard quote card; screen details were not read in this pass (unknown).
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts` should call `getDailyQuote` instead of repeating the rule; no new files.
- **Dependencies:** QTS-501, dashboard folder owner (unknown which folder, not on branch).
- **Acceptance:**
  - [ ] The dashboard quote equals the `/quotes` hero quote for the same day and library.
  - [ ] The dashboard payload keeps a null quote for an empty library.
- **Test plan:** Handler test comparing the dashboard quote with `getDailyQuote` for the same date on a 10-row and a 600-row library. Both tests fail on current main because of the different hash.
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts` (read, local `hashString` near the top and the pick in the GET handler); `packages/db/src/repos/quotes.ts` (read).
- **Baseline:** [~] `apps/web/src/server/handlers/dashboard/route.ts` returns a quote by its own inline rule; sharing the function is not done.
- **Arabic and RTL:** No direction-specific behavior in the selection. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-503 Milestone quotes

- **Parent / sub-features:** QTS-501 sibling; related QTS-202
- **What it does:** A milestone quote is chosen for a moment such as a level-up, a streak record, an achievement unlock or a comeback. The function prefers quotes whose tags match the moment and falls back to the whole library when none match. The choice is deterministic per kind, so a re-render shows the same quote. The function exists and is tested, but no application code calls it, so no user sees a milestone quote yet.
- **Rules and edge cases:**
  1. `MILESTONE_TAGS` maps level-up to mastery and discipline, streak to persistence and discipline, achievement to mastery and persistence, and comeback to persistence and learning. An unknown kind uses discipline and persistence.
  2. The pick hashes the string "milestone:" plus the kind, with no date. The same kind therefore gives the same quote for ever, until the library changes. It does not rotate between occasions.
  3. An empty library throws. A caller must catch it or check length first.
  4. The preferred pool is built from tags with an exact match. Quotes with only a user-made tag never join a pool.
  5. Calling code for the quote moment is a gap: no handler, page or toast reads `milestoneQuote` (a code search found it only in `quotes.ts` and tests).
- **Data:** No stored state. Constant `MILESTONE_TAGS: Record<string, string[]>` in core.
- **API and events:** Proposal: include a `quote` field in the level-up, streak-record and achievement responses, or a `GET /api/quotes?mode=milestone&kind=`. Neither exists.
- **UI:** Proposal: a quote line on the level-up and achievement celebration. States: none built.
- **Repo placement:** `packages/core/src/quotes.ts` `milestoneQuote`; callers would live in the XP and achievement handlers (not located).
- **Dependencies:** QTS-202, QTS-501; achievements and XP areas (other folders).
- **Acceptance:**
  - [ ] A level-up request returns a quote tagged mastery or discipline when one exists.
  - [ ] Two calls for the same kind return the same quote.
  - [ ] The caller handles an empty library without an error.
- **Test plan:** Core tests exist in `packages/core/tests/quotes.test.ts` and `packages/core/tests/motivation.test.ts`; add handler test when wired.
- **Sources:** `packages/core/src/quotes.ts` (read); `packages/core/tests/quotes.test.ts` (read); `packages/core/tests/motivation.test.ts` (read, quote section).
- **Baseline:** [x] implemented: `GET /api/quotes/milestone?kind=` (`apps/web/src/server/handlers/quotes/milestone/route.ts`), owner session, empty library answers `quote: null`, hidden quotes excluded. Wiring the quote line into the level-up and achievement celebration stays with folders 31 and 36.
- **Arabic and RTL:** No direction-specific behavior. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-504 Random quote on CLI and MCP

- **Parent / sub-features:** QTS-501 sibling
- **What it does:** A random quote is available from the command line as `learning-hub quote` and from the MCP tool `quote_random`, and from the web route with `mode=random`. Each call can return a different quote, unlike the daily pick. The CLI prints the text, the author and the context in parentheses.
- **Rules and edge cases:**
  1. Random uses `Math.random` over the filtered list, so it is not repeatable and tests must stub it.
  2. An empty library makes the CLI print a message pointing at the starter install command, the MCP tool return `{quote: null}`, and the route return `{quote: null}`.
  3. The MCP and CLI tools accept no tag or search argument, although the repo function does. A user cannot ask for a focus quote there.
  4. There is no repeat guard, so the same quote can come twice in a row.
  5. The web route is an unwrapped GET, so errors do not use the shared error envelope (see QTS-103).
- **Data:** No stored state.
- **API and events:** CLI command `quote` in `apps/cli/src/commands/system.ts`; MCP tool `quote_random` in `apps/mcp/src/tools/system.ts`; route `GET /api/quotes?mode=random`.
- **UI:** CLI text output. No web control for random; the page shows the daily hero only.
- **Repo placement:** `apps/cli/src/commands/system.ts`; `apps/mcp/src/tools/system.ts`; `packages/db/src/repos/quotes.ts` `getRandomQuote`.
- **Dependencies:** QTS-103, QTS-501.
- **Acceptance:**
  - [ ] `learning-hub quote` prints text, author and context.
  - [ ] `quote_random` returns `{quote: null}` on an empty library.
  - [ ] An optional tag argument narrows the pick (after it is added).
- **Test plan:** CLI test with stubbed random; MCP tool test for the empty case.
- **Sources:** `apps/cli/src/commands/system.ts` (read); `apps/mcp/src/tools/system.ts` (read); `packages/db/src/repos/quotes.ts` (read).
- **Baseline:** [x] `apps/cli/src/commands/system.ts` `quote` and `apps/mcp/src/tools/system.ts` `quote_random`.
- **Arabic and RTL:** Terminal output is left to right and an Arabic quote may render with reversed punctuation in some terminals. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-505 Daily quote changes when the library changes

- **Parent / sub-features:** QTS-501 child
- **What it does:** The library page tells the user the quote of the day is "stable all day". That is true only while the list stays the same. The pick is an index into a newest-first list, so adding a quote moves every other quote one place and changes the answer for the rest of the day. Deleting one has the same effect. A user who adds a quote and returns to the page sees a different "quote of the day".
- **Rules and edge cases:**
  1. The list is ordered by creation time, newest first, so a new row takes index 0 and shifts the rest. For a library of n rows, most days will map to a different row after one insert.
  2. The seed also changes the list. A seed run adds missing curated rows, so running it after an upgrade can change the quote for that day.
  3. The dashboard has its own pick over the same list (QTS-502), so both surfaces shift together, which hides the issue unless the user compares them with a cached page.
  4. A fix needs a stable order or a stored pick. Ordering by id does not help when rows are inserted, because new rows still change the length and so the modulo. Storing the chosen quote id for the day does.
  5. Sync can add rows from another device mid-day, which changes the pick the same way.
- **Data:** Proposal: table `quote_of_day` with `day` text primary key and `quote_id` integer, created on first read (migration 040 or later, proposal). Sync key would use the quote natural key, not the local id.
- **API and events:** No new route; `getDailyQuote` reads the stored pick first.
- **UI:** Hero caption keeps "stable all day" once the pick is stored.
- **Repo placement:** `packages/db/src/repos/quotes.ts` `getDailyQuote`; new schema and migration files.
- **Dependencies:** QTS-501, QTS-502, QTS-302, QTS-601.
- **Acceptance:**
  - [ ] After adding a quote, the quote of the day does not change.
  - [ ] After a seed run, the quote of the day does not change.
  - [ ] A new day produces a fresh pick.
- **Test plan:** Repo test: pick, insert a row, pick again with the same date; assert equal.
- **Sources:** `packages/db/src/repos/quotes.ts` (read); `packages/core/src/quotes.ts` (read); `packages/core/tests/quotes.test.ts` (read, tests cover a fixed list only).
- **Baseline:** [x] implemented: migration 363 `quote_of_day`; `getDailyQuote` stores the plain daily pick per day key and reads it first (`packages/db/tests/quote-of-day.test.ts`).
- **Arabic and RTL:** No direction-specific behavior. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-506 Day key and time zone of the daily pick

- **Parent / sub-features:** QTS-501 child
- **What it does:** The day that picks the quote comes from a key in YYYY-MM-DD form. The web client does not send a date, so the server decides what "today" is. For a user whose phone or browser is in another time zone from the server, the quote can switch at the wrong hour.
- **Rules and edge cases:**
  1. `dateKeyOf` slices the first ten characters of a string and calls `dayKey` for a Date. A UTC ISO string near midnight therefore gives the UTC date, not the user's local one.
  2. `getDailyQuote` takes an optional `date` string, but the route and the page never pass it, so the default `dayKey(new Date())` is used on the server.
  3. The route is documented as reading `mode=daily` only; a `date` query parameter is not read by the handler.
  4. A user who travels across midnight sees the quote switch when the server day changes, not when theirs does.
  5. Tests use fixed date strings, so none of them covers a local-versus-server mismatch.
- **Data:** No data. Proposal: accept `date` on `GET /api/quotes?mode=daily` and send the browser local day key from the page.
- **API and events:** `GET /api/quotes?mode=daily&date=YYYY-MM-DD` (proposal).
- **UI:** The caption already prints the date used, so a wrong day would be visible.
- **Repo placement:** `apps/web/src/server/handlers/quotes/route.ts` GET; `apps/web/app/quotes/page.tsx` query; `packages/core/src/streaks.ts` `dateKeyOf`.
- **Dependencies:** QTS-501, user day-boundary settings in the streak area.
- **Acceptance:**
  - [ ] The page sends its local day key and the returned `date` equals it.
  - [ ] A request with an invalid date string is rejected, not cut to ten characters.
- **Test plan:** Handler test with a `date` parameter; unit test around midnight in two offsets.
- **Sources:** `apps/web/src/server/handlers/quotes/route.ts` (read); `packages/db/src/repos/quotes.ts` (read); `packages/core/src/streaks.ts` (read, `dateKeyOf`).
- **Baseline:** [x] implemented: `GET /api/quotes?mode=daily&date=` validates the key and the page sends its local day (`apps/web/app/quotes/page.tsx`).
- **Arabic and RTL:** The date caption is Gregorian ISO. Arabic numerals and Hijri display are not built. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-507 Filtered daily quote falls back silently

- **Parent / sub-features:** QTS-501 child; related QTS-202
- **What it does:** The daily route accepts a tag and a search term. When they match nothing, the repo does not return empty. It falls back to the whole library and picks from that. A caller who asks for the daily "focus" quote can therefore get a persistence quote with no sign that the filter was dropped.
- **Rules and edge cases:**
  1. The fallback is `total > 0 ? (filtered.length > 0 ? filtered : whole library)`. The response has no flag saying the filter was ignored.
  2. The page itself calls daily without filters, so only API and future callers hit this.
  3. A filtered pool is also a different list from the unfiltered one, so the filtered daily quote differs from the hero quote for the same day by design.
  4. A tag typo such as "Focus" always falls back, because tag matching is case-sensitive (QTS-103).
- **Data:** Proposal: add `filtered: boolean` to the daily response.
- **API and events:** `GET /api/quotes?mode=daily&tag=` response `{quote, date}` plus the proposed flag.
- **UI:** None built.
- **Repo placement:** `packages/db/src/repos/quotes.ts` `getDailyQuote`; `apps/web/src/server/handlers/quotes/route.ts` GET.
- **Dependencies:** QTS-103, QTS-501, QTS-202.
- **Acceptance:**
  - [ ] A daily request with a tag that matches nothing reports that the filter was not applied.
  - [ ] A tag that matches returns a quote carrying that tag.
- **Test plan:** Repo test with a tag that has no matches.
- **Sources:** `packages/db/src/repos/quotes.ts` (read); `apps/web/src/server/handlers/quotes/route.ts` (read).
- **Baseline:** [x] implemented: `getDailyQuote` returns `filtered`, and the route passes it through.
- **Arabic and RTL:** No direction-specific behavior. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.
