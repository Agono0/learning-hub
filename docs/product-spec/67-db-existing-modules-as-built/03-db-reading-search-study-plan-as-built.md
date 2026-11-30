# 67.3 Reading library, scoped search and study plan as built on main (AS-BUILT)

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/db/src/repos/reading.ts`, `packages/db/src/repos/search.ts`, `packages/db/src/repos/study-plan.ts`, `packages/core/src/exam-prep/pace.ts`, `apps/web/src/server/handlers/reading/route.ts`, `reading/highlights/route.ts`, `search/route.ts` and `study-plan/route.ts`. These four surfaces had no storage or handler entry on the spec tip: `listSourceLibrary`, `createManualHighlight`, `updateHighlightLink`, scoped `searchAll`, `getCoursePaces` and `countReviewsDueBy` are named nowhere in `docs/product-spec`. Nothing here was executed; every rule was read in code.

### DBE-121 The reading library page: title search, filters and offset paging

- **Parent / sub-features:** DBE. Children: DBE-122 to DBE-124.
- **What it does:** `listSourceLibrary` returns one page of sources filtered by a title search, a kind and a status, with a `hasMore` flag and the offset for the next page.
- **Rules and edge cases:**
  1. The search matches the title only, with `LIKE`, and escapes `\`, `%` and `_` in the term, so a query of `100%` matches a literal percent sign instead of everything. The term is trimmed and cut to 200 characters.
  2. `kind` and `status` are ignored when they are `all` or absent; otherwise they are an equality filter. The route's schema restricts them to the known kinds and to `queued`, `reading` or `done`.
  3. Paging reads `limit + 1` rows to decide `hasMore`, then returns `limit` of them and `nextOffset` as `offset + limit`, or null on the last page.
  4. Limits are clamped, not rejected, in the repo: limit 1 to 100 with a default of 24, offset 0 to 100000 with a default of 0. The route's schema rejects out-of-range values with 400 instead, so the clamp only matters for direct callers.
  5. Order is `priority` descending, then `id` descending, so the newest source of the same priority comes first and the order is stable across pages.
  6. The header says offset pages are not a consistent snapshot: a source added between two page reads can shift a row from one page to the next.
  7. The route only uses this path when at least one of `q`, `kind`, `status`, `limit` or `offset` is present. With none of them it answers the older `listSources({ limit: 200 })` shape, so existing callers keep their envelope.
- **Data:** reads `sources` (`title`, `kind`, `status`, `priority`, `id`).
- **API and events:** `GET /api/reading?q=&kind=&status=&limit=&offset=` returns `{ sources, hasMore, nextOffset, scope: { query, kind, status } }`.
- **UI:** `apps/web/app/reading/page.tsx` and `apps/web/app/curriculum/page.tsx` call `/api/reading`.
- **Repo placement:** `packages/db/src/repos/reading.ts` (`SourceLibraryScope`, `listSourceLibrary`); `apps/web/src/server/handlers/reading/route.ts`.
- **Dependencies:** DBE-122 (the highlights on a source); `rowLimit` in `packages/db/src/limits.ts`.
- **Acceptance:**
  - [ ] A search term containing `%` matches the literal character.
  - [ ] The last page answers `hasMore: false` and `nextOffset: null`.
  - [ ] A request with no query, filter or page parameter answers the older 200-row shape.
  - [ ] `limit=101` answers 400 from the route.
- **Test plan:** `packages/db/tests/reading-library.test.ts`, `apps/web/tests/reading-library-state.test.ts`.
- **Sources:** `packages/db/src/repos/reading.ts` lines 99 to 121 (read); `apps/web/src/server/handlers/reading/route.ts` lines 18 to 45 (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** the search is a case-sensitive `LIKE` on the stored title, so Arabic titles match only when the case and the letter forms match; no direction logic.

### DBE-122 Highlights typed by hand, and the card link

- **Parent / sub-features:** DBE. Parent DBE-121. Siblings DBE-123 and DBE-124.
- **What it does:** `createManualHighlight` stores a highlight the user typed or pasted, optionally with a note and a link to an existing card, and `updateHighlightLink` later changes the link or the note.
- **Rules and edge cases:**
  1. A manual highlight is created `triaged = 1` (kept) and `strength` 0.5, because the user chose it; the extraction path is what produces untriaged candidates.
  2. An empty or whitespace-only text returns null and writes nothing. A missing source returns null. A `cardId` that does not exist returns null, so a link never points at a missing card.
  3. `updateHighlightLink` answers `'not-found'` for an unknown highlight and `'no-card'` for an unknown card, and returns the row unchanged when the patch has neither field.
  4. `cardId: null` clears the link; `note: null` or a blank note clears the note; a note is trimmed before it is stored.
  5. The route caps the manual text at 5000 characters and the note at 5000, and requires a positive `cardId`. A malformed manual payload fails instead of falling through to extraction, because the extract schema declares `manual: never()`.
  6. The PATCH schema requires `cardId` or `note`; a body with neither answers 400.
  7. No migration was needed: `highlights.note` and `highlights.card_id` already existed.
- **Data:** `highlights` (`source_id`, `text`, `note`, `card_id`, `strength`, `triaged`), `sources`, `cards` (existence checks).
- **API and events:** `POST /api/reading/highlights` with `{ sourceId, manual: { text, note?, cardId? } }`; `PATCH /api/reading/highlights` with `{ id, cardId?, note? }`.
- **UI:** `apps/web/app/reading/highlights/page.tsx` renders `apps/web/src/components/reading/HighlightList.tsx`; `HighlightLinks.tsx` is the card-link control.
- **Repo placement:** `packages/db/src/repos/reading.ts` (`createManualHighlight`, `updateHighlightLink`, `cardExists`); `apps/web/src/server/handlers/reading/highlights/route.ts`.
- **Dependencies:** DBE-121; DBR-146 (bulk triage over the same table).
- **Acceptance:**
  - [ ] A manual highlight is stored kept, whatever the source's triage state.
  - [ ] A card id that does not exist answers `no-card` and changes nothing.
  - [ ] `cardId: null` removes an existing link.
  - [ ] A PATCH with neither `cardId` nor `note` answers 400.
- **Test plan:** `packages/db/tests/highlight-card-link.test.ts`, `apps/web/tests/highlight-link-api.test.ts`, `highlight-list.test.ts`.
- **Sources:** `packages/db/src/repos/reading.ts` lines 368 to 428 (read); `apps/web/src/server/handlers/reading/highlights/route.ts` lines 1 to 70 (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** highlight text and notes are stored as given; the 5000 character cap counts characters, not bytes.

### DBE-123 Scoped search and the project hit that points at ideas

- **Parent / sub-features:** DBE. Parent DBE-121. Siblings DBE-122 and DBE-124.
- **What it does:** `searchAll` can now search one kind at a time and page it, returning `hasMore` and `nextOffset`, and the `project` kind's hits link to `/ideas` instead of `/courses`.
- **Rules and edge cases:**
  1. Without options the function behaves as before: every kind, `PER_KIND` rows per kind, sliced to the limit, no paging fields. With `{ kind, offset }` it filters to that one kind.
  2. The limit is clamped to 1 to 100 with 24 as the default when it is not finite. The offset is clamped to 0 to 5000 and only applies when scoped; an unscoped call always starts at 0.
  3. `hasMore` is true only when a scoped page came back full and `offset + limit` is still within 5000. `nextOffset` is null otherwise.
  4. The term is stripped of C0 control characters before it reaches FTS5, because a NUL makes SQLite fail with "unterminated string" and the route would answer 500.
  5. The FTS path takes `limit + 1` rows per kind when scoped, and the LIKE fallback wraps the kind's query in `SELECT * FROM (...) ORDER BY id ASC LIMIT ? OFFSET ?`.
  6. The `project` kind's `href` is `/ideas`: promoted ideas live on the ideas screen, and nothing else writes the `projects` table, so `/courses` sent the learner to a page that does not show the row.
  7. The route accepts `kind=all`, `kind=task` or one of the 17 `SEARCH_KINDS`; anything else answers 400 `unknown search kind`. `limit` is 1 to 50 with a default of 24, `offset` 0 to 5000, and a non-numeric or out-of-range value answers 400 `invalid search bounds`.
  8. An offset is only accepted for a scoped kind. `kind=all` or `kind=task` with a non-zero offset answers 400.
  9. The paging fields appear only when the request named `kind`, `limit` or `offset`, so a plain palette search keeps its old envelope. Task hits ride the same envelope with `kind: 'task'`, cap at 8 and link to `/tasks`.
- **Data:** reads the FTS shadow tables and the base tables per kind.
- **API and events:** `GET /api/search?q=&kind=&limit=&offset=`.
- **UI:** `apps/web/app/search/page.tsx` and `apps/web/src/components/CommandPalette.tsx`.
- **Repo placement:** `packages/db/src/repos/search.ts` (`ScopedSearchOptions`, `searchAll`, `SEARCH_KINDS`, the `project` spec); `apps/web/src/server/handlers/search/route.ts`.
- **Dependencies:** DBE-101 for the sync context of the tables searched; `searchTasks` in core for the task hits.
- **Acceptance:**
  - [ ] `kind=note&offset=24` returns the second page and `nextOffset` 48.
  - [ ] `kind=all&offset=24` answers 400.
  - [ ] A term containing a NUL answers an empty result, not 500.
  - [ ] A project hit links to `/ideas`.
- **Test plan:** `packages/db/tests/search-scoped.test.ts`, `apps/web/tests/search-scoped-api.test.ts`, `scoped-search-state.test.ts`, `search-palette.test.ts`.
- **Sources:** `packages/db/src/repos/search.ts` (read); `apps/web/src/server/handlers/search/route.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** the FTS tokenizer is the database's; the repo adds no direction logic.

