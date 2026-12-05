# 22.21 The observability contract every feature keeps

**Status:** reachable - `packages/core/src/notification-center/index.ts` exists and the import graph reaches it; `packages/core/tests/observability-counts.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-1401..1408 (notification reliability), REL-1501..1508 (support and access review), REL-1601..1608 (delivery counts) and REL-2201..2208 (the worker). Grounded in `packages/core/src/notification-center/index.ts` (`DELIVERY_DECISIONS` with a reason per decision, `notificationLogEntrySchema` with 200 and 500 character bounds), `packages/db/src/schema.ts` (the append-only `elo_events` at line 1111 and `friction_events` at line 1191), `apps/worker/src/telemetry.ts` (`normalizeMessage` replacing ids and numbers before a fingerprint is taken), and `packages/db/src/limits.ts` (`MAX_ROW_LIMIT`). This file is the rule set a new feature follows when it decides what to record; it is deliberately narrow, because an observability contract that asks for everything gets nothing.

### REL-2301 An event has a name, a time and a small fixed shape

- **Parent / sub-features:** REL-1401, area 22. Children REL-2302 (what it never carries), REL-2304 (reasons).
- **What it does:** A recorded event has a stable name and a shape with named fields, so a count means the same thing in two releases.
- **Rules and edge cases:**
  - 1. An event name is `<domain>.<object>.<action>`, lowercase, and the same event keeps the same name across releases.
  - 2. A name is never reused for a different meaning, and a changed meaning takes a new name.
  - 3. The event carries a timestamp in UTC, the name, and the fields its own entry lists, and no other fields.
  - 4. The field set is fixed at the entry level, so a reader can find the shape without reading code.
  - 5. An event is append-only, matching the existing event tables, and no path updates or deletes a single event row.
  - 6. An event is written in the same transaction as the state change it describes, so a count never drifts from the records.
  - 7. A test asserts the event name pattern for every name in the registry, and a test asserts no two names differ only by case or punctuation.
  - 8. A registry test asserts every event written in the code appears in the registry and every registry entry is written somewhere.
- **Data:** the existing event tables; a registry file (`new`).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/observability/events.ts` (`new`).
- **Dependencies:** REL-1401.
- **Acceptance:**
  - [ ] Names follow the pattern and never change meaning.
  - [ ] The field set is fixed per entry.
  - [ ] Events are append-only.
  - [ ] The registry and the code agree in both directions.
- **Test plan:** the name-pattern test; a registry-both-ways test; a transaction test.
- **Sources:** `packages/db/src/schema.ts:1111` (`elo_events`), `:1191` (`friction_events`).
- **Baseline:** `[x]` `packages/core/src/observability/events.ts`: dotted name, typed fields, a registry that refuses two shapes for one name.
- **Arabic and RTL:** Not applicable; event names are ASCII and never shown to a person.

### REL-2302 What an event never carries

