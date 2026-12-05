# 50.10 Review pipeline handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/review/route.ts` (plus `card-ids.ts` beside it), `apps/web/src/server/handlers/review/{stats,undo,attempt-image}/route.ts`, `packages/db/src/review-service.ts`, `packages/db/src/repos/{fsrs,stats,visual}.ts` and `packages/core/src/review.ts`. The shims in `apps/web/app/api/review/**/route.ts` only re-export these handlers with `runtime = 'nodejs'`. No inventory entry in `26-local-sync-device-discovery/` covers these four routes (checked 215 to 226 and the e2e files), so this file is their first spec coverage. Nothing here was run; every rule was read in code.

### RVQ-101 Session scope: deck, decks, course and the due window

- **Parent / sub-features:** RVQ (review pipeline handlers). Children: RVQ-102..108.
- **What it does:** `GET /api/review` builds the review queue. The caller scopes it by `deckId`, by a comma list `deckIds`, by `courseId`, or by nothing (all decks). Candidates are unsuspended cards due up to 7 days ahead, capped at 1000 rows, and core `buildSession` picks and orders the session from them.
- **Rules and edge cases:**
  1. `deckIds` is split on commas and each part must parse to a positive integer; non-numeric and non-positive parts are dropped silently (`route.ts` lines 97 to 103). With no `deckIds`, a lone `deckId` becomes a one-element list. No validation error is raised for junk parts; they just narrow nothing.
  2. Exactly one requested deck filters with `eq(cards.deckId, ...)`; several use `inArray`. Zero requested decks means no deck filter at all.
  3. `courseId` looks up the course row. A missing course or a course with `deckId` null returns 200 with `{ ok: true, cards: [], mode, course: null }`, not a 404. A found course forces the filter to the course's own deck and forces the mode to `cram` regardless of the `mode` query value.
  4. The candidate query asks for cards with `due <= now + 7 days`, unsuspended only, limited to 1000 rows. Buried cards (`buryUntil` in the future) pass this query and are filtered inside `buildSession` (`isAvailable`).
  5. `limit` comes from `queryLimit(searchParams, 20, 100)`: default 20, clamped to 1..100, and `-1`, `NaN`, `''` and `0.5` all fall back to 20 (`apps/web/src/lib/query-params.ts`).
  6. `mode` is read raw from the query string and cast to `SessionMode`. Any string other than `pretest` or `cram` behaves as `normal` inside `buildSession`; it is echoed back in the response as sent.
- **Data:** reads `cards` (due, state, reps, stability, suspended, buryUntil, deckId, sourceKey), `decks` (desiredRetention, fsrsWeights, delayedFeedback), `courses` (id, title, slug, deckId), `cardEmbeddings`, `revlog`, `user_settings`. Nothing is written.
- **API and events:** `GET /api/review?deckId=&deckIds=&courseId=&cardIds=&limit=&mode=` returns `{ ok, cards, explicit, earlyCount, mode, course, retention, corrections }`. No events.
- **UI:** the review page composes the query at `apps/web/app/review/page.tsx` line 330 (`deckParam`, `courseId`, `limit`, `mode`).
- **Repo placement:** `apps/web/src/server/handlers/review/route.ts` GET; candidates ordered by `buildSession` in `packages/core/src/review.ts`.
- **Dependencies:** RVQ-102 (explicit lists bypass this scope partially); RVQ-103 (ordering); FSO-101 (same deck-over-global settings chain).
- **Acceptance:**
  - [ ] `deckIds=abc,-3,5` queries deck 5 only and answers 200.
  - [ ] An unknown `courseId` answers 200 with an empty `cards` array and `course: null`.
  - [ ] `limit=0.5` and `limit=-1` both behave as `limit=20`.
  - [ ] With `courseId` set, the response `mode` is `cram` even when `mode=normal` was sent.