### DBE-124 Course pace and the reviews-due count behind today's target

- **Parent / sub-features:** DBE. Parent DBE-121. Sibling DBE-123.
- **What it does:** `getCoursePaces` returns one pace per course with a future exam, and `countReviewsDueBy` counts the cards due by the end of the learner's local day. The study plan route composes both into today's target on every read.
- **Rules and edge cases:**
  1. Only the nearest future exam of a course is used: exams are ordered by date, exams with no course are skipped, past dates are skipped, and the first exam seen for a course wins.
  2. Lessons are read through the units of the course, and each lesson contributes `estMinutes` and whether `completedAt` is set. Core `computePace` does the arithmetic: remaining minutes, remaining lessons, how many were estimated from the course median, study days left with the rest day skipped, minutes per day, capacity per day and the deficit.
  3. The pace carries the course id, the exam id, title and date alongside the core result, so a client can group without a second lookup.
  4. `countReviewsDueBy(endIso)` counts cards that are not suspended, whose state is not 0 (a new card is not on the calendar), and whose `due` is at or before the end of the day. Overdue cards are included.
  5. The route takes the client's time zone offset from `tz`, clamps it to -840 to 840 minutes and defaults to 0, then builds `today` and the end of the local day from it.
  6. Nothing is written: the paces and the target are recomputed on every read from the saved plan and the live tables, so a plan saved last week answers with today's numbers.
  7. With no saved plan the weekly minutes default to 180 and the rest day to null, so the route still answers a target.
