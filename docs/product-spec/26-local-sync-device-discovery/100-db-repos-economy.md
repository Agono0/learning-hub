# Database repositories: FSRS, XP, quotes, cards, notification center

**Status:** reachable - `packages/db/src/repos/cards.ts` exists and the import graph reaches it; `packages/db/tests/fsrs-repo.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{fsrs,xp,quotes,cards,notification-center}.ts` (headers and interfaces read this session).

### DISC-379 FSRS repository and append-only Undo

- **What it does:** repos/fsrs.ts centralizes FSRS-6 optimization, evaluation, rescheduling, and the Undo mechanism as one repository shared across the Web handlers, MCP tools, CLI, and headless server, so every host computes schedules from the same revlog view.
- **Repo placement:** `packages/db/src/repos/fsrs.ts`.
- **Rules:**
  - `loadActiveRevlogs` loads only non-undone revlog rows (globally or scoped to one `deckId`); evaluation, optimization, and rescheduling must never see a review the user undid.
  - Undo restores a `PreReviewSnapshot` of exactly the 11 FSRS card fields: id, due, stability, difficulty, elapsedDays, scheduledDays, reps, lapses, state, lastReview, learningStep; no other card fields are touched by an undo.
  - Undos are append-only: undoing writes to `revlogUndos` rather than deleting the revlog row, preserving the audit trail.
  - The heavy math (`evaluateFsrsWeights`, `optimizeFsrsWeights`, `rescheduleCardHistory`, `parseFsrsWeights`) comes from `@learning-hub/core`; the repo only loads and persists, never re-implements the algorithm.
  - Errors are typed: `CardNotFoundError` and `ValidationError` come from review-service so all hosts map them to the same user-facing messages.
  - All mutations run through `withTransaction`, matching the package-wide atomicity contract.
- **Acceptance:**
  - [ ] After undoing a review, `loadActiveRevlogs` no longer returns that row and the card's 11 FSRS fields match the pre-review snapshot exactly.
  - [ ] The original revlog row still exists after an undo, with a corresponding `revlogUndos` row.
  - [ ] Optimization on the same database returns identical weights whether invoked via Web, MCP, or CLI.
- **Baseline:** [x] Implemented: `packages/db/src/repos/fsrs.ts` shipped.
- **Dependencies:** DISC-374, DISC-376 (review rows this repo reads), DISC-361 (merge replay semantics on synced rows).
- **Notes:** Session construction (`buildSession`) is also sourced from core so study-session assembly matches across hosts.

### DISC-380 XP economy single write path

- **What it does:** repos/xp.ts is the one append-only write path for experience points: every XP producer outside card grades calls `awardXp`, and the module exports no update or delete API at all, making `xp_events` insert-only by construction.
- **Repo placement:** `packages/db/src/repos/xp.ts`.
- **Rules:**
  - Amounts always come from the core `XP_REWARDS` map; this module names sources and never re-derives a number, and rebalancing happens in core plus its golden tests.
  - The canonical `XP_SOURCES` map covers exactly review, lesson, teachback, focus, quest, habit, journal, idea, achievement, debate, and league; new sources are added there, not at call sites.
  - Dynamic sources (`boss` bounties, per-row quest rewards) are deliberately absent from `XP_SOURCES` and must pass an explicit `amount`; composite amounts (the review recall bonus computed in review-service) also pass `amount` explicitly.
  - The write surface is `XpWriter = Pick<Transaction, 'insert'>`: anything that can insert (a transaction handle or the db) can award, and nothing more.
  - Card grades keep flowing through review-service, which computes their composite amount there; the XP repo does not special-case reviews.
  - `xp_events` rows are never updated or deleted; corrections are new compensating rows, not edits.
- **Acceptance:**
  - [ ] A repository-wide search finds no update or delete on `xp_events` anywhere.
  - [ ] Awarding with a canonical source and no amount inserts exactly the `XP_REWARDS` value.
  - [ ] Awarding a `boss` source without an explicit amount is a compile-time error.
  - [ ] The emitted row's source string matches the `XPSource` union in core.
- **Baseline:** [x] Implemented: `packages/db/src/repos/xp.ts` shipped with the insert-only surface.
- **Dependencies:** DISC-375, DISC-376 (the other single-path producers).
- **Notes:** The `as const` on `XP_SOURCES` is load-bearing: it makes `CanonicalXpSource` a literal union so unknown sources fail at compile time.

### DISC-381 Quotes repository and deterministic daily selection