- **Test plan:** handler tests per scope branch (single deck, multi deck, course found, course missing, course without deck). `apps/web/tests/ui/review-explicit.spec.ts` covers the explicit-list UI path only.
- **Sources:** the files in the header (read); `apps/web/src/lib/query-params.ts` (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior in the handler; card content is passed through untouched.

### RVQ-102 Explicit card lists for exam-prep days

- **Parent / sub-features:** RVQ. Parent RVQ-101.
- **What it does:** `cardIds=<comma list>` pins the session to exactly those cards, in the order given. Due dates and `buildSession` are skipped; scope, suspension and bury still apply, and one bad id fails the whole request.
- **Rules and edge cases:**
  1. Parsing lives in `parseCardIds` (`card-ids.ts`). Absent means the ordinary queue. Present but empty, any part not matching `^[1-9]\d{0,14}$`, more than 100 ids (`MAX_EXPLICIT_CARD_IDS`) or any duplicate is a 400 with a specific message each; nothing is silently trimmed.
  2. Every listed id must exist, be unsuspended, not buried (`buryUntil <= now`) and inside the deck or course scope from RVQ-101. One failure rejects the request with 400, the message "some cards are unknown, suspended, buried or outside the chosen deck/course" and the offending ids under `cardIds`.
  3. Cards come back in the request order, not in any scheduling order, and carry the same `previews` and `blind` fields as the ordinary queue (RVQ-104).
  4. Non-due cards are allowed on purpose (early review is the exam-prep case). The response counts them: `explicit: true` and `earlyCount`, the number of listed cards whose `due` is after `now`. Ordinary queues return `explicit: false` and `earlyCount: 0`.
  5. The 7-day candidate query and the recent-revlog join still run for an explicit request (the candidate result is discarded), so explicit sessions pay the same two queries plus the id fetch.
- **Data:** reads only; same tables as RVQ-101.
- **API and events:** `GET /api/review?cardIds=1,2,3[&deckId=]`. Response additions: `explicit`, `earlyCount`. No events.
- **UI:** the exam-prep flow sends picked cards; covered end to end by `apps/web/tests/ui/review-explicit.spec.ts`.
- **Repo placement:** `apps/web/src/server/handlers/review/card-ids.ts`; the explicit branch in `route.ts` lines 122 to 145.
- **Dependencies:** RVQ-101 (scope still applies); RVQ-104 (previews and blind still computed).
- **Acceptance:**
  - [ ] `cardIds=1,1` answers 400 naming duplicates.
  - [ ] `cardIds=` (empty) answers 400, not the ordinary queue.
  - [ ] One buried id in the list answers 400 and names it.
  - [ ] A listed card due tomorrow returns with `earlyCount` 1.
- **Test plan:** `apps/web/tests/review-card-ids.test.ts` covers the parser branches; add a handler test for the all-or-nothing eligibility rejection.
- **Sources:** `card-ids.ts` (read); `route.ts` explicit branch (read); `apps/web/tests/review-card-ids.test.ts` test names (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### RVQ-103 Ordering: hypercorrection first, then mode order, then interleaving

- **Parent / sub-features:** RVQ. Parent RVQ-101.
- **What it does:** The queue order is decided in three layers: core `buildSession` ranks candidates, semantic interleaving spreads similar cards apart when embeddings exist, and course sessions round-robin across lessons.
- **Rules and edge cases:**
  1. Each candidate carries its most recent ACTIVE revlog entry (rating, confidence, reviewedAt). The join excludes undone reviews with `NOT EXISTS (SELECT 1 FROM revlog_undos ...)`, so an erased review never drives ordering.
  2. `buildSession` always leads with confident-wrong cards (last rating 1 with confidence 1), newest first. Undone-then-retried cards sort by their new review.
  3. Mode `normal`: due cards only, most overdue first, ties by lowest id. Mode `pretest`: never-reviewed cards (reps 0) before due cards. Mode `cram`: due dates ignored, lowest stability first, ties by lowest id. Course sessions always run as `cram`.
  4. After `buildSession`, decks are round-robin interleaved per tier inside core (`roundRobinByDeck`), so a multi-deck session alternates decks while keeping each deck's internal priority.
  5. Semantic interleaving (Kornell and Bjork 2008 contrast) runs only when the session is not a course session, has more than 2 cards and at least one `cardEmbeddings` row matches. Then `interleaveBySemanticDistance` reorders; with zero embedding rows the weak-first order survives untouched.
  6. Course sessions instead round-robin by lesson: the lesson key is segment 1 of `sourceKey` split on `/` when it starts with `lhcf:`; cards without that pattern form one group. The per-lesson weak-first order is preserved by `interleaveBy`.
  7. The response order is exactly the `buildSession` order filtered back to full rows; a candidate row missing from the session map is dropped, never appended.
- **Data:** reads `cardEmbeddings.embedding` (JSON vector) for the session ids only.
- **API and events:** part of `GET /api/review`. No events.
- **UI:** the review page consumes the array in order and shows one card at a time (`apps/web/app/review/page.tsx`).
- **Repo placement:** `buildSession`, `interleaveBy`, `interleaveBySemanticDistance` in `packages/core/src/review.ts`; the wiring in `route.ts` lines 174 to 260.
- **Dependencies:** RVQ-101; the embeddings indexer (`/api/embeddings/index`, not yet specced as-built).
- **Acceptance:**
  - [ ] A card whose only review was undone does not lead the queue as confident-wrong.
  - [ ] With embeddings present, two near-duplicate cards are not adjacent (contrast rule).
  - [ ] A course session alternates lessons while each lesson stays weak-first.
- **Test plan:** core tests for `buildSession` modes exist in `packages/core/tests`; add a handler-level test that seeds `cardEmbeddings` and asserts the reorder, and one for the undone-review exclusion.
- **Sources:** `packages/core/src/review.ts` (read); `route.ts` (read).
- **Baseline:** [x] works as described; the semantic interleaving path has no handler-level test.
- **Arabic and RTL:** no direction-specific behavior.

### RVQ-104 Per-card previews, the blind flag and delayed-feedback corrections

- **Parent / sub-features:** RVQ. Parent RVQ-101.
- **What it does:** Every card in the response carries `previews` (the interval label each of the four grades would produce) and `blind` (the deck hides answers and grades blind). A single-deck session on a delayed-feedback deck also returns `corrections`, the last 24 hours of blind-graded misses to restudy first.
- **Rules and edge cases:**
  1. Preview settings resolve per card: the deck's `desiredRetention` and `fsrsWeights` when set, else the first `user_settings` row, else 0.9 and null. One session can mix cards computed with different settings.
  2. `previewGrades` runs for all four grades per card (`Promise.all` over the session), so response cost grows with the session size.
  3. `blind` is `decks.delayedFeedback ?? false` per card. It is a deck property, so an all-decks session can mix blind and sighted cards.
  4. `corrections` is computed only when exactly one deck was requested and the session is not a course session and that deck has `delayedFeedback` true. All-decks and course sessions always return `corrections: []`, even if every deck in them is delayed-feedback.
  5. The corrections query is `listDelayedFeedbackCorrections({ deckId, now })` in the db layer: the last 24 hours of blind-graded misses (rating 1 to 2) for restudy before the queue (Butler and Roediger 2008).
  6. The response also echoes the global `retention` (first settings row, default 0.9), even when every card's previews used a deck override.
- **Data:** reads `decks.desiredRetention`, `decks.fsrsWeights`, `decks.delayedFeedback`, `user_settings`, revlog-derived corrections.
- **API and events:** response fields `cards[].previews` (record of grade 1..4 to label), `cards[].blind`, `corrections`, `retention`. No events.
- **UI:** the review page types this response at `apps/web/app/review/page.tsx` line 196 and shows the restudy list for a delayed-feedback deck.
- **Repo placement:** `route.ts` lines 262 to 320; `previewGrades` and `checkHypercorrection` in `packages/core/src`; `listDelayedFeedbackCorrections` in `packages/db/src/repos/fsrs.ts`.
- **Dependencies:** FSO-101 (same settings chain); RVQ-105 (the grade that produces a correction).
- **Acceptance:**
  - [ ] A two-deck session on delayed-feedback decks returns `corrections: []`.
  - [ ] A card in a deck with its own weights previews with those weights, a sibling card without falls back to global.
  - [ ] `retention` in the response is the global value even under deck overrides.
- **Test plan:** handler test with a delayed-feedback deck and a seeded miss inside 24h; a second test with two decks asserting the empty corrections.
- **Sources:** `route.ts` (read); `packages/db/src/repos/fsrs.ts` corrections query (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### RVQ-105 POST /api/review: one atomic grade through executeReview

- **Parent / sub-features:** RVQ. Parent RVQ-101; sibling RVQ-106..108.
- **What it does:** `POST /api/review` commits one grade. Body `{ cardId, grade, confidence, timeMs?, today?, tzOffset? }` goes through `executeReview` in `packages/db/src/review-service.ts`: one `BEGIN IMMEDIATE` transaction that updates the card, appends the revlog row, awards XP, rolls the streak and applies Elo/BKT mastery when the card is linked to a skill.
- **Rules and edge cases:**
  1. The schema requires `cardId` a positive int, `grade` in 1..4, `confidence` 0 or 1. `timeMs` defaults to 5000 inside the service when absent or negative; `confidence` defaults to 1 there. `today` must parse as a date or the request is 400; it becomes `now` for the whole review.
  2. The FSRS-6 scheduler is cached per (retention clamped to 0.5..0.97, weights) pair (`schedulerKey`). Deck weights that fail `parseFsrsWeights` fall back to the stock vector, not an error.
  3. `elapsedDays` is the rounded day gap since `lastReview`, floored at 0; retrievability is the model's forgetting curve at that gap, rounded to 4 decimals, and null for new cards (state 0 or stability 0).
  4. The revlog id is `now.getTime()`; on a collision the id becomes `max(existing max id, now+1) + 1`, so two reviews in the same millisecond both land. The row stores the PRE-review state per the Anki spec.
  5. XP is `XP_REWARDS.review` plus `XP_REWARDS.reviewRecall` when grade >= 3 and confidence 1, appended through `awardXp` inside the same transaction.
  6. The streak row updates via `recordActivity` and is inserted with `freezes: 2` defaults when no row exists yet.
  7. Elo/BKT runs only when `card.skillId` is set; the attempt count passed to the K-decay is the card's FSRS `reps` (mastery-service documents the difference from exam submit).
  8. A missing card throws `CardNotFoundError`, which `withRoute` maps to 404. Validation errors from the schema are 400.
  9. The response carries the full pre-review card snapshot (`preReview`) for the client undo buffer, fresh `nextPreviews` for the updated card, a `hypercorrection` verdict (`checkHypercorrection` with confidence mapped 1 to 5 and 0 to 1, the correct answer dug out of content `back`, `basic.back` or the first `typein` accepted answer, empty string otherwise), and `day`, the local day key computed with the client's `tzOffset` (clamped to -720..840, default 0).
- **Data:** writes `cards`, `revlog`, `xp_events`, `streaks`, mastery rows; reads `decks` and `user_settings` for the previews.
- **API and events:** `POST /api/review`. Response: `{ ok, card, preReview, revlogId, nextPreviews, due, intervalDays, xp, streak, elo, retrievability, hypercorrection, day }`. `eventBus` is imported by the service; XP and mastery write through their canonical repos.
- **UI:** the review page posts at `apps/web/app/review/page.tsx` line 544; the same pipeline serves `QuickHudModal.tsx` and `QuickReviewWidget.tsx`, so the dashboard micro-review and the HUD grade identically.
- **Repo placement:** `apps/web/src/server/handlers/review/route.ts` POST; `executeReview`, `getScheduler`, `updateStreakInTx` in `packages/db/src/review-service.ts`; `applySkillResponse` in `packages/db/src/mastery-service.ts`.
- **Dependencies:** RVQ-107 (undo consumes `preReview`); FSO-102 (the optimizer later reads this revlog).
- **Acceptance:**
  - [ ] Two reviews posted in the same millisecond both appear in revlog.
  - [ ] `grade: 5` answers 400; an unknown `cardId` answers 404.
  - [ ] A confident correct grade earns strictly more XP than an unconfident one.
  - [ ] The response `preReview` equals the card row before the write.
- **Test plan:** service tests exist in `packages/db`; add a handler test for the `today` override and one asserting `day` respects `tzOffset`.
- **Sources:** `review-service.ts` lines 1 to 320 (read); `route.ts` POST (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior; `correctAnswer` extraction is content-shape based, not locale based.

### RVQ-106 GET /api/review/stats: retention, today, forecast

- **Parent / sub-features:** RVQ. Parent RVQ-101.
- **What it does:** Returns true retention from the `v_true_retention` SQL view, today's review tallies and the 30-day due forecast. All three come from the shared stats repo, so web, the headless server, MCP and CLI answer identically.
- **Rules and edge cases:**
  1. `getTodayReviewTallies` buckets by UTC day (`substr(reviewed_at, 1, 10)`), counts a review correct when `rating > 1`, rounds `avg(time_ms)` and excludes undone reviews with the canonical `NOT EXISTS revlog_undos` clause. A day with no reviews returns zeros and `avgTimeMs: null`.
  2. `getTrueRetention` reads the first row of the view; an empty view yields `{ total: 0, retained: 0, retention_pct: null }`.
  3. The forecast is `forecastNext30Days` from core over unsuspended card due dates.
  4. The route takes no parameters; every caller gets the same global numbers. There is no per-deck stats variant on this route.
  5. The route runs inside `withRoute`, so failures carry the shared ApiError envelope; the header comment marks this as the last route converted, completing the envelope across `/api`.
- **Data:** reads `revlog`, `revlog_undos`, `cards` (via the view and the forecast), the `v_true_retention` view.
- **API and events:** `GET /api/review/stats` returns `{ trueRetention, today: { day, reviews, correct, avgTimeMs }, forecast }`. No events.
- **UI:** the analytics page is the only consumer (`apps/web/app/analytics/page.tsx` lines 13 to 24 and 203, marked F-08(1) in code).
- **Repo placement:** `apps/web/src/server/handlers/review/stats/route.ts`; `getTrueRetention`, `getTodayReviewTallies`, `getDueForecast` in `packages/db/src/repos/stats.ts`.
- **Dependencies:** RVQ-107 (undos change these numbers); ADR 0004 (the undo exclusion clause).
- **Acceptance:**
  - [ ] An undone review is absent from `today.reviews`.
  - [ ] With no reviews ever, `retention_pct` is null and `avgTimeMs` is null.
  - [ ] The route ignores query parameters.
- **Test plan:** repo-level tests in `packages/db` for the tallies; add a handler test that seeds one undone review for today and asserts the count.
- **Sources:** `stats/route.ts` (read); `packages/db/src/repos/stats.ts` lines 1 to 100 (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior; the day bucket is UTC, not locale.

### RVQ-107 POST /api/review/undo: snapshot restore with an append-only tombstone

- **Parent / sub-features:** RVQ. Parent RVQ-105.
- **What it does:** Restores a card to the `preReview` snapshot from RVQ-105 and records an undo tombstone in `revlog_undos`. The revlog row is never deleted; derived views, analytics and the FSRS optimizer all exclude tombstoned rows.
- **Rules and edge cases:**
  1. The body is `{ cardId, revlogId?, preReview }`; `preReview.id` must equal `cardId` or the route throws `ApiError(400)` before touching the db.
  2. The snapshot is strictly validated: state int 0..3, stability finite >= 0, difficulty 0..10, elapsedDays, scheduledDays, reps, lapses and learningStep ints >= 0, `due` an ISO date, `lastReview` an ISO date or null. Any violation is `ValidationError` (400).
  3. Only the card's latest ACTIVE review can be undone. With `revlogId` sent, it must equal that row's id, else `UndoConflictError` (409): stale, replayed, another card's id. Without `revlogId`, the snapshot `state` must equal the latest active revlog's recorded pre-review state.
  4. Cross-checks tie the snapshot to recorded facts: snapshot state must equal the revlog state, snapshot reps and lapses must not exceed the card's current values, and a snapshot `lastReview` newer than the review time is rejected (400). Stability, difficulty and due are not stored on revlog, so those stay client-trusted inside the validated ranges.
  5. The restore writes exactly the snapshot fields onto the card and inserts the tombstone with `onConflictDoNothing`; `revlogUndone` is whether that insert changed a row. The response also carries `revlogDeleted` with the same value (an alias kept for older clients).
  6. `UndoConflictError` maps to 409 with the message; any other error propagates through `withRoute`.
  7. Streak, XP and Elo from the undone review are NOT rolled back; only the card schedule and the revlog's derived-view membership change.
- **Data:** writes `cards` (restore) and `revlog_undos` (tombstone: revlogId, cardId, undoneAt). Never deletes.
- **API and events:** `POST /api/review/undo` returns `{ ok, card, revlogId, revlogUndone, revlogDeleted }`. No events.
- **UI:** the review page keeps the undo buffer and posts at `apps/web/app/review/page.tsx` line 633.
- **Repo placement:** `apps/web/src/server/handlers/review/undo/route.ts`; `undoCardReview`, `UndoConflictError`, `assertValidSnapshot` in `packages/db/src/repos/fsrs.ts` lines 256 to 395.
- **Dependencies:** RVQ-105 (source of the snapshot); RVQ-106 and FSO-102 (consumers of the exclusion).
- **Acceptance:**
  - [ ] Undoing the same review twice answers 409 the second time.
  - [ ] A snapshot with `reps` above the card's current reps answers 400.
  - [ ] After undo, `v_true_retention` no longer counts the review.
  - [ ] XP earned by the undone review stays in `xp_events`.
- **Test plan:** `apps/web/tests/review-undo-route.test.ts` covers 200, stale 409, replay 409, cross-card 409 and two 400 shapes; add a view-level test for the retention exclusion.
- **Sources:** `undo/route.ts` (read); `packages/db/src/repos/fsrs.ts` (read); the undo test file test names (read).
- **Baseline:** [x] works as described; the non-rollback of XP and streak is deliberate in code but worth an owner note.
- **Arabic and RTL:** no direction-specific behavior.

### RVQ-108 /api/review/attempt-image: append-only handwriting audit

- **Parent / sub-features:** RVQ. Parent RVQ-101.
- **What it does:** Stores and reads back base64 snapshots of handwritten or sketched attempts at a card. GET returns the latest attempt for a card; POST appends a new one.
- **Rules and edge cases:**
  1. GET requires `cardId` as a positive safe integer (`queryId`); missing, `0`, negative, fractional or non-numeric all throw `ApiError(400, 'cardId query parameter required')`.
  2. GET returns the row with the highest id for the card (`orderBy id desc, limit 1`), or `attempt: null`. There is no list endpoint; history is write-only from the API.
  3. POST validates `{ cardId: positive int, reviewId?: positive int, imageData: string }`. `imageData` must be at least 10 characters and at most 8 * 1024 * 1024 characters (`MAX_IMAGE_DATA_CHARS`), the base64 data URL cap added with the request-size hardening.
  4. The JSON body cap for this route is the image cap plus 4 KB (`MAX_ATTEMPT_IMAGE_BODY_BYTES`), enforced by `readJson` before schema parsing; an over-cap body fails before validation.
  5. The insert is append-only (`logCardAttemptImage`): `cardId`, optional `reviewId`, `imageData`, `createdAt` now. Nothing links `reviewId` to an existing revlog row; it is stored as sent.
  6. The response is `{ ok: true, logged }` with the full inserted row, image data included.
- **Data:** table `card_attempt_images` (cardId, reviewId nullable, imageData, createdAt). Writes only through POST.
- **API and events:** `GET /api/review/attempt-image?cardId=` and `POST /api/review/attempt-image`. No events.
- **UI:** the review page posts a canvas snapshot at `apps/web/app/review/page.tsx` line 2477.
- **Repo placement:** `apps/web/src/server/handlers/review/attempt-image/route.ts`; `logCardAttemptImage` and `getLatestCardAttemptImage` in `packages/db/src/repos/visual.ts` lines 80 to 112.
- **Dependencies:** RVQ-105 (`reviewId` is the revlog id a grade returned).
- **Acceptance:**
  - [ ] `cardId=1.5` on GET answers 400.
  - [ ] A 9-character `imageData` answers 400.
  - [ ] A body over 8 MB + 4 KB is rejected before schema validation.
  - [ ] Two posts for one card make GET return the second.
- **Test plan:** `apps/web/tests/query-param-hardening.test.ts` covers the GET 400s; `apps/web/tests/request-size-large-bodies.test.ts` and `request-size-policy.test.ts` cover the caps. Add a round-trip test for latest-wins.
- **Sources:** `attempt-image/route.ts` (read); `packages/db/src/repos/visual.ts` (read); the three test files by name (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior; handwriting images are opaque bytes.
