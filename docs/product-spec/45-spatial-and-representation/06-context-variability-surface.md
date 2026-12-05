# 45.06 Context variability: session API, goals and audit page

**Status:** reachable - `apps/web/app/api/context-variability/route.ts` exists and the import graph reaches it; `apps/web/tests/context-variability-integration.test.ts` imports it; not driven in a browser.

Repo read on branch `docs/product-spec-1`, code read at `main` 3f6964447995e8a7b70dfbe5e2dd07ff91421b29. Template: `../00-entry-template.md`. The study idea (reviewing in more than one place and mood helps recall travel) is listed in 10-learning-integration/10-techniques-retrieval-and-spacing.md as TEC-008, which names the API as new (`POST /api/context/attribute`, `GET /api/context/report`) and the UI as not built. AS-BUILT: TEC-008. The shipped surface is `/api/context-variability` and the `/context-variability` page, described here. Numbers marked "by calculation" were worked out from the code, not run. Test files exist but their contents were not read.

### SPR-601 Context sessions on POST /api/context-variability

- **Parent / sub-features:** none; children SPR-602, SPR-603
- **What it does:** The user tells the app where they are studying (library, home, cafe) and how loud it is, and the app attaches that place to the reviews done while the session is open. The page and API only record context. They never change cards or schedules.
- **Rules and edge cases:**
  1. `POST` takes an `action`: `start`, `end`, `log`, `goal-add`, `goal-archive`. Goal actions are SPR-602.
  2. A place is 2 to 60 characters as typed, then normalized by `normalizePlace`: lowercase, only Unicode letters, digits, spaces and dashes, at most 40 characters, and at least 2 characters after cleaning. Noise is `quiet`, `moderate` or `loud`. Tags are at most 8, each at most 30 characters, with duplicates removed.
  3. `start` when the same place is already open returns that session with `created: false` and status 200. Otherwise it returns 201.
  4. `start` first closes any other open session, at `min(now, startedAt + 3 hours)` (`cappedEnd`, never before its start), so a forgotten session does not count a night of reviews. The store holds at most 5000 sessions; beyond that the reply is 409.
  5. `end` closes the open session, or the open session with a given positive `id` when the body carries one (the CLI and MCP tools cannot send an id, see SPR-703). With none open the reply is 404 "No open session to end".
  6. `log` records a past session by `startedAt` and `endedAt`. End must be after start, the span at most 12 hours, and the end not more than 5 minutes in the future. A session with the same start and place is not added twice.
  7. A session open for more than 3 hours is ignored by `getOpenContextSession`, so the page shows nothing open.
  8. Validation errors give 400, limit errors give 409.
- **Data:** table of context sessions per user (place, noise, tags, start, end), through `packages/db/src/repos/context-variability.ts`.
- **API and events:** `POST /api/context-variability`. No events are emitted.
- **UI:** the start form with a place field (placeholder "library, home, cafe") and the open-session bar with an end button.
- **Repo placement:** `apps/web/app/api/context-variability/route.ts` (a shim that re-exports the handler), `apps/web/src/server/handlers/context-variability/route.ts`, `apps/web/app/context-variability/page.tsx`, `packages/db/src/repos/context-variability.ts`, `packages/core/src/context-variability/` (attribute, audit, cues, plan, report, stats), tests `packages/db/tests/context-variability-repo.test.ts`, `packages/db/tests/context-variability-sync.test.ts`, `packages/core/tests/context-variability.test.ts`, `apps/web/tests/context-variability-integration.test.ts`.
- **Dependencies:** the review history for attribution (SPR-603).
- **Acceptance:**
  - [ ] Starting "Library" then starting "library" returns the same session with `created: false`.
  - [ ] Starting "cafe" while "library" is open closes "library" at `min(now, startedAt + 3 hours)`.
  - [ ] `end` with nothing open returns 404.
  - [ ] `log` with a 13 hour span returns 400.
  - [ ] A place of one character returns 400.
- **Test plan:** repo tests for the cap and the dedupe; route tests for every status code; one test for the 5000 limit.
- **Sources:** `apps/web/src/server/handlers/context-variability/route.ts`, `packages/db/src/repos/context-variability.ts`, `apps/web/app/context-variability/page.tsx` (read, verified).
- **Baseline:** [x] API and page. TEC-008 routes are not built under their listed names.
- **Arabic and RTL:** `normalizePlace` keeps any Unicode letter or digit (`\p{L}`, `\p{N}`), so an Arabic place name is accepted. Dashes and spaces stay, other marks are dropped. Lowercasing has no effect on Arabic, so spelling variants stay separate places.

### SPR-602 Context goals and goal readiness

