# 71.2 Exam readiness handler (AS-BUILT)

**Status:** reachable - `apps/web/app/api/readiness/route.ts` exists and the import graph reaches it; `tests/e2e/tier1-features/server-planning-routes.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 16a06ea13e61649d8dfd4b29c2e7480225160483 of `main`, and the handler re-read at `dce6669d` when the bounds and runner-mapping suites were added. Template: `../00-entry-template.md`. Grounded in `apps/web/src/server/handlers/readiness/route.ts` (62 lines, read in full) and the shim `apps/web/app/api/readiness/route.ts` (re-export plus `export const runtime = 'nodejs'`). The route contract DISC-987 covers structure only; the readiness runner and exam listing live in `packages/db/src/repos/readiness.ts` (`listReadinessExams` at line 55, `runReadiness` at line 156) and are not restated here; the studio surface (`ReadinessStudio`, `ReadinessGauge`, `ReadinessTable`, `AssumptionsBlock` under `apps/web/src/components/readiness/`) is owned by `../26-local-sync-device-discovery/208-exam-readiness-tasks.md` and `../25-platform-specific/144-web-test-readiness.md`. This file covers only the API handler, which no existing entry describes in depth.

Reading, not running: every claim comes from reading the code. Anything only a run can settle is `[unverified]` and is a note for review, not a finding.

### RDH-103 GET lists exam anchors or runs one readiness report

- **Parent / sub-features:** area 71 practice and readiness handlers. Children: none. Sibling RDH-101 and RDH-102. Contract: DISC-987.
- **What it does:** `GET /api/readiness` answers one of two shapes. With neither `examId` nor `date` it returns the exam anchors the learner can pick from. With an `examId`, or with an ad-hoc `date` (and optional `title`), it runs the FSRS-based readiness report: how much of card memory the model expects to be recalled on that date, with and without a hypothetical review plan, and which cards a review budget helps most. Read-only; it writes nothing.
- **Rules and edge cases:**
  1. The route is `withRoute(...)` and calls `requirePrincipal(req)` before it reads anything, so a request with no credentials answers 401 `{ error: 'Sign in to continue', code: 'auth_required' }` from the shared envelope, and a member who is not the owner answers 403. Then the query is parsed as a whole by `querySchema.safeParse`; any schema failure answers 400 `{ ok: false, error: 'invalid query' }`, with no per-field detail.
  2. `examId` is a coerced positive integer; `date` is a string of at most 40 characters (no date-shape validation in the handler; the db layer interprets it); `title` is trimmed, 1 to 120 characters, and is only meaningful alongside `date`. A malformed `date` string is not the handler's business: it bounds the length only, and `runReadiness` answers `{ ok: false, status: 400, error: 'date must be YYYY-MM-DD or an ISO timestamp' }`, which rule 6 maps verbatim, so the 400 a client sees for `?date=not-a-date` comes from the runner and not from zod.
  3. `plan` is one of `none`, `on-schedule`, `capacity` (default `on-schedule`); `perDay` is a coerced integer 0 to 1000 (default 20); `target` is a coerced number 0.5 to 0.99 (default 0.85); `budget` is a coerced integer 0 to 5000 (default 20).
  4. `deckIds` is a comma-separated query value, split on commas, trimmed, converted with `Number`, then validated as at most 200 positive integers; a non-numeric entry fails the whole query through rule 1.
  5. The anchor list branch answers `{ ok: true, exams }` from `listReadinessExams(db)` and ignores every other parameter, including `plan` and `budget`.
  6. The report branch delegates to `runReadiness(q, { db, maxGainRows: 50 })`; a domain failure is mapped verbatim to `{ ok: false, error }` with the runner's own status code, and a success answers `{ ok: true, ...run.value }`, so the report's fields spread into the top level of the response.
  7. Per the module docstring, every report carries its `assumptions`: the figures are model estimates, not validated exam scores, and the review scenario is not a promise that those reviews happen. The UI surfaces this through `AssumptionsBlock`.
- **Data:** reads through `packages/db/src/repos/readiness.ts` only; no writes, no migrations.
- **API and events:** `GET /api/readiness`. No events.
- **UI:** the Exam Readiness Studio at `/readiness` (`apps/web/app/readiness/page.tsx`), with `ReadinessGauge`, `ReadinessTable` and `AssumptionsBlock`; empty and error states live in the studio, not the handler.
- **Repo placement:** handler `apps/web/src/server/handlers/readiness/route.ts`; shim `apps/web/app/api/readiness/route.ts`; db repo `packages/db/src/repos/readiness.ts`; db handle `@/lib/db`.
- **Dependencies:** DISC-987 (route contract), PLN-160 and PLN-161 (exam-day planning), INS-001 and INS-002 (statistics display), the studio entries in `../26-local-sync-device-discovery/208-exam-readiness-tasks.md`.
- **Acceptance:**
  - [ ] A bare GET returns the exam anchor list.
  - [ ] A GET with a bad `plan`, an out-of-range `target` or a non-numeric `deckIds` entry is 400 `invalid query`.
  - [ ] A GET with `examId` returns the spread report object, and a runner failure keeps its own status code.
  - [ ] The gain table is capped at 50 rows via `maxGainRows`.
- **Test plan:** handler tests for the two branch shapes and each schema boundary (`target` 0.49 and 1.0, `perDay` 1001, 201 deck ids); a stubbed-runner test for the error-mapping path. Two suites now cover this: `apps/web/tests/readiness-api.test.ts` drives the route against a real database for the anchors, the report shape, the read-only promise and the 401 for a request with no credentials; `apps/web/tests/readiness-api-errors.test.ts` stubs the runner for every bound one step past its edge, the 409/400 mapping, the `maxGainRows` pin of 50 and the anchor branch that never calls the runner.
- **Sources:** `readiness/route.ts` (read in full at 16a06ea1).
- **Baseline:** `[x]` ships; the shim pins `runtime = 'nodejs'` because the report reads the database.
- **Arabic and RTL:** no direction work in the handler; exam titles travel byte for byte and are rendered by the studio.