- **Data:** reads `exam_dates`, `units`, `lessons`, `cards`, `study_plans`, `courses`.
- **API and events:** `GET /api/study-plan` returns `{ savedPlan, courses, paces, todayTarget, savedWeeklyMinutes, savedRestDay }`.
- **UI:** `apps/web/app/planner/page.tsx` renders `apps/web/src/components/StudyPlannerMatrix.tsx`; `apps/web/src/components/exam-prep/ExamPrepPlanActions.tsx` reads the same route.
- **Repo placement:** `packages/db/src/repos/study-plan.ts` (`CoursePace`, `getCoursePaces`, `countReviewsDueBy`); `packages/core/src/exam-prep/pace.ts` (`computePace`); `apps/web/src/server/handlers/study-plan/route.ts`.
- **Dependencies:** `getSavedStudyPlan` and `getPlanCourses` in the same repo; `computeDailyTarget` in core.
- **Acceptance:**
  - [ ] A course with two future exams gets the earlier one.
  - [ ] An exam with no course produces no pace.
  - [ ] A new card (state 0) is not counted as due.
  - [ ] A suspended card is not counted as due.
  - [ ] `tz` outside the range is clamped rather than rejected.
- **Test plan:** `packages/db/tests/study-plan-repo.test.ts`, `apps/web/tests/study-planner-matrix-integration.test.ts`, `retention-planner-api.test.ts`.
- **Sources:** `packages/db/src/repos/study-plan.ts` lines 132 to 176 (read); `packages/core/src/exam-prep/pace.ts` (read); `apps/web/src/server/handlers/study-plan/route.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** dates are ISO day keys and the labels come from stored titles; the route adds no direction logic.