- **Parent / sub-features:** SPR-601
- **What it does:** The user can state where and when they expect to be tested, for example "exam hall, 9 to 12". The app compares the past reviews with that target and says how familiar the target setting is, with a short script to rehearse it.
- **Rules and edge cases:**
  1. `goal-add` needs a label of 2 to 60 characters (inner whitespace collapsed), a place, `startHour` 0 to 23 and `endHour` 0 to 24. Start and end must differ. A window that wraps past midnight, such as 22 to 6, is allowed. The body also accepts an optional `noise` (`quiet`, `moderate`, `loud`), which is stored with the goal.
  2. The same label (any letter case) and place updates the existing goal and brings it back if archived. At most 20 active goals; the 21st gives 409.
  3. `goal-archive` is a soft delete. It returns 404 when the goal does not exist or is already archived.
  4. `goalReadiness` counts reviews that match the place and the hour window. It returns `matchShare`, `placeShare` and `hourShare`, with status `familiar` at 0.25 or more, `partial` at 0.10 or more, else `unfamiliar`.
  5. `reviewsToFamiliar` is `ceil((0.25 * total - matched) / 0.75)`, and 0 when already familiar. By calculation, 40 reviews with 4 matched need 8 more.
  6. It returns a three line reinstatement script: the first line names the place and the hours, the second line names the goal's noise level (near silence, plenty of background noise or some background sound) or, with no noise, tells the learner to notice the expected sounds, and the third asks for three small details of the setting.
  7. Readiness is a description of past reviews. The app does not schedule reviews in that place.
- **Data:** table of context goals per user (label, place, hours, archived flag).
- **API and events:** `goal-add` and `goal-archive` actions on `POST /api/context-variability`; the goals come back in the GET reply (SPR-603).
- **UI:** a goal form (label, place, start hour, end hour), a goal list with status and an archive button.
- **Repo placement:** same files as SPR-601 plus `packages/core/src/context-variability/plan.ts` and `cues.ts`.
- **Dependencies:** SPR-601, SPR-603.
- **Acceptance:**
  - [ ] A goal 22 to 6 counts a review at 01:00.
  - [ ] Adding the same label in another letter case updates, not duplicates.
  - [ ] A 21st active goal returns 409.
  - [ ] Archiving an archived goal returns 404.
  - [ ] With 40 reviews and 4 matched the reply says 8 more reviews are needed.
- **Test plan:** unit tests on the share math and the wrap window; route tests for 400, 404 and 409.
- **Sources:** `apps/web/src/server/handlers/context-variability/route.ts`, `packages/db/src/repos/context-variability.ts`, `packages/core/src/context-variability/` (read, verified).
- **Baseline:** [x] goals and readiness.
- **Arabic and RTL:** the label text is stored as typed. The place follows the SPR-601 limit.

### SPR-603 Audit, transfer gap and the context report page

- **Parent / sub-features:** SPR-601
- **What it does:** The page shows whether the user's reviews come from varied settings, and whether recall of a card drops when it is reviewed somewhere new. It also lists cards that look tied to one setting.
- **Rules and edge cases:**
  1. `GET /api/context-variability` takes `windowDays` (7 to 365, default 60) and `tz` (minutes east of UTC, from -840 to 840, default the server offset). It returns the audit, the report, the open session, the last 20 sessions and the goals. The page always sends 60 and the browser offset.
  2. At most 20000 reviews are read, newest first, with a `truncated` flag.
  3. `attributedShare` is the share of reviews that fall inside a logged session. Reviews outside any session are unattributed and are not used in the transfer gap.
  4. Breakdowns by place, time of day bucket, weekday or weekend, and noise hide groups with fewer than 8 reviews. Diversity is a normalized entropy.
  5. A card is "bound" when one context holds 0.8 or more of at least 4 reviews. At most 20 suggestions are returned.
  6. `transferGap` needs 6 or more cards. For each card the context of its first two reviews is its home and those two reviews are not counted. The gap is the recall difference between home and away reviews, with a 500 draw bootstrap that resamples cards with a fixed seed, so the same data gives the same interval.
  7. With a gap threshold of 0.03 the verdict is `context-bound`, `transfers` or `inconclusive`; below 6 cards it says there is not enough data.
  8. The report text says fewer than 20 reviews is not enough, and its caveats say the data are observational and cite Smith and Vela 2001.
  9. Nothing here writes to cards, schedules or reviews.
- **Data:** reads reviews and sessions. No new table.
- **API and events:** `GET /api/context-variability`.
- **UI:** page title "Context Variability", tables "By place", "By time of day", "Weekday or weekend", "By noise", and an empty state "No context-bound cards". I did not verify a noise selector in the start form.
- **Repo placement:** `packages/core/src/context-variability/audit.ts`, `report.ts`, `stats.ts`, `apps/web/app/context-variability/page.tsx`, `apps/web/app/api/context-variability/route.ts`.
- **Dependencies:** SPR-601, review history.
- **Acceptance:**
  - [ ] `windowDays=3` is rejected by validation (allowed 7 to 365), and `windowDays=60` is the default.
  - [ ] Five cards give the "not enough data" verdict and six can give a verdict.
  - [ ] Two runs on identical data give the same interval.
  - [ ] A place with 7 reviews does not appear in the "By place" table.
  - [ ] A card with 5 of 5 reviews in one place is listed as bound.
- **Test plan:** statistics unit tests with fixed seeds; route test for query handling; page test for the empty state.
- **Sources:** `packages/core/src/context-variability/audit.ts`, `report.ts`, `stats.ts`, `apps/web/src/server/handlers/context-variability/route.ts`, `apps/web/app/context-variability/page.tsx` (read, verified).
- **Baseline:** [x] audit, gap, report, page. TEC-008 names a different API and marks the UI as not built.
- **Arabic and RTL:** report text and table headers are English. Dates are bucketed by the sent `tz` offset.