- **What it does:** repos/quotes.ts serves motivational quotes (seeded or user-added) with historical context, favorites, and a deterministic daily quote, so every surface shows the same quote of the day without coordination.
- **Repo placement:** `packages/db/src/repos/quotes.ts`.
- **Rules:**
  - The daily quote is computed by core's `dailyQuote`/`dayKey` over the quote set: pure functions of the date, so Web, CLI, MCP, and mobile all render the same selection on the same day with no stored pointer.
  - `listQuotes` supports optional tag and text search filtering and returns rows plus a total count, ordered newest first.
  - Creates accept `isUserAdded` so user quotes are distinguishable from curated seed rows; seed idempotency (DISC-377) depends on never overwriting either kind.
  - Deletes register a `pendingTombstone` from the sync layer, so a deleted quote stays deleted on every synced device instead of resurrecting on the next merge.
  - Patches are partial (favorite, text, author, context, tags) and leave unspecified fields untouched.
  - Favorites are a quote flag, not a separate table, so favoriting survives re-seeding and export/import of the quotes table.
- **Acceptance:**
  - [ ] Two surfaces queried on the same day return the same daily quote without any sync between them.
  - [ ] Deleting a quote on one device and syncing removes it on a peer rather than restoring it.
  - [ ] Tag filtering and text search compose (both filters apply together).
  - [ ] A favorited user-added quote survives `npm run db:seed`.
- **Baseline:** [x] Implemented: `packages/db/src/repos/quotes.ts` shipped.
- **Dependencies:** DISC-377 (seed rows this repo serves), DISC-358 (tombstone merge semantics).
- **Notes:** The SDT autonomy rationale for a daily quote lives in the module header; selection is motivational, not random-per-request.

### DISC-382 Cards and decks repository contract

- **What it does:** repos/cards.ts owns deck creation, AI-free basic card generation from text pairs, and the read-only card/review projections the cognitive tools share, replacing verbatim copies that previously lived in the MCP server.
- **Repo placement:** `packages/db/src/repos/cards.ts`.
- **Rules:**
  - `findOrCreateDeck` finds a deck by exact name or creates it; decks carry a unique name index, making this race-safe for the single-process hosts.
  - The basic-card parser accepts exactly three pair syntaxes: `Q:`/`A:` line pairs, `front :: back`, and `front | back`; anything else is not a basic card.
  - Parsing produces `ParsedBasicCard { front, back }` only; scheduling fields come from schema defaults at insert time, never from the parser.
  - The cognitive projections (weakness radar, sleep TMR planner, pretest protocol) are read-only selects; no cognitive tool writes through this repo.
  - Reads that can grow unbounded apply `rowLimit` from limits.ts (DISC-369), never a raw unbounded select.
  - One definition, every host: new card-ingest features land here, not in MCP tools, CLI commands, or route handlers.
- **Acceptance:**
  - [ ] All three pair syntaxes parse to identical `ParsedBasicCard` shapes for equivalent input.
  - [ ] Two concurrent `findOrCreateDeck("Bio")` calls yield one deck row.
  - [ ] The MCP server source contains no deck-upsert or pair-parser logic of its own.
  - [ ] A projection query over a large revlog respects the configured row limit.
- **Baseline:** [x] Implemented: `packages/db/src/repos/cards.ts` shipped; header documents the removed MCP copies.
- **Dependencies:** DISC-369 (row limits), DISC-374.
- **Notes:** The confusion-pair revlog query also moved here from MCP; it stays read-only.

### DISC-383 Notification Center repository contract

- **What it does:** repos/notification-center.ts persists the user-managed delivery policy as one JSON column and maintains the append-only `notification_log` delivery ledger behind the Notification Center's history feed.
- **Repo placement:** `packages/db/src/repos/notification-center.ts`.
- **Rules:**
  - The policy lives in the single `user_settings.notification_prefs` JSON column on purpose: adding channels later needs no migration, and unknown channel ids are dropped by the core parser instead of failing.
  - `getNotificationPrefs` returns stored JSON merged over catalog defaults via `parseNotificationPrefs`; a missing or partial stored object still yields a complete effective policy.
  - Updates are merge-then-revalidate: the stored object is overlaid with the patch, re-validated by the core parser, and written back, so partial storage stays safe even though route handlers send the full object.
  - `notification_log` is append-only: every delivery decision lands as a row (delivered and suppressed alike, with the reason), and rows are never updated.
  - Ledger entries are validated against `notificationLogEntrySchema` from core before insert.
  - The settings row is obtained through `getOrCreateUserSettings`, so a fresh database reads defaults without a settings bootstrap step.
- **Acceptance:**
  - [ ] Adding a new channel id to core requires no schema migration for the prefs store.
  - [ ] A stored prefs JSON containing an unknown channel id loads with that id dropped and the rest intact.
  - [ ] A suppressed delivery appears in `notification_log` with its suppression reason.
  - [ ] A brand-new database returns the catalog default policy on first read.
- **Baseline:** [x] Implemented: `packages/db/src/repos/notification-center.ts` shipped.
- **Dependencies:** DISC-374; PLAT-141 (the permission lifecycle this policy sits behind).
- **Notes:** Keeping the policy as JSON trades queryability for migration-free evolution; querying per-channel stats must parse rows, not columns.
