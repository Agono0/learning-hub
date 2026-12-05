# 14.5 The automation engine

**Status:** reachable - `apps/web/app/automations/page.tsx` exists and the import graph reaches it; `packages/core/tests/events.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the engine that runs rules of the form "when this happens, if these conditions hold, do these things": the model, the run-as principal, triggers, conditions, ordering, retries, loop protection, dry runs, history and quotas. Actions and templates are in `14-automation-actions-and-templates.md` (AUA-001 to AUA-003); outgoing webhooks are in `06-webhooks-and-events.md`; API keys and versioning are in `07-public-api-and-keys.md`.

Read in the tree before writing:

- `packages/core/src/events.ts` holds the typed event bus: `HubEventMap`, `eventBus`, `createEventBus`, `EventBus`, `EventListener`. The header states that dispatch is synchronous, that a listener throwing is isolated and logged, and that listeners must not assume ordering between events. That contract shapes the engine below.
- `packages/core/src/plugin.ts` defines `PluginContext`, `PaletteActionContribution`, `DashboardWidgetContribution`, `McpToolContribution` and `CliCommandContribution`, which is where a plugin hooks in.
- `packages/core/src/notification-center/` for the notify action, `packages/core/src/reminders/` and `reminders.ts` for time-based triggers, `packages/core/src/ics.ts` for calendar import.
- Tables: none for automations. A search of `packages/db/src/schema.ts` for automation, trigger, rule or workflow returns nothing.
- `apps/worker/src/` holds the worker with `signed-request.ts`, `body.ts`, `validation.ts`, `league-room.ts`, `study-room.ts` and `telemetry.ts`. It is the only place where a background runner could live today.

### AUE-001 A rule is a trigger, conditions and ordered actions

- **Parent / sub-features:** root of 14.5. Children AUE-002 (triggers), AUE-003 (conditions), AUE-004 (ordering), AUE-010 (where it runs). Related AUT-001.
- **What it does:** A rule has one trigger, an optional list of conditions, and an ordered list of actions. It belongs to a workspace, has an owner, and runs with that owner's permissions and nothing more.
- **Rules and edge cases:**
  - 1. Exactly one trigger per rule. Two triggers on one rule are two rules, because a rule with two entry points has two failure paths.
  - 2. Conditions are all-must-hold. An "any of" group is a later feature and is refused in the builder with the reason, rather than half-built.
  - 3. Actions run in the order listed, and the run stops at the first action that fails unless the action is marked continue-on-error.
  - 4. The rule runs as its owner: every write it makes is attributed to the owner, and a permission the owner lacks makes the action fail rather than borrowing another principal.
  - 5. If the owner leaves the workspace, the rule is paused, not deleted, and the owner list shows it as needing an owner.
  - 6. A rule has a name, a description and an enabled flag; a disabled rule keeps its run history.
  - 7. A rule never runs during the same transaction that produced its trigger; it runs after the commit, so a rollback cannot leave a half-applied automation.
  - 8. A rule may not modify the object that triggered it in a way that re-triggers itself; that path is loop protection (AUE-006).
  - 9. A rule is scoped to one workspace and cannot read or write outside it.
  - 10. Deleting a rule keeps its run history for the stated retention period, so an incident can still be explained.
- **Data:** `automations(id, workspace_id, owner_principal_id, name, description, enabled, trigger JSON, conditions JSON, actions JSON, created_at, updated_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/automations`, `PATCH /api/automations/:id`, `DELETE /api/automations/:id`, `POST /api/automations/:id/enable` (`new`). Events `automation.created`, `automation.enabled`, `automation.paused`.
- **UI:** a rules list with state and last run, and a builder with three panels: trigger, conditions, actions.
- **Repo placement:** core `packages/core/src/automations/model.ts` (`new`), repo `packages/db/src/repos/automations.ts` (`new`), handler `apps/web/src/server/handlers/automations/route.ts` (`new`), page `apps/web/app/automations/page.tsx` (`new`), tests (`new`).
- **Dependencies:** AUT-001, PRM-003 capabilities, PRM-004 scopes.
- **Acceptance:**
  - [ ] A rule with two triggers is refused.
  - [ ] A rule runs after the trigger transaction commits, proven by an ordering test.
  - [ ] A rule with a removed owner is paused and listed.
  - [ ] An action the owner cannot perform fails and says so.
  - [ ] A rule cannot reach another workspace.
- **Test plan:** model tests for trigger count and conditions; a commit-order test with a forced rollback; an owner-removal test; a workspace isolation test.
- **Sources:** our design; the event bus contract and the plugin context were read in the tree. Automation shapes in `../research/coda-inventory-02-automations-packs-pricing.md` are a comparison only, and that file is flagged provisional.
- **Baseline:** `[ ]` no automation model or table exists.
- **Arabic and RTL:** Rule names and descriptions are user text with their own direction; the builder mirrors and the action order list keeps a stable position for its drag handle.

### AUE-002 Triggers, including the ones the event bus already emits

- **Parent / sub-features:** AUE-001. Children AUE-002.1 (event triggers), AUE-002.2 (time triggers), AUE-002.3 (manual trigger).
- **What it does:** A rule starts from a platform event, from a time condition, or from a person pressing a button. Event triggers read the typed catalog that already exists, so a new event is one catalog entry rather than a new integration.
- **Rules and edge cases:**
  - 1. Event triggers are named by `HubEventMap` keys, so the picker offers exactly the events the platform emits and nothing invented.
  - 2. The payload shown to the rule is the catalog's payload, which the file describes as small serializable facts.
  - 3. Because dispatch is synchronous and listeners must not assume ordering, a rule that needs two events uses a condition on state, not a sequence of events.
  - 4. A time trigger fires on a schedule (daily, weekly, monthly) at a stated local time, computed from the workspace time zone rather than UTC.
  - 5. A time trigger that would fire while the app is closed fires on the next open with its original scheduled time, and the rule states whether it runs late or skips (`proposal`: runs late once, then resumes the schedule).
  - 6. A manual trigger is a button on the rule and on the object it applies to; it passes the object id as its payload.
  - 7. A form submission trigger (FRS-002) and a review-session-finished trigger use the same event path as any other event.
  - 8. A trigger that references a deleted object does not fire and records a skipped run with the reason.
  - 9. A trigger can be filtered by deck, database, page tree or form at the trigger level, which is cheaper than a condition.
  - 10. The trigger list is versioned with the rule, so an event renamed in the catalog makes the old rule fail loudly at load rather than silently never firing.
- **Data:** `automations.trigger JSON` with `type`, `event` or `schedule`, and `filter` (`new`).
- **API and events:** the trigger catalog is served by `GET /api/automations/triggers` (`new`). The engine subscribes to `eventBus` and to a scheduler tick.
- **UI:** a trigger picker grouped by event family with a search, and a schedule editor with the workspace time zone shown.
- **Repo placement:** core `packages/core/src/automations/triggers.ts` (`new`) reading `packages/core/src/events.ts` (exists), tests (`new`).
- **Dependencies:** AUE-001, events.ts, reminders for the tick, FRS-002.
- **Acceptance:**
  - [ ] The picker offers only `HubEventMap` keys.
  - [ ] A renamed or removed event makes the rule fail at load with the old name.
  - [ ] A time trigger fires at the stated local time across a daylight-saving change.
  - [ ] A missed time trigger runs late once and then resumes.
  - [ ] A trigger on a deleted object records a skipped run.
- **Test plan:** catalog parity test; a DST boundary test with a fixed zone; a missed-tick test; a deleted object test.
- **Sources:** our design; the event catalog and its stated contract were read in `packages/core/src/events.ts`.
- **Baseline:** `[~]` the event bus and catalog exist; no rule subscribes to them.
- **Arabic and RTL:** Schedule text uses the workspace time zone label and the learner's clock format; the picker mirrors and event names stay as Latin identifiers with translated descriptions.

### AUE-003 Conditions, and what a condition is allowed to read

- **Parent / sub-features:** AUE-001. Children AUE-003.1 (field conditions), AUE-003.2 (state conditions), AUE-003.3 (no free code).
- **What it does:** Conditions narrow a rule to the cases it should act on, using the fields of the triggering object and a small set of platform facts, with no scripting language.
- **Rules and edge cases:**
  - 1. A condition names a path on the triggering object, an operator and a value, using the same operator set as form conditions (FFM-005 rule 1) so one mental model covers both.
  - 2. The paths offered are the fields of the trigger's object type; a path that does not exist on that type is refused in the builder.
  - 3. A condition may read the owner's role, the current day key and the object's age in days, and nothing else about the environment.
  - 4. Conditions never read another workspace's data, a private page the owner cannot read, or a secret.
  - 5. Free code (JavaScript or an expression language) is not offered in the first release, because a rule that runs code is a security boundary we would have to prove and cannot yet.
  - 6. An empty condition list means the rule always runs when the trigger fires, and the builder shows that in words.
  - 7. A condition on a value that the trigger payload does not carry is evaluated against the stored object at run time, not against the payload, so a stale payload cannot decide a rule.
  - 8. A condition that fails is a skip, not an error, and the run records a skip with the condition that failed.
  - 9. The builder previews how many objects matched a condition over the last 7 days, so a rule that never matches is visible before it is enabled (`proposal`).
  - 10. Conditions are evaluated once per run, at the start, so a mid-run change by an action does not change the rule's decision.
- **Data:** `automations.conditions JSON` (`new`).
- **API and events:** none beyond the rule definition. Events `automation.run.skipped`.
- **UI:** condition rows with path, operator and value, an empty-state line, and a match preview.
- **Repo placement:** core `packages/core/src/automations/conditions.ts` (`new`), tests (`new`).
- **Dependencies:** AUE-002, FFM-005, PRM-004.
- **Acceptance:**
  - [ ] A path not on the trigger's object type is refused.
  - [ ] No condition can read another workspace.
  - [ ] A failed condition records a skip with the condition named.
  - [ ] A stale payload is not used to decide a rule.
  - [ ] The empty-state line appears when there are no conditions.
- **Test plan:** path validation tests; a workspace isolation test; a skip record test; a payload staleness test.
- **Sources:** our design. Formula-based validation in `../research/gap4-forms-publishing-apis.md` section 4 is a comparison only, and the sandbox reason there is credited as an idea input.
- **Baseline:** `[ ]` no conditions exist.
- **Arabic and RTL:** Condition values accept text in their own direction; the row layout mirrors while the path stays left to right.

### AUE-004 Ordering, idempotency and one run per fact

- **Parent / sub-features:** AUE-001. Children AUE-004.1 (run identity), AUE-004.2 (ordering), AUE-004.3 (concurrency).
- **What it does:** A run is identified by the fact that caused it, so a duplicated event does not produce a second run, and two runs of one rule do not interleave their writes.
- **Rules and edge cases:**
  - 1. A run id is derived from the rule id, the event name and the event's identity (for a review, the review log id; for a row, the row id plus its revision).
  - 2. A repeat of the same run id inside the dedupe window (24 hours, `proposal`) is dropped and counted, not retried.
  - 3. Runs of one rule are serialized: a second run queues behind the first rather than running alongside it.
  - 4. Runs of different rules may proceed in parallel, and each has its own timeout.
  - 5. An action that writes to a row records the run id on the row's audit entry, so a row's history can be traced to the rule that changed it.
  - 6. Because the event bus dispatches synchronously and listeners must not assume ordering, the engine enqueues rather than acting inside the emit call.
  - 7. A queued run that is older than the queue's max age (default 15 minutes, `proposal`) is dropped with a reason instead of acting on stale state.
  - 8. A run that would act on an object deleted between the trigger and the run re-reads the object and skips if it is gone.
  - 9. The run record stores the trigger payload, the condition results and each action's outcome, which is what makes a run explainable.
  - 10. A rule's own writes do not trigger itself unless the rule opts in, and even then the loop guard counts (AUE-006).
- **Data:** `automation_runs(id, automation_id, run_key, status, started_at, finished_at, payload JSON, steps JSON)` (`new`), unique on automation id and run key.
- **API and events:** the engine's enqueue path; `GET /api/automations/:id/runs` (`new`). Events `automation.run.started`, `automation.run.finished`, `automation.run.dropped`.
- **UI:** run list with status and duration, and a run detail showing each step.
- **Repo placement:** core `packages/core/src/automations/runner.ts` (`new`), repo `packages/db/src/repos/automation-runs.ts` (`new`), tests (`new`).
- **Dependencies:** AUE-001, AUE-002, AUE-006.
- **Acceptance:**
  - [ ] A duplicated event produces one run.
  - [ ] Two runs of one rule do not interleave, proven by a serialization test.
  - [ ] A stale queued run is dropped with a reason.
  - [ ] A run on a deleted object skips.
  - [ ] Each action's outcome is recorded in the run.
- **Test plan:** dedupe test with a repeated event; a serialization test with two events; a max-age test; a deleted object test.
- **Sources:** our design; the event bus's synchronous contract and its no-ordering warning were read in the tree, and rule 6 follows from them.
- **Baseline:** `[ ]` no run model exists.
- **Arabic and RTL:** Status words are translated; run times use the workspace time zone and the learner's clock format.

### AUE-005 Failures, retries and the dead letter state

- **Parent / sub-features:** AUE-004. Children AUE-005.1 (classification), AUE-005.2 (retry policy), AUE-005.3 (dead letter), AUE-005.4 (notification).
- **What it does:** A failing action is retried when the failure is transient, parked when it is permanent, and always reported to the rule's owner with the reason.
- **Rules and edge cases:**
  - 1. Failures are classified as transient (network, timeout, a service returning a retryable status) or permanent (validation, permission denied, missing object).
  - 2. Transient failures are retried with exponential backoff and jitter, up to a stated attempt count (`proposal`: 5 attempts over about an hour).
  - 3. Permanent failures are not retried; the run moves to the dead letter state with the error text.
  - 4. A rule whose last three runs failed is paused automatically, and the owner is told once with a link to the run list.
  - 5. Retries reuse the same run id, so a retried action cannot double-write.
  - 6. A partial success is recorded per step: a run can have two actions done and a third parked.
  - 7. The dead letter state keeps the payload and the error for the retention period, so a fix can be applied and the run replayed by hand.
  - 8. A manual replay is one action per run and is audited.
  - 9. An error message stored in a run never contains a secret; a secret-looking value is redacted before storage.
  - 10. The owner can turn automatic pausing off, and the setting says plainly that a broken rule will then keep failing.
- **Data:** `automation_runs.status` values include queued, running, done, parked, dropped, and `automation_runs.error` (`new`).
- **API and events:** `POST /api/automations/runs/:runId/replay` (`new`). Events `automation.run.failed`, `automation.run.parked`, `automation.paused.after-failures`.
- **UI:** run detail with the error text and a replay button, and a paused banner on the rule.
- **Repo placement:** core `packages/core/src/automations/retry.ts` (`new`), tests (`new`).
- **Dependencies:** AUE-004, FRS-003 for the notification path.
- **Acceptance:**
  - [ ] A transient failure is retried and a permanent one is not.
  - [ ] Retries reuse the run id.
  - [ ] Three failed runs pause the rule and notify once.
  - [ ] A secret-looking value is redacted in the stored error.
  - [ ] A manual replay is audited.
- **Test plan:** classification tests with a fake clock; a retry id test; a pause test; a redaction test.
- **Sources:** our design; retry and disable-after-failures behavior in `../research/gap4-forms-publishing-apis.md` section 2 is credited as an idea input, and no vendor number is adopted.
- **Baseline:** `[ ]` no retry or dead letter path exists.
- **Arabic and RTL:** Error text is technical and stays in English with a translated summary line above it; the run list mirrors.

### AUE-006 Loop protection and depth limits

- **Parent / sub-features:** AUE-004. Children AUE-006.1 (depth), AUE-006.2 (rate), AUE-006.3 (explanation).
- **What it does:** A rule chain cannot run away. Depth and rate limits stop it, and the owner is told exactly which rule closed the loop.
- **Rules and edge cases:**
  - 1. Every run carries a chain depth, incremented when a run triggers another rule.
  - 2. A chain deeper than the limit (`proposal`: 5) is stopped at the next hop and the run is parked with the chain listed.
  - 3. A rule that runs more than a stated number of times per minute (`proposal`: 60) is paused for the rest of the minute and the pause is recorded.
  - 4. A rule that would act on the same object more than a stated number of times per hour (`proposal`: 10) is paused with the object named.
  - 5. The three limits are independent, and the message names which one fired.
  - 6. The chain is recorded in the run, so the loop can be read as a path from the first event to the last run.
  - 7. A paused-by-limit rule resumes automatically after the window, unless it was paused by failures (AUE-005 rule 4).
  - 8. The builder warns before saving a rule whose actions write to the object type that triggers it.
  - 9. Loops caused by two rules triggering each other are caught by depth, since neither rule is individually wrong.
  - 10. Limits are per workspace as well as per rule, so many rules cannot combine into a storm.
- **Data:** `automation_runs.chain JSON` and `automation_runs.depth` (`new`); a `proposal` per-workspace rate counter in the run table rather than a new store.
- **API and events:** none beyond the run record. Events `automation.loop.stopped`, `automation.rate.limited`.
- **UI:** a chain view in the run detail and a warning in the builder for self-writing rules.
- **Repo placement:** core `packages/core/src/automations/limits.ts` (`new`), tests (`new`).
- **Dependencies:** AUE-004, AUE-005.
- **Acceptance:**
  - [ ] A chain beyond the depth limit is stopped and parked with the chain.
  - [ ] The rate limit pauses the rule for the window and resumes after.
  - [ ] Two rules triggering each other are stopped by depth.
  - [ ] The builder warns on a self-writing rule.
  - [ ] The message names which limit fired.
- **Test plan:** depth test with three chained rules; a rate test with a fixed clock; a mutual-trigger test; a builder warning test.
- **Sources:** our design; AUT-004 states the requirement, and this entry supplies the numbers and the states.
- **Baseline:** `[ ]` no loop protection exists.
- **Arabic and RTL:** The chain view is a vertical list that mirrors; rule names keep their own direction and the limit message is translated.

### AUE-007 Dry run: what would have happened

- **Parent / sub-features:** AUE-004. Children AUE-007.1 (sample), AUE-007.2 (no writes), AUE-007.3 (report).
- **What it does:** Before enabling a rule, the owner can run it against real past events in a mode that reports what each action would do and writes nothing.
- **Rules and edge cases:**
  - 1. The dry run replays the trigger over a stated window (`proposal`: the last 7 days) and caps the number of simulated runs (`proposal`: 50).
  - 2. Every action reports its intended effect as a sentence: which row, which field, which value before and after.
  - 3. A dry run writes no row, sends no message and calls no webhook; the whole path is the same code with the write calls replaced by recorders, and a test asserts zero writes.
  - 4. The report groups by outcome: would run, would skip (with the condition), would fail (with the reason).
  - 5. A dry run that would exceed the loop limits says so, so a loop is found before it runs.
  - 6. The dry run uses the owner's current permissions, so a permission failure appears in the report rather than at the first live run.
  - 7. The window and the cap are shown on the screen, not buried in settings.
  - 8. A rule with a manual trigger offers a dry run against a chosen object instead of a window.
  - 9. The dry run's own execution is recorded as a run with status dry and is excluded from the failure counters.
  - 10. Nothing from a dry run appears in the run list of live runs.
- **Data:** `automation_runs.status` includes dry (`new`); no other table.
- **API and events:** `POST /api/automations/:id/dry-run` (`new`). Event `automation.dry-run.finished`.
- **UI:** a dry run panel with the window, the cap and the grouped report, reachable before enabling.
- **Repo placement:** core `packages/core/src/automations/dry-run.ts` (`new`), tests (`new`).
- **Dependencies:** AUE-004, AUE-006, AUT-009.
- **Acceptance:**
  - [ ] A dry run writes nothing, proven by a row-count test across every table an action can touch.
  - [ ] The report groups outcomes and names the failing condition.
  - [ ] A permission failure appears in the report.
  - [ ] A dry run over the loop limits says so.
  - [ ] Dry runs are excluded from failure counters.
- **Test plan:** a zero-write test per action type; a grouping test; a permission test; a counter exclusion test.
- **Sources:** our design; AUT-009 states the requirement, and this entry supplies the mechanism and the tests.
- **Baseline:** `[ ]` no dry run exists.
- **Arabic and RTL:** The report sentences are generated in the owner's language with values in their own direction; the report table mirrors.

### AUE-008 Run history and retention

- **Parent / sub-features:** AUE-004. Children AUE-008.1 (what is kept), AUE-008.2 (retention), AUE-008.3 (export).
- **What it does:** The owner can read what each run did for a stated period, export it, and rely on old runs being gone afterwards.
- **Rules and edge cases:**
  - 1. A run record holds the trigger payload, the conditions, each step's input summary and outcome, the duration and the chain.
  - 2. Retention is 30 days by default (`proposal`) and is stated on the rules screen.
  - 3. Payloads are trimmed to a size cap with a marker, so a run with a huge row does not bloat the history.
  - 4. A payload field that looks like a secret is redacted before storage (AUE-005 rule 9).
  - 5. A run list is filtered by status, by rule and by date, and paginated with a cursor.
  - 6. Export is CSV of the run summary, not of the payloads, because the payloads can contain private content.
  - 7. A cleanup job deletes runs past retention in batches and records the count.
  - 8. Deleting a rule keeps its runs until retention expires (AUE-001 rule 10).
  - 9. A run record is never edited; a replay creates a new run that references the old one.
  - 10. Run history is included in the workspace export only as counts, since payloads may hold private page content.
- **Data:** `automation_runs` (`new`), with indexes on automation id and started at.
- **API and events:** `GET /api/automations/runs` (`new`), `GET /api/automations/runs.csv` (`new`). Event `automation.runs.pruned`.
- **UI:** run list with filters and a summary export, plus the retention line on the rules screen.
- **Repo placement:** repo `packages/db/src/repos/automation-runs.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** AUE-004, EXP entries in area 15, PRM-030.
- **Acceptance:**
  - [ ] A payload over the cap is trimmed with a marker.
  - [ ] A secret-looking field is redacted.
  - [ ] The cleanup job deletes only runs past retention.
  - [ ] A run is never edited, proven by a schema or trigger check.
  - [ ] The export contains no payload content.
- **Test plan:** trim test; redaction test; a retention job test with a fixed clock; an export content test.
- **Sources:** our design; AUT-005 states the retention requirement, and this entry fixes the default and the export rule.
- **Baseline:** `[ ]` no run history exists.
- **Arabic and RTL:** Dates use the workspace time zone; the export header row is translated on request and the run list mirrors.

### AUE-009 Quotas and metering for runs

- **Parent / sub-features:** AUE-001. Children AUE-009.1 (counted), AUE-009.2 (not counted), AUE-009.3 (at the limit).
- **What it does:** Runs are metered against the workspace's plan, and the owner sees usage before the limit is reached.
- **Rules and edge cases:**
  - 1. A counted run is one that starts, whether it succeeds, skips or parks. A dropped duplicate is not counted.
  - 2. A dry run is not counted against the quota (AUE-007 rule 9), because metering a preview would discourage the safe path.
  - 3. A retry of a counted run is not counted again, since it is the same run id.
  - 4. Usage is shown as used over limit with the reset date, from the same table the plan screen reads (USE entries in area 15).
  - 5. At the limit, new runs are dropped with a stated reason and the owner is told once per period.
  - 6. A rule that is dropping runs shows a banner naming the quota, not a generic failure.
  - 7. Lowering the plan does not delete runs or disable rules; it drops runs at the limit until the period resets.
  - 8. Usage counts are derived from the run table, so they cannot drift from what happened.
  - 9. The quota is per workspace, not per rule, so one busy rule can consume it; the rules list shows per-rule usage so that is visible.
  - 10. No number from a competitor's plan page is adopted; our limits are ours and are `proposal` until set.
- **Data:** counts derived from `automation_runs`; plan limits from the entitlements table (`new`, area 15).
- **API and events:** `GET /api/automations/usage` (`new`). Events `automation.quota.reached`.
- **UI:** a usage bar on the rules screen with the reset date and per-rule counts.
- **Repo placement:** core `packages/core/src/automations/quota.ts` (`new`), tests (`new`).
- **Dependencies:** AUE-004, USE-001, ENT entries in area 15.
- **Acceptance:**
  - [ ] A skipped run counts and a dropped duplicate does not.
  - [ ] A dry run does not count.
  - [ ] A retry does not count twice.
  - [ ] At the limit runs are dropped with the reason and one notification.
  - [ ] Usage equals the count of counted runs.
- **Test plan:** counting tests per status; a retry test; a limit test with a fixed clock; a usage parity test.
- **Sources:** our design; AUT-007 and API-022 state the requirement. Prices and plan numbers in `../research/coda-inventory-02-automations-packs-pricing.md` are not adopted, and that file is provisional.
- **Baseline:** `[ ]` no metering exists.
- **Arabic and RTL:** Numbers use the learner's digits; the reset date uses their calendar, and the usage bar fills from the reading start.

### AUE-010 Where a rule runs: on the device or in the worker

- **Parent / sub-features:** AUE-001. Children AUE-010.1 (local), AUE-010.2 (cloud), AUE-010.3 (labelling).
- **What it does:** A rule states whether it runs on the learner's device while the app is open or in the worker, and the difference is visible because the two have different reliability.
- **Rules and edge cases:**
  - 1. A local rule runs only while the app is open and its trigger arrives; a missed trigger while the app was closed is not replayed by default.
  - 2. A cloud rule runs in `apps/worker`, which exists with its own request signing and validation modules, and needs a hosted account.
  - 3. The builder labels each trigger with the modes it supports, since a time trigger cannot run locally when the app is closed.
  - 4. A local rule that needs a network action (a webhook) is allowed but marked as failing offline.
  - 5. Switching a rule from local to cloud is a setting change, and the rule's run history keeps both.
  - 6. A local rule's runs are recorded locally and synced, so the history is complete after a sync.
  - 7. A cloud rule never reads a private page the owner has not synced, because the worker cannot decrypt what it does not have (area 27 rules).
  - 8. The mode is stated on the rule list, not only in settings.
  - 9. A workspace without a hosted account has no cloud option and the builder says why.
  - 10. No rule may require a paid service; a cloud rule needs the hosted plan already defined in area 15, and that dependency is named in the entry rather than hidden.
- **Data:** `automations.run_mode` enum local, cloud (`new`).
- **API and events:** the rule settings route. Events `automation.mode.changed`.
- **Repo placement:** core `packages/core/src/automations/mode.ts` (`new`), worker `apps/worker/src/` (exists) for the cloud path, tests (`new`).
- **Dependencies:** AUE-001, area 27 encryption, area 15 plans, `apps/worker`.
- **Acceptance:**
  - [ ] A local rule does not replay a trigger missed while the app was closed.
  - [ ] A trigger unsupported in local mode is labelled as such.
  - [ ] A local run is recorded locally and survives a sync.
  - [ ] A cloud rule cannot read an unsynced private page.
  - [ ] A workspace without a hosted account cannot choose cloud.
- **Test plan:** mode tests with the app closed; a labelling test; a local history sync test; a private page access test.
- **Sources:** our design; the worker's modules were read in the tree. AUT-010 states the requirement and marks the cloud runner's existence as unverified.
- **Baseline:** `[~]` the worker exists; no rule can run in it.
- **Arabic and RTL:** The mode label is translated; local and cloud states are words, not icons alone, and the rule list mirrors.
