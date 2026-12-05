# Quote record and library storage

**Status:** reachable - `apps/web/app/api/quotes/route.ts` exists and the import graph reaches it; `packages/core/tests/quotes-context-cap.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Folder 34 owns the quote library. Folder 19 (PLN-244 rewards, PLN-245 motivation dip) does not cover it.

Covers the stored shape of a quote, how the curated library is seeded, and how the library is listed and searched. Selection logic lives in 05, tags and context in 02, user-owned behavior in 03.

### QTS-101 Quote record shape

- **Parent / sub-features:** Quotes and motivational library; children QTS-102, QTS-103
- **What it does:** Every quote is one row in the `quotes` table: a text, an author, an optional context line, a list of tags, a flag saying whether the user added it, a favourite flag and a creation timestamp. The same row feeds the daily quote, the library page, the dashboard, the CLI and the MCP tool, so there is a single place where a quote exists. The core pickers use a smaller `QuoteLike` shape (id, text, author, tags, context) so tests can run without a database.
- **Rules and edge cases:**
  1. `text` and `author` are NOT NULL in the schema. `context` is nullable and an empty or whitespace context is stored as NULL by `createQuote` and `updateQuote`.
  2. `tags` is a JSON text column typed `string[]`, NOT NULL, default `[]`. Reading a row never returns null tags from the database, but `QuoteLike.tags` allows `null` or `undefined`, so pickers must treat a missing list as empty.
  3. `isUserAdded` defaults to false in the schema, but `createQuote` defaults it to true. A row created by the seed script sets it to false explicitly. Any new insert path must state which it means.
  4. `createdAt` is an ISO string set by the database default when omitted. List order is newest first, so two rows created in the same millisecond have no defined relative order.
  5. Text and author are trimmed on write. The record does not enforce uniqueness, so the same quote can be stored twice by the user. Only the seed script de-duplicates, by exact text.
- **Data:** Table `quotes`: `id` integer primary key autoincrement, `text` text, `author` text, `context` text null, `tags` JSON text default `[]`, `is_user_added` integer boolean default 0, `favorite` integer boolean default 0, `created_at` text. Row type is `QuoteRow` from `repos/quotes.ts`. No new migration needed for the current shape.
- **API and events:** No route returns the record by id. `getQuote(id)` exists in the repo but no handler, MCP tool or CLI command calls it (checked in the files read). Quote reads go through `GET /api/quotes` modes in QTS-103.
- **UI:** No dedicated screen for a single record. The library card on `/quotes` shows text, author with a "(yours)" mark for user rows, the context line and tag chips.
- **Repo placement:** Schema in `packages/db/src/schema.ts`; repo in `packages/db/src/repos/quotes.ts` exported through `packages/db/src/repos/index.ts`; pure shape `QuoteLike` in `packages/core/src/quotes.ts`.
- **Dependencies:** QTS-102, QTS-103, QTS-301, QTS-401; `@learning-hub/core` and `@learning-hub/db`.
- **Acceptance:**
  - [ ] A quote created with whitespace-only context is stored with context NULL.
  - [ ] A quote created without tags has tags `[]`, not null.
  - [ ] `QuoteRow` and `QuoteLike` stay assignable so the core pickers accept database rows without a cast other than the one already in `getDailyQuote`.
- **Test plan:** Unit test of trimming and defaults against a test database with `setDb`; type check that `QuoteRow` satisfies `QuoteLike`.
- **Sources:** `packages/db/src/schema.ts` table `quotes` (read); `packages/db/src/repos/quotes.ts` (read); `packages/core/src/quotes.ts` (read). All read directly.
- **Baseline:** [x] `packages/db/src/schema.ts` `quotes` table and `packages/db/src/repos/quotes.ts` `createQuote`.
- **Arabic and RTL:** Text, author and context are plain strings with no stored language or direction field. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-102 Curated library seed

- **Parent / sub-features:** QTS-101 parent; sibling QTS-103
- **What it does:** The seed script ships a curated library of about one hundred quotes as tuples of text, author, context and tags. Running `npm run db:seed` adds only the quotes whose exact text is missing, so running it again changes nothing and never overwrites a favourite or an edit. The starter install path (`installStarterPack`, the CLI "starter install") runs a second seeding function, `seedCuratedData` in `packages/db/src/starter-catalog.ts`, which holds its own copy of the curated tuples and the same exact-text check, and reports how many quotes it added. So a fresh install gets the library without a manual step, and there are two copies of the quote list to keep in step.
- **Rules and edge cases:**
  1. Matching is by exact text equality. If the user edited a seeded quote text, the next seed run inserts the original again as a new row, because the edited text no longer matches.
  2. Seeded rows are inserted with `isUserAdded` false and `favorite` false. A user quote with the same text as a curated one blocks the curated insert and keeps its own user flag.
  3. All curated tags must come from the six words discipline, learning, persistence, focus, mastery, curiosity, as stated in the seed file comment. Nothing enforces this at runtime, so a typo in a tuple silently creates an orphan tag that no chip shows.
  4. The seed policy says attributions that are only popular must be marked in the context field and never presented as documented. A new curated entry without such a note must be a documented source.
  5. An empty database shows an empty state telling the user to run the seed command or add a quote. The library never ships empty after seeding, and `dailyQuote` throws on an empty list, so callers must guard.
  6. Two code paths seed quotes: the inline `main()` in `packages/db/src/seed.ts` and `seedCuratedData` in `packages/db/src/starter-catalog.ts`. Each has its own `CURATED_QUOTES` list and exact-text check, so a change to the rule must be made in both. Neither consults deletions, so a curated quote the user deletes comes back on the next run.
- **Data:** Constant `CURATED_QUOTES: QuoteTuple[]` where `QuoteTuple = [string, string, string, string[]]`, inserted in one batch insert in `main()`. No new table.
- **API and events:** CLI: `learning-hub starter install` prints "seeded +N quotes". `npm run db:seed` from root or `packages/db`. No HTTP route seeds quotes.
- **UI:** Empty library message on `/quotes`: no quotes yet, run the seed command or add one.
- **Repo placement:** `packages/db/src/seed.ts`; CLI output in `apps/cli/src/commands/system.ts`; second seeding path `seedCuratedData` in `packages/db/src/starter-catalog.ts`.
- **Dependencies:** QTS-101, QTS-201, QTS-202.
- **Acceptance:**
  - [ ] Running the seed twice leaves the row count unchanged.
  - [ ] Favouriting a seeded quote and re-running the seed keeps the favourite.
  - [ ] Every curated tuple has non-empty text, author and context and only the six allowed tags.
- **Test plan:** Seed against a temporary database twice and compare counts; a unit check that iterates the tuples and asserts the tag vocabulary.
- **Sources:** `packages/db/src/seed.ts` (read, header comment and `main()`); `apps/cli/src/commands/system.ts` (read, install message); `packages/db/src/starter-catalog.ts` (read, `seedCuratedData`).
- **Baseline:** [~] `packages/db/src/seed.ts` and `packages/db/src/starter-catalog.ts` `seedCuratedData` seed and are idempotent by text, but deleted curated quotes return, and the edited-text re-insert and tag vocabulary checks are not built.
- **Arabic and RTL:** All curated quotes are English. Seed text for Arabic readers is a gap tracked in 06-quote-gaps.md. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-103 Listing, searching and the quotes API

- **Parent / sub-features:** QTS-101 parent; selection in QTS-501
- **What it does:** The library can be read as a newest-first list, filtered by one tag and by a text search over text and author, with an optional limit. `GET /api/quotes` exposes this with three modes: daily (the default), random and all. The `all` mode returns the filtered list and the unfiltered total, which the page uses to show "nothing matches" versus an empty library.
- **Rules and edge cases:**
  1. The tag filter requires an exact, case-sensitive match against the stored tag list. A tag chip "Focus" would not match the stored "focus".
  2. Search is a lowercase substring test over text and author only. Context and tags are not searched by the list API, although the global full-text index does cover them (see QTS-601).
  3. `total` is the row count before filtering, even when a limit or filters apply, so it can exceed the returned list length.
  4. An unknown `mode` value falls through to the `all` branch rather than failing. The `q` parameter is lowercased in the handler and again in the repo.
  5. The GET handler is not wrapped in `withRoute`, so an unexpected repo error returns a framework 500 instead of the shared JSON error shape used by POST and PATCH.
  6. The page loads the whole library with `mode=all` and filters again in the browser, so tag and search state on screen are separate from the API filters.
- **Data:** No new fields. `listQuotes({tag, search, limit})` returns `{quotes, total}`; `getRandomQuote` returns a row or null.
- **API and events:** `GET /api/quotes?mode=daily|random|all&tag=&q=`. Responses: `{quote, date}`, `{quote}`, `{quotes, total}`. No events are emitted.
- **UI:** Library grid on `/quotes` with skeleton cards while loading, a danger callout "Couldn't load your quote library" on error, and an EmptyState "Nothing matches" when filters remove everything.
- **Repo placement:** `packages/db/src/repos/quotes.ts` `listQuotes`; `apps/web/src/server/handlers/quotes/route.ts`; shim `apps/web/app/api/quotes/route.ts`; page `apps/web/app/quotes/page.tsx`.
- **Dependencies:** QTS-101, QTS-202, QTS-501.
- **Acceptance:**
  - [ ] `mode=all&tag=focus` returns only rows whose tags include "focus" and a `total` equal to the whole library.
  - [ ] A search term matches text or author case-insensitively and does not match context.
  - [ ] An API error in the library query shows the danger callout on the page.
- **Test plan:** Repo unit tests for filters and limit; handler test per mode; UI test for loading, error and empty-match states.
- **Sources:** `packages/db/src/repos/quotes.ts` (read); `apps/web/src/server/handlers/quotes/route.ts` (read); `apps/web/app/quotes/page.tsx` (read); `apps/web/app/api/quotes/route.ts` (read).
- **Baseline:** [x] `packages/db/src/repos/quotes.ts` `listQuotes` and `apps/web/src/server/handlers/quotes/route.ts` GET.
- **Arabic and RTL:** Substring search lowercases with `toLowerCase`, which does not fold Arabic letter variants or strip diacritics. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.
