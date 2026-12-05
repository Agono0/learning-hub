# 09.121 Collab feature switches

Repo facts checked at commit 37105ab against COL-134. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Defaults live in code.

### COL-1240 Feature switch per collab feature

- **Parent / sub-features:** parent COL-134, children COL-1240.1 to COL-1240.2
- **What it does:** Lets an owner turn a collaboration feature on or off.
- **Rules and edge cases:**
  1. Each feature in this folder has a switch key.
  2. The default is set in code, not in the database.
  3. A workspace owner can override per workspace.
  4. An off feature hides its UI and refuses its API with a plain error.
  5. Data stays stored while a feature is off.
  6. A test asserts that data stays when a feature is off.
- **Data:** override rows; new migration, number assigned at implementation.
- **API and events:** error code `feature_off`.
- **UI:** a features page.
- **Repo placement:** `packages/core/src/features/switches.ts` (new)
- **Dependencies:** COL-134
- **Acceptance:**
  - [ ] Hidden when off.
  - [ ] Data kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] COL-134 sets workspace AI defaults; no general switch exists.
- **Arabic and RTL:** Feature names are translated.

### COL-1241 Switch dependencies

- **Parent / sub-features:** parent COL-1240, children COL-1241.1 to COL-1241.2
- **What it does:** Handles features that need others.
- **Rules and edge cases:**
  1. A switch lists the switches it needs.
  2. Turning off a needed one turns off dependents, with a preview first.
  3. Turning on a dependent turns on its needs, with a preview.
  4. Cycles are refused in code review by a test.
  5. The preview lists every change.
  6. A test asserts that the dependency graph has no cycle.
- **Data:** none.
- **API and events:** none.
- **UI:** a preview dialog.
- **Repo placement:** `packages/core/src/features/graph.ts` (new)
- **Dependencies:** COL-1240
- **Acceptance:**
  - [ ] Preview shown.
  - [ ] No cycle.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No graph exists.
- **Arabic and RTL:** Dialog text is translated.

### COL-1242 Emergency off

- **Parent / sub-features:** parent COL-1240, children COL-1242.1 to COL-1242.2
- **What it does:** Lets operators stop a feature fast.
- **Rules and edge cases:**
  1. An operator switch overrides owners and turns a feature off for everyone.
  2. It takes effect within 60 seconds (proposal).
  3. Live sessions get a notice and the feature UI closes.
  4. Owners see a notice that the feature is paused.
  5. Turning it back on needs no owner action.
  6. A test asserts that the operator switch overrides owners.
- **Data:** none.
- **API and events:** header `x-feature-state` on failure responses.
- **UI:** a paused note.
- **Repo placement:** `packages/core/src/features/emergency.ts` (new)
- **Dependencies:** COL-1240
- **Acceptance:**
  - [ ] Within 60 seconds.
  - [ ] Override wins.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No operator switch exists.
- **Arabic and RTL:** Note text is translated.

### COL-1243 Switch change log

- **Parent / sub-features:** parent COL-1240, children COL-1243.1 to COL-1243.2
- **What it does:** Records who changed what.
- **Rules and edge cases:**
  1. Each change keeps feature, old state, new state, actor and time.
  2. Owners can read their workspace log.
  3. The log cannot be edited.
  4. The log is kept 365 days (proposal).
  5. Operator changes show as operator.
  6. A test asserts that the log cannot be edited.
- **Data:** log rows; new migration, number assigned at implementation.
- **API and events:** `GET /api/features/log`.
- **UI:** a log view.
- **Repo placement:** `packages/core/src/features/log.ts` (new)
- **Dependencies:** COL-1240
- **Acceptance:**
  - [ ] Logged.
  - [ ] Read only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No log exists.
- **Arabic and RTL:** Dates use the locale calendar.

### COL-1244 Switch and offline clients

- **Parent / sub-features:** parent COL-1240, children COL-1244.1 to COL-1244.2
- **What it does:** States how clients learn of changes.
- **Rules and edge cases:**
  1. Clients fetch switches at start and every 15 minutes (proposal).
  2. Offline clients use the last fetched state for up to 7 days.
  3. After 7 days risky features are treated as off.
  4. The risky list is fixed in code.
  5. A client never turns a feature on beyond the server state.
  6. A test asserts the 7 day rule.
- **Data:** none.
- **API and events:** `GET /api/features`.
- **UI:** none.
- **Repo placement:** `packages/core/src/features/client.ts` (new)
- **Dependencies:** COL-1240
- **Acceptance:**
  - [ ] Fetch cadence holds.
  - [ ] Stale rule holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No client switch exists.
- **Arabic and RTL:** None.

### COL-1245 Switch and young mode

- **Parent / sub-features:** parent COL-1240, children COL-1245.1 to COL-1245.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. New collaboration features are off for young members until a teacher turns them on.
  2. A teacher can turn on a feature for a class, not for one child.
  3. A feature a teacher turned off cannot be turned on by a young member.
  4. Switch state for young members is shown in plain words.
  5. Changes are logged.
  6. A test asserts that new features default to off for young members.
- **Data:** none.
- **API and events:** none.
- **UI:** a class features page.
- **Repo placement:** `packages/core/src/features/young.ts` (new)
- **Dependencies:** COL-1240
- **Acceptance:**
  - [ ] Default off.
  - [ ] Class level only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young switch exists.
- **Arabic and RTL:** Text is translated.