- **Parent / sub-features:** REL-2301, REL-1504.
- **What it does:** An event holds ids, counts and reasons, never free text and never a person's content.
- **Rules and edge cases:**
  - 1. No message body, note text, journal entry, card text or search query appears in an event.
  - 2. No email address, phone number, display name or alias appears in an event, and an id is used instead.
  - 3. A count is a number and never a list of the things counted.
  - 4. A crash report's message is normalized before it becomes a fingerprint, per REL-2204, and the raw text is not stored with the event.
  - 5. A search event records the result count and the filters, not the query string.
  - 6. A delivery event records the decision and its reason, not the notification body.
  - 7. A test builds one event of each family with a distinctive string in scope and asserts the string does not appear in the stored row.
  - 8. A lint rule refuses an event field whose name suggests free text (`body`, `text`, `message`, `query`, `note`) unless it is in a stated allowlist of count fields.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/observability/events.ts` (`new`).
- **Dependencies:** REL-2301.
- **Acceptance:**
  - [ ] No content and no personal identifier is stored.
  - [ ] Counts are numbers, not lists.
  - [ ] A search event holds no query string.
  - [ ] The lint rule refuses a free-text field name.
- **Test plan:** the distinctive-string test per family; a lint-rule test; a delivery-event shape test.
- **Sources:** `apps/worker/src/telemetry.ts:186` (`normalizeMessage`), `packages/core/src/notification-center/index.ts` (`notificationLogEntrySchema`).
- **Baseline:** `[x]` `FORBIDDEN_EVENT_KEYS` refuses content and identity at definition time and again at validation; `findContentLeaks` guards the diagnostics bundle.
- **Arabic and RTL:** Not applicable; nothing user-written is stored.

### REL-2303 The counts a feature must expose

- **Parent / sub-features:** REL-2301, REL-1601.
- **What it does:** A feature that promises reliability publishes the counts its promise depends on, and a feature that publishes nothing is not making a promise.
- **Rules and edge cases:**
  - 1. A delivery feature exposes attempted, decided, suppressed with reason, and delivered counts per day.
  - 2. A feature that sends nothing exposes its own success and failure counts, or states that it has none.
  - 3. Counts are read with a bounded query, per `MAX_ROW_LIMIT`, and a screen that shows a count never reads the rows to compute it.
  - 4. A count is per day in UTC and the screen states the boundary it used, per REL-1608.
  - 5. A count that is below a stated minimum is shown as a small number rather than a percentage, so a two-event day cannot read as a 50% failure rate.
  - 6. A count that has not been refreshed states when it was last computed.
  - 7. A test asserts each promised count is present for a feature that declares a promise, and a test asserts a percentage is not rendered below the minimum.
  - 8. The promise list and the count list are one table, so a promise without a count fails the test rather than the review.
- **Data:** none beyond the event tables.
- **API and events:** `GET /api/observability/counts`. Events: none.
- **UI:** an internal counts view.
- **Repo placement:** `packages/core/src/observability/counts.ts` (`new`).
- **Dependencies:** REL-2301, REL-1601.
- **Acceptance:**
  - [ ] Every promise has a count.
  - [ ] Counts are bounded queries, not row reads.
  - [ ] The UTC day boundary is stated.
  - [ ] Small numbers are not shown as percentages.
- **Test plan:** the promise-without-count test; a small-count test; a boundary-statement test.
- **Sources:** `packages/db/src/limits.ts:9` (`MAX_ROW_LIMIT`), REL-1608.
- **Baseline:** `[x]` `packages/core/src/observability/counts.ts`: a contract with units and sources, and a view that reports missing and unknown counts instead of zeros.
- **Arabic and RTL:** The internal view is English.

### REL-2304 A decision is recorded with its reason, not just its outcome

- **Parent / sub-features:** REL-2301, REL-2303.
- **What it does:** When the app decides not to do something a person expected, the reason is recorded from a fixed set, so support can answer "why" without guessing.
- **Rules and edge cases:**
  - 1. The reason set for notifications is `DELIVERY_DECISIONS` and its stated reasons, and a new reason is added to the set rather than written as free text.
  - 2. A record holds the outcome and the reason, and the two are separate fields.
  - 3. A suppression without a reason is refused by a test, so "not delivered" is never unexplained.
  - 4. The reason codes are stable and are shown to support in words, per REL-1501.
  - 5. A person asking why they did not receive something can be told the reason code's words, and the words are written in both app languages.
  - 6. A reason is never a guess about the person, and no reason code implies intent.
  - 7. A test asserts every delivery record has a reason, and a test asserts the reason set matches the codes the screens can render.
  - 8. A test asserts no reason code is a free-text field, by checking the column type and the enum.
- **Data:** the existing notification log.
- **API and events:** none.
- **UI:** the support view of a delivery record.
- **Repo placement:** `packages/core/src/observability/reasons.ts` (`new`) over `packages/core/src/notification-center/` (exists).
- **Dependencies:** REL-2303, REL-1501.
- **Acceptance:**
  - [ ] Outcome and reason are separate fields.
  - [ ] No suppression lacks a reason.
  - [ ] Reason words exist in both languages.
  - [ ] No reason implies intent.
- **Test plan:** the every-record-has-a-reason test; a reason-set-versus-render test; a column-type test.
- **Sources:** `packages/core/src/notification-center/index.ts` (`DELIVERY_DECISIONS`).
- **Baseline:** `[x]` `packages/core/src/observability/reasons.ts`: a closed code set, an outcome that cannot be recorded without a code, and a message key per code.
- **Arabic and RTL:** The reason words are written in both languages and shown in the reader's language.

### REL-2305 How long a record is kept

- **Parent / sub-features:** REL-2304, REL-604.
- **What it does:** Every observability record has a stated retention, and the shortest period that still answers the question wins.
- **Rules and edge cases:**
  - 1. Delivery records are kept for the notification log's period, per REL-604, and the period is read from configuration rather than typed.
  - 2. Event tables that feed a person's own history, such as review events, are kept because the schedule depends on them, per REL-2102, and are not observability records.
  - 3. The worker's log retention is the platform's, and the file says so rather than claiming a period the app does not control.
  - 4. A record whose only purpose is a count is deleted after the count is rolled up, and the rollup keeps no identifier.
  - 5. A retention period is stated in days and generated from the same configuration the deletion run uses, per REL-1902.
  - 6. A retention change takes effect for new records and does not silently shorten an existing record's life without a stated date.
  - 7. A test asserts each observability record family has a period in configuration, and a test asserts a rollup row has no identifier column.
  - 8. A test asserts a retention change is visible in the change log, per LMS-167's pattern.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/observability/retention.ts` (`new`).
- **Dependencies:** REL-2304, REL-604, REL-1902.
- **Acceptance:**
  - [ ] Every family has a stated period.
  - [ ] Periods come from configuration.
  - [ ] Rollups carry no identifier.
  - [ ] A change is visible and dated.
