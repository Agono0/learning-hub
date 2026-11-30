# 15.84 A scheduled export of everything

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the recurring full export: the same bundle as CEX-001, produced on a schedule and delivered to a stated destination. The one-off export is CEX-001's family; download expiry is IDO-001's family.

Read in the tree before writing:

- CEX-001 produces the bundle; nothing drives it on a timer. A scheduled export is automation over an existing artifact, so the bundle's shape and honesty rules stay in one place.

### SCX-001 A workspace can schedule the full export weekly or monthly, and each run produces the ordinary bundle through the ordinary path

- **Parent / sub-features:** root of 15.84, beside CEX-001. Children SCX-002 (delivery and retention), SCX-003 (failure and pause behavior).
- **What it does:** The owner turns on a schedule (weekly or monthly, day and hour stated); each run builds the CEX-001 bundle server-side and posts it to the export list like a manual one.
- **Rules and edge cases:**
  - 1. The schedule is per workspace, one schedule per workspace, with day and hour in the workspace timezone, because competing schedules are a race nobody needs and an unstated timezone is a support ticket.
  - 2. Each run is the identical bundle through the identical code path as a manual export, because a scheduled variant with its own shaping is two products to keep honest.
  - 3. The hour is a starting hint, not a promise: the run states its window, because large exports take time and a stated exact minute we cannot keep is a lie on a schedule.
  - 4. Turning the schedule on confirms the storage implications plainly (a new full bundle per run while it lasts), because a monthly surprise of growing storage is a surprise of our own making.
  - 5. A test schedules, advances the clock, and asserts a bundle appears through the same code path as a manual one.
- **Data:** `export_schedules` (`new` table: workspace, cadence, day, hour, timezone, enabled, timestamps; migration placeholder 058).
- **API and events:** `export_schedule_set`, `export_schedule_clear`. Event `export.scheduled_run_completed` with the bundle id.
- **UI:** the schedule control on the export settings with the storage note.
- **Repo placement:** the export service beside CEX-001's family, a scheduler hook (`new`), tests (`new`).
- **Dependencies:** CEX-001, IDO-001.
- **Acceptance:**
  - [ ] One schedule per workspace, timezone-stated.
  - [ ] Identical bundle path.
  - [ ] Storage note on enable.
- **Test plan:** a clock-advance test.
- **Sources:** our design.
- **Baseline:** `[ ]` no scheduled export exists; CEX-001 is manual only.
- **Arabic and RTL:** The schedule copy is translated.

### SCX-002 Scheduled bundles live in the export list with the same expiry and limits as manual ones, and the owner can keep a stated number

- **Parent / sub-features:** SCX-001. Children SCX-002.1 (retention), SCX-002.2 (the pin).
- **What it does:** Scheduled bundles follow IDO-001's expiry and the export list's limits; the owner can pin a stated number of scheduled bundles that survive the list's rotation.
- **Rules and edge cases:**
  - 1. No special lifetime for scheduled bundles, per the one-artifact-one-rule discipline, because a scheduled bundle that never expires is a storage leak with a calendar.
  - 2. A pinned bundle is exempt from rotation but not from IDO-001's download expiry: the record stays, the bytes follow the same clock, because a pin that freezes bytes forever is a backup product we do not have.
  - 3. The pin count is small and stated, and unpinning is one click, because pins are for the quarterly snapshot the owner cares about, not a hoarding mechanism.
  - 4. The export list marks scheduled bundles as scheduled with their run date, because an owner scanning the list deserves to know which ones the machine made.
  - 5. A test pins a scheduled bundle, rotates the list past its limit, and asserts the pin survives while expiry still applies.
- **Data:** a `pinned` flag and `scheduled` marker on the export record (`new` columns, migration placeholder 058).
- **API and events:** `export_pin`, `export_unpin`. Event `export.pinned`.
- **UI:** the pin action and the scheduled mark in the list.
- **Repo placement:** the export list beside IDO-001's family, tests (`new`).
- **Dependencies:** SCX-001, IDO-001.
- **Acceptance:**
  - [ ] Same expiry, same limits.
  - [ ] Pins survive rotation, not expiry.
  - [ ] Scheduled bundles are marked.
- **Test plan:** a pin-rotate test.
- **Sources:** our design.
- **Baseline:** `[ ]` no pin or scheduled markers exist.
- **Arabic and RTL:** The list marks are translated.

### SCX-003 A failed run retries once and then tells the owner, and a disabled schedule pauses quietly without deleting history

- **Parent / sub-features:** SCX-001. Children SCX-003.1 (failure handling), SCX-003.2 (disable and resume).
- **What it does:** A failed scheduled run retries once inside its window, then records the failure and notifies the owner through the ordinary notification path; disabling keeps the schedule's history and past bundles.
- **Rules and edge cases:**
  - 1. One retry, then a recorded failure with the reason class, per the automation family's stop-loudly rule, because a silently retrying export is a scheduled load generator.
  - 2. The failure notice says what to do (run one manually, check the plan's storage), one paragraph, per the mail discipline (MLG-001's family), because "export failed" with no next step is a dead-end notification.
  - 3. Two consecutive failed runs pause the schedule with the owner told, because a schedule that fails forever at the owner's storage limit is a cron with a grudge.
  - 4. Disabling keeps every past bundle and the schedule's run history; re-enabling starts a fresh cadence from now, never a backlog catch-up, because five missed monthly exports arriving at once is a storage ambush.
  - 5. A test fails runs twice and asserts the pause and the notice; a test re-enables and asserts no catch-up run.
- **Data:** run history rows on `export_schedules` (`new`, migration placeholder 058).
- **API and events:** the scheduler hook. Event `export.scheduled_run_failed` with the reason class.
- **UI:** the schedule's run history and the paused state.
- **Repo placement:** the export service (`new`), tests (`new`).
- **Dependencies:** SCX-001, CEX-001, MLG-001.
- **Acceptance:**
  - [ ] One retry, recorded failure, told owner.
  - [ ] Two failures pause.
  - [ ] No catch-up on re-enable.
- **Test plan:** a double-failure test; a re-enable test.
- **Sources:** our design.
- **Baseline:** `[ ]` no scheduled-run failure handling exists.
- **Arabic and RTL:** The notice and history are translated.
