# 22.1 Observability, crash reporting and diagnostics

**Status:** reachable - `apps/web/src/lib/device.ts` exists and the import graph reaches it; `apps/web/tests/device.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. This is a new folder. ID prefix: `REL`, chosen here because LANES.md names no prefix for area 22; sub-ranges are 1xx observability and diagnostics, 2xx performance, 3xx testing, 4xx CI and gates, 5xx release channels, 6xx flags and experiments. The client telemetry module, the worker crash route and the deck doctor were read in the tree. Every claim about what the app does today is marked with the file that proves it.

### REL-101 Crash report path from client to worker

- **Parent / sub-features:** area 22 observability. Children REL-102 (consent), REL-103 (diagnostics bundle).
- **What it does:** A crash in the web or native app becomes one report: error name, message, stack, the component that failed, app version, platform, optional breadcrumbs and a timestamp. It goes to the worker proxy route and nowhere else.
- **Rules and edge cases:**
  - 1. The payload is exactly `CrashReportPayload` in `apps/web/src/lib/telemetry.ts`: errorName, errorMessage, stack, component, appVersion, platform, deviceAbi, breadcrumbs, timestamp.
  - 2. Platform is one of android, windows, web or other. An unknown platform is sent as other, never guessed from the user agent.
  - 3. The transport is `remoteFetch`, which uses the native bridge on Tauri and standard fetch on web, so the report is not blocked by CORS on the desktop and mobile builds.
  - 4. The route is `POST /api/v1/telemetry/crash` on the worker (`apps/worker/src/index.ts:567`, `apps/worker/src/telemetry.ts`).
  - 5. Identical reports inside a 60 second window are collapsed in memory by fingerprint, so one broken render does not produce a thousand rows.
  - 6. A report is fire and forget. A failed send is dropped, never retried in a loop and never queued across sessions.
  - 7. A report carries no user id, no email, no card text and no deck name.
  - 8. The route rejects a payload over the size limit with a 4xx, and the client treats that as a drop, not as a crash of its own.
- **Data:** worker-side `crash_reports` (`proposal`): id, fingerprint, errorName, errorMessage, stack, component, appVersion, platform, deviceAbi, breadcrumbs JSON, receivedAt, count. Migration 040 or later.
- **API and events:** the route exists. Worker event: crash.recorded.
- **UI:** no surface except the error boundary, which offers a reload and says whether a report was sent.
- **Repo placement:** `apps/web/src/lib/telemetry.ts` (exists), `apps/worker/src/telemetry.ts` (exists), `apps/worker/src/index.ts` (route dispatch, exists), tests `apps/worker/tests/telemetry.test.ts` (exists).
- **Dependencies:** REL-102, REL-103.
- **Acceptance:**
  - [ ] A thrown error in a component produces one report with the component name.
  - [ ] Two identical errors within 60 seconds produce one row with count 2.
  - [ ] The same error after 60 seconds produces a second row.
  - [ ] No report contains a user id, an email or card text.
  - [ ] An oversized payload is dropped without a retry.
- **Test plan:** worker tests for dedupe and size; client test that the payload has exactly the listed keys; manual test by forcing an error in a dev build.
- **Sources:** repo verified; payload shape, dedupe window and route read in the tree. The storage table is our proposal.
- **Baseline:** `[x]` client module, sanitizer, dedupe and worker route exist. Server-side storage is `[ ]`.
- **Arabic and RTL:** The error boundary is translated and states in one sentence whether a report was sent. Error text inside a report stays as produced, in whatever language it came in.

### REL-102 What telemetry may never contain, and the switch that turns it off

- **Parent / sub-features:** REL-101. Children REL-103.
- **What it does:** Telemetry is optional, states what it collects before the first send, and can be turned off in settings. When it is off nothing leaves the device, and the app still keeps crashes locally so the user can export one when reporting a problem.
- **Rules and edge cases:**
  - 1. The sanitizer runs on every string before send: URLs with embedded credentials and key-value credentials such as password, secret, api key, access token and auth token are stripped (`sanitizeString` in `apps/web/src/lib/telemetry.ts`).
  - 2. Nested objects are sanitized recursively (`sanitizeContext`).
  - 3. The first run asks once, in plain words, with the exact field list, and stores the answer. Declining is as easy as accepting, with no second ask.
  - 4. With telemetry off, crashes go to a local ring buffer of 20 entries (`proposal`) and the settings screen offers export.
  - 5. Turning telemetry on later never uploads reports collected while it was off. They stay local until the user exports them.
  - 6. There is no third-party analytics script, no session recording and no advertising identifier anywhere in the app.
  - 7. The field list shown to the user is generated from the payload type, so a new field cannot ship without appearing in the notice.
  - 8. A build flag can disable the crash route entirely for a self-hosted install, and settings then says telemetry is unavailable instead of silently doing nothing.
- **Data:** `settings.telemetry` (`proposal`): enabled, decidedAt, noticeVersion. Local ring buffer in the device store.
- **API and events:** no new route. The existing route is not called when the setting is off.
- **UI:** a consent card on first run and a telemetry section in `apps/web/app/settings` (exists).
- **Repo placement:** `apps/web/src/lib/telemetry.ts` (exists), `apps/web/app/settings` (exists), device store beside `apps/web/src/lib/device.ts` (exists).
- **Dependencies:** REL-101, area 11 privacy.
- **Acceptance:**
  - [ ] A report containing a password in a URL arrives without the password.
  - [ ] With telemetry off, no request reaches the crash route.
  - [ ] Turning telemetry on does not upload buffered reports.
  - [ ] The consent notice lists every field the payload type carries.
- **Test plan:** unit tests for the sanitizer patterns and nesting; a test that the route is not called when disabled; a build with the flag off showing the unavailable state.
- **Sources:** repo verified for the sanitizer; the consent flow and the ring buffer are our proposal. Nothing here is copied from a vendor telemetry policy.
- **Baseline:** `[~]` sanitizer and dedupe exist; there is no consent record, no off switch and no local buffer.
- **Arabic and RTL:** The consent card is a translated page with the field list as a table that mirrors; field names stay LTR.

### REL-103 Diagnostics bundle for support

- **Parent / sub-features:** REL-101. Children REL-104 (deck doctor).
- **What it does:** When something goes wrong that is not a crash, the user can export one file holding app version, platform, schema version, counts, recent errors and a health summary. It contains no study content, and the user can read it before sharing.
- **Rules and edge cases:**
  - 1. The bundle is a single JSON file with a version field, and the app refuses a bundle whose version it does not know.
  - 2. Contents: app version, platform and ABI, schema and migration version, table row counts, card counts by state, deck count, last 20 local error entries and the deck health summary from `packages/core/src/doctor.ts`.
  - 3. It never contains card text, deck names, notes, chat text, email addresses or device identifiers. Deck names are replaced by ids.
  - 4. The export screen shows the file size and a preview of the top-level keys before the share action.
  - 5. Export runs offline and writes to the device's own share sheet or download folder.
  - 6. The bundle is never uploaded automatically. Sending it is the user's own action through their mail or chat.
  - 7. On a device with encryption on, the bundle holds no decrypted field. With the vault locked it skips vault counts rather than unlocking.
  - 8. The app itself never imports a bundle back into a live database; the import side exists only for support tooling and is read only.
- **Data:** no new table; generated on demand.
- **API and events:** local only. Event: diagnostics.exported (local log).
- **UI:** a diagnostics section in settings with the preview, the size and one export action.
- **Repo placement:** `packages/core/src/diagnostics/bundle.ts` (`new`), `packages/core/src/doctor.ts` (exists, health summary), `apps/web/app/settings` (exists).
- **Dependencies:** REL-102, REL-104, area 27 vault.
- **Acceptance:**
  - [ ] The bundle holds the listed keys and no content field.
  - [ ] An unknown bundle version is refused with a message.
  - [ ] With the vault locked, vault counts are absent and nothing decrypts.
  - [ ] The preview shows the keys before export.
- **Test plan:** unit test on the key set with a fixture database; manual export on web and on a native build; a second person reviews the file to confirm no content leaked.
- **Sources:** our design; the health summary source is `packages/core/src/doctor.ts` (exists).
- **Baseline:** `[ ]` no bundle. The doctor module provides the health inputs.
- **Arabic and RTL:** The preview renders with `dir=auto` per value; keys stay LTR; the size uses locale digits.

### REL-104 Deck doctor: findings, health score and the actions it offers

- **Parent / sub-features:** REL-103. Related area 10 cards.
- **What it does:** The doctor reads a deck and reports what is wrong: leeches, lapses, cards that are never answered correctly, and decks that generate too much work. Each finding comes with one action.
- **Rules and edge cases:**
  - 1. A leech is a card with 8 or more lapses (`LEECH_LAPSE_THRESHOLD` in `packages/core/src/doctor.ts`).
  - 2. The health score is computed from the counts and shown with a word beside the number, not as a bare percentage.
  - 3. Findings are a typed list (`DoctorFinding`), each with a code, a count and a suggested action.
  - 4. Actions are a closed set (`DoctorAction`) applied through one function (`applyDoctorAction`), so the doctor never invents an operation.
  - 5. Applying an action writes an undo entry, so a bulk suspend or reset is reversible in one step (HIS-001).
  - 6. The doctor never changes a schedule on its own. It proposes, and each proposal states the count it would affect.
  - 7. A deck with no findings shows a clear state with the score and no actions.
  - 8. The generation ladder suggestion (`suggestGenerationLadderForCard`) is offered only for cards that repeatedly fail, and it names the card.
- **Data:** reads card and review rows. `doctor_runs` (`proposal`): deckId, at, score, findings JSON.
- **API and events:** `GET /api/decks/:id/doctor`, `POST /api/decks/:id/doctor/apply`. Events: doctor.run, doctor.action-applied.
- **UI:** a doctor panel on the deck page with findings and one action each.
- **Repo placement:** `packages/core/src/doctor.ts` (exists: `diagnoseDeck`, `calculateHealthScore`, `applyDoctorAction`, `suggestGenerationLadderForCard`, `LEECH_LAPSE_THRESHOLD`), handler under `apps/web/src/server/handlers/decks` (exists).
- **Dependencies:** area 10 cards, HIS-001 undo.
- **Acceptance:**
  - [ ] A card with 8 lapses is a leech and one with 7 is not.
  - [ ] Every finding carries an action from the closed set.
  - [ ] Applying an action can be undone in one step.
  - [ ] The doctor changes no due date without an applied action.
- **Test plan:** unit tests at the leech threshold; handler test for apply and undo; UI test for the clean state.
- **Sources:** repo verified; threshold and function names read in the tree.
- **Baseline:** `[x]` the doctor module exists. The panel and the run log are `[ ]`.
- **Arabic and RTL:** Finding sentences are translated with the count inline; the score word is chosen by translated thresholds, not mapped from an English label.

### REL-105 Error taxonomy and what the user is told

- **Parent / sub-features:** area 22 observability. Related REL-101.
- **What it does:** Errors carry a stable code and one of a small number of kinds: input, permission, conflict, unavailable, rate limited, offline and internal. The UI maps the kind to a message and an action, so a failure is never a bare red box.
- **Rules and edge cases:**
  - 1. Every API error returns a code, a kind and a message key. The client never renders a server message directly.
  - 2. Default actions per kind: input shows the field, permission names the role, conflict offers a refresh, unavailable offers a retry later, rate limited shows the wait, offline offers local work, internal offers the diagnostics bundle.
  - 3. An unknown code falls back to internal and is logged locally with the code, so a missing translation shows in the log rather than to the user.
  - 4. A conflict is never resolved by last-write-wins without saying so. The message states which copy was kept.
  - 5. Offline is a state, not an error, and writes queue with a pending mark (area 12).
  - 6. Rate limited responses carry a retry-after in seconds and the client honours it instead of retrying immediately.
  - 7. The same code has the same kind everywhere, and a test asserts the map has no duplicate code.
  - 8. Codes are stable and are never renamed for wording, because logs and support scripts match on them.
- **Data:** a code and kind map in core (`proposal`): `packages/core/src/errors/codes.ts`.
- **API and events:** every handler returns the envelope. Event: error.responded (local log).
- **UI:** one error component that renders kind, message and action.
- **Repo placement:** `packages/core/src/errors/` (`new`; `packages/core/src/errors.ts` exists and should be extended, not replaced), handlers under `apps/web/src/server/handlers` (exist).
- **Dependencies:** REL-101, REL-103.
- **Acceptance:**
  - [ ] Every handler error response carries a code and a kind.
  - [ ] An unknown code renders the internal message and logs the code.
  - [ ] A rate limited response waits the stated seconds.
  - [ ] No code maps to two kinds.
- **Test plan:** unit test on the map for duplicates and completeness; handler tests for one error of each kind; UI test for each action.
- **Sources:** our design. `packages/core/src/errors.ts` was read to confirm it should be extended rather than forked.
- **Baseline:** `[~]` an errors module exists; there is no code and kind envelope across handlers.
- **Arabic and RTL:** Message keys resolve to translated strings; a code shown to the user stays LTR and is placed at the end of the translated sentence.

### REL-106 Local activity metrics and the heatmap

- **Parent / sub-features:** area 22 observability. Related PLN-113.
- **What it does:** The app computes its own activity figures on the device: a day series of reviews, minutes and cards, aggregates, and a heatmap with four levels. These figures are local and are never sent anywhere.
- **Rules and edge cases:**
  - 1. A metric day is built from sessions and reviews (`metricDaysFromSessions`, `packages/core/src/metrics.ts`).
  - 2. Aggregates (`aggregateMetricDays`) return totals and means over the requested range only.
  - 3. Line points (`buildLinePoints`) treat a gap in the range as zero, never as a straight line between distant days.
  - 4. The heatmap has exactly 4 levels (`HEATMAP_LEVELS`), and the boundaries are stated in the legend so colour is never the only information.
  - 5. A day with no activity is a distinct empty cell, not level 1.
  - 6. The range defaults to 365 days and is capped at 5 years (`proposal`), and the cap is stated when reached.
  - 7. All figures are recomputed from local rows on read, so a corrected session changes them.
  - 8. Nothing in this module makes a network call, and a test asserts the module imports no fetch helper.
- **Data:** derived from sessions and reviews; no new table.
- **API and events:** local computation; the weekly route `apps/web/src/server/handlers/weekly/route.ts` (exists) reuses the same numbers.
- **UI:** the heatmap on `apps/web/app/weekly` (exists) and the analytics page `apps/web/app/analytics` (exists).
- **Repo placement:** `packages/core/src/metrics.ts` (exists: `metricDaysFromSessions`, `aggregateMetricDays`, `buildLinePoints`, `buildActivityHeatmap`, `HEATMAP_LEVELS`).
- **Dependencies:** PLN-113, REL-102.
- **Acceptance:**
  - [ ] A gap in the range renders as zero, not as an interpolation.
  - [ ] An empty day is visually distinct from level 1.
  - [ ] The legend states all four level boundaries.
  - [ ] The module imports no network helper.
- **Test plan:** unit tests for gaps, empty days and the cap; a static import check; visual test of the legend contrast.
- **Sources:** repo verified.
- **Baseline:** `[x]` the metrics module exists. The five-year cap and the legend text are `[ ]`.
- **Arabic and RTL:** The heatmap reads right to left with the week starting on the user's first day; the legend uses words plus swatches; dates use locale format.

### REL-107 Performance budgets with honest measurement

- **Parent / sub-features:** area 22 observability. Children the 2xx range in `02-performance-and-testing.md`.
- **What it does:** Each key screen has a budget for load and interaction, measured on a fixed profile, and a build that misses a budget fails a check instead of shipping quietly.
- **Rules and edge cases:**
  - 1. Budgets are numbers in one file (`proposal`): first contentful paint, time to interactive, and the interaction cost of opening a 1000 card deck and grading one card.
  - 2. Measurement uses the production build on the same runner profile as CI, because a development build measures the wrong thing.
  - 3. A budget miss fails the check for the pull request that caused it, and the report names the screen and the delta.
  - 4. Budgets are absolute, not relative to the previous commit, so a slow trend cannot hide behind a slower baseline.
  - 5. The numbers are our own proposals and are marked as such. No vendor benchmark is adopted.
  - 6. Native builds are measured separately, because a Tauri shell has a different start cost from the web app.
  - 7. A screen with no budget is listed as unmeasured, so silence is not read as passing.
  - 8. The measurement writes no telemetry. It is a CI artefact.
- **Data:** `perf/budgets.json` (`new`).
- **API and events:** CI only.
- **UI:** none.
- **Repo placement:** `perf/budgets.json` (`new`), the check in `.github/workflows/ci.yml` (exists).
- **Dependencies:** area 22 release, REL-108.
- **Acceptance:**
  - [ ] A budget miss fails the check and names the screen.
  - [ ] The check runs against the production build.
  - [ ] An unmeasured screen appears in the report.
  - [ ] Budgets are absolute values in one file.
- **Test plan:** run the check on a deliberately slowed branch; confirm the failure message; confirm a clean branch passes.
- **Sources:** our design; the existing CI jobs and timeouts were read in `.github/workflows/ci.yml`.
- **Baseline:** `[x]` `perf/budgets.json`, `scripts/measure-web-perf.mjs` (production build) and `scripts/check-perf-budgets.mjs` run in CI's build job; an unmeasured screen is printed, not assumed passing. The current Next.js writes no `app-build-manifest.json`, so the script reads each route's client reference manifest and, when neither lists a route, prints every screen as unmeasured; the client manifest format was written from the Next.js docs and tests, and not yet confirmed against a CI build. The ceilings are the first CI measurement plus about 8 percent, raw bytes, so they catch a regression and say nothing yet about a good size. Paint and interaction budgets are still unmeasured and say so.
- **Arabic and RTL:** No direction-specific behaviour beyond the measured screens; RTL cost is measured on the same profile because one build renders both directions.

### REL-108 Local log levels, rotation and what a log may contain

- **Parent / sub-features:** REL-105, REL-103.
- **What it does:** The app keeps a small local log for support: level, time, code and a short message. It rotates, it is capped, and it never records content or credentials.
- **Rules and edge cases:**
  - 1. Levels are debug, info, warn and error. The default on a release build is warn, and debug is reachable only through a hidden diagnostics action.
  - 2. An entry holds time, level, code, message key and at most three scalar fields. No free text from the user's content is allowed.
  - 3. The log is capped at 500 entries (`proposal`) and rotates by dropping the oldest, so it cannot grow without bound.
  - 4. The sanitizer from `apps/web/src/lib/telemetry.ts` runs on log fields too, so a credential pasted into a field cannot reach the log.
  - 5. The log is local only. It is included in the diagnostics bundle (REL-103) and never uploaded.
  - 6. A crash adds its own entry with the error name and no stack, because the stack goes to the crash report or the local buffer.
  - 7. Clearing the log is one action in the diagnostics section and is immediate.
  - 8. A test asserts that the log API cannot accept a content field, so a future caller cannot pass a card's text.
- **Data:** device store ring buffer; no table.
- **API and events:** local only.
- **UI:** log viewer behind the diagnostics action, with the entry count and a clear action.
- **Repo placement:** `apps/web/src/lib/log.ts` (`new`), beside `apps/web/src/lib/telemetry.ts` (exists).
- **Dependencies:** REL-102, REL-103.
- **Acceptance:**
  - [ ] A release build logs at warn and above only.
  - [ ] The 501st entry drops the oldest.
  - [ ] A credential in a field is masked in the log.
  - [ ] The log API rejects a free text field.
- **Test plan:** unit tests for rotation, masking and the field allowlist; manual check of the hidden action; bundle test that the log is included.
- **Sources:** our design; the sanitizer is reused from the existing telemetry module.
- **Baseline:** `[ ]` no local log.
- **Arabic and RTL:** Log messages are keys, not sentences, so the viewer renders them translated and keeps codes LTR.