- **Test plan:** the period-in-config test; a rollup-shape test; a change-log test.
- **Sources:** REL-604, REL-1902, `apps/worker/src/telemetry.ts` (the platform log).
- **Baseline:** `[x]` `EVENT_RETENTION` states a period, an action and a reason for every family; `planEventPrune` batches 500 oldest first.
- **Arabic and RTL:** Not applicable.

### REL-2306 A bounded number of distinct values

- **Parent / sub-features:** REL-2305.
- **What it does:** A count is grouped only by fields with few distinct values, so a record cannot grow a dimension per person or per room.
- **Rules and edge cases:**
  - 1. A group-by field is a closed set: a reason code, a channel id, a platform, a decision or a category.
  - 2. No count is grouped by user, alias, room code, group id or card id, and no such field is indexed for counting.
  - 3. A feature that needs a per-entity number computes it on demand from the entity's own rows rather than from an event dimension.
  - 4. A new group-by field is added to the closed set with its maximum distinct count stated.
  - 5. A test asserts every group-by field's value set is finite and small, and a test fails when a field with an open set is used.
  - 6. The file states the practical effect: the record grows with days and features, not with people.
  - 7. A count that would need an open dimension is refused at review, and the file names the two cases that came up: per-room activity and per-learner streaks.
  - 8. A test asserts no event field holds a room code or an alias.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/observability/counts.ts` (`new`).
- **Dependencies:** REL-2305.
- **Acceptance:**
  - [ ] Group-by fields are closed sets.
  - [ ] No per-person or per-room dimension exists.
  - [ ] A new dimension states its maximum cardinality.
  - [ ] Per-entity numbers come from entity rows.
- **Test plan:** the closed-set test; an open-field refusal test; a no-room-code test.
- **Sources:** our design; the closed sets come from `packages/core/src/notification-center/index.ts`.
- **Baseline:** `[x]` enum fields carry a closed set, `MAX_DISTINCT_VALUES_PER_FIELD` is 50, and `checkDistinctValues` reports a field that exceeds it.
- **Arabic and RTL:** Not applicable.

### REL-2307 The check that a new feature keeps the contract

- **Parent / sub-features:** REL-2306, REL-401.
- **What it does:** The unit job fails when a feature writes an event that is not in the registry or promises a count it does not expose.
- **Rules and edge cases:**
  - 1. The registry test from REL-2301 runs in the unit job, which is one of the jobs behind the single gate, per REL-401.
  - 2. A feature that declares a promise without a count fails the same job, per REL-2303.
  - 3. A new event field whose name suggests free text fails the lint rule from REL-2302 before the registry test runs.
  - 4. The check reads the code's event writes from a generated list, not from a hand-maintained file, so a forgotten update is caught.
  - 5. A failure names the event or the promise, so the fix is obvious from the log.
  - 6. The check does not require network access and runs in the same job as the other static checks.
  - 7. A test introduces a stray event write in a fixture and asserts the check fails, so the check itself is tested.
  - 8. The file states that a passing check means the contract is kept and says nothing about whether the counts are correct.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/observability-contract.test.ts` (`new`).
- **Dependencies:** REL-2306, REL-401.
- **Acceptance:**
  - [ ] The registry test runs in the unit job.
  - [ ] A promise without a count fails.
  - [ ] A free-text field name fails before that.
  - [ ] The check is itself tested.
- **Test plan:** the stray-event fixture test; a promise-without-count test; a lint-order test.
- **Sources:** `.github/workflows/ci.yml` (the unit job and the gate), REL-401.
- **Baseline:** `[~]` the registry and the contract tests hold new code to the rule; no check scans feature emitters for a write that bypasses the registry.
- **Arabic and RTL:** Not applicable.

### REL-2308 What is not instrumented, and why

- **Parent / sub-features:** REL-2307.
- **What it does:** The file lists what the app deliberately does not record, so a later reader does not add it back as an obvious gap.
- **Rules and edge cases:**
  - 1. No per-person behaviour trail is recorded: no screen views, no session recordings, no click paths and no time-on-screen.
  - 2. No content is recorded, per REL-2302, including in a crash report beyond the normalized message.
  - 3. No third-party analytics or advertising SDK is used, and no event is sent to an outside service.
  - 4. No A/B assignment is recorded per person in this release, per REL-407's flag rule, which is a stated limit rather than an oversight.
  - 5. No real-time dashboard of individuals exists, and the counts view is aggregate only.
  - 6. A person cannot be identified from an event, and the file states that this is why support asks for a receipt id rather than searching by account.
  - 7. Each absence has a stated reason: privacy, cost, or the fact that the question is answerable from the person's own records.
  - 8. A test asserts no event family holds a screen name, a route path or a duration, and a test asserts no external analytics host appears in the app's code.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** REL-2307.
- **Acceptance:**
  - [ ] No behaviour trail is recorded.
  - [ ] No third-party analytics exists.
  - [ ] Support works from a receipt id.
  - [ ] Each absence has a reason.
- **Test plan:** the no-screen-or-duration test; an external-host test; a copy review.
- **Sources:** the checked tree at commit 37105ab; no analytics SDK is present in `apps/web` or `packages/core`.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Not applicable.
