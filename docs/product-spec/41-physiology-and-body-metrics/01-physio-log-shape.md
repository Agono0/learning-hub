# 41.01 The physio_log row: shape and per-date identity

**Status:** reachable - `apps/web/app/physiology/page.tsx` exists and the import graph reaches it; `packages/db/tests/physio-canvas-repo.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at the branch docs/product-spec-1 tarball. Template: `../00-entry-template.md`. Boundary: this folder owns the shape, validation, privacy and gaps of the `physio_log` table. Folder 38 (insights, prefix LSI) owns the correlation maths and consumes the log as input; neither restates the other. Related owned entry: DISC-426 (`docs/product-spec/26-local-sync-device-discovery/109-db-repos-extras-spatial.md`, heading at line 42) states the repo in one paragraph; the entries here add the row contract and failure modes it does not list.

### PHY-101 One body-metrics row per calendar date

- **Parent / sub-features:** none (root of the folder). Children PHY-102 (partial updates), PHY-103 to PHY-110 (one entry per column or concern).
- **What it does:** The app keeps at most one row of self-reported body metrics for each calendar day. A day with no row means nothing was logged. A day with a row can hold any mix of seven values (sleep hours, sleep quality, exercise minutes, hours from learning to exercise, caffeine cutoff hour, arousal, notes), and every one of them may be empty. The row exists so the planner and the insights screens can look up "what did I log on this date" without scanning.
- **Rules and edge cases:**
  - 1. The identity of a row is its `date` text column in the form YYYY-MM-DD, enforced by the unique index `physio_date_idx`. A second insert for the same date fails at the database even if the repo is bypassed.
  - 2. `id` is an auto-increment integer used only by the UI as a React key; no route addresses a row by `id`. Every read and write goes by date.
  - 3. `date` is a plain string with no time part and no zone. The web POST route validates it with `calendarDay`, so `2026-02-30` is rejected there; other writers are covered by PHY-111.
  - 4. All seven value columns are nullable. A row inserted with only caffeine set reads back with `null` in the other six, never `0`. A stored `0` for sleep hours or exercise minutes is a real measurement ("slept 0 hours", "did not exercise") and must stay distinguishable from `null`.
  - 5. `listPhysioLogs` orders by `date` descending and passes its limit through `rowLimit`, which caps at 10,000 and falls back to 50 for a negative or non-finite limit; the repo default is 120 rows.
  - 6. History is not paged by date range. A consumer that needs a window (the insights route uses 60 days) runs its own query.
  - 7. Two devices that each log the same date are reconciled by the sync natural key `date:<date>`, so they converge on one row rather than producing two.
- **Data:** table `physio_log`: `id` integer primary key autoincrement, `date` text not null, `sleep_hours` real, `sleep_quality` integer, `exercise_minutes` integer, `exercise_hours_after_learning` real, `caffeine_cutoff_hour` integer, `arousal` integer, `notes` text. Unique index `physio_date_idx` on `date`. No migration file creates it; `schema-ddl.ts` generates the `CREATE TABLE IF NOT EXISTS` from `schema.ts` on open.
- **API and events:** `GET /api/physio` returns `{ history, insights, bedtimeHour }`; `POST /api/physio` upserts. MCP tool `physio_log`; CLI command `physio`. No events are emitted.
- **UI:** `/physiology`, view "Daily Log & Correlations": a form, four insight cards and a 14-row history table. Empty state text: "No logs yet, save today's numbers."
- **Repo placement:** `packages/db/src/schema.ts` (`physioLog`), `packages/db/src/schema-ddl.ts`, `packages/db/src/repos/physio.ts` (`listPhysioLogs`, `getPhysioLog`), `packages/db/src/sync.ts` (`computeRecordNaturalKey`, case `physio_log`).
- **Dependencies:** DISC-426 for the repo summary. Packages `@learning-hub/db`, `@learning-hub/core` (`dayKey`).
- **Acceptance:**
  - [ ] Inserting two rows with the same `date` directly through the database fails on `physio_date_idx`.
  - [ ] A row written with only one metric reads back with the other six columns `null`.
  - [ ] A stored `sleep_hours` of 0 is returned as `0`, not `null`.
- **Test plan:** repo test against an in-memory database (extends `packages/db/tests/physio-canvas-repo.test.ts`); a raw-SQL duplicate insert test; a sync natural-key test for `physio_log`.
- **Sources:** `packages/db/src/schema.ts` lines 1254-1269 (read); `packages/db/src/repos/physio.ts` (read); `packages/db/src/sync.ts` case `physio_log` (read); `packages/db/src/limits.ts` `rowLimit` (read); `apps/web/app/physiology/page.tsx` (read).
- **Baseline:** [x] implemented: `packages/db/src/schema.ts` defines the table and unique index; `packages/db/tests/physio-canvas-repo.test.ts` covers create, list and history length. The duplicate-insert and null-versus-zero cases have no test.
- **Arabic and RTL:** the stored date is always Gregorian YYYY-MM-DD in Latin digits; a Hijri or Arabic-numeral display is a view concern only (see folder 13) and never changes the key. The history table needs a mirrored column order in RTL.

### PHY-102 Updates merge by field and cannot clear a value

- **Parent / sub-features:** PHY-101.
- **What it does:** Saving a log for a date that already has a row changes only the fields the request carries a value for. A person can log sleep in the morning and exercise in the evening as two saves, and the row holds both. The cost of this design is that there is no way to remove a value that was entered by mistake: sending an empty field keeps the old value.
- **Rules and edge cases:**
  - 1. `upsertPhysioLog` reads the existing row by date first. If one exists, each column is set to `values.<field> ?? existing.<field>`, so a `null` or missing input keeps the stored value.
  - 2. The response is `{ log, created }`. The web route returns HTTP 201 when `created` is true and 200 otherwise; the MCP tool returns `saved` and the row but not `created`.
  - 3. The web form sends `null` for every blank input, so re-saving the form never wipes a field, and also never corrects a wrong one by blanking it.
  - 4. Because nulls are absorbed, an update that carries no values at all still returns 200 with an unchanged row; it is not an error.
  - 5. The read-then-write is not wrapped in a transaction. Two concurrent saves for a new date can both see no row; the second insert then fails on `physio_date_idx` and surfaces as a server error instead of merging.
  - 6. A value of `0` is not absorbed: `0 ?? existing` is `0`, so zero overwrites. Only `null` and `undefined` are treated as "not provided".
  - 7. Clamping (PHY-103 to PHY-108) runs before the merge, so an out-of-range value is replaced with a bound and then written, not ignored.
- **Data:** no new columns. A proposal for clearing, marked `proposal`: accept an explicit `clear: string[]` list of field names in the POST body rather than overloading `null`.
- **API and events:** `POST /api/physio` body `{ date?, sleepHours?, sleepQuality?, exerciseMinutes?, exerciseHoursAfterLearning?, caffeineCutoffHour?, arousal?, notes?, tzOffset? }`. No events.
- **UI:** "Save log" button disabled while `save.isPending`; confirmation text "Logged" (created) or "Updated" for 2.5 seconds. No error state is rendered when the mutation fails.
- **Repo placement:** `packages/db/src/repos/physio.ts` (`upsertPhysioLog`), `apps/web/src/server/handlers/physio/route.ts` (POST), `apps/web/app/physiology/page.tsx` (`save` mutation).
- **Dependencies:** PHY-101; PHY-113 for the clearing gap.
- **Acceptance:**
  - [ ] Saving sleep on one request and exercise on a later request for the same date leaves one row holding both.
  - [ ] Saving with every field `null` returns the unchanged row with HTTP 200.
  - [ ] Saving `sleepHours: 0` over a stored 7.5 stores 0.
  - [ ] A failed save shows an error message in the form.
- **Test plan:** extend the repo test with a null-keeps and a zero-overwrites case; a handler test for 201 versus 200; a concurrency test with two inserts for a new date.
- **Sources:** `packages/db/src/repos/physio.ts` `upsertPhysioLog` (read); `apps/web/src/server/handlers/physio/route.ts` (read); `packages/db/tests/physio-canvas-repo.test.ts` first and second upsert (read).
- **Baseline:** [~] partly: merge and 201/200 work (`physio.ts`, test covers the preserved `sleepQuality`). Clearing, the error state and the concurrent-insert case are not built; the last is inferred from the code and not exercised.
- **Arabic and RTL:** no direction-specific behavior; the confirmation strings need Arabic translations that do not depend on word order.
