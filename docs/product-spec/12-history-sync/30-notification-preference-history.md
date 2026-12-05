# 12.30 History of notification preferences

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `apps/web/src/server/handlers/notifications/prefs/route.ts` (preference write path: GET merges the stored policy with catalog defaults, PUT replaces the policy wholesale from the client's editor state), `apps/web/src/server/handlers/notifications/log/route.ts` (`queryLimit(url.searchParams, 50, 200)`), `packages/db/src/repos/notification-center.ts` (`updateNotificationPrefs` merges the partial input over the stored policy and writes the whole JSON column `user_settings.notification_prefs`), `packages/core/src/notification-center/index.ts` (the policy is nested: masterEnabled, channels, quietHours, channelHours, dailyCap, snooze; `DELIVERY_DECISIONS` and `DELIVERY_DECISION_REASON` name seven outcomes with human-readable sentences "for the history feed", and `evaluateDelivery` is the pure gate that returns them in a fixed order: master, do-not-disturb, channel, quiet hours, cap), `packages/core/src/notification-center/gate.ts` (the caller that attaches `DELIVERY_DECISION_REASON[decision]` as a `reason` at :185, :237 and :415, so a decision already travels with a sentence), `apps/web/public/sw.js` (push handling), COL-091 (default channel per class), COL-092 (daily cap and quiet hours), COL-099 (mute scope and inheritance), HIS-220 (every workspace setting change is recorded). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member who stops receiving notifications has no way to see why. The preference write path changes values and leaves nothing behind, so a missing notification cannot be explained afterwards. These entries record preference changes with enough context to answer that question.

### HIS-360 A preference change is recorded

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-360.1 to HIS-360.3
- **What it does:** Writes one record per notification preference change with the key, both values, the actor and the surface it affects.
- **Rules and edge cases:**
  1. The record holds the preference key, the previous value, the new value and the time.
  2. The actor is the member for their own preferences and an owner for a workspace default.
  3. A change that sets the same value writes nothing.
  4. A change made by a bulk action records the bulk action id, so one action is one group of records.
  5. The record is written in the same transaction as the value change.
  6. Records follow the settings history retention (HIS-220).
  7. A test asserts one record per change, none for a no-op, and the bulk id on a bulk change.
- **Data:** `notification_pref_changes` (id, member_id, workspace_id, key, value_before, value_after, actor, bulk_id, at); migration: `notification_pref_changes` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** written by the prefs route; event `notification_prefs.changed`.
- **UI:** a preferences history section in member settings.
- **Repo placement:** `packages/core/src/notifications/history.ts` (new); `apps/web/src/server/handlers/notifications/prefs/route.ts`.
- **Dependencies:** HIS-220, COL-091, COL-099.
- **Acceptance:**
  - [ ] One record per change with both values.
  - [ ] A no-op writes nothing.
  - [ ] A bulk change shares one id.
  - [ ] The record shares the transaction.
- **Test plan:** unit tests over the write path; a no-op test; a bulk test.
- **Sources:** none external.
- **Baseline:** [ ] Preference writes leave no record. The write is one JSON column (`user_settings.notification_prefs`): `updateNotificationPrefs` merges the partial input over the stored policy and replaces the whole value, and the route sends the client's full editor state, so a per-key record has to be derived by diffing stored against merged inside that function. There is no per-key row to hang a record on.
- **Arabic and RTL:** Preference labels are Arabic-ready; the record sentence uses Western digits for times.

### HIS-361 Explaining a missing notification

- **Parent / sub-features:** parent HIS-360, children HIS-361.1 to HIS-361.2
- **What it does:** Lets a member ask why a specific notification did not arrive and get one answer from the record.
- **Rules and edge cases:**
  1. From a notification log entry the member can open one explanation: the class, the channel, the preference value in force and whether quiet hours or a daily cap applied.
  2. The explanation names the mute scope that covered it, if any (COL-099).
  3. The explanation never shows another member's preferences or the delivery details of their devices.
  4. An explanation for a notification that was never generated says so, rather than blaming a preference.
  5. The explanation is read-only and offers one action: open the preference that decided it.
  6. A test asserts the four facts and that a never-generated case is distinguished.
- **Data:** reads the log, preferences and change records; no new table.
- **API and events:** `GET /api/notifications/:id/why`.
- **UI:** an explanation panel from a log row.
- **Repo placement:** `packages/core/src/notifications/why.ts` (new); handler `apps/web/src/server/handlers/notifications/[id]/why/route.ts` (new).
- **Dependencies:** HIS-360, COL-092, COL-099, COL-093.
- **Acceptance:**
  - [ ] Four facts are shown.
  - [ ] The mute scope is named when it applied.
  - [ ] No other member's preferences appear.
  - [ ] A never-generated case is distinguished.
- **Test plan:** unit tests per case; a privacy test; a component test.
- **Sources:** none external.
- **Baseline:** [~] The decision and its sentence already exist; what is missing is retrieval. `evaluateDelivery` returns one of seven outcomes and `DELIVERY_DECISION_REASON` turns each into a plain sentence ("Quiet hours (sleep protected)", "Daily notification cap reached"), and `gate.ts` attaches that sentence to what it builds. So the answer to "why not" is computed at send time and never stored against the notification: there is no per-notification explanation, no `why` route, and no mute scope to name because no mute implementation exists in the notification center.
- **Arabic and RTL:** The panel copy is Arabic-ready; class and channel labels are translatable.

### HIS-362 Quiet hours changes

- **Parent / sub-features:** parent HIS-360, children HIS-362.1 to HIS-362.2
- **What it does:** Records quiet hour changes with the time zone they applied in, so a delayed notification can be explained months later.
- **Rules and edge cases:**
  1. A record holds the start and end time, the days and the time zone in force at the change.
  2. A time zone change on the device does not rewrite old records.
  3. A quiet hours change that crosses a delivery time is visible in the explanation for that delivery (HIS-361).
  4. Removing quiet hours writes a record with an empty range, not a deletion of earlier records.
  5. A change takes effect for notifications generated after it, never for ones already queued.
  6. A test asserts the stored time zone and that a queued notification keeps its earlier decision.
- **Data:** quiet hour fields in the preference record; no new table.
- **API and events:** prefs route.
- **UI:** the quiet hours section with its history.
- **Repo placement:** `packages/core/src/notifications/quiet.ts` (new).
- **Dependencies:** HIS-360, COL-092, HIS-361.
- **Acceptance:**
  - [ ] The time zone is stored with the change.
  - [ ] Old records keep their zone.
  - [ ] A queued notification keeps its decision.
  - [ ] Removing quiet hours writes a record.
- **Test plan:** unit tests with fixed clocks and zones; a queue test; a record test.
- **Sources:** none external.
- **Baseline:** [ ] Quiet hours exist with no record of changes.
- **Arabic and RTL:** Times use the member's calendar setting; the range phrase is Arabic-ready.

### HIS-363 Mute and unmute history

- **Parent / sub-features:** parent HIS-360, children HIS-363.1 to HIS-363.2
- **What it does:** Keeps a record of each mute and unmute with its scope, so an inherited mute can be traced to the place it was set.
- **Rules and edge cases:**
  1. A record holds the scope (workspace, thread, page, class) and whether it was set or cleared.
  2. A mute inherited from a workspace is traced to the workspace record, not copied to each page.
  3. A mute cleared at a narrower scope leaves the wider mute in place, and the record says so.
  4. A mute record is readable only by the member who set it.
  5. A mute that expires by a date records its expiry and the clearing is a separate record.
  6. A test asserts inheritance tracing and that a narrower clear does not remove a wider mute.
- **Data:** mute records in the change table; no new table.
- **API and events:** mute route writes; event `notification_mute.changed`.
- **UI:** a mute list in member settings with scope and date.
- **Repo placement:** `packages/core/src/notifications/mutes.ts` (new).
- **Dependencies:** HIS-360, COL-099, COL-097.
- **Acceptance:**
  - [ ] Scope is recorded per mute.
  - [ ] Inheritance is traced, not copied.
  - [ ] A narrower clear leaves a wider mute.
  - [ ] Only the member reads their mute records.
- **Test plan:** unit tests over scopes; an inheritance test; a privacy test.
- **Sources:** none external.
- **Baseline:** [ ] Mutes exist with no record and no inheritance trace.
- **Arabic and RTL:** Scope names are Arabic-ready; names keep their own direction.

### HIS-364 Preferences in export and restore

- **Parent / sub-features:** parent HIS-360, children HIS-364.1 to HIS-364.2
- **What it does:** Includes preference changes in a member's export and in a backup, and states that a restore does not reapply old preferences.
- **Rules and edge cases:**
  1. A member's export includes the preference change records with keys and values.
  2. A backup includes them for every member of the account.
  3. A restore keeps the records and never changes a live preference value.
  4. An export caps at 5,000 records and states the count (proposal).
  5. A restored record whose key no longer exists is kept and marked unknown.
  6. A test asserts a restore changes no live preference.
- **Data:** backup manifest section `notification_pref_changes`.
- **API and events:** export and backup routes.
- **UI:** export options list the section with a count.
- **Repo placement:** `packages/db/src/backup.ts`; export module in `apps/web/src/server/handlers/`.
- **Dependencies:** HIS-360, HIS-050, HIS-203.
- **Acceptance:**
  - [ ] The export carries the records.
  - [ ] A restore changes no live value.
  - [ ] An unknown key is marked.
  - [ ] The cap is stated.
- **Test plan:** unit tests over export and restore; an unknown-key test; a cap test.
- **Sources:** none external; the 5,000 cap is our proposal.
- **Baseline:** [ ] Preference changes are absent from export and backup because they are not recorded.
- **Arabic and RTL:** Section headings are Arabic-ready; keys stay Latin.

### HIS-365 When the record is cleared

- **Parent / sub-features:** parent HIS-360, children HIS-365.1 to HIS-365.2
- **What it does:** Sets one retention rule for preference records and states what the member keeps after it.
- **Rules and edge cases:**
  1. Records are kept for 180 days and then reduced to the latest value per key (proposal).
  2. The reduced record keeps the key, the final value and the time, and no earlier values.
  3. A record referenced by an open support case is kept until the case closes.
  4. Clearing is bounded per run and logged with its count.
  5. Clearing never changes a live preference.
  6. A test asserts a 181-day-old change becomes one reduced record and that a referenced one is kept.
- **Data:** retention key `notification_pref_changes` in the retention table (HIS-200).
- **API and events:** clearing job in `apps/worker/src/pref-history-clear.ts` (new).
- **UI:** the retention sentence at the foot of the preferences history.
- **Repo placement:** `apps/worker/src/pref-history-clear.ts` (new); `packages/core/src/notifications/history.ts`.
- **Dependencies:** HIS-360, HIS-200, HIS-205.
- **Acceptance:**
  - [ ] A 181-day-old change becomes one reduced record.
  - [ ] A referenced record is kept.
  - [ ] Live preferences are untouched.
  - [ ] The run logs its count.
- **Test plan:** unit tests with a fixed clock; a reference test; a worker test.
- **Sources:** none external; the 180-day window is our proposal.
- **Baseline:** [ ] No retention exists for preference changes because none are recorded.
- **Arabic and RTL:** The retention sentence is Arabic-ready with Western digits.
