# Quote gaps and cross-cutting behavior

**Status:** reachable - `apps/web/app/quotes/page.tsx` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Folder 34 owns the quote library. Folder 19 (PLN-244 rewards, PLN-245 motivation dip) does not cover it.

Covers sync, search and the capabilities the library lacks. Entries here are about behavior that spans the earlier files or is not built.

### QTS-601 Quote sync identity and tombstones

- **Parent / sub-features:** Quotes library; related QTS-303, QTS-401
- **What it does:** When data syncs between devices, a quote is matched by a natural key made of its text and author, not by its local integer id. A deleted quote leaves a tombstone so another device removes it too. Goal pins sync as children of both the goal and the quote. This keeps the same quote from being duplicated when two devices both ran the seed.
- **Rules and edge cases:**
  1. The natural key is `txt:<text>:author:<author>`. Two quotes with the same text and author collapse to one on sync, which hides the user duplicate described in QTS-302.
  2. Editing the text or author changes the natural key, so on the other device the edited quote looks like a new row plus a missing old row, rather than an update.
  3. `deleteQuote` takes a pending tombstone before deleting and commits it only when a row went. A failed delete must not leave a tombstone.
  4. Pins are strict-parent children: a pin without both parents present is held back. If the quote was deleted on a device, the pin should be dropped, not retried for ever.
  5. Local integer ids differ between devices, so any feature storing a quote id outside the synced tables (for example a cached daily pick) must use the natural key.
- **Data:** No new fields. Natural keys and the parent map live in `packages/db/src/sync.ts`.
- **API and events:** Internal to sync; no public route. Backup is in `packages/db/src/backup.ts` (not read, unknown for quotes).
- **UI:** None.
- **Repo placement:** `packages/db/src/sync.ts`; `packages/db/src/repos/quotes.ts`.
- **Dependencies:** QTS-101, QTS-303, QTS-401; sync area folder.
- **Acceptance:**
  - [ ] Running the seed on two devices and syncing leaves one copy of each curated quote.
  - [ ] Deleting a quote on device A removes it on device B.
  - [ ] Editing a quote does not create a duplicate on the other device.
- **Test plan:** Sync tests with two in-memory databases; tombstone test for delete.
- **Sources:** `packages/db/src/sync.ts` (read, natural key and parent map); `packages/db/src/repos/quotes.ts` (read).
- **Baseline:** [~] `packages/db/src/sync.ts` keys quotes by text and author and tombstones deletes; edit-then-sync behavior is not tested.
- **Arabic and RTL:** Natural keys compare raw strings, so Arabic text with different diacritics or Unicode forms would count as different quotes. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-602 Quotes in global search

- **Parent / sub-features:** Quotes library; related QTS-103
- **What it does:** Quotes appear in the global search as the kind "quote", found by text, author or context, and a result links to the quotes page. A full-text table `fts_quotes` indexes text, author, context and tags together, which is wider than the library page search. A result opens `/quotes` without highlighting the quote.
- **Rules and edge cases:**
  1. The search repo uses a SQL LIKE fallback over text, author and context, and a separate FTS spec built in migration 018 that also includes tags. The two paths can return different results for the same term.
  2. The result title is the first 80 characters of the text, so long quotes are cut with no ellipsis.
  3. The result link is the fixed path `/quotes` with no id or filter, so the user lands on the page and must find the quote again.
  4. The library page search ignores context and tags that global search matches, so the same word can hit in one place and not in the other.
  5. Deleting a quote must remove its index row. Whether the FTS triggers handle deletes was not read, so it is unverified.
- **Data:** Virtual table `fts_quotes` over `text`, `author`, `context`, `tags` (migration 018).
- **API and events:** Part of the global search route. Kind label "Quotes" in `apps/web/src/lib/search-kinds.ts`. No events.
- **UI:** Search result row with the Quotes group label.
- **Repo placement:** `packages/db/src/repos/search.ts`; `packages/db/src/migrations/018-fts-omni.ts`; `apps/web/src/lib/search-kinds.ts`.
- **Dependencies:** QTS-103; search folder.
- **Acceptance:**
  - [ ] Searching an author name returns that author's quotes in the Quotes group.
  - [ ] Searching a word that appears only in a tag returns the quote through the FTS path.
  - [ ] A result click opens a view that shows the matched quote.
- **Test plan:** Search repo test for each field; UI test for the group label.
- **Sources:** `packages/db/src/repos/search.ts` (read); `packages/db/src/migrations/018-fts-omni.ts` (read); `apps/web/src/lib/search-kinds.ts` (read).
- **Baseline:** [~] `packages/db/src/repos/search.ts` indexes quotes; deep link to the quote is not built.
- **Arabic and RTL:** FTS tokenizing of Arabic was not examined, so Arabic search quality is unknown. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-603 Library gaps: language, sources and rotation

- **Parent / sub-features:** Quotes library; gaps summary for 01 to 05
- **What it does:** This entry records what the quote library cannot do today so planners do not assume it. There are no Arabic quotes, no per-quote source link, no way to hide a quote from the daily rotation, no reminder that sends the quote, and no way to set a daily quote by user choice. These are listed with the smallest first step for each. It adds no behavior beyond the items.
- **Rules and edge cases:**
  1. No quote has a language field, so a bilingual library cannot filter or pick by language. A first step is a `language` column with default "en" (proposal, migration 040 or later).
  2. The seed policy forbids loosely attributed quotes presented as documented, so any Arabic additions need documented sources and a context line.
  3. The daily pick cannot exclude a quote the user dislikes. A first step is a hidden flag read by the list used for picking, which must not change the stored favourite state.
  4. No notification or widget uses the daily quote. Scheduling belongs to the notification area, and this library would only supply the `getDailyQuote` result.
  5. None of the three user-facing routes returns who added the quote beyond the `isUserAdded` flag, so a shared library cannot show authorship.
- **Data:** Proposal only: `quotes.language` text, `quotes.hidden` boolean. No existing data holds either.
- **API and events:** Proposal: `GET /api/quotes?lang=ar`. Not built.
- **UI:** None built.
- **Repo placement:** Would touch `packages/db/src/schema.ts`, `packages/db/src/repos/quotes.ts`, `apps/web/app/quotes/page.tsx`.
- **Dependencies:** QTS-101, QTS-103, QTS-501; notification and i18n folders.
- **Acceptance:**
  - [ ] The gaps listed here are each either built or removed from this list when work lands.
  - [ ] A new Arabic quote carries a documented source in its context.
- **Test plan:** Review checklist run when a quote-related change is proposed.
- **Sources:** `packages/db/src/schema.ts` (read, no language or hidden column on `quotes`); `packages/db/src/seed.ts` (read, English tuples and policy comment).
- **Baseline:** [x] implemented: language and hidden (migration 118), source and rotation (migration 261, `quotes-source-rotation` tests).
- **Arabic and RTL:** Arabic quotes and RTL card rendering are not built. A card for an Arabic quote needs `dir="auto"` on text and context and a right-aligned author line. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.
