# 12.79 History sync health

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Counters hold no content.

### HIS-850 Sync health counters

- **Parent / sub-features:** parent HIS-001, children HIS-850.1 to HIS-850.2
- **What it does:** Counts sync events without reading content.
- **Rules and edge cases:**
  1. Counters: batches sent, batches failed, items merged, conflicts found.
  2. Counters hold no item ids and no text.
  3. Counters are kept on the device and sent only with consent.
  4. Counters roll over by day for 30 days (proposal).
  5. A member can see their own counters.
  6. A test asserts that counters hold no ids.
- **Data:** counter rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a sync health page.
- **Repo placement:** `packages/core/src/history/health.ts` (new)
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] No content.
  - [ ] Rollover runs.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No counters exist; packages/db/src/sync.ts returns merge results only.
- **Arabic and RTL:** Digits follow the locale.

### HIS-851 Telemetry consent

- **Parent / sub-features:** parent HIS-850, children HIS-851.1 to HIS-851.2
- **What it does:** Controls sending of counters.
- **Rules and edge cases:**
  1. Sending is off by default.
  2. A member can turn it on in settings with a plain explanation.
  3. Turning it off stops sending at once and clears unsent counters.
  4. Young members are never asked.
  5. Consent state syncs across the member's devices.
  6. A test asserts that young members are never asked.
- **Data:** consent flag; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a consent toggle.
- **Repo placement:** `packages/core/src/history/telemetry-consent.ts` (new)
- **Dependencies:** HIS-850
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Clear on off.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No telemetry consent exists.
- **Arabic and RTL:** Explanation is translated.

### HIS-852 Sync error classes

- **Parent / sub-features:** parent HIS-850, children HIS-852.1 to HIS-852.2
- **What it does:** Names the errors counters use.
- **Rules and edge cases:**
  1. Classes: network, auth, forbidden, too large, invalid, conflict, server.
  2. Each failure maps to exactly one class.
  3. Unknown errors map to server.
  4. Class names are fixed strings.
  5. A class holds no message text.
  6. A test asserts that every failure maps to one class.
- **Data:** none.
- **API and events:** none.
- **UI:** a class label.
- **Repo placement:** `packages/core/src/history/error-class.ts` (new)
- **Dependencies:** HIS-850
- **Acceptance:**
  - [ ] One class each.
  - [ ] Fixed names.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No class list exists.
- **Arabic and RTL:** Labels are translated.

### HIS-853 Conflict rate view

- **Parent / sub-features:** parent HIS-850, children HIS-853.1 to HIS-853.2
- **What it does:** Shows a member how often merges conflict.
- **Rules and edge cases:**
  1. The view shows conflicts per 100 merges over 7 days.
  2. It lists the most conflicted page titles for the member only.
  3. It links to the conflict view.
  4. Pages without access are never listed.
  5. The view is local and offline safe.
  6. A test asserts that pages without access are not listed.
- **Data:** none.
- **API and events:** none.
- **UI:** a small chart.
- **Repo placement:** `packages/core/src/history/conflict-rate.ts` (new)
- **Dependencies:** HIS-850
- **Acceptance:**
  - [ ] Rate right.
  - [ ] Access respected.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No conflict rate exists.
- **Arabic and RTL:** The chart axis flips in RTL.

### HIS-854 Stuck sync detection

- **Parent / sub-features:** parent HIS-850, children HIS-854.1 to HIS-854.2
- **What it does:** Tells a member when sync is not moving.
- **Rules and edge cases:**
  1. Sync is stuck if the outbox is not empty and nothing was acknowledged for 10 minutes while online (proposal).
  2. A stuck state shows a plain note with a retry action.
  3. Retry runs the outbox from HIS-751 at once.
  4. The note hides when an item is acknowledged.
  5. Offline is not stuck.
  6. A test asserts that offline is not stuck.
- **Data:** none.
- **API and events:** none.
- **UI:** a stuck note.
- **Repo placement:** `packages/core/src/history/stuck.ts` (new)
- **Dependencies:** HIS-850, HIS-750
- **Acceptance:**
  - [ ] Detect right.
  - [ ] Retry works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No stuck detection exists.
- **Arabic and RTL:** Note text is translated.

### HIS-855 Diagnostic bundle

- **Parent / sub-features:** parent HIS-850, children HIS-855.1 to HIS-855.2
- **What it does:** Lets a member send a safe report to support.
- **Rules and edge cases:**
  1. The bundle holds counters, app version and error classes.
  2. It holds no page text, titles or names.
  3. A member sees the bundle before sending.
  4. It is sent only on their action.
  5. Bundles are deleted after 30 days (proposal).
  6. A test asserts that no titles are in the bundle.
- **Data:** none.
- **API and events:** `POST /api/support/diagnostics`.
- **UI:** a preview and send.
- **Repo placement:** `packages/core/src/history/diagnostics.ts` (new)
- **Dependencies:** HIS-850
- **Acceptance:**
  - [ ] Preview shown.
  - [ ] No titles.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No bundle exists.
- **Arabic and RTL:** Preview text is translated.
