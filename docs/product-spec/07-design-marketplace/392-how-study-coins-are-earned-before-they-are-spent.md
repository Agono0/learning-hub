# 07.392 Design marketplace: how study coins are earned before they are spent

**Status:** reachable - `apps/web/src/server/handlers/world/verify/focus/route.ts` exists and the import graph reaches it; `packages/db/tests/world-ledger-integrity.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The earning checks are `verifyReviewForCoins` and `verifyFocusSessionForCoins` in `packages/core/src/world/verification.ts`, called by `apps/web/src/server/handlers/world/verify/review/route.ts` and `.../verify/focus/route.ts`, which write ledger rows through `recordCoinTransaction`. What coins buy is MKT-38700.

### MKT-39200 A focus claim with no ceiling

- **Parent / sub-features:** child of MKT-38700, children MKT-39200.1 (the claim), MKT-39200.2 (the ceiling), MKT-39200.3 (limits)
- **What it does:** Records that the focus route takes planned minutes, actual seconds and heartbeat count from the caller with only positive-number checks, and sets a ceiling on what one claim can pay.
- **Rules and edge cases:**
  - 1. Planned minutes are limited to 1 through 600, the same bounds as the standard session start in AMB-39602.
  - 2. Actual seconds cannot be more than the time since the session began, read from the stored session and not from the caller.
  - 3. The heartbeat count cannot be more than the seconds divided by the heartbeat interval, plus one.
  - 4. One session pays once, and a repeat claim for it is refused with a plain line.
  - 5. A claim that fails a check pays nothing and says which check, as the route returns `reason` now.
  - 6. The app never mints coins for a session it has no record of.
  - 7. A test claims 100000 minutes and finds it refused.
- **Data:** the ledger row and the session id.
- **API and events:** `POST /api/world/verify/focus`.
- **UI:** the finish screen; states: coins refused.
- **Repo placement:** `apps/web/src/server/handlers/world/verify/focus/route.ts` and `packages/core/src/world/verification.ts`.
- **Dependencies:** MKT-38700.
- **Acceptance:**
  - [ ] Minutes bounded.
  - [ ] Seconds from the stored session.
  - [ ] Heartbeats bounded.
  - [ ] One payment per session.
  - [ ] Unknown session pays nothing.
- **Test plan:** route test (a claim of 100000 minutes, a repeat claim), manual script (post a made-up claim).
- **Sources:** `apps/web/src/server/handlers/world/verify/focus/route.ts`, `packages/core/src/world/verification.ts`.
- **Baseline:** `[x]` the check refuses an unfinished exit, under 90 percent of planned time, and fewer heartbeats than one per 75 seconds, and pays one coin per minute plus 5 at 25 minutes or 15 at 50; `[ ]` `verifyFocusSchema` has `z.number().int().positive()` with no maximum, the route has no session id, and `referenceId` is `focus_${Date.now()}`, so a repeat claim is a new row, at commit 37105ab.
- **Arabic and RTL:** The refusal line is translated.

### MKT-39201 A review claim that the card was never reviewed

- **Parent / sub-features:** child of MKT-39200, children MKT-39201.1 (the review), MKT-39201.2 (the record), MKT-39201.3 (limits)
- **What it does:** Records that the review route takes a card id, a time and a rating from the caller and checks them against nothing stored, and sets what ties a coin to a real review.
- **Rules and edge cases:**
  - 1. A coin is paid for a review row that exists, with the card id and the rating the row holds.
  - 2. The elapsed time is read from the review row, not from the caller.
  - 3. One review pays once, and a repeat claim for the same review is refused.
  - 4. A card id that does not exist pays nothing.
  - 5. The pay is 1, 2 or 3 coins for ratings below 3, 3 and 4, as the code does now.
  - 6. The reference on the ledger row is the review id, not the card id, so each row points to one review.
  - 7. A test posts a claim for a card never reviewed and finds nothing paid.
- **Data:** the ledger row and the review row.
- **API and events:** `POST /api/world/verify/review`.
- **UI:** none for the person; the review screen shows the coins.
- **Repo placement:** `apps/web/src/server/handlers/world/verify/review/route.ts`.
- **Dependencies:** MKT-39200.
- **Acceptance:**
  - [ ] Paid for a real review.
  - [ ] Time from the row.
  - [ ] One payment per review.
  - [ ] Unknown card pays nothing.
  - [ ] Reference is the review id.
- **Test plan:** route test (a card with no review, a repeat claim), manual script (post a claim with a made-up card id).
- **Sources:** `apps/web/src/server/handlers/world/verify/review/route.ts`, `packages/core/src/world/verification.ts`.
- **Baseline:** `[ ]` the schema takes `cardId`, `elapsedMs` and `rating` and the route does not read any review or card row, and `referenceId` is `String(body.cardId)`; `[x]` `rating` is bounded to 1 through 4 and `elapsedMs` must be at least `MIN_REVIEW_DURATION_MS`, which is 1500, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39202 The five minute cap on review coins

- **Parent / sub-features:** child of MKT-39200, children MKT-39202.1 (the cap), MKT-39202.2 (the window), MKT-39202.3 (limits)
- **What it does:** Records that review coins are capped at 35 in a rolling five minutes, counted from the ledger, and sets what the person sees at the cap.
- **Rules and edge cases:**
  - 1. A review that would pass 35 coins in the window is paid only up to 35, as `Math.min` does now.
  - 2. A review at the cap pays nothing and says the cap was reached, with the minutes until it opens.
  - 3. The review itself still counts for the scheduler, and only the coin is withheld.
  - 4. The window counts only `verified_review` rows above zero, so a purchase does not open it.
  - 5. The cap does not apply to focus coins, which have their own rules in MKT-39200.
  - 6. The count and the write run in one transaction, so two claims at once cannot both pass the cap.
  - 7. A test sends claims until the cap and finds the last one trimmed and the next refused.
- **Data:** the ledger rows of the last five minutes.
- **API and events:** the review route returns `coinsAwarded` and `reason`.
- **UI:** the review screen; states: cap reached.
- **Repo placement:** `apps/web/src/server/handlers/world/verify/review/route.ts` and `packages/db/src/repos/world.ts` for `getRecentCoinEarnings5m`.
- **Dependencies:** MKT-39201.
- **Acceptance:**
  - [ ] Trimmed at 35.
  - [ ] Cap said with a time.
  - [ ] Review still counts.
  - [ ] Purchases do not open it.
  - [ ] One transaction.
- **Test plan:** route test (claims up to and past 35), manual script (review fast cards for five minutes).
- **Sources:** `packages/core/src/world/verification.ts`, `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` `MAX_REVIEW_COINS_PER_5M` is 35, the coins are `Math.min(coins, MAX - current)`, and `getRecentCoinEarnings5m` sums `verified_review` rows above zero from the last five minutes; `[ ]` the route reads the sum, then checks, then writes in three separate steps with no transaction, at commit 37105ab.
- **Arabic and RTL:** The minutes use the reader's digits.

### MKT-39203 Reasons that the schema lists and nothing writes

- **Parent / sub-features:** child of MKT-39200, children MKT-39203.1 (the reasons), MKT-39203.2 (the ledger), MKT-39203.3 (limits)
- **What it does:** Records that `coinTransactionReasonSchema` lists five reasons while the code seen in this pass writes three, and sets how the rest are handled.
- **Rules and edge cases:**
  - 1. The five reasons are verified review, verified focus block, market purchase, daily study goal and welcome bonus.
  - 2. The daily goal and welcome bonus have no writer yet, and the spec lists them as planned and not as working.
  - 3. A ledger row with a reason outside the five is refused when it is written.
  - 4. The reason is a closed list that the writer, the reader and the sync check all read.
  - 5. A welcome bonus, when added, is paid once per person and is checked against the ledger.
  - 6. A daily goal bonus is paid once per day and is checked against the ledger.
  - 7. A test lists every reason in the ledger and finds each is in the schema.
- **Data:** the ledger's reason column.
- **API and events:** none.
- **UI:** a receipt line, on the rule in MKT-34500.
- **Repo placement:** `packages/core/src/world/types.ts` and `packages/db/src/repos/world.ts`.
- **Dependencies:** MKT-39200.
- **Acceptance:**
  - [ ] Five reasons listed.
  - [ ] Two marked planned.
  - [ ] Unknown reason refused.
  - [ ] One closed list.
  - [ ] Once-only bonuses checked.
- **Test plan:** unit (write a row with reason `gift`), unit (read all reasons from a test ledger).
- **Sources:** `packages/core/src/world/types.ts`, `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` the schema lists `verified_review`, `verified_focus_block`, `market_purchase`, `daily_study_goal` and `welcome_bonus`, and the routes read in this pass write three of them; `[ ]` `recordCoinTransaction` takes `reason: string` with no check against the list, at commit 37105ab.
- **Arabic and RTL:** The receipt words are translated.

### MKT-39204 Limits of earning

- **Parent / sub-features:** child of MKT-39200, children MKT-39204.1 (the limits), MKT-39204.2 (the reader), MKT-39204.3 (checks)
- **What it does:** Holds the limits for earning, and the plain statement about what the checks are.
- **Rules and edge cases:**
  - 1. The checks are made on one device for one person, to make the coin mean some effort, and are not a defense against someone who edits their own data.
  - 2. The spec says so in plain words, and the app never calls the coins secure.
  - 3. The ledger's chained signatures show that rows were not changed later, and they do not show that a claim was true.
  - 4. A reader's balance is the last row's balance, as `getCoinBalance` reads it now.
  - 5. A balance of zero is shown when there are no rows.
  - 6. The route serves the user `default` only.
  - 7. A reader who disputes a balance can read the last 20 rows, as `getCoinTransactions` returns by default.
- **Data:** the ledger.
- **API and events:** none.
- **UI:** none; this is a design note.
- **Repo placement:** `packages/core/src/world/verification.ts` and `packages/db/src/repos/world.ts`.
- **Dependencies:** MKT-39200.
- **Acceptance:**
  - [ ] Plain words about the checks.
  - [ ] Coins never called secure.
  - [ ] Signatures described correctly.
  - [ ] Balance from the last row.
  - [ ] Last 20 rows readable.
- **Test plan:** unit (empty ledger balance, balance after three rows), manual script (read the last 20 rows).
- **Sources:** `packages/db/src/repos/world.ts`, `packages/core/src/world/verification.ts`.
- **Baseline:** `[x]` `getCoinBalance` returns `latest.balanceAfter` or 0 and `getCoinTransactions` defaults to a limit of 20 through `rowLimit`; the claim about the design purpose is this spec's reading and not a comment in the code, at commit 37105ab.
- **Arabic and RTL:** Direction independent.
